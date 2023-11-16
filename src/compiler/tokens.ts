import { PaddingBox, PrimitiveKind } from '../shared/types';

export interface SpacingEntry {
  token: string;
  px: number;
}

export const SPACING_SCALE: SpacingEntry[] = [
  { token: '0', px: 0 }, { token: '1', px: 4 }, { token: '2', px: 8 },
  { token: '3', px: 12 }, { token: '4', px: 16 }, { token: '5', px: 20 },
  { token: '6', px: 24 }, { token: '8', px: 32 }, { token: '10', px: 40 },
  { token: '12', px: 48 }, { token: '16', px: 64 }
];

export const MAX_WIDTH_SCALE: SpacingEntry[] = [
  { token: 'max-w-sm', px: 384 }, { token: 'max-w-md', px: 448 },
  { token: 'max-w-lg', px: 512 }, { token: 'max-w-xl', px: 576 },
  { token: 'max-w-2xl', px: 672 }, { token: 'max-w-3xl', px: 768 },
  { token: 'max-w-4xl', px: 896 }, { token: 'max-w-5xl', px: 1024 },
  { token: 'max-w-6xl', px: 1152 }, { token: 'max-w-7xl', px: 1280 }
];

export function quantizeSpacingToken(px: number): SpacingEntry {
  const clamped = Math.max(0, px);
  let best = SPACING_SCALE[0];
  let bestDiff = Math.abs(clamped - best.px);
  for (let i = 1; i < SPACING_SCALE.length; i += 1) {
    const diff = Math.abs(clamped - SPACING_SCALE[i].px);
    if (diff < bestDiff) {
      best = SPACING_SCALE[i];
      bestDiff = diff;
    }
  }
  return best;
}

export function quantizeGapClass(px: number, axis?: 'x' | 'y'): string {
  const entry = quantizeSpacingToken(px);
  if (entry.token === '0') {
    return axis ? `gap-${axis}-0` : 'gap-0';
  }
  return axis ? `gap-${axis}-${entry.token}` : `gap-${entry.token}`;
}

export function quantizePaddingClasses(padding: PaddingBox): string[] {
  const effectiveH =
    padding.right > padding.left * 2 && padding.left > 0
      ? padding.left
      : (padding.left + padding.right) / 2;
  const effectiveV =
    padding.bottom > padding.top * 2 && padding.top > 0
      ? padding.top
      : (padding.top + padding.bottom) / 2;
  const pxEntry = quantizeSpacingToken(effectiveH);
  const pyEntry = quantizeSpacingToken(effectiveV);
  if (pxEntry.token === '0' && pyEntry.token === '0') {
    return [];
  }
  if (pxEntry.token === pyEntry.token) {
    return [`p-${pxEntry.token}`];
  }
  const classes: string[] = [];
  if (pxEntry.token !== '0') {
    classes.push(`px-${pxEntry.token}`);
  }
  if (pyEntry.token !== '0') {
    classes.push(`py-${pyEntry.token}`);
  }
  return classes;
}

export function quantizeMaxWidthClass(widthPx: number): string {
  let best = MAX_WIDTH_SCALE[MAX_WIDTH_SCALE.length - 1];
  let bestDiff = Math.abs(widthPx - best.px);
  for (let i = 0; i < MAX_WIDTH_SCALE.length; i += 1) {
    const diff = Math.abs(widthPx - MAX_WIDTH_SCALE[i].px);
    if (diff < bestDiff) {
      best = MAX_WIDTH_SCALE[i];
      bestDiff = diff;
    }
  }
  return best.token;
}

export function quantizeTypographyClasses(kind: PrimitiveKind, heightPx: number): string[] {
  if (kind === 'heading') {
    if (heightPx >= 36) {
      return ['text-3xl', 'font-bold', 'tracking-tight', 'text-slate-900'];
    }
    if (heightPx >= 28) {
      return ['text-2xl', 'font-semibold', 'tracking-tight', 'text-slate-900'];
    }
    return ['text-lg', 'font-semibold', 'text-slate-900'];
  }
  if (kind === 'badge') {
    return ['inline-flex', 'items-center', 'rounded-full', 'bg-slate-100', 'px-2.5', 'py-0.5', 'text-xs', 'font-medium', 'text-slate-700'];
  }
  if (kind === 'button') {
    return ['inline-flex', 'items-center', 'justify-center', 'rounded-lg', 'bg-slate-900', 'px-4', 'py-2', 'text-sm', 'font-medium', 'text-white', 'hover:bg-slate-800'];
  }
  if (kind === 'input' || kind === 'select') {
    return ['w-full', 'rounded-lg', 'border', 'border-slate-300', 'bg-white', 'px-3', 'py-2', 'text-sm', 'text-slate-900'];
  }
  if (kind === 'checkbox') {
    return ['flex', 'items-center', 'gap-2', 'text-sm', 'text-slate-700'];
  }
  if (kind === 'avatar') {
    return ['inline-flex', 'items-center', 'justify-center', 'rounded-full', 'bg-indigo-100', 'text-xs', 'font-semibold', 'text-indigo-700'];
  }
  if (kind === 'divider') {
    return ['border-t', 'border-slate-200', 'w-full'];
  }
  if (kind === 'modal') {
    return ['rounded-xl', 'border', 'border-slate-200', 'bg-white', 'p-6', 'shadow-xl'];
  }
  if (kind === 'table') {
    return ['w-full', 'overflow-hidden', 'rounded-lg', 'border', 'border-slate-200', 'bg-white', 'text-left', 'text-sm'];
  }
  if (kind === 'image') {
    return ['rounded-lg', 'bg-slate-100', 'object-cover'];
  }
  return ['text-sm', 'text-slate-600'];
}

export function quantizeSurfaceClasses(kind: PrimitiveKind, widthPx: number, heightPx: number): string[] {
  if (kind === 'modal') {
    return ['rounded-xl', 'border', 'border-slate-200', 'bg-white', 'shadow-xl'];
  }
  if (kind === 'box') {
    if (widthPx >= 900 && heightPx <= 80) {
      return ['border-b', 'border-slate-200', 'bg-white'];
    }
    if (widthPx <= 280 && heightPx >= 400) {
      return ['border-r', 'border-slate-200', 'bg-slate-50'];
    }
    return ['rounded-lg', 'border', 'border-slate-200', 'bg-white'];
  }
  return [];
}

export function spacingTokenToPx(tokenClass: string): number | null {
  const match = tokenClass.match(/^(?:gap|gap-x|gap-y|p|px|py)-(\d+)$/);
  if (!match) {
    return null;
  }
  const found = SPACING_SCALE.find((entry) => entry.token === match[1]);
  return found ? found.px : Number(match[1]) * 4;
}
