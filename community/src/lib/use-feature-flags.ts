import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { DEFAULT_FLAGS, getFeatureFlags, type FeatureFlags } from "@/lib/feature-flags.functions";
import { useHydrated } from "@/lib/use-hydrated";

export function useFeatureFlags(): FeatureFlags {
  const hydrated = useHydrated();
  const fn = useServerFn(getFeatureFlags);
  const q = useQuery({
    queryKey: ["feature-flags"],
    queryFn: () => fn(),
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: false,
    // Never fetch during SSR — DB flags vs DEFAULT_FLAGS caused React #418.
    enabled: hydrated,
  });
  if (!hydrated) return DEFAULT_FLAGS;
  return q.data ?? DEFAULT_FLAGS;
}

export function useEarningsEnabled() {
  return useFeatureFlags().earnings;
}

export function useWithdrawEnabled() {
  return useFeatureFlags().withdraw;
}

export function useOtpWhatsappEnabled() {
  return useFeatureFlags().otpWhatsapp;
}
