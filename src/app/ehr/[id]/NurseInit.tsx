'use client';

import { useState, type Dispatch, type SetStateAction } from 'react';
import type { ChartData } from '../types';
import { RW_CSS } from './RefWins';

type F = { k: string; label: string; opts?: string[]; area?: boolean };
type Sec = { h?: string; f: F[] };

const YN = ['무', '유'];
const NORM = ['정상', '이상'];

const wOf = (f: F) => { const m = f.opts ? Math.max(...f.opts.map(o => o.length), f.label.length * 0.9) : Math.max(f.label.length * 1.2, 12); return `min(100%, ${Math.round(Math.min(Math.max(m * 13 + (f.opts ? 44 : 20), 120), 300))}px)`; };

// 간호초기평가(성인) 항목. 기존 간호정보조사지(info)와 같은 키를 쓴다
const TABS: { t: string; s: Sec[] }[] = [
  { t: '(1) 기본정보', s: [{ f: [
    { k: 'admitAt', label: '병동입원일시' },
    { k: 'route', label: '입원경로', opts: ['외래', '응급실', '전원', '기타'] },
    { k: 'method', label: '입원방법', opts: ['도보', '휠체어', '침대', '안고 옴'] },
    { k: 'informant', label: '정보제공자', opts: ['환자', '보호자', '환자, 보호자', '의무기록', '기타'] },
    { k: 'job', label: '직업' },
    { k: 'econ', label: '경제적 지원여부', opts: ['불필요', '필요'] },
    { k: 'religion', label: '종교', opts: ['무', '기독교', '천주교', '불교', '기타'] },
    { k: 'marital', label: '결혼', opts: ['미혼', '기혼', '사별', '이혼'] },
    { k: 'lang', label: '언어1', opts: ['한국어', '영어', '기타'] },
    { k: 'cc', label: '주호소' },
    { k: 'ccDate', label: '주호소 발생일' },
    { k: 'purpose', label: '입원목적', opts: ['treatment', 'operation', 'examination', 'delivery', 'observation', 'rehabilitation'] },
    { k: 'insight', label: '병식(Insight)', opts: ['유', '부분', '무'] },
    { k: 'hpi', label: '현병력', area: true },
    { k: 'pmhx', label: '과거병력', area: true },
    { k: 'allergy', label: '알레르기', opts: YN },
    { k: 'social', label: '사회적특수성', opts: YN },
    { k: 'drink', label: '음주력', opts: ['무', '월 1~2회', '주 1~2회', '주 3회 이상', '매일'] },
    { k: 'drinkTerm', label: '음주 기간' },
    { k: 'smoke', label: '흡연력', opts: ['무', '과거 흡연', '현재 흡연'] },
    { k: 'smokeAmt', label: '흡연 양/기간/기타' },
    { k: 'genogram', label: '가계도', opts: ['유', '부'] },
    { k: 'famHx', label: '가족력', opts: YN },
    { k: 'famDx', label: '가족력 관계/질환' },
    { k: 'cancerFam', label: '암가족력', opts: YN },
    { k: 'cancerDx', label: '암가족력 관계/질환' },
    { k: 'bedsore', label: '욕창(Braden)' },
    { k: 'fall', label: '낙상(Morse)' },
    { k: 'painYn', label: '통증유무', opts: YN },
    { k: 'pain', label: '통증척도/점수' },
    { k: 'ownAdm', label: '본원입원 이력' },
    { k: 'ownOp', label: '본원수술 이력' },
    { k: 'ownMed', label: '원내약 복용' },
    { k: 'extHx', label: '타병원 입원 및 수술이력' },
    { k: 'extMed', label: '타병원약 복용' },
  ] }, { h: '퇴원계획', f: [
    { k: 'dcWay', label: '퇴원방법', opts: ['도보', '휠체어', '침대', '구급차'] },
    { k: 'dcTo', label: '퇴원후 갈 곳', opts: ['자택', '요양병원', '타병원', '기타'] },
    { k: 'dcEdu', label: '교육대상', opts: ['환자', '보호자', '환자, 보호자'] },
    { k: 'dcCare', label: '퇴원후 주 보호자' },
  ] }] },
  { t: '(2) 신체사정', s: [
    { h: '일반적', f: [
      { k: 'appetite', label: '식욕', opts: ['좋음', '보통', '나쁨'] },
      { k: 'wtChg', label: '체중변화(한달간)', opts: ['무', '증가', '감소'] },
      { k: 'sleep', label: '수면상태 (수면장애)', opts: YN },
      { k: 'adl', label: 'ADL 수행정도 기능평가', opts: ['독립적', '기구 필요', '타인의 도움 필요', '장비/기구와 타인의 감독/도움이 동시에 필요', '전적 의존'] },
      { k: 'deform', label: '신체기형', opts: YN },
      { k: 'comm', label: '의사소통', opts: ['가능', '불가능함'] },
      { k: 'aid', label: '보조기구', opts: YN },
      { k: 'tube', label: '삽입관/장치', opts: YN },
    ] },
    { h: '피부', f: [{ k: 'skin', label: '피부상태', opts: NORM }, { k: 'skinClr', label: '피부색깔', opts: NORM }] },
    { h: '소화기계', f: [{ k: 'gi', label: '소화기장애', opts: YN }, { k: 'bmCnt', label: '배변횟수' }, { k: 'bmType', label: '배변양상', opts: NORM }] },
    { h: '비뇨기계', f: [{ k: 'gu', label: '배뇨장애', opts: YN }] },
    { h: '근골격계', f: [{ k: 'msk', label: '근골격계', opts: NORM }] },
    { h: '호흡/순환기계', f: [{ k: 'cr', label: '호흡/순환기장애', opts: YN }, { k: 'edema', label: '부종', opts: YN }] },
    { h: '신경계', f: [{ k: 'loc', label: '의식상태', opts: ['명료', '기면', '혼미', '반혼수', '혼수', '측정불가'] }, { k: 'palsy', label: '마비', opts: YN }] },
    { h: '신경계 상세정보', f: [
      { k: 'gcsE', label: 'GCS Eye (E)', opts: ['4', '3', '2', '1'] },
      { k: 'gcsV', label: 'GCS Verbal (V)', opts: ['5', '4', '3', '2', '1'] },
      { k: 'gcsM', label: 'GCS Motor (M)', opts: ['6', '5', '4', '3', '2', '1'] },
      { k: 'orient', label: '지남력', opts: ['정상', '시간 장애', '장소 장애', '사람 장애', '측정불가'] },
      { k: 'pupil', label: '동공반사', opts: ['정상', '둔함', '소실', '측정불가'] },
      { k: 'coord', label: 'Coordination', opts: ['정상', '이상', '측정불가'] },
      { k: 'station', label: 'Station', opts: ['정상', '이상', '측정불가'] },
      { k: 'gait', label: 'Gait', opts: ['정상', '이상', '측정불가'] },
      { k: 'neuroCmt', label: '신경계 비고' },
    ] },
  ] },
  { t: '(3) 감각, 정서, 교육', s: [
    { f: [{ k: 'sens', label: '감각이상', opts: YN }] },
    { h: '감각기계', f: [{ k: 'vision', label: '시각장애', opts: YN }, { k: 'hearing', label: '청각장애', opts: YN }] },
    { h: '정서상태', f: [{ k: 'mood', label: '정서상태', opts: ['안정', '불안', '우울', '분노', '무감동'] }] },
    { h: '교육요구도', f: [
      { k: 'eduTarget', label: '교육 대상', opts: ['환자', '보호자', '환자와 보호자'] },
      { k: 'eduValue', label: '특정 가치관, 신념', opts: YN },
      { k: 'eduWill', label: '교육 의지', opts: ['유', '무'] },
      { k: 'eduNeed', label: '교육 필요' },
    ] },
    { h: '교육장애요인', f: [{ k: 'literacy', label: '읽고 쓰기 능력', opts: ['가능', '불가능'] }, { k: 'lang', label: '언어1', opts: ['한국어', '영어', '기타'] }] },
  ] },
];

