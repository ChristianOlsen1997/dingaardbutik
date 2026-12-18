import { useEffect, useRef } from "react";
import { Platform } from "react-native";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

// A new detail route is a new opening. Re-renders, gallery changes and app
// resumes on the same route must not increase the count again.
export function useProfileView(farmId: string | undefined) {
  const recorded = useRef<string | null>(null);
  useEffect(() => {
    if (!farmId || !url || !key || recorded.current === farmId) return;
    recorded.current = farmId;
    // Keep this off the loading path. Never retry a potentially accepted increment.
    void fetch(url.replace(/\/$/, "") + "/rest/v1/rpc/record_app_profile_view", {
      method: "POST",
      headers: { apikey: key, "Content-Type": "application/json" },
      body: JSON.stringify({ p_farm_id: farmId, p_preview: __DEV__ || Platform.OS === "web" }),
      signal: AbortSignal.timeout(6000),
    }).then(response => {
      if (__DEV__ && !response.ok) console.warn("Profilvisning kunne ikke registreres", response.status);
    }).catch(() => {
      if (__DEV__) console.warn("Ingen forbindelse til besøgsstatistikken.");
    });
  }, [farmId]);
}
