// 포인트 색 테마. p는 기본 색, h는 눌렀을 때 색, b1/b2는 EHR 어두운 상단 막대 그라데이션.
export const THEMES = [
  { id: 'navy', name: '남색', p: '#0E4A84', h: '#08345E', b1: '#233a5c', b2: '#17283f' },
  { id: 'teal', name: '청록', p: '#0F766E', h: '#0B5650', b1: '#1f4a47', b2: '#143432' },
  { id: 'green', name: '초록', p: '#1F7A52', h: '#165A3D', b1: '#244a39', b2: '#16301f' },
  { id: 'purple', name: '보라', p: '#5B3FA0', h: '#44307A', b1: '#3a2f5c', b2: '#27203f' },
  { id: 'rose', name: '장밋빛', p: '#B4235C', h: '#8A1A47', b1: '#5c2a3f', b2: '#401a2a' },
  { id: 'brown', name: '갈색', p: '#A0520E', h: '#7A3E0A', b1: '#5c4023', b2: '#40291a' },
  { id: 'slate', name: '회색', p: '#475569', h: '#334155', b1: '#3a4452', b2: '#262d38' },
] as const;
export const THEME_KEY = 'nw.theme';
export function applyTheme(id: string) {
  const t = THEMES.find(x => x.id === id) || THEMES[0];
  const s = document.documentElement.style;
  s.setProperty('--primary', t.p); s.setProperty('--primary-hover', t.h); s.setProperty('--bar-1', t.b1); s.setProperty('--bar-2', t.b2);
}
// 첫 화면이 깜빡이지 않도록 head에서 먼저 실행하는 코드
export const THEME_BOOT = `try{var i=localStorage.getItem('${THEME_KEY}');var T=${JSON.stringify(THEMES)};for(var k=0;k<T.length;k++){if(T[k].id===i){var s=document.documentElement.style;s.setProperty('--primary',T[k].p);s.setProperty('--primary-hover',T[k].h);s.setProperty('--bar-1',T[k].b1);s.setProperty('--bar-2',T[k].b2);}}}catch(e){}`;
