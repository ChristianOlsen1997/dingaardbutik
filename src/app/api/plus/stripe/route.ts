import { handleStripe } from "@/lib/portal/stripe-events";
import { refreshCard } from "@/lib/portal/billing";

export const runtime="nodejs";
export const maxDuration=60;
export async function POST(request:Request){
  return handleStripe(request,refreshCard);
}
