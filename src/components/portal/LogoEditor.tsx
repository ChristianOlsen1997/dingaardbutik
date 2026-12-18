"use client";
import Image from "next/image";
import {useEffect,useId,useRef,useState} from "react";
import {ActionForm,Submit,compressPhoto} from "./Forms";
import {uploadLogo} from "@/app/(portal)/logo-actions";
import type {FormResult} from "@/app/(portal)/actions";
import type {FarmLogo} from "@/lib/farm-logo";
export function LogoEditor({farm,name,path,current}:{farm:string;name:string;path:string|null;current?:FarmLogo}) {
  const inputRef=useRef<HTMLInputElement>(null);
  const infoId=useId();
  const [infoOpen,setInfoOpen]=useState(false);
  const [preview,setPreview]=useState<string|null>(null);
  const [error,setError]=useState("");
  useEffect(()=>{if(preview) return ()=>URL.revokeObjectURL(preview);},[preview]);
  function clear() {if(inputRef.current) inputRef.current.value="";setPreview(null);setError("");}
  async function save(state:FormResult,form:FormData):Promise<FormResult> {
    try {
      const invalid=await compressPhoto(form);
      if(invalid) return invalid;
      const result=await uploadLogo(state,form);
      if(result.success) clear();
      return result;
    } catch {return {error:"Logoet kunne ikke gemmes. Prøv igen."};}
  }
  const src=preview || current?.src;
  return <section className="portal-card portal-logo-panel">
    <div className="portal-logo-heading">
      <h2>Logo</h2>
      <span className="portal-logo-info" onMouseEnter={()=>setInfoOpen(true)} onMouseLeave={()=>setInfoOpen(false)}>
        <button type="button" className="portal-info-button" aria-label="Om logoet" aria-describedby={infoId} onFocus={()=>setInfoOpen(true)} onBlur={()=>setInfoOpen(false)} onClick={()=>setInfoOpen(true)} onKeyDown={event=>{if(event.key==="Escape") {setInfoOpen(false);event.stopPropagation();}}}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><circle cx="12" cy="7.5" r=".75" fill="currentColor" stroke="none"/></svg>
        </button>
        <span id={infoId} role="tooltip" className="portal-info-tooltip" hidden={!infoOpen}>Vises ved siden af gårdbutikkens navn i hjemmesidens liste.</span>
      </span>
    </div>
    <ActionForm action={save} successNotice="Logoet er gemt." resetOnSuccess>
      <input type="hidden" name="farm" value={farm}/><input type="hidden" name="expected" value={path || ""}/>
      <input ref={inputRef} name="photo" hidden type="file" accept="image/jpeg,image/png,image/webp" onChange={event=>{
        const file=event.currentTarget.files?.[0];if(!file) return;
        if(!["image/jpeg","image/png","image/webp"].includes(file.type) || file.size>20*1024*1024) {clear();setError("Vælg et JPG-, PNG- eller WebP-billede på højst 20 MB.");return;}
        setError("");setPreview(URL.createObjectURL(file));
      }}/>
      <div className="portal-logo-body">
        <button type="button" className="portal-logo-stage" onClick={()=>inputRef.current?.click()} aria-label={src ? "Vælg et andet logo" : "Vælg logo"}>
          <span className="portal-logo-preview" data-dark={!preview && current?.dark}>
            {src ? <Image src={src} alt={name+" logo"} width={128} height={128} unoptimized/> : <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="9" cy="9" r="2"/><path d="m3 17 6-5 4 3 4-6 4 8"/></svg>}
          </span>
        </button>
        <div className="portal-logo-controls">
          {preview ? <><Submit pendingText="Gemmer logo…">Gem logo</Submit><button type="button" className="portal-button secondary" onClick={clear}>Annuller</button></> : <button type="button" className="portal-button secondary portal-logo-upload" onClick={()=>inputRef.current?.click()}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M12 16V3m-5 5 5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/></svg>
            {src ? "Vælg andet logo" : "Upload logo"}
          </button>}
        </div>
      </div>
      {error && <p role="alert" className="portal-message error">{error}</p>}
    </ActionForm>
  </section>;
}
