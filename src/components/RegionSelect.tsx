"use client";

import { regions } from "@/data/regions";
import type { RegionId } from "@/types/regions";
import { Dropdown } from "./Dropdown";

const options = [{ value: "all", label: "Hele Danmark" }, ...regions.map(region => ({ value: region.id, label: region.name }))];

export function RegionSelect({ value, onChange }: { value?: RegionId | null; onChange: (region: RegionId | null) => void }) {
  return <Dropdown id="directory-region" label="Region" options={options} value={value === null ? "all" : value} placeholder="Vælg region"
    onChange={next => {
      onChange(regions.find(region => region.id === next)?.id ?? null);
      requestAnimationFrame(() => document.getElementById("directory-region")?.focus({ preventScroll: true }));
    }} />;
}