export default function NurseInitWin({ data, setData }: { data: ChartData; setData: Dispatch<SetStateAction<ChartData>> }) {
  const [tab, setTab] = useState(0);
  const set = (k: string, v: string) => setData(d => ({ ...d, info: { ...d.info, [k]: v } }));
  const v = (k: string) => data.info[k] || '';
  return (
    <div className="rw">
      <div className="rw-q">
        <b>간호초기평가(성인)</b>
        {TABS.map((t, i) => <button key={t.t} type="button" className={i === tab ? 'p' : ''} onClick={() => setTab(i)}>{t.t}</button>)}
      </div>
      <div className="sc" style={{ padding: 8 }}>
        {TABS[tab].s.map((sec, si) => (
          <div key={si} className="nis">
            {sec.h && <h4>{sec.h}</h4>}
            <div className="nig">
              {sec.f.map(f => (
                <label key={f.k} className={f.area ? 'wide' : ''} style={f.area ? undefined : { width: wOf(f) }}>
                  <span>{f.label}</span>
                  {f.area ? <textarea rows={3} value={v(f.k)} onChange={e => set(f.k, e.target.value)} />
                    : f.opts ? (
                      <select value={v(f.k)} onChange={e => set(f.k, e.target.value)}>
                        {['', ...f.opts, ...(v(f.k) && !f.opts.includes(v(f.k)) ? [v(f.k)] : [])].map(o => <option key={o} value={o}>{o}</option>)}
                      </select>
                    ) : <input type="text" value={v(f.k)} onChange={e => set(f.k, e.target.value)} />}
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>
      <style>{RW_CSS}</style>
      <style>{`.nis h4{margin:10px 0 4px;font-size:13px}.nig{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:flex-end}.nig label{display:flex;flex-direction:column;align-items:stretch;gap:2px}.nig label span{color:#555;font-size:12px}.nig .wide{flex:1 1 100%}.nig input,.nig select{width:100%;box-sizing:border-box}`}</style>
    </div>
  );
}
