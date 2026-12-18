"use client";

import { Fragment, useEffect, useId, useRef, useState } from "react";
import styles from "./LocationSearch.module.css";

export type DropdownOption = { value: string; label: string; group?: string };
export type DropdownProps = {
  label: string;
  options: readonly DropdownOption[];
  value?: string;
  onChange: (value: string) => void;
  id?: string;
  name?: string;
  required?: boolean;
  placeholder?: string;
  compact?: boolean;
  hideLabel?: boolean;
};

export function Dropdown({ label, options, value, onChange, id: providedId, name, required = false, placeholder = "Vælg", compact = false, hideLabel = false }: DropdownProps) {
  const generatedId = useId();
  const id = providedId ?? generatedId;
  const [open, setOpen] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const [keyboard, setKeyboard] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const selected = options.find(option => option.value === value);

  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  useEffect(() => {
    if (open) list.current?.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    if (open && keyboard) list.current?.querySelector<HTMLElement>('[data-active="true"]')?.scrollIntoView({ block: "nearest" });
  }, [open, keyboard, active]);

  function show(fromKeyboard: boolean) {
    if (!options.length || trigger.current?.matches(":disabled")) return;
    setKeyboard(fromKeyboard);
    setActive(Math.max(0, options.findIndex(option => option.value === value)));
    setOpen(true);
  }
  function close() {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }
  function choose(next: string) {
    if (trigger.current?.matches(":disabled")) return;
    setInvalid(false);
    close();
    onChange(next);
  }

  return <div ref={root} className={[styles.regionPicker, name && styles.regionField, compact && styles.compactPicker].filter(Boolean).join(" ")}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
    <label className={hideLabel ? styles.hiddenLabel : undefined} id={`${id}-label`} htmlFor={id}>{label}</label>
    <button ref={trigger} id={id} type="button" className={styles.regionSelect}
      aria-haspopup="listbox" aria-expanded={open} aria-controls={`${id}-list`}
      aria-labelledby={`${id}-label ${id}-value`} data-invalid={invalid || undefined}
      aria-describedby={invalid ? `${id}-error` : undefined}
      onClick={event => open ? close() : show(event.detail === 0)}
      onKeyDown={event => {
        if (event.key === "Escape" && open) { event.preventDefault(); close(); }
        else if (["ArrowDown", "ArrowUp"].includes(event.key)) { event.preventDefault(); show(true); }
      }}>
      <span id={`${id}-value`}>{selected?.label ?? placeholder}</span>
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </button>
    <div ref={list} id={`${id}-list`} role="listbox" aria-labelledby={`${id}-label`} aria-required={required || undefined} tabIndex={-1}
      aria-activedescendant={open && options[active] ? `${id}-option-${active}` : undefined}
      className={styles.regionMenu} data-open={open} data-keyboard={keyboard} inert={!open}
      onKeyDown={event => {
        setKeyboard(true);
        if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); close(); }
        else if (event.key === "Tab") setOpen(false);
        else if (event.key === "Enter" || event.key === " ") { event.preventDefault(); if (options[active]) choose(options[active].value); }
        else if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key) && options.length) {
          event.preventDefault();
          setActive(event.key === "Home" ? 0 : event.key === "End" ? options.length - 1 : (active + (event.key === "ArrowDown" ? 1 : -1) + options.length) % options.length);
        } else if (event.key.length === 1) {
          const index = options.findIndex(option => option.label.toLocaleLowerCase("da").startsWith(event.key.toLocaleLowerCase("da")));
          if (index >= 0) setActive(index);
        }
      }}>
      {options.map((option, index) => <Fragment key={option.value}>{option.group && option.group !== options[index - 1]?.group && <div className={styles.optionGroup} aria-hidden="true">{option.group}</div>}<div id={`${id}-option-${index}`} role="option"
        aria-selected={value === option.value} data-active={active === index}
        onPointerMove={() => setActive(index)} onPointerDown={event => event.preventDefault()} onClick={() => choose(option.value)}>
        <span>{option.label}</span><span aria-hidden="true">{value === option.value ? "✓" : ""}</span>
      </div></Fragment>)}
    </div>
    {name && <select name={name} value={value ?? ""} required={required}
      className={styles.regionFormValue} tabIndex={-1} aria-hidden="true" aria-label={label}
      onChange={event => { if (options.some(option => option.value === event.currentTarget.value)) choose(event.currentTarget.value); }}
      onInvalid={event => {event.preventDefault();setInvalid(true);trigger.current?.focus({preventScroll:true});}}>
      {!options.some(option => option.value === "") && <option value="">{placeholder}</option>}
      {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
    </select>}
    {invalid && <span id={`${id}-error`} className={styles.regionError} role="alert">{placeholder}.</span>}
  </div>;
}
