"use client";
import Image from "next/image";
import { useSaveNotice } from "./SaveNotice";
import {useEffect, useId, useRef, useState, useTransition} from "react";
import {DndContext, closestCenter, PointerSensor, KeyboardSensor, useSensor, useSensors, type DragEndEvent} from "@dnd-kit/core";
import {SortableContext, useSortable, arrayMove, sortableKeyboardCoordinates, verticalListSortingStrategy} from "@dnd-kit/sortable";
import {CSS} from "@dnd-kit/utilities";
import {ActionForm, Submit, UploadForm, compressPhoto} from "./Forms";
import {reorderImages, saveImageCaption, replaceImage, removeImage, type FormResult} from "@/app/(portal)/actions";
export type OwnerPhoto={id:string;url:string;alt_text:string;caption:string|null};
function PhotoRow({photo,index,editing,onEdit,onRemove,disabled}:{photo:OwnerPhoto;index:number;editing:boolean;onEdit:()=>void;onRemove:()=>void;disabled:boolean}) {
  const {attributes,listeners,setNodeRef,setActivatorNodeRef,transform,transition,isDragging}=useSortable({id:photo.id,disabled,transition:{duration:160,easing:"cubic-bezier(0.22, 1, 0.36, 1)"}});
  return <li ref={setNodeRef} className={"portal-photo-row"+(isDragging?" dragging":"")+(editing?" selected":"")} style={{transform:CSS.Transform.toString(transform),transition}}>
    <button ref={setActivatorNodeRef} className="portal-drag-handle" type="button" {...attributes} {...listeners} aria-label={"Flyt billede "+(index+1)} disabled={disabled}>⠿</button>
    <button className="portal-photo-edit" type="button" onClick={onEdit} aria-expanded={editing} disabled={disabled}>
      <Image src={photo.url} alt="" width={72} height={48} unoptimized draggable={false} />
      <span><strong>{index===0?"Forsidebillede":"Billede "+(index+1)}</strong><small>{photo.caption || photo.alt_text}</small></span>
      <span className="portal-edit-label">Redigér</span>
    </button>
    <button className="portal-photo-remove" type="button" onClick={onRemove} disabled={disabled} aria-label={"Fjern billede "+(index+1)} title="Fjern billede">
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m4 4 8 8m0-8-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
    </button>
  </li>;
}
function RemovePhotoDialog({farm,photo,onDismiss}:{farm:string;photo:OwnerPhoto;onDismiss:()=>void}) {
  const dialogRef=useRef<HTMLDialogElement>(null);
  const titleId=useId();
  const descriptionId=useId();
  const [removing,setRemoving]=useState(false);
  useEffect(()=>{
    const dialog=dialogRef.current;
    const previousOverflow=document.body.style.overflow;
    dialog?.showModal();
    document.body.style.overflow="hidden";
    return ()=>{
      document.body.style.overflow=previousOverflow;
      dialog?.close();
    };
  },[]);
  async function confirmRemoval(state:FormResult,form:FormData):Promise<FormResult> {
    setRemoving(true);
    try {
      const response=await removeImage(state,form);
      if(response.success) dialogRef.current?.close();
      return response;
    } catch {
      return {error:"Billedet kunne ikke fjernes. Prøv igen."};
    } finally {
      setRemoving(false);
    }
  }
  return <dialog ref={dialogRef} className="portal-image-dialog" aria-labelledby={titleId} aria-describedby={descriptionId} onClose={event=>{if(!event.currentTarget.open) onDismiss();}} onCancel={event=>{if(removing) event.preventDefault();}} onClick={event=>{
    if(removing || event.target!==event.currentTarget) return;
    const bounds=event.currentTarget.getBoundingClientRect();
    if(event.clientX<bounds.left || event.clientX>bounds.right || event.clientY<bounds.top || event.clientY>bounds.bottom) event.currentTarget.close();
  }}>
    <Image className="portal-remove-preview" src={photo.url} alt={photo.caption || photo.alt_text} width={96} height={64} unoptimized />
    <h2 id={titleId}>Vil du fjerne billedet?</h2>
    <p id={descriptionId}>Billedet fjernes fra gårdbutikkens profil på hjemmesiden og i appen. Du kan uploade det igen senere.</p>
    <ActionForm action={confirmRemoval} successNotice="Billedet er fjernet.">
      <input type="hidden" name="farm" value={farm}/><input type="hidden" name="image" value={photo.id}/><input type="hidden" name="confirmed" value="on"/>
      <div className="portal-photo-actions">
        <button type="button" autoFocus className="portal-button secondary" onClick={()=>dialogRef.current?.close()}>Behold billede</button>
        <Submit className="danger" pendingText="Fjerner…">Fjern billede</Submit>
      </div>
    </ActionForm>
  </dialog>;
}
function PhotoEditForm({farm,photo,onBusyChange}:{farm:string;photo:OwnerPhoto;onBusyChange:(busy:boolean)=>void}) {
  const inputRef=useRef<HTMLInputElement>(null);
  const [selection,setSelection]=useState<{url:string;name:string}|null>(null);
  const [fileError,setFileError]=useState("");
  useEffect(()=>{if(selection) return ()=>URL.revokeObjectURL(selection.url);},[selection]);
  function clearSelection() {
    if(inputRef.current) inputRef.current.value="";
    setSelection(null);setFileError("");
  }
  async function save(state:FormResult,form:FormData):Promise<FormResult> {
    onBusyChange(true);
    try {
      const file=form.get("photo");
      if(file instanceof File && file.size) {
        const error=await compressPhoto(form);
        if(error) return error;
        const result=await replaceImage(state,form);
        if(result.success) clearSelection();
        return result;
      }
      return await saveImageCaption(state,form);
    } catch {return {error:"Billedet kunne ikke gemmes. Prøv igen."};}
    finally {onBusyChange(false);}
  }
  return <ActionForm action={save} successNotice="Ændringerne til billedet er gemt.">
    <input type="hidden" name="farm" value={farm}/><input type="hidden" name="image" value={photo.id}/>
    <input type="hidden" name="expected_url" value={photo.url}/><input type="hidden" name="expected_caption" value={photo.caption || photo.alt_text}/>
    <input ref={inputRef} hidden name="photo" type="file" accept="image/jpeg,image/png,image/webp" onChange={event=>{
      const file=event.currentTarget.files?.[0];
      if(!file) return;
      if(!["image/jpeg","image/png","image/webp"].includes(file.type) || file.size>20*1024*1024) {
        clearSelection();setFileError("Vælg JPG, PNG eller WebP på højst 20 MB.");return;
      }
      setFileError("");setSelection({url:URL.createObjectURL(file),name:file.name});
    }}/>
    <div className="portal-image-choice portal-photo-replacement">
      <button className="portal-replace-preview" type="button" onClick={()=>inputRef.current?.click()} aria-label="Vælg andet billede">
        <Image src={selection?.url || photo.url} alt="" width={88} height={60} unoptimized/>
      </button>
      <div><button type="button" className="portal-button secondary portal-image-picker" onClick={()=>inputRef.current?.click()}>Vælg andet billede</button>{selection && <span className="portal-image-filename" title={selection.name}>{selection.name}</span>}</div>
    </div>
    {fileError && <p className="portal-message error" role="alert">{fileError}</p>}
    <label>Billedtekst<input autoFocus name="caption" defaultValue={photo.caption || photo.alt_text} minLength={2} maxLength={200} required/></label>
    <div className="portal-photo-actions"><Submit className="secondary">Gem ændringer</Submit>{selection && <button type="button" className="portal-button secondary" onClick={clearSelection}>Fortryd billedskift</button>}</div>
  </ActionForm>;
}

