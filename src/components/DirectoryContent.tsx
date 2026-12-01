'use client';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { parseFarmContent, type ContentFarm, type FarmContent } from '../../shared/content-types';

const Context = createContext<Record<string, FarmContent>>({});
export function DirectoryContentProvider({children}: {children:ReactNode}) {
  const [records,setRecords] = useState<Record<string,FarmContent>>({});
  useEffect(()=>{
    const controller = new AbortController();
    async function refresh() {
      try {
        const response = await fetch('/api/farm-content',{cache:'no-store',signal:controller.signal});
        if (!response.ok) throw new Error('Indhold er endnu ikke tilgængeligt.');
        const body: unknown = await response.json();
        if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('Ugyldigt butiksindhold.');
        const rows=Object.values(body).map(parseFarmContent);
        if (!controller.signal.aborted) setRecords(Object.fromEntries(rows.map(row=>[row.farm_id,row])));
      } catch { /* Keep the bundled snapshot on a temporary outage or before the migration. */ }
    }
    void refresh();
    const interval=window.setInterval(()=>{if(document.visibilityState==='visible')void refresh();},300000);
    window.addEventListener('focus',refresh);
    return ()=>{controller.abort();window.clearInterval(interval);window.removeEventListener('focus',refresh);};
  },[]);
  return <Context.Provider value={records}>{children}</Context.Provider>;
}
export function useDirectoryContent() {
  const records=useContext(Context);
  return {records,enrich:<T extends ContentFarm>(farm:T):T=>records[farm.id]?{...farm,editorial:records[farm.id]}:farm};
}
