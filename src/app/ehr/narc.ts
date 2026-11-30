import NARC from './narcotics.json';

// 병원 약품 리스트의 마약류 시트: [코드, 약품명, 함량/단위, 성분명, 구분]
type N = [string, string, string, string, '마약' | '향정'];
const list = NARC as unknown as N[];
const key = (n: string) => n.replace(/\(.*?\)|\[.*?\]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
const heads = list.map(x => [key(x[1]), x[4]] as [string, '마약' | '향정']).filter(([k]) => k.length >= 4);

// 처방명이 마약류 약품이면 구분(마약/향정)을 돌려준다
export const narcOf = (name?: string): '' | '마약' | '향정' => {
  const n = (name || '').toLowerCase();
  if (!n) return '';
  const hit = heads.filter(([k]) => n.startsWith(k)).sort((a, b) => b[0].length - a[0].length)[0];
  return hit ? hit[1] : '';
};
