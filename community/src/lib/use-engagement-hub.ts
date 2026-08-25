import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { claimDailyCheckIn, getEngagementHub, syncEngagementMissions } from "@/lib/engagement.functions";
import { engagementQueryKeys, invalidateEngagementWallet, setWalletBalance } from "@/lib/engagement-sync";
import { readCachedEngagementHub, writeCachedEngagementHub, optimisticEngagementHub } from "@/lib/engagement-hub-cache";
import { useResolvedUniqueId } from "@/lib/identity";
import { DEVICE_KEY } from "@/lib/session";
import { useHydrated } from "@/lib/use-hydrated";
import { triggerCoinBurst } from "@/lib/coin-burst-events";

export function useEngagementHub() {
  const hydrated = useHydrated();
  const resolvedUid = useResolvedUniqueId();
  const uid = hydrated ? resolvedUid : null;
  const qc = useQueryClient();
  const [celebration, setCelebration] = useState<string | null>(null);
  const fetchHub = useServerFn(getEngagementHub);
  const claimFn = useServerFn(claimDailyCheckIn);
  const syncFn = useServerFn(syncEngagementMissions);

  const hubQ = useQuery({
    queryKey: engagementQueryKeys.hub(uid ?? ""),
    queryFn: async () => {
      const deviceKey = typeof window !== "undefined" ? localStorage.getItem(DEVICE_KEY) ?? "" : "";
      const hub = await fetchHub({ data: { deviceKey, full: false } });
      if (uid && hub.missions?.length) writeCachedEngagementHub(uid, hub);
      return hub;
    },
    enabled: !!uid && hydrated,
    initialData: () => (hydrated && uid ? readCachedEngagementHub(uid) : undefined),
    staleTime: 30_000,
    refetchOnWindowFocus: true,
    placeholderData: (prev) => prev,
  });

  useEffect(() => {
    if (!uid || hubQ.isFetching) return;
    const day = new Date().toISOString().slice(0, 10);
    const syncKey = `syncpedia:missions-sync:${day}`;
    if (sessionStorage.getItem(syncKey)) return;

    const timer = window.setTimeout(() => {
      sessionStorage.setItem(syncKey, "1");
      const deviceKey = localStorage.getItem(DEVICE_KEY) ?? "";
      syncFn({ data: { deviceKey } })
        .then((res) => {
          if (res.synced) void hubQ.refetch();
        })
        .catch(() => sessionStorage.removeItem(syncKey));
    }, 2500);

    return () => window.clearTimeout(timer);
  }, [uid, hubQ.isFetching, hubQ.refetch, syncFn]);

  // Re-sync missions when user returns (quiz / ask / event completed elsewhere)
  useEffect(() => {
    if (!uid || !hydrated) return;
    const onFocus = () => {
      const deviceKey = localStorage.getItem(DEVICE_KEY) ?? "";
      if (!deviceKey) return;
      syncFn({ data: { deviceKey } })
        .then(() => void hubQ.refetch())
        .catch(() => void hubQ.refetch());
    };
    const onVis = () => {
      if (document.visibilityState === "visible") onFocus();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [uid, hydrated, syncFn, hubQ]);

  const hub =
    hubQ.data ?? (uid ? readCachedEngagementHub(uid) : undefined) ?? optimisticEngagementHub();

  const claimM = useMutation({
    mutationFn: () => {
      const deviceKey = typeof window !== "undefined" ? localStorage.getItem(DEVICE_KEY) ?? "" : "";
      return claimFn({ data: { deviceKey } });
    },
    onSuccess: (res) => {
      if (res.credited) {
        const extra = res.levelUp ? ` · Level ${res.newLevel}` : "";
        setCelebration(`${res.message}${extra}`);
        setTimeout(() => setCelebration(null), 3500);
        const amount = Number(res.coins) || 0;
        if (amount > 0) triggerCoinBurst(amount);
      } else {
        setCelebration(res.message);
        setTimeout(() => setCelebration(null), 2000);
      }
      if (uid && typeof res.balance === "number") {
        setWalletBalance(qc, uid, res.balance);
      }
      invalidateEngagementWallet(qc, uid ?? "");
    },
  });

  const hubRefreshing = hubQ.isFetching && !hubQ.data;

  return { uid, hub, hubRefreshing, celebration, claimM };
}
