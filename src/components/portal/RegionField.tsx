import { regions } from "@/data/regions";
import { FormSelect } from "./FormSelect";

const options = regions.map(region => ({ value: region.id, label: region.name }));

export function RegionField({ defaultValue }: { defaultValue: string | null }) {
  return <FormSelect label="Region" options={options} name="region" required
    defaultValue={defaultValue ?? ""} placeholder="Vælg region" />;
}
