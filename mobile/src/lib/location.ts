import { useState } from "react";
import * as Location from "expo-location";
import type { Point } from "../../../shared/discovery";
export function usePosition() {
  const [position, setPosition] = useState<Point>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function locate() {
    setBusy(true); setMessage("");
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted") {
        setMessage("Du kan stadig søge efter by eller postnummer uden at dele din placering."); return;
      }
      const result = await Promise.race([
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), 12000)),
      ]);
      setPosition({ latitude: result.coords.latitude, longitude: result.coords.longitude });
    } catch {
      setMessage("Vi kunne ikke finde din placering. Prøv igen, eller søg efter by eller postnummer.");
    } finally { setBusy(false); }
  }
  return { position, busy, message, locate, clear: () => setPosition(undefined) };
}
