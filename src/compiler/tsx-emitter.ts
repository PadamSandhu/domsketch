import { EmittedTsx, SemanticNode, WireframeSpec } from '../shared/types';

function toPascalCase(raw: string): string {
  const parts = raw
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) {
    return 'GeneratedView';
  }
  const joined = parts
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
  return /^[A-Za-z]/.test(joined) ? joined : `View${joined}`;
}

function escapeJsxText(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\{/g, '&#123;')
    .replace(/\}/g, '&#125;');
}

function escapeAttr(text: string): string {
  return text.replace(/"/g, '&quot;');
}

function indent(level: number): string {
  return '  '.repeat(level);
}

function collectMetadata(root: SemanticNode): {
  hasForm: boolean;
  repeatingGroups: NonNullable<SemanticNode['repeatingGroup']>[];
} {
  let hasForm = false;
  const repeatingGroups: NonNullable<SemanticNode['repeatingGroup']>[] = [];

  function walk(node: SemanticNode): void {
    if (node.role === 'form') {
      hasForm = true;
    }
    if (node.repeatingGroup) {
      repeatingGroups.push(node.repeatingGroup);
    }
    for (const child of node.children) {
      walk(child);
    }
  }
  walk(root);
  return { hasForm, repeatingGroups };
}

export function emitReactTsx(semanticTree: SemanticNode, spec: WireframeSpec): EmittedTsx {
  const componentName = toPascalCase(spec.name || spec.id);
  const { hasForm, repeatingGroups } = collectMetadata(semanticTree);

  const imports: string[] = [];
  const propFields: string[] = [];
  const lines: string[] = [];

  if (hasForm) {
    imports.push("import type { FormEvent } from 'react';");
    propFields.push('onSubmit?: (event: FormEvent<HTMLFormElement>) => void;');
  }

  for (const group of repeatingGroups) {
    propFields.push(`${group.itemPropName}?: ${group.itemTypeName}[];`);
  }

  if (imports.length > 0) {
    lines.push(...imports, '');
  }

  for (const group of repeatingGroups) {
    lines.push(`export interface ${group.itemTypeName} {`);
    for (const field of group.fields) {
      lines.push(`  ${field.name}: string;`);
    }
    lines.push('}', '');

    lines.push(`const DEFAULT_${group.itemPropName.toUpperCase()}: ${group.itemTypeName}[] = [`);
    for (const item of group.items) {
      const pairs = group.fields
        .map((f) => `${f.name}: '${(item[f.name] ?? f.sample).replace(/'/g, "\\'")}'`)
        .join(', ');
      lines.push(`  { ${pairs} },`);
    }
    lines.push('];', '');
  }

  const propsName = `${componentName}Props`;
  if (propFields.length > 0) {
    lines.push(`export interface ${propsName} {`);
    for (const field of propFields) {
      lines.push(`  ${field}`);
    }
    lines.push('}', '');
  }

  const paramList =
    propFields.length > 0
      ? `{ ${[
          ...(hasForm ? ['onSubmit'] : []),
          ...repeatingGroups.map((g) => `${g.itemPropName} = DEFAULT_${g.itemPropName.toUpperCase()}`)
        ].join(', ')} }: ${propsName}`
      : '';

  lines.push(`export function ${componentName}(${paramList}) {`);
  lines.push('  return (');

  function emitRepeatingCardTemplate(group: NonNullable<SemanticNode['repeatingGroup']>, depth: number): void {
    const pad = indent(depth);
    const classStr = group.fields.length > 0 ? 'rounded-lg border border-slate-200 bg-white p-4 flex flex-col gap-2' : 'rounded-lg border border-slate-200 bg-white p-4';
    lines.push(`${pad}{${group.itemPropName}.map((item, index) => (`);
    lines.push(`${pad}  <article key={index} className="${classStr}">`);
    for (const field of group.fields) {
      if (field.kind === 'heading') {
        lines.push(`${pad}    <h3 className="text-lg font-semibold text-slate-900">{item.${field.name}}</h3>`);
      } else if (field.kind === 'badge') {
        lines.push(`${pad}    <span className="inline-flex w-fit items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">{item.${field.name}}</span>`);
      } else if (field.kind === 'avatar') {
        lines.push(`${pad}    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-700">{item.${field.name}}</span>`);
      } else if (field.kind === 'button') {
        lines.push(`${pad}    <button type="button" className="inline-flex items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white">{item.${field.name}}</button>`);
      } else {
        lines.push(`${pad}    <p className="text-sm text-slate-600">{item.${field.name}}</p>`);
      }
    }
    lines.push(`${pad}  </article>`);
    lines.push(`${pad}))}`);
  }

  function emitNode(node: SemanticNode, depth: number, insideForm: boolean): void {
    const pad = indent(depth);
    const classAttr = node.classes.length > 0 ? ` className="${node.classes.join(' ')}"` : '';

    if (node.role === 'hr') {
      lines.push(`${pad}<hr${classAttr} />`);
      return;
    }

    if (node.role === 'img') {
      const alt = escapeAttr(node.ariaLabel || node.text || 'Illustration');
      lines.push(`${pad}<img src="/placeholder.svg" alt="${alt}"${classAttr} />`);
      return;
    }

    if (node.role === 'input') {
      const idAttr = node.controlId ? ` id="${escapeAttr(node.controlId)}"` : '';
      const typeAttr = ` type="${node.inputType || 'text'}"`;
      const placeholderAttr = node.placeholder ? ` placeholder="${escapeAttr(node.placeholder)}"` : '';
      const ariaAttr = node.ariaLabel ? ` aria-label="${escapeAttr(node.ariaLabel)}"` : '';
      lines.push(`${pad}<input${idAttr}${typeAttr}${placeholderAttr}${ariaAttr}${classAttr} />`);
      return;
    }

    if (node.role === 'select') {
      const idAttr = node.controlId ? ` id="${escapeAttr(node.controlId)}"` : '';
      const ariaAttr = node.ariaLabel ? ` aria-label="${escapeAttr(node.ariaLabel)}"` : '';
      const optionLabel = escapeJsxText(node.text || 'Select an option');
      lines.push(`${pad}<select${idAttr}${ariaAttr}${classAttr}>`);
      lines.push(`${pad}  <option value="">${optionLabel}</option>`);
      lines.push(`${pad}</select>`);
      return;
    }

    if (node.role === 'checkbox') {
      const idAttr = node.controlId ? ` id="${escapeAttr(node.controlId)}"` : '';
      const text = escapeJsxText(node.text || node.ariaLabel || 'Confirm');
      lines.push(`${pad}<label${classAttr}>`);
      lines.push(`${pad}  <input${idAttr} type="checkbox" className="h-4 w-4 rounded border-slate-300" />`);
      lines.push(`${pad}  <span>${text}</span>`);
      lines.push(`${pad}</label>`);
      return;
    }

    if (node.role === 'label') {
      const forAttr = node.htmlFor ? ` htmlFor="${escapeAttr(node.htmlFor)}"` : '';
      const text = escapeJsxText(node.text || 'Field');
      lines.push(`${pad}<label${forAttr}${classAttr}>${text}</label>`);
      return;
    }

    if (node.role === 'button') {
      const lower = (node.text ?? '').toLowerCase();
      const btnType =
        insideForm &&
        (lower.includes('submit') ||
          lower.includes('save') ||
          lower.includes('complete') ||
          lower.includes('order') ||
          lower.includes('create'))
          ? 'submit'
          : 'button';
      const ariaAttr = node.ariaLabel ? ` aria-label="${escapeAttr(node.ariaLabel)}"` : '';
      const label = escapeJsxText(node.text || node.ariaLabel || 'Action');
      lines.push(`${pad}<button type="${btnType}"${ariaAttr}${classAttr}>${label}</button>`);
      return;
    }

    if (node.role === 'table') {
      const caption = escapeJsxText(node.text || 'Data Table');
      lines.push(`${pad}<table${classAttr}>`);
      lines.push(`${pad}  <caption className="sr-only">${caption}</caption>`);
      lines.push(`${pad}  <thead className="bg-slate-50 text-xs uppercase text-slate-600">`);
      lines.push(`${pad}    <tr><th className="px-4 py-3">Item</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Updated</th></tr>`);
      lines.push(`${pad}  </thead>`);
      lines.push(`${pad}  <tbody className="divide-y divide-slate-200">`);
      lines.push(`${pad}    <tr><td className="px-4 py-3">Primary Row</td><td className="px-4 py-3">Active</td><td className="px-4 py-3">Just now</td></tr>`);
      lines.push(`${pad}  </tbody>`);
      lines.push(`${pad}</table>`);
      return;
    }

    const tag = node.role;
    const attrs: string[] = [];
    if (node.controlId && (tag === 'h1' || tag === 'h2' || tag === 'h3')) {
      attrs.push(`id="${escapeAttr(node.controlId)}"`);
    }
    if (node.ariaLabel && tag === 'nav') {
      attrs.push(`aria-label="${escapeAttr(node.ariaLabel)}"`);
    }
    if (tag === 'dialog') {
      attrs.push('open');
      if (node.ariaModal) {
        attrs.push('aria-modal="true"');
      }
      if (node.ariaLabelledBy) {
        attrs.push(`aria-labelledby="${escapeAttr(node.ariaLabelledBy)}"`);
      } else if (node.ariaLabel) {
        attrs.push(`aria-label="${escapeAttr(node.ariaLabel)}"`);
      }
    }
    if (tag === 'form') {
      attrs.push('onSubmit={onSubmit}');
    }
    if (node.classes.length > 0) {
      attrs.push(`className="${node.classes.join(' ')}"`);
    }

    const attrStr = attrs.length > 0 ? ` ${attrs.join(' ')}` : '';

    if (node.repeatingGroup) {
      lines.push(`${pad}<${tag}${attrStr}>`);
      emitRepeatingCardTemplate(node.repeatingGroup, depth + 1);
      lines.push(`${pad}</${tag}>`);
      return;
    }

    if (node.children.length === 0) {
      const content = escapeJsxText(node.text || '');
      lines.push(`${pad}<${tag}${attrStr}>${content}</${tag}>`);
      return;
    }

    lines.push(`${pad}<${tag}${attrStr}>`);
    const nextInsideForm = insideForm || tag === 'form';
    for (const child of node.children) {
      emitNode(child, depth + 1, nextInsideForm);
    }
    lines.push(`${pad}</${tag}>`);
  }

  emitNode(semanticTree, 2, false);
  lines.push('  );', '}');

  const code = lines.join('\n');
  return {
    componentName,
    code,
    imports,
    propFields,
    lineCount: lines.length
  };
}
