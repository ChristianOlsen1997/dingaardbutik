"use client";

import { useId, useRef, useState } from "react";
import { regions } from "@/data/regions";
import type { RegionId } from "@/types/regions";
import styles from "./LocationSearch.module.css";

const options: { id: RegionId | null; name: string }[] = [{ id: null, name: "Hele Danmark" }, ...regions];

export function RegionSelect({ value, onChange }: { value?: RegionId; onChange: (region: RegionId | null) => void }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [keyboard, setKeyboard] = useState(false);
  const [active, setActive] = useState(0);
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const selected = options.find((region) => region.id === (value ?? null));

  function show(fromKeyboard: boolean) {
    setKeyboard(fromKeyboard);
    setActive(Math.max(0, options.findIndex((region) => region.id === (value ?? null))));
    setOpen(true);
    requestAnimationFrame(() => list.current?.focus({ preventScroll: true }));
  }
  function close() {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }
  function choose(region: RegionId | null) {
    close();
    onChange(region);
    requestAnimationFrame(() => document.querySelector<HTMLButtonElement>("[data-region-trigger]")?.focus({ preventScroll: true }));
  }

  return <div className={styles.regionPicker} onBlur={(event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }}>
    <label id={`${id}-label`} htmlFor={id}>Region</label>
    <button ref={trigger} id={id} type="button" className={styles.regionSelect} data-region-trigger
      aria-haspopup="listbox" aria-expanded={open} aria-controls={`${id}-list`}
      aria-labelledby={`${id}-label ${id}-value`}
      onClick={(event) => open ? close() : show(event.detail === 0)}
      onKeyDown={(event) => {
        if (["ArrowDown", "ArrowUp"].includes(event.key)) { event.preventDefault(); show(true); }
      }}>
      <span id={`${id}-value`}>{selected?.name ?? "Hele Danmark"}</span>
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </button>
    <div ref={list} id={`${id}-list`} role="listbox" aria-labelledby={`${id}-label`} tabIndex={-1}
      aria-activedescendant={open ? `${id}-option-${active}` : undefined}
      className={styles.regionMenu} data-open={open} data-keyboard={keyboard} inert={!open}
      onKeyDown={(event) => {
        setKeyboard(true);
        if (event.key === "Escape") { event.preventDefault(); close(); }
        else if (event.key === "Tab") setOpen(false);
        else if (event.key === "Enter" || event.key === " ") { event.preventDefault(); choose(options[active].id); }
        else if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
          event.preventDefault();
          setActive(event.key === "Home" ? 0 : event.key === "End" ? options.length - 1 : (active + (event.key === "ArrowDown" ? 1 : -1) + options.length) % options.length);
        } else if (event.key.length === 1) {
          const index = options.findIndex((region) => region.name.toLocaleLowerCase("da").startsWith(event.key.toLocaleLowerCase("da")));
          if (index >= 0) setActive(index);
        }
      }}>
      {options.map((region, index) => <div key={region.id ?? "all"} id={`${id}-option-${index}`} role="option"
        aria-selected={(value ?? null) === region.id} data-active={active === index}
        onPointerMove={() => setActive(index)} onPointerDown={(event) => event.preventDefault()} onClick={() => choose(region.id)}>
        <span>{region.name}</span><span aria-hidden="true">{(value ?? null) === region.id ? "✓" : ""}</span>
      </div>)}
    </div>
  </div>;
}
