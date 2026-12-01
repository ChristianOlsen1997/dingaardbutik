import { readFarmContent } from '@/lib/farm-content';

export async function GET() {
  try {
    return Response.json(await readFarmContent(), {headers:{'Cache-Control':'no-store'}});
  } catch {
    return Response.json({error:'Butiksindhold kunne ikke opdateres.'},{status:503,headers:{'Cache-Control':'no-store'}});
  }
}
