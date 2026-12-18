import { PLUS_PLAN } from "./plans";

export const amount = PLUS_PLAN.monthlyPriceDkk * 100;
export type Provider = "card" | "mobilepay";
export type State = "starting"|"pending"|"active"|"late"|"stopping"|"ended";
export type RecordRow = {
  id:string; farm:string; provider:Provider; environment:"test"|"live";
  created_at:Date; state:State; remote:string|null; checkout:string|null; paid_until:Date|null;
};
export type Snapshot = {state:State; until:Date|null};
export type Charge = {id:string; amount:number; currency:string; due:string; status:string;
  summary?:{captured:number;refunded:number}};

export function day(date:Date) {
  return new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Copenhagen"}).format(date);
}

// Preserve the original billing day across February and short months.
export function nextMonth(last:string, anchor:number) {
  const [year,month] = last.split("-").map(Number);
  const end = new Date(Date.UTC(year,month+1,0)).getUTCDate();
  return new Date(Date.UTC(year,month,Math.min(end,anchor))).toISOString().slice(0,10);
}

export function mobilePeriod(charges:Charge[]) {
  const paid = charges.filter(c=>c.status==="CHARGED" && c.currency==="DKK" &&
    c.amount===amount && c.summary?.captured===amount && c.summary.refunded===0)
    .map(c=>day(new Date(c.due))).sort();
  if (!paid.length) return null;
  const due=nextMonth(paid[paid.length-1], Number(paid[0].slice(-2)));
  return {due,until:new Date(due+"T23:59:59Z")};
}

export function stopped(until:Date|null):Snapshot {
  return {state:until && until>new Date() ? "stopping":"ended",until};
}
