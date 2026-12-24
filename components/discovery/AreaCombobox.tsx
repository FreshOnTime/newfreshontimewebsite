'use client';

import {forwardRef, useEffect, useId, useRef, useState, type KeyboardEvent} from 'react';
import {X} from 'lucide-react';
import {trackEvent} from '@/lib/analytics';
import {filterAreas} from '@/lib/areaOptions';
import styles from './HomeCover.module.css';

const allTowns = 'All towns';

/** Accessible town picker. The input stays uncontrolled so the form submits name="area" and callers can restore its value by ref. */
const AreaCombobox = forwardRef<HTMLInputElement, {id: string; name: string}>(function AreaCombobox({id, name}, ref) {
  const inner = useRef<HTMLInputElement | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(-1);
  const [hasValue, setHasValue] = useState(false);
  const options = [allTowns, ...filterAreas(query)];

  function setRefs(node: HTMLInputElement | null) {
    inner.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  }
  function setValue(value: string) {
    if (inner.current) inner.current.value = value;
    setQuery(value);
    setHasValue(Boolean(value));
  }
  function choose(option: string) {
    setValue(option === allTowns ? '' : option);
    if (option !== allTowns) trackEvent('location_selected', { location: option });
    setOpen(false);
    setActive(-1);
    inner.current?.focus();
  }
  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) { setOpen(true); setActive(event.key === 'ArrowDown' ? 0 : options.length - 1); return; }
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive(current => (current + step + options.length) % options.length);
    } else if (event.key === 'Enter' && open && active >= 0) {
      event.preventDefault();
      choose(options[active]);
    } else if (event.key === 'Escape' && open) {
      event.preventDefault();
      setOpen(false);
      setActive(-1);
    }
  }

  useEffect(() => {
    if (!open) return;
    function close(event: MouseEvent | TouchEvent) {
      if (box.current && !box.current.contains(event.target as Node)) { setOpen(false); setActive(-1); }
    }
    document.addEventListener('mousedown', close);
    document.addEventListener('touchstart', close);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('touchstart', close); };
  }, [open]);

  useEffect(() => {
    if (active >= 0) document.getElementById(`${listId}-${active}`)?.scrollIntoView?.({block: 'nearest'});
  }, [active, listId]);

  return <div ref={box} className={styles.combo}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) { setOpen(false); setActive(-1); } }}>
    <input ref={setRefs} id={id} name={name} role="combobox" aria-expanded={open} aria-controls={listId}
      aria-autocomplete="list" aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
      autoComplete="off" maxLength={100} placeholder={allTowns}
      onFocus={event => { setQuery(event.currentTarget.value); setHasValue(Boolean(event.currentTarget.value)); event.currentTarget.select(); setOpen(true); }}
      onChange={event => { setQuery(event.target.value); setHasValue(Boolean(event.target.value)); setOpen(true); setActive(-1); }}
      onKeyDown={onKeyDown}/>
    {hasValue && <button type="button" className={styles.comboClear} aria-label="Clear town"
      onClick={() => { setValue(''); inner.current?.focus(); }}><X size={16} aria-hidden="true"/></button>}
    {open && <ul id={listId} role="listbox" aria-label="Towns and areas" className={styles.comboList}>
      {options.map((option, index) => <li key={option} id={`${listId}-${index}`} role="option" aria-selected={index === active}
        className={index === active ? styles.comboActive : undefined}
        onMouseDown={event => event.preventDefault()} onMouseEnter={() => setActive(index)} onClick={() => choose(option)}>{option}</li>)}
      {options.length === 1 && query.trim() && <li role="presentation" className={styles.comboHint}>Press Search to use &ldquo;{query.trim()}&rdquo;</li>}
    </ul>}
  </div>;
});
export default AreaCombobox;
