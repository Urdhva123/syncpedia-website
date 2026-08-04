import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getProfileByDevice, resumeProfileSession } from "@/lib/profiles.functions";
import { useResolvedUniqueId } from "@/lib/identity";
import { DEVICE_KEY, readCachedProfile, readVerifiedGmail } from "@/lib/session";
import { isValidUniqueId } from "@/lib/profile-ids";
import { useHydrated } from "@/lib/use-hydrated";

export type ProfileHints = {
  uniqueId?: string;
  gmail?: string;
};

export function readCachedProfileHints(): ProfileHints {
  const cached = readCachedProfile();
  const gmail = cached?.gmail?.trim() || readVerifiedGmail() || undefined;
  if (!cached && !gmail) return {};
  const uniqueId = cached?.unique_id?.trim().toUpperCase();
  return {
    uniqueId: uniqueId && isValidUniqueId(uniqueId) ? uniqueId : undefined,
    gmail: gmail || undefined,
  };
}

/** Loads server profile and auto re-links this device to an existing account. */
export function useServerProfile() {
  const hydrated = useHydrated();
  const uidFromContext = useResolvedUniqueId();
  // Never read localStorage during SSR / first paint — causes React #418.
  const hints = hydrated ? readCachedProfileHints() : {};
  const uid = uidFromContext ?? hints.uniqueId ?? null;
  const deviceKey = hydrated ? (localStorage.getItem(DEVICE_KEY) ?? "") : "";
  const fetchProfile = useServerFn(getProfileByDevice);
  const resumeProfile = useServerFn(resumeProfileSession);

  return useQuery({
    queryKey: ["server-profile", deviceKey, uid ?? "", hints.gmail ?? ""],
    queryFn: async () => {
      const h = readCachedProfileHints();
      const uniqueId = uid ?? h.uniqueId;
      const gmail = h.gmail ?? readVerifiedGmail() ?? undefined;
      const profile = await fetchProfile({
        data: { deviceKey, uniqueId, gmail },
      });
      if (profile) return profile;

      if (uniqueId && isValidUniqueId(uniqueId)) {
        const resumed = await resumeProfile({ data: { deviceKey, uniqueId, gmail } });
        if (resumed) return resumed;
      }

      if (gmail) {
        return resumeProfile({ data: { deviceKey, gmail } });
      }

      return null;
    },
    enabled: hydrated && !!deviceKey,
    staleTime: 30_000,
    retry: 1,
  });
}

/** Call before enroll/RSVP when the device may have drifted from the saved profile. */
export async function ensureDeviceProfileLinked(
  deviceKey: string,
  uniqueId: string | null | undefined,
  fetchProfile: (input: {
    data: { deviceKey: string; uniqueId?: string; gmail?: string };
  }) => Promise<unknown>,
  resumeProfile: (input: { data: { deviceKey: string; uniqueId: string } }) => Promise<unknown>,
) {
  const h = readCachedProfileHints();
  const uid = (uniqueId ?? h.uniqueId)?.trim().toUpperCase();
  const gmail = h.gmail ?? readVerifiedGmail() ?? undefined;
  const existing = await fetchProfile({
    data: { deviceKey, uniqueId: uid, gmail },
  });
  if (existing) return existing;
  if (uid && isValidUniqueId(uid)) {
    const resumed = await resumeProfile({ data: { deviceKey, uniqueId: uid, gmail } });
    if (resumed) return resumed;
  }
  if (gmail) {
    return resumeProfile({ data: { deviceKey, gmail } });
  }
  return null;
}