export function ImageEditor({farm,images,limit}:{farm:string;images:OwnerPhoto[];limit:number}) {
  const notify = useSaveNotice();
  const [photos,setPhotos]=useState(images);
  const [photoBusy,setPhotoBusy]=useState(false);
  const [editing,setEditing]=useState<string|null>(null);
  const [removingPhoto,setRemovingPhoto]=useState<OwnerPhoto|null>(null);
  const [result,setResult]=useState<FormResult>({});
  const [pending,startTransition]=useTransition();
  const contextId=useId();
  const sensors=useSensors(useSensor(PointerSensor,{activationConstraint:{distance:6}}),useSensor(KeyboardSensor,{coordinateGetter:sortableKeyboardCoordinates}));
  function drop({active,over}:DragEndEvent) {
    if(pending || photoBusy || !over || active.id===over.id) return;
    const before=photos;
    const next=arrayMove(photos,photos.findIndex(p=>p.id===active.id),photos.findIndex(p=>p.id===over.id));
    setPhotos(next);setResult({});
    startTransition(async()=>{
      try {
        const response=await reorderImages(farm,next.map(p=>p.id));
        setResult(response);
        if(response.success && !response.error) notify("Rækkefølgen er gemt.");
        if(response.error) setPhotos(before);
      } catch {
        setPhotos(before);setResult({error:"Rækkefølgen kunne ikke gemmes. Prøv igen."});
      }
    });
  }
  const selected=photos.find(p=>p.id===editing);
  return <section className="portal-card portal-photo-panel">
    <div className="portal-card-title"><h2>Billeder</h2><span className="portal-tag">{photos.length} / {limit}</span></div>
    <p className="portal-help">Træk i håndtaget for at ændre rækkefølgen. Første billede er forsiden. Klik på et billede for at skifte det eller redigere teksten.</p>
    <DndContext id={contextId} sensors={sensors} collisionDetection={closestCenter} onDragEnd={drop} accessibility={{screenReaderInstructions:{draggable:"Tryk mellemrum for at gribe billedet. Brug piletasterne til at flytte, mellemrum for at slippe og Escape for at fortryde."}}}>
      <SortableContext items={photos.map(p=>p.id)} strategy={verticalListSortingStrategy}>
        <ol className="portal-photo-list">{photos.map((photo,index)=><PhotoRow key={photo.id} photo={photo} index={index} editing={editing===photo.id} onEdit={()=>setEditing(editing===photo.id?null:photo.id)} onRemove={()=>setRemovingPhoto(photo)} disabled={pending || photoBusy} />)}</ol>
      </SortableContext>
    </DndContext>
    <p className={"portal-sort-status"+(result.error?" error":"")} role={result.error?"alert":"status"}>{pending?"Gemmer rækkefølge…":result.error || ""}</p>
    {selected && <div className="portal-caption-editor">
      <PhotoEditForm key={selected.id+selected.url+selected.alt_text} farm={farm} photo={selected} onBusyChange={setPhotoBusy}/>
    </div>}
    <fieldset disabled={pending || photoBusy}><UploadForm farm={farm} count={photos.length} limit={limit}/></fieldset>
    {removingPhoto && <RemovePhotoDialog farm={farm} photo={removingPhoto} onDismiss={()=>setRemovingPhoto(null)}/> }
  </section>;
}
