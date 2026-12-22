import "server-only";
import { z } from "zod";
import type { portalClient } from "./auth";

type Client = Awaited<ReturnType<typeof portalClient>>;
type Application = "farm_submissions" | "farm_claims";

export function approvalMailEnabled() {
  return process.env.VERCEL_ENV === "production" && process.env.PLUS_MODE !== "test" &&
    process.env.SUPABASE_URL === "https://twwybampjkjbqvdmyhgf.supabase.co" &&
    Boolean(process.env.RESEND_API_KEY?.trim());
}

function message(to: string, name: string, isNew: boolean) {
  const login = "https://www.dingaardbutik.dk/login";
  const title = isNew ? "Din gårdbutik er godkendt" : "Din adgang er godkendt";
  const intro = isNew
    ? "Din profil er nu på kortet. Log ind for at tilføje billeder, åbningstider og produkter."
    : "Du kan nu administrere profilen. Log ind for at opdatere billeder, åbningstider og produkter.";
  const safeName = name.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  const help = "Har du spørgsmål? Svar på denne mail, så hjælper vi dig.";
  return {
    from: "Din Gårdbutik <noreply@mail.dingaardbutik.dk>",
    reply_to: "info@dingaardbutik.dk",
    to: [to],
    subject: title + " | Din Gårdbutik",
    text: [title, name, intro, "Log ind på Min Gårdbutik\n" + login, help, "Venlig hilsen\nChristian Olsen"].join("\n\n"),
    html: `<div lang="da" style="background:#f3f0e7;color:#173c29;padding:28px 16px;font:16px/1.6 Arial,sans-serif">
      <div style="max-width:520px;margin:auto;background:#faf9f3;border-radius:16px;padding:28px">
        <strong style="letter-spacing:2px;font-size:12px">DIN GÅRDBUTIK</strong>
        <h1 style="font:32px/1.15 Georgia,serif">${title}</h1>
        <strong>${safeName}</strong><p>${intro}</p>
        <p style="margin:28px 0"><a href="${login}" style="display:inline-block;background:#173c29;color:white;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:bold">Log ind på Min Gårdbutik</a></p>
        <p>${help}</p><p>Venlig hilsen<br>Christian Olsen</p>
      </div></div>`,
  };
}

// Read the recipient from the approved application, never from form input.
export async function notifyApproval(client: Client, table: Application, id: string) {
  if (!approvalMailEnabled()) return "Automatisk mail er slået fra.";
  try {
    const { data, error } = await client.from(table).select("contact_email,farms(name)")
      .eq("id", id).eq("status", "approved").single();
    const result = z.object({ contact_email: z.email(), farms: z.object({ name: z.string().min(1) }) }).safeParse(data);
    if (error || !result.success) return "Mailen blev ikke sendt. Kontrollér ansøgningen.";
    const body = JSON.stringify(message(result.data.contact_email, result.data.farms.name, table === "farm_submissions"));
    for (let attempt = 0; attempt < 2; attempt++) {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + process.env.RESEND_API_KEY!.trim(),
          "Content-Type": "application/json",
          "Idempotency-Key": "approval/" + table + "/" + id,
        },
        body, signal: AbortSignal.timeout(3500),
      }).catch(() => null);
      if (response?.ok) return "Resend har modtaget mailen.";
      if (response && response.status < 500 && response.status !== 429) break;
      if (!attempt) await new Promise(resolve => setTimeout(resolve, 600));
    }
  } catch {
    // A mail outage must never undo a successful approval.
  }
  console.error("Approval mail not confirmed", table, id);
  return "Afsendelsen kunne ikke bekræftes. Kontrollér Resend.";
}
