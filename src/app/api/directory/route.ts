import { readFarmContent } from "@/lib/farm-content";
import { readPublicProfiles } from "@/lib/read-public-profiles";
export async function GET() {
  const [content, profiles] = await Promise.allSettled([
    readFarmContent(),
    readPublicProfiles(),
  ]);
  if (content.status === "rejected" && profiles.status === "rejected")
    return Response.json(
      { error: "Butiksdata kunne ikke hentes." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  return Response.json(
    {
      records: content.status === "fulfilled" ? content.value : {},
      profilesAvailable: profiles.status === "fulfilled",
      profiles: profiles.status === "fulfilled" ? profiles.value : {},
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
