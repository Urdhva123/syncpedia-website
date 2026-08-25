import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect } from "react";
import {
  importLocalCommunityJoins,
  setCommunityJoined,
} from "@/lib/community-membership.functions";
import {
  isCommunityJoined,
  joinCommunity,
  leaveCommunity,
  listJoinedCommunities,
  writeJoinedCache,
} from "@/lib/community-join";
import { PROFILE_SYNCED_EVENT } from "@/lib/session";
import { useDeviceKey } from "@/lib/use-device-key";

export function useJoinedCommunities() {
  const qc = useQueryClient();
  const { deviceKey, hydrated } = useDeviceKey();
  const importFn = useServerFn(importLocalCommunityJoins);
  const setFn = useServerFn(setCommunityJoined);

  const q = useQuery({
    queryKey: ["joined-communities", deviceKey],
    enabled: hydrated && !!deviceKey,
    staleTime: 30_000,
    queryFn: async () => {
      const local = listJoinedCommunities();
      const merged = await importFn({ data: { deviceKey, slugs: local } });
      if (!merged.linked) return local;
      writeJoinedCache(merged.slugs);
      return merged.slugs;
    },
  });

  useEffect(() => {
    const onSync = () => {
      void qc.invalidateQueries({ queryKey: ["joined-communities"] });
    };
    window.addEventListener(PROFILE_SYNCED_EVENT, onSync);
    return () => window.removeEventListener(PROFILE_SYNCED_EVENT, onSync);
  }, [qc]);

  const slugs = q.data ?? (hydrated ? listJoinedCommunities() : []);

  const setJoinedM = useMutation({
    mutationFn: (vars: { slug: string; joined: boolean }) =>
      setFn({ data: { deviceKey, slug: vars.slug, joined: vars.joined } }),
    onMutate: (vars) => {
      if (vars.joined) joinCommunity(vars.slug);
      else leaveCommunity(vars.slug);
      const current =
        qc.getQueryData<string[]>(["joined-communities", deviceKey]) ?? listJoinedCommunities();
      const next = vars.joined
        ? [...new Set([...current, vars.slug])]
        : current.filter((s) => s !== vars.slug);
      writeJoinedCache(next);
      qc.setQueryData(["joined-communities", deviceKey], next);
    },
    onSuccess: (res) => {
      writeJoinedCache(res.slugs);
      qc.setQueryData(["joined-communities", deviceKey], res.slugs);
    },
    onError: (_err, vars) => {
      if (vars.joined) joinCommunity(vars.slug);
      else leaveCommunity(vars.slug);
    },
  });

  return {
    slugs,
    isJoined: (slug: string) => slugs.includes(slug) || isCommunityJoined(slug),
    setJoined: (slug: string, joined: boolean) => setJoinedM.mutate({ slug, joined }),
    toggle: (slug: string) => {
      const next = !slugs.includes(slug);
      setJoinedM.mutate({ slug, joined: next });
      return next;
    },
    busy: setJoinedM.isPending,
    loading: q.isLoading,
  };
}

/** Mount once at app root so local joins are saved to the account after login. */
export function JoinedCommunitiesSync() {
  useJoinedCommunities();
  return null;
}
