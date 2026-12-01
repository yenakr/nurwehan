'use client';

import Link from 'next/link';
import { useState } from 'react';

export type PickItem = { id: string; title: string; who: string; when: string; exam: boolean };

// PDA를 처음 열 때: 일반 연습인지, 어느 핵심술기 시나리오인지 고른다
export default function PdaPick({ items }: { items: PickItem[] }) {
  const [sk, setSk] = useState(false);
  return (
    <div className="pk">
      <style>{`
        .pk { width: 100%; overflow-x: hidden; min-height: 100dvh; background: var(--muted-background); max-width: 560px; margin: 0 auto; display: flex; flex-direction: column; }
        .pk-bar { display: flex; align-items: center; gap: 12px; padding: 10px 14px; background: var(--primary); color: #fff; }
        .pk-bar a { color: #fff; text-decoration: none; border: 1px solid rgba(255,255,255,.4); border-radius: 6px; padding: 4px 10px; font-size: 13px; font-weight: 700; }
        .pk-bar button { color: #fff; background: none; font: inherit; cursor: pointer; border: 1px solid rgba(255,255,255,.4); border-radius: 6px; padding: 4px 10px; font-size: 13px; font-weight: 700; }
        .pk-c { width: 100%; text-align: left; font: inherit; cursor: pointer; }
        .pk-bar b { font-size: 18px; }
        .pk-body { padding: 16px; display: flex; flex-direction: column; gap: 10px; box-sizing: border-box; width: 100%; min-width: 0; }
        .pk-body h2 { margin: 8px 0 0; font-size: 13px; color: var(--sub-text); }
        .pk-c { display: flex; align-items: center; gap: 10px; padding: 12px 14px; background: #fff; border: 1px solid var(--border); border-radius: 6px; text-decoration: none; color: var(--text); min-width: 0; box-sizing: border-box; }
        .pk-c > span { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 2px; }
        .pk-c b { font-size: 15px; overflow-wrap: anywhere; }
        .pk-c small { color: var(--sub-text); font-size: 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .pk-c em { font-style: normal; font-size: 11px; font-weight: 700; color: #fff; background: var(--primary); border-radius: 999px; padding: 2px 8px; flex: none; }
        .pk-c .pk-d { flex: none; color: var(--sub-text); font-size: 11.5px; }
        .pk-c i { font-style: normal; color: var(--sub-text); font-size: 18px; flex: none; }
      `}</style>
      <div className="pk-bar">{sk ? <button type="button" onClick={() => setSk(false)}>← 뒤로</button> : <Link href="/ehr">← EHR</Link>}<b>{sk ? '핵심술기' : 'PDA'}</b></div>
      <div className="pk-body">
        {!sk ? (
          <>
            <Link className="pk-c" href="/ehr/pda?mode=free"><span><b>널위한병원</b><small>환자를 골라 연습</small></span><i>›</i></Link>
            <button type="button" className="pk-c" onClick={() => setSk(true)}><span><b>핵심술기</b><small>시나리오 {items.length}개</small></span><i>›</i></button>
          </>
        ) : (
          items.map(x => (
            <Link key={x.id} className="pk-c" href={`/ehr/pda?mode=skill&only=${x.id}`}>
              <span><b>{x.title}</b><small>{x.who}</small></span>{x.exam && <em>시험</em>}<small className="pk-d">{x.when.replace(/\s*수정$/, '')}</small><i>›</i>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
