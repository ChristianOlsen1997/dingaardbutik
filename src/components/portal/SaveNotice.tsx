"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

const Context = createContext<((message: string) => void) | null>(null);

/** Lives in the portal layout so a refreshed editor cannot erase its save receipt. */
export function SaveNoticeProvider({ children }: { children: ReactNode }) {
  const [notice, setNotice] = useState<{ id: number; message: string } | null>(null);
  const sequence = useRef(0);
  const notify = useCallback((message: string) => {
    setNotice({ id: ++sequence.current, message });
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  return <Context.Provider value={notify}>
    {children}
    <div className="portal-save-notice-region" role="status" aria-live="polite" aria-atomic="true">
      {notice && <div className="portal-save-notice" key={notice.id}>
        <span className="portal-save-notice-check" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 20 20" fill="none"><path d="m4.5 10 3.5 3.5 7.5-7.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
        <span>{notice.message}</span>
        <button type="button" aria-label="Luk besked" onClick={() => setNotice(null)}><svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m4 4 8 8m0-8-8 8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg></button>
      </div>}
    </div>
  </Context.Provider>;
}

export function useSaveNotice() {
  const notify = useContext(Context);
  if (!notify) throw new Error("SaveNoticeProvider mangler i ejerpanelet.");
  return notify;
}
