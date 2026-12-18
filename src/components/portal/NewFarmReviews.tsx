import { ActionForm, Submit } from "./Forms";
import { reviewNewFarm } from "@/app/(portal)/actions";

type Submission = {
  id: string; name: string; address: string; postal_code: string; city: string;
  intro: string; website_url: string | null; contact_name: string; contact_email: string;
  phone: string; evidence: string;
};
export function NewFarmReviews({ submissions }: { submissions: Submission[] }) {
  return submissions.map(c => <article className="portal-card" key={c.id}>
    <span className="portal-tag pending">Ny gårdbutik · afventer</span>
    <h2>{c.name}</h2>
    <p>{c.address} · {c.postal_code} {c.city}</p>
    <p>{c.intro}</p>
    <dl className="portal-contact">
      <dt>Ansøger</dt><dd>{c.contact_name}</dd>
      <dt>E-mail</dt><dd><a href={"mailto:"+c.contact_email}>{c.contact_email}</a></dd>
      <dt>Oplyst telefon</dt><dd>{c.phone}</dd>
      {c.website_url && <><dt>Oplyst hjemmeside</dt><dd><a href={c.website_url} target="_blank" rel="noreferrer">{c.website_url}</a></dd></>}
    </dl>
    <blockquote className="portal-evidence">{c.evidence}</blockquote>
    <ActionForm action={reviewNewFarm}>
      <input type="hidden" name="submission" value={c.id} />
      <label>Besked til ansøger<textarea name="note" rows={2} maxLength={2000} /></label>
      <label className="portal-check"><input name="confirmed" type="checkbox" required />Jeg har kontrolleret gårdbutikken, ejerskabet og min beslutning.</label>
      <p className="portal-help">Godkendelse opretter en offentlig profil på hjemmesiden og i appen og giver ansøgeren ejeradgang.</p>
      <div className="portal-buttons">
        <Submit name="decision" value="approve" pendingText="Behandler…">Godkend og opret</Submit>
        <Submit name="decision" value="reject" className="secondary" pendingText="Behandler…">Afvis</Submit>
      </div>
    </ActionForm>
  </article>);
}
