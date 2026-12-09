'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { THEME_KEY, applyTheme } from './theme';

// 화면을 옮길 때 EHR이면 고른 테마를 적용하고, 아니면 기본 색으로 되돌린다.
export default function ThemeSync() {
  const path = usePathname();
  useEffect(() => { let id = 'navy'; try { id = localStorage.getItem(THEME_KEY) || 'navy'; } catch { /* 저장 불가 */ } applyTheme(id); }, [path]);
  return null;
}
