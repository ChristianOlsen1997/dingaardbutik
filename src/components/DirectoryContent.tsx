"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useMemo,
  type ReactNode,
} from "react";
import {
  parseFarmContent,
  type ContentFarm,
  type FarmContent,
} from "../../shared/content-types";
import { locations as fallbackLocations } from "@/data/locations";
import { applyPublicProfile, mergePublicLocations, type PublicProfile } from "@/lib/public-profiles";
type Directory = {
  productStatus: "loading" | "ready" | "error";
  records: Record<string, FarmContent>;
  profiles: Record<string, PublicProfile>;
};
const Context = createContext<Directory>({ records: {}, profiles: {}, productStatus: "loading" });
export function DirectoryContentProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [data, setData] = useState<Directory>({ records: {}, profiles: {}, productStatus: "loading" });
  useEffect(() => {
    const controller = new AbortController();
    let pending = false;
    async function refresh() {
      if (pending) return;
      pending = true;
      try {
        const response = await fetch("/api/directory", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok)
          throw new Error("Butiksindhold er ikke tilgængeligt.");
        const body = await response.json();
        const rows = Object.values(body.records).map(parseFarmContent);
        if (!controller.signal.aborted)
          setData({
            records: Object.fromEntries(rows.map((row) => [row.farm_id, row])),
            profiles: body.profiles,
            productStatus: body.profilesAvailable === false ? "error" : "ready",
          });
      } catch {
        if (!controller.signal.aborted) setData(previous => ({ ...previous, productStatus: "error" }));
      } finally {
        pending = false;
      }
    }
    void refresh();
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, 300000);
    window.addEventListener("focus", refresh);
    return () => {
      controller.abort();
      window.clearInterval(interval);
      window.removeEventListener("focus", refresh);
    };
  }, []);
  return <Context.Provider value={data}>{children}</Context.Provider>;
}
export function useDirectoryContent() {
  const { records, profiles, productStatus } = useContext(Context);
  const locations = useMemo(() => mergePublicLocations(fallbackLocations, profiles), [profiles]);
  const enrich = useCallback(<T extends ContentFarm>(farm: T): T =>
    applyPublicProfile(records[farm.id] ? { ...farm, editorial: records[farm.id] } : farm, profiles[farm.id]), [records, profiles]);
  return { locations, records, profiles, enrich, productStatus };
}
