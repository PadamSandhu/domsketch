import { PrimitiveKind, WireframePrimitive, WireframeSpec } from '../shared/types';

interface ParsedAttrMap {
  [key: string]: string;
}

const VALID_KINDS = new Set<PrimitiveKind>([
  'box',
  'text',
  'heading',
  'button',
  'input',
  'select',
  'checkbox',
  'badge',
  'avatar',
  'image',
  'table',
  'divider',
  'modal'
]);

function parseAttributes(rawAttrs: string): ParsedAttrMap {
  const attrs: ParsedAttrMap = {};
  const regex = /([a-zA-Z0-9_:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let match: RegExpExecArray | null = regex.exec(rawAttrs);
  while (match !== null) {
    attrs[match[1]] = match[2] !== undefined ? match[2] : match[3] ?? '';
    match = regex.exec(rawAttrs);
  }
  return attrs;
}

function numAttr(attrs: ParsedAttrMap, key: string, fallback = 0): number {
  const raw = attrs[key];
  if (!raw) {
    return fallback;
  }
  const parsed = Number.parseFloat(raw.replace(/px$/i, '').trim());
  return Number.isFinite(parsed) ? parsed : fallback;
}

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

function inferRectKind(attrs: ParsedAttrMap, width: number, height: number): PrimitiveKind {
  const declared = attrs['data-kind'] as PrimitiveKind | undefined;
  if (declared && VALID_KINDS.has(declared)) {
    return declared;
  }
  if (height <= 4 && width >= 36) {
    return 'divider';
  }
  const rx = numAttr(attrs, 'rx', 0);
  if (rx >= 12 && width <= 160 && height <= 32) {
    return 'badge';
  }
  if (width >= 60 && width <= 220 && height >= 28 && height <= 52) {
    const fill = (attrs.fill ?? '').toLowerCase();
    if (fill && fill !== 'none' && fill !== '#fff' && fill !== '#ffffff' && fill !== 'white') {
      return 'button';
    }
    if (rx >= 4 && width <= 180) {
      return 'button';
    }
  }
  if (width >= 180 && height >= 30 && height <= 52) {
    return 'input';
  }
  if (width <= 26 && height <= 26 && Math.abs(width - height) <= 4) {
    return 'checkbox';
  }
  return 'box';
}

export function parseSvgWireframe(
  svgSource: string,
  options?: { id?: string; name?: string }
): WireframeSpec {
  const trimmed = svgSource.trim();
  const svgTagMatch = trimmed.match(/<svg\b([^>]*)>/i);
  if (!svgTagMatch) {
    throw new Error('Invalid SVG wireframe: missing <svg> root element');
  }

  const svgAttrs = parseAttributes(svgTagMatch[1]);
  let viewportWidth = numAttr(svgAttrs, 'width', 0);
  let viewportHeight = numAttr(svgAttrs, 'height', 0);

  if (svgAttrs.viewBox) {
    const parts = svgAttrs.viewBox
      .trim()
      .split(/[\s,]+/)
      .map((part) => Number.parseFloat(part));
    if (parts.length === 4 && parts.every((n) => Number.isFinite(n))) {
      if (viewportWidth <= 0) {
        viewportWidth = parts[2];
      }
      if (viewportHeight <= 0) {
        viewportHeight = parts[3];
      }
    }
  }

  if (viewportWidth <= 0) {
    viewportWidth = 1200;
  }
  if (viewportHeight <= 0) {
    viewportHeight = 800;
  }

  const primitives: WireframePrimitive[] = [];
  const textItems: Array<{
    id: string;
    x: number;
    y: number;
    width: number;
    height: number;
    kind: PrimitiveKind;
    label: string;
    zIndex?: number;
  }> = [];

  let counter = 0;

  const rectRegex = /<rect\b([^>]*?)\/?>(?:\s*<\/rect>)?/gi;
  let rectMatch: RegExpExecArray | null = rectRegex.exec(trimmed);
  while (rectMatch !== null) {
    const attrs = parseAttributes(rectMatch[1]);
    const x = numAttr(attrs, 'x', 0);
    const y = numAttr(attrs, 'y', 0);
    const width = Math.max(1, numAttr(attrs, 'width', 0));
    const height = Math.max(1, numAttr(attrs, 'height', 0));
    counter += 1;
    const id = attrs.id || `svg-rect-${counter}`;
    const kind = inferRectKind(attrs, width, height);
    const zIndex = attrs['data-z'] ? numAttr(attrs, 'data-z', 0) : undefined;
    primitives.push({
      id,
      kind,
      x,
      y,
      width,
      height,
      label: attrs['data-label'],
      placeholder: attrs['data-placeholder'],
      zIndex
    });
    rectMatch = rectRegex.exec(trimmed);
  }

  const circleRegex = /<circle\b([^>]*?)\/?>(?:\s*<\/circle>)?/gi;
  let circleMatch: RegExpExecArray | null = circleRegex.exec(trimmed);
  while (circleMatch !== null) {
    const attrs = parseAttributes(circleMatch[1]);
    const cx = numAttr(attrs, 'cx', 0);
    const cy = numAttr(attrs, 'cy', 0);
    const r = Math.max(4, numAttr(attrs, 'r', 16));
    counter += 1;
    const declared = attrs['data-kind'] as PrimitiveKind | undefined;
    const kind: PrimitiveKind = declared && VALID_KINDS.has(declared) ? declared : 'avatar';
    primitives.push({
      id: attrs.id || `svg-circle-${counter}`,
      kind,
      x: Math.round(cx - r),
      y: Math.round(cy - r),
      width: Math.round(r * 2),
      height: Math.round(r * 2),
      label: attrs['data-label'] || 'User Avatar',
      zIndex: attrs['data-z'] ? numAttr(attrs, 'data-z', 0) : undefined
    });
    circleMatch = circleRegex.exec(trimmed);
  }

  const lineRegex = /<line\b([^>]*?)\/?>(?:\s*<\/line>)?/gi;
  let lineMatch: RegExpExecArray | null = lineRegex.exec(trimmed);
  while (lineMatch !== null) {
    const attrs = parseAttributes(lineMatch[1]);
    const x1 = numAttr(attrs, 'x1', 0);
    const y1 = numAttr(attrs, 'y1', 0);
    const x2 = numAttr(attrs, 'x2', x1 + 100);
    const y2 = numAttr(attrs, 'y2', y1);
    counter += 1;
    primitives.push({
      id: attrs.id || `svg-line-${counter}`,
      kind: 'divider',
      x: Math.min(x1, x2),
      y: Math.min(y1, y2),
      width: Math.max(1, Math.abs(x2 - x1)),
      height: Math.max(2, Math.abs(y2 - y1)),
      zIndex: attrs['data-z'] ? numAttr(attrs, 'data-z', 0) : undefined
    });
    lineMatch = lineRegex.exec(trimmed);
  }

  const textRegex = /<text\b([^>]*)>([\s\S]*?)<\/text>/gi;
  let textMatch: RegExpExecArray | null = textRegex.exec(trimmed);
  while (textMatch !== null) {
    const attrs = parseAttributes(textMatch[1]);
    const content = decodeXmlEntities(textMatch[2].replace(/<[^>]+>/g, ''));
    if (content) {
      const fontSize = numAttr(attrs, 'font-size', 16);
      const x = numAttr(attrs, 'x', 0);
      const rawY = numAttr(attrs, 'y', fontSize);
      const height = Math.max(18, Math.round(fontSize * 1.4));
      const y = Math.max(0, Math.round(rawY - fontSize));
      const width = Math.max(40, Math.round(content.length * (fontSize * 0.56)));
      const declared = attrs['data-kind'] as PrimitiveKind | undefined;
      const kind: PrimitiveKind =
        declared && VALID_KINDS.has(declared)
          ? declared
          : fontSize >= 20
            ? 'heading'
            : 'text';
      counter += 1;
      textItems.push({
        id: attrs.id || `svg-text-${counter}`,
        x,
        y,
        width,
        height,
        kind,
        label: content,
        zIndex: attrs['data-z'] ? numAttr(attrs, 'data-z', 0) : undefined
      });
    }
    textMatch = textRegex.exec(trimmed);
  }

  const attachableKinds = new Set<PrimitiveKind>(['button', 'badge', 'input', 'select', 'checkbox']);
  for (const txt of textItems) {
    const host = primitives.find(
      (prim) =>
        attachableKinds.has(prim.kind) &&
        !prim.label &&
        txt.x >= prim.x - 6 &&
        txt.x <= prim.x + prim.width + 6 &&
        txt.y >= prim.y - 8 &&
        txt.y <= prim.y + prim.height + 8
    );

    if (host) {
      host.label = txt.label;
    } else {
      primitives.push({
        id: txt.id,
        kind: txt.kind,
        x: txt.x,
        y: txt.y,
        width: txt.width,
        height: txt.height,
        label: txt.label,
        zIndex: txt.zIndex
      });
    }
  }

  if (primitives.length === 0) {
    throw new Error('SVG wireframe produced zero primitives');
  }

  return {
    id: options?.id || svgAttrs.id || 'svg-wireframe',
    name: options?.name || svgAttrs['data-name'] || 'Parsed SVG Wireframe',
    description: 'Compiled from annotated SVG primitives',
    viewportWidth,
    viewportHeight,
    primitives
  };
}
