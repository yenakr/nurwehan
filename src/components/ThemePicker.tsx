'use client';

import { useEffect, useRef, useState } from 'react';
import { THEMES, THEME_KEY, applyTheme } from './theme';

// 포인트 색을 고르는 팔레트 아이콘. 고른 색은 이 브라우저에 저장된다.
export default function ThemePicker({ dark }: { dark?: boolean }) {
  const [open, setOpen] = useState(false);
  const [cur, setCur] = useState('navy');
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => { try { setCur(localStorage.getItem(THEME_KEY) || 'navy'); } catch { /* 저장 불가 */ } }, []);
  useEffect(() => {
    if (!open) return;
    const f = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', f); window.addEventListener('keydown', k);
    return () => { document.removeEventListener('mousedown', f); window.removeEventListener('keydown', k); };
  }, [open]);
  const pick = (id: string) => { setCur(id); applyTheme(id); try { localStorage.setItem(THEME_KEY, id); } catch { /* 저장 불가 */ } };
  return (
    <span ref={box} className="tp">
      <style>{`
        .tp { position: relative; display: inline-flex; }
        .tp > button { width: 32px; height: 32px; display: inline-flex; align-items: center; justify-content: center; border: 0; background: none; border-radius: 6px; cursor: pointer; color: ${dark ? '#fff' : 'var(--text)'}; }
        .tp > button:hover { background: ${dark ? 'rgba(255,255,255,.15)' : 'var(--muted-background)'}; }
        .tp .tp-p { position: absolute; top: calc(100% + 6px); right: 0; z-index: 3000; width: 188px; padding: 10px; background: #fff; color: var(--text); border: 1px solid var(--border); border-radius: 8px; box-shadow: 0 8px 24px rgba(0,0,0,.18); }
        .tp .tp-p b { display: block; font-size: 12px; color: var(--sub-text); margin-bottom: 8px; font-weight: 700; }
        .tp .tp-g { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
        .tp .tp-g button { height: 32px; border: 2px solid transparent; border-radius: 6px; cursor: pointer; padding: 0; outline-offset: 1px; color: #fff; font-size: 15px; font-weight: 800; }
        .tp .tp-g button.on { border-color: var(--text); }
      `}</style>
      <button type="button" aria-label="포인트 색 바꾸기" title="포인트 색" aria-expanded={open} onClick={() => setOpen(o => !o)}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.8 1.8-1.7 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.8-1.7 1.7-1.7H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3z" /><circle cx="7.5" cy="11" r="1" fill="currentColor" /><circle cx="10" cy="7" r="1" fill="currentColor" /><circle cx="15" cy="7.5" r="1" fill="currentColor" /></svg>
      </button>
      {open && (
        <div className="tp-p" role="dialog" aria-label="포인트 색">
          <b>포인트 색</b>
          <div className="tp-g">
            {THEMES.map(t => <button key={t.id} type="button" title={t.name} aria-label={t.name} aria-pressed={cur === t.id} className={cur === t.id ? 'on' : ''} style={{ background: t.p }} onClick={() => pick(t.id)}>{cur === t.id ? '✓' : ''}</button>)}
          </div>
        </div>
      )}
    </span>
  );
}
