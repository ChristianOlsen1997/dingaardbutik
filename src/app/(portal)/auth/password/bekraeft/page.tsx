"use client";

import Link from "next/link";
import type { FormResult } from "../../../actions";
import { ActionForm, Submit } from "@/components/portal/Forms";
import { confirmRecovery } from "../../../actions";

export default function ConfirmRecovery() {
  async function submit(state: FormResult, form: FormData) {
    const hash = new URLSearchParams(window.location.hash.slice(1)).get("recovery");
    form.set("token_hash", hash ?? "");
    return confirmRecovery(state, form);
  }

  return <section className="portal-auth-page">
    <div className="portal-card portal-auth-card">
      <h1>Nulstil dit kodeord</h1>
      <ActionForm action={submit}>
        <p>Fortsæt, hvis du har bedt om at nulstille dit kodeord.</p>
        <Submit pendingText="Bekræfter…">Fortsæt til nyt kodeord</Submit>
      </ActionForm>
      <Link href="/login">Tilbage til login</Link>
    </div>
  </section>;
}
