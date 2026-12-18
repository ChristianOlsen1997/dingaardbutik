"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ActionForm, Submit } from "@/components/portal/Forms";
import { confirmRecovery, type FormResult } from "../../../actions";

export default function ConfirmRecovery() {
  const tokens = useRef<URLSearchParams | null>(null);
  const [ready, setReady] = useState<boolean | null>(null);
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (tokens.current) return;
    const params = new URLSearchParams(window.location.hash.slice(1));
    tokens.current = params;
    window.history.replaceState(window.history.state, "", window.location.pathname);
    setReady(Boolean(params.get("recovery") || (params.get("type")==="recovery" &&
      params.get("access_token") && params.get("refresh_token"))));
  }, []);

  async function submit(state: FormResult, form: FormData) {
    const params = tokens.current;
    for (const key of ["recovery","access_token","refresh_token"]) {
      form.set(key, params?.get(key) ?? "");
    }
    const result = await confirmRecovery(state, form);
    if (result.success) {
      tokens.current = null;
      setDone(true);
    }
    return result;
  }

  return <section className="portal-auth-page">
    <div className="portal-card portal-auth-card">
      <h1>{done ? "Dit kodeord er ændret" : "Vælg nyt kodeord"}</h1>
      {done ? <Link className="portal-button" href="/login">Log ind med dit nye kodeord</Link> :
        ready === null ? <p>Åbner linket…</p> : <>
          {ready ? <ActionForm action={submit}>
            <label>Nyt kodeord<input name="password" type="password" autoComplete="new-password" minLength={10} maxLength={128} required /></label>
            <label>Gentag kodeord<input name="confirmPassword" type="password" autoComplete="new-password" minLength={10} maxLength={128} required /></label>
            <Submit pendingText="Gemmer…">Gem nyt kodeord</Submit>
          </ActionForm> : <p role="alert">Linket er udløbet eller ufuldstændigt. Få et nyt link nedenfor.</p>}
          <Link href="/login?mode=reset">Få et nyt link</Link>
        </>}
    </div>
  </section>;
}
