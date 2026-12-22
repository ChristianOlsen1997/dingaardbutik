"use client";
import Image from "next/image";
import Link from "next/link";
import { PLUS_PLAN } from "@/lib/portal/plans";
import { useSaveNotice } from "./SaveNotice";
import { FarmPicker, FarmChoice, type ClaimableFarm } from "./FarmPicker";
import {
  useActionState,
  useState,
  useRef,
  useEffect,
  createContext,
  useContext,
  startTransition,
} from "react";
import { RegionField } from "./RegionField";
const PendingContext = createContext(false);
import {
  passwordLogin,
  passwordSignup,
  requestPasswordReset,
  requestClaim,
  requestNewFarm,
  uploadImage,
  type FormResult,
} from "@/app/(portal)/actions";
type Action = (state: FormResult, form: FormData) => Promise<FormResult>;
export function Submit({
  children,
  pendingText = "Gemmer…",
  ...props
}: {
  children: React.ReactNode;
  pendingText?: string;
  name?: string;
  value?: string;
  className?: string;
}) {
  const pending = useContext(PendingContext);
  return (
    <button
      {...props}
      type="submit"
      disabled={pending}
      className={"portal-button " + (props.className || "")}
    >
      {pending ? pendingText : children}
    </button>
  );
}
export function ActionForm({
  action,
  children,
  className = "",
  resetOnSuccess = false,
  successNotice,
}: {
  action: Action;
  children: React.ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  successNotice?: string;
}) {
  const notify = useSaveNotice();
  const [state, dispatch, pending] = useActionState(async (previous: FormResult, form: FormData) => {
    const result = await action(previous, form);
    // Notify after the database confirms success, even if revalidation remounts this form.
    const notice = result.notice || successNotice;
    if (result.success && !result.error && notice) notify(notice);
    return result;
  }, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.success && resetOnSuccess) ref.current?.reset();
  }, [state, resetOnSuccess]);
  return (
    <PendingContext.Provider value={pending}>
      <form
        ref={ref}
        className={className}
        aria-busy={pending}
        onSubmit={(event) => {
          event.preventDefault();
          if (pending) return;
          const data = new FormData(
            event.currentTarget,
            (event.nativeEvent as SubmitEvent).submitter,
          );
          startTransition(() => dispatch(data));
        }}
      >
        <fieldset disabled={pending}>{children}</fieldset>
        {state.error && (
          <p className="portal-message error" role="alert">
            {state.error}
          </p>
        )}
        {state.success && !successNotice && (
          <p className="portal-message success" role="status">
            {state.success}
          </p>
        )}
      </form>
    </PendingContext.Provider>
  );
}
export function LoginForm({ configured, initialMode = "login", farms = [], linkError }: {
  configured: boolean;
  initialMode?: "login" | "signup" | "reset";
  linkError?: string;
  farms?: ClaimableFarm[];
}) {
  const [mode,setMode]=useState<"login" | "signup" | "reset">(initialMode);
  const [showLinkError, setShowLinkError] = useState(Boolean(linkError));
  const [farmType, setFarmType] = useState<"new" | "existing">("new");
  if(!configured) return <p>Login åbner snart.</p>;
  return <>
    {showLinkError && <p role="alert" className="portal-message error">{linkError === "browser"
      ? "Dette link til nulstilling af kodeord virker ikke i denne browser. Få et nyt link nedenfor."
      : "Linket kunne ikke bekræftes. Åbn din nyeste mail, eller få et nyt link."}</p>}
    <ActionForm key={mode} action={mode==="login"?passwordLogin:mode==="signup"?passwordSignup:requestPasswordReset}>
      {mode==="signup" && <>
        <FarmChoice value={farmType} onChange={setFarmType} />
        {farmType === "existing" ? <FarmPicker farms={farms} onCreateNew={() => setFarmType("new")} /> : <label>Gårdbutikkens navn<input name="farmName" minLength={2} maxLength={160} required autoComplete="organization" placeholder="Navnet på din gårdbutik" /></label>}
      </>}
      {mode==="reset" && <p>Få et link til at vælge et nyt kodeord.</p>}
      <label>E-mail<input name="email" type="email" autoComplete="email" required maxLength={254} placeholder="dig@din-gaard.dk" /></label>
      {mode!=="reset" && <label>Kodeord<input name="password" type="password" autoComplete={mode==="signup"?"new-password":"current-password"} minLength={mode==="signup"?10:1} maxLength={128} required /></label>}
      {mode==="signup" && <><label>Gentag kodeord<input name="confirmPassword" type="password" autoComplete="new-password" minLength={10} maxLength={128} required /></label><p className="portal-help">Mindst 10 tegn. Efter bekræftelse af din e-mail kan du udfylde og sende din ansøgning.</p></>}
      <div className="portal-honeypot" aria-hidden="true"><label>Hjemmeside<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <Submit pendingText={mode==="login"?"Logger ind…":"Sender…"}>{mode==="login"?"Log ind":mode==="signup"?"Opret konto og fortsæt":"Send link til nyt kodeord"}</Submit>
    </ActionForm>
    {mode!=="signup" && <button className="portal-text-button portal-reset" type="button" onClick={()=>{
      if (showLinkError) {
        setShowLinkError(false);
        const url = new URL(window.location.href);
        url.searchParams.delete("error");
        window.history.replaceState(null, "", url);
      }
      setMode(mode==="reset"?"login":"reset");
    }}>{mode==="reset"?"Tilbage til login":"Glemt kodeord?"}</button>}
  </>;
}
export function ClaimForm({ farms, defaultFarm = "", defaultType = "existing", defaultName = "" }: { farms: ClaimableFarm[]; defaultFarm?: string; defaultType?: "new" | "existing"; defaultName?: string }) {
  const [farmType, setFarmType] = useState(defaultType);
  async function submitApplication(state: FormResult, form: FormData) {
    return form.get("farmType") === "new" ? requestNewFarm(state, form) : requestClaim(state, form);
  }
  return (
    <ActionForm key={farmType} action={submitApplication} className="portal-form">
      <FarmChoice value={farmType} onChange={setFarmType} />
      {farmType === "existing" ? <FarmPicker farms={farms} defaultValue={defaultFarm} onCreateNew={() => setFarmType("new")} /> : <div className="portal-new-farm-fields">
        <label>Gårdbutikkens navn<input name="farmName" defaultValue={defaultName} required minLength={2} maxLength={160} autoComplete="organization" /></label>
        <label>Vej og husnummer<input name="address" required minLength={3} maxLength={200} autoComplete="street-address" /></label>
        <div className="portal-address-row">
          <label>Postnummer<input name="postal" required inputMode="numeric" pattern="[0-9]{4}" maxLength={4} autoComplete="postal-code" /></label>
          <label>By<input name="city" required minLength={2} maxLength={100} autoComplete="address-level2" /></label>
        </div>
        <RegionField defaultValue={null} />
        <label>Kort beskrivelse<textarea name="intro" rows={3} required minLength={20} maxLength={600} placeholder="Fortæl om gårdbutikken, og hvad kunderne kan købe hos jer." /></label>
        <label>Hjemmeside (valgfri)<input name="farmWebsite" type="url" maxLength={500} placeholder="https://" /></label>
        <p className="portal-help">Efter godkendelse vises gårdbutikken på hjemmesiden og i appen. Du kan derefter tilføje billeder, produkter og flere oplysninger.</p>
      </div>}
      <div className="portal-field-pair">
        <label>
          Dit navn
          <input
            name="name"
            autoComplete="name"
            minLength={2}
            maxLength={120}
            required
          />
        </label>
        <label>
          {farmType === "new" ? "Gårdbutikkens telefon" : "Telefon"}
          <input
            name="phone"
            type="tel"
            autoComplete="tel"
            minLength={6}
            maxLength={40}
            required
          />
        </label>
      </div>
      <label>
        Din tilknytning til gården
        <textarea
          name="evidence"
          rows={4}
          minLength={20}
          maxLength={3000}
          required
          placeholder="Fortæl om din rolle, og hvordan vi kan bekræfte den. Skriv fx CVR-nummer og link til gårdens hjemmeside. Send ikke CPR-nummer eller ID-dokumenter."
        />
      </label>
      <label className="portal-check">
        <input type="checkbox" name="confirm" required />
        Jeg ejer gården eller har tilladelse til at administrere dens profil.
      </label>
      <Submit pendingText="Sender ansøgning…">{farmType === "new" ? "Send ny gårdbutik til godkendelse" : "Ansøg om adgang"}</Submit>
    </ActionForm>
  );
}
export async function compressPhoto(form: FormData): Promise<FormResult | null> {
  const file = form.get("photo");
  if (!(file instanceof File) || !file.size)
    return { error: "Vælg et billede." };
  if (file.size > 20 * 1024 * 1024)
    return { error: "Vælg et billede under 20 MB." };
  let bitmap: ImageBitmap | undefined;
  try {
    bitmap = await createImageBitmap(file);
    const ratio = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
    canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
    canvas
      .getContext("2d")!
      .drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", 0.84),
    );
    if (!blob) throw new Error();
    form.set("photo", blob, "photo.webp");
  } catch {
    return {
      error:
        "Billedet kunne ikke læses. Eksportér det som JPG, PNG eller WebP og prøv igen.",
    };
  } finally {
    bitmap?.close();
  }
  return null;
}
async function compressAndUpload(state: FormResult, form: FormData) {
  const error=await compressPhoto(form);
  return error || uploadImage(state, form);
}
export function UploadForm({ farm, count, limit }: { farm: string; count: number; limit: number }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [selection, setSelection] = useState<{url: string; name: string} | null>(null);
  const [fileError, setFileError] = useState("");
  useEffect(() => {
    if (!selection) return;
    return () => URL.revokeObjectURL(selection.url);
  }, [selection]);
  function clearSelection() {
    if (inputRef.current) inputRef.current.value = "";
    setSelection(null);
    setFileError("");
  }
  async function upload(state: FormResult, form: FormData) {
    try {
      const response = await compressAndUpload(state, form);
      if (response.success) clearSelection();
      return response;
    } catch {
      return {error: "Billedet kunne ikke uploades. Prøv igen."};
    }
  }
  if (count >= limit) return limit < PLUS_PLAN.imageLimit ? <div className="portal-photo-upgrade">
    <p>Opgrader til Plus for at tilføje flere billeder – op til {PLUS_PLAN.imageLimit} i alt.</p>
    <Link href={`/min-gaard/${encodeURIComponent(farm)}/opgrader`} className="portal-link-button">Se Plus <span aria-hidden="true">↗</span></Link>
  </div> : <p className="portal-help portal-upload-hint">Alle {limit} billedpladser er i brug. Klik på et billede for at udskifte det.</p>;
  return (
    <ActionForm action={upload} className="portal-photo-upload" resetOnSuccess successNotice="Billedet er tilføjet.">
      <input type="hidden" name="farm" value={farm} />
      <input ref={inputRef} hidden name="photo" type="file" accept="image/jpeg,image/png,image/webp" onChange={event => {
        const file = event.currentTarget.files?.[0];
        if (!file) return;
        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 20 * 1024 * 1024) {
          clearSelection();
          setFileError("Vælg et JPG-, PNG- eller WebP-billede på højst 20 MB.");
          return;
        }
        setFileError("");
        setSelection({url: URL.createObjectURL(file), name: file.name});
      }} />
      <div className="portal-image-choice">
        {selection && <Image src={selection.url} alt="Det valgte billede" width={88} height={60} unoptimized />}
        <div>
          <button type="button" className="portal-button secondary portal-image-picker" onClick={() => inputRef.current?.click()}>
            <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true"><rect x="2.5" y="2.5" width="15" height="15" rx="3" stroke="currentColor" strokeWidth="1.4"/><circle cx="7" cy="7" r="1.5" fill="currentColor"/><path d="m3 14 4-4 3 3 3-4 4 5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/></svg>
            {selection ? "Vælg et andet billede" : "Vælg billede"}
          </button>
          {selection && <span className="portal-image-filename" title={selection.name}>{selection.name}</span>}
        </div>
      </div>
      {fileError && <p className="portal-message error" role="alert">{fileError}</p>}
      {selection && <div className="portal-upload-details">
        <label>Billedtekst<input name="alt" minLength={2} maxLength={200} required placeholder="Fx gårdbutikken set fra indgangen" /></label>
        <p className="portal-help">Upload kun billeder, du må offentliggøre. Vi tilpasser størrelsen og fjerner billedets metadata.</p>
        <div className="portal-photo-actions">
          <Submit pendingText="Uploader…">Tilføj billede</Submit>
          <button type="button" className="portal-button secondary" onClick={clearSelection}>Annuller</button>
        </div>
      </div>}
      {!selection && <p className="portal-help portal-upload-hint">JPG, PNG eller WebP · højst 20 MB</p>}
    </ActionForm>
  );
}
