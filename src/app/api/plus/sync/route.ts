import { syncBatch, options } from "@/lib/portal/billing";

export const maxDuration=60;
export async function GET(request:Request){
  if(!process.env.CRON_SECRET || request.headers.get("authorization")!=="Bearer "+process.env.CRON_SECRET)
    return new Response(null,{status:401});
  const config=options();
  if(!config.card && !config.mobilepay) return new Response(null,{status:503});
  const result=await syncBatch();
  return Response.json(result,{status:result.failed?503:200,headers:{"Cache-Control":"no-store"}});
}
