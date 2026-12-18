export type RegionId =
  | "nordjylland"
  | "midtjylland"
  | "syddanmark"
  | "sjaelland"
  | "hovedstaden"
  | "bornholm";

export type Region = {
  id: RegionId;
  name: string;
  introduction: string;
};
