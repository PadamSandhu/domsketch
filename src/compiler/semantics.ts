import {
  LayoutNode,
  PrimitiveKind,
  RepeatingFieldSpec,
  RepeatingGroupSpec,
  SemanticNode,
  SemanticRole,
  WireframePrimitive,
  WireframeSpec
} from '../shared/types';

function collectPrimitives(node: LayoutNode): WireframePrimitive[] {
  const out: WireframePrimitive[] = [];
  if (node.primitive) {
    out.push(node.primitive);
  }
  for (const child of node.children) {
    out.push(...collectPrimitives(child));
  }
  return out;
}

function collectLeafKinds(node: LayoutNode): PrimitiveKind[] {
  if (node.children.length === 0 && node.primitive) {
    return [node.primitive.kind];
  }
  const out: PrimitiveKind[] = [];
  for (const child of node.children) {
    out.push(...collectLeafKinds(child));
  }
  return out;
}

function primitiveToRole(kind: PrimitiveKind): SemanticRole {
  switch (kind) {
    case 'heading':
      return 'h2';
    case 'text':
      return 'p';
    case 'button':
      return 'button';
    case 'input':
      return 'input';
    case 'select':
      return 'select';
    case 'checkbox':
      return 'checkbox';
    case 'badge':
    case 'avatar':
      return 'span';
    case 'image':
      return 'img';
    case 'table':
      return 'table';
    case 'divider':
      return 'hr';
    case 'modal':
      return 'dialog';
    case 'box':
    default:
      return 'div';
  }
}

function isTopHeaderBar(node: LayoutNode, spec: WireframeSpec): boolean {
  const label = (node.primitive?.label ?? '').toLowerCase();
  if (label.includes('header')) {
    return true;
  }
  return (
    node.bounds.y <= 32 &&
    node.bounds.height <= 112 &&
    node.bounds.width >= spec.viewportWidth * 0.65 &&
    node.primitive?.kind === 'box'
  );
}

function isLeftAsideRail(node: LayoutNode, spec: WireframeSpec): boolean {
  const label = (node.primitive?.label ?? '').toLowerCase();
  if (label.includes('sidebar') || label.includes('aside')) {
    return true;
  }
  return (
    node.bounds.x <= 40 &&
    node.bounds.width <= spec.viewportWidth * 0.28 &&
    node.bounds.height >= spec.viewportHeight * 0.45 &&
    node.primitive?.kind === 'box'
  );
}

function isBottomFooterBar(node: LayoutNode, spec: WireframeSpec): boolean {
  const label = (node.primitive?.label ?? '').toLowerCase();
  if (label.includes('footer')) {
    return true;
  }
  return (
    node.bounds.y + node.bounds.height >= spec.viewportHeight - 96 &&
    node.bounds.height <= 112 &&
    node.bounds.width >= spec.viewportWidth * 0.65 &&
    node.primitive?.kind === 'box'
  );
}

function isFormSubtree(node: LayoutNode): boolean {
  if (node.primitive?.kind === 'modal') {
    return false;
  }
  const prims = collectPrimitives(node);
  const controlCount = prims.filter(
    (p) => p.kind === 'input' || p.kind === 'select' || p.kind === 'checkbox'
  ).length;
  const hasSubmitButton = prims.some((p) => p.kind === 'button');
  if (!(controlCount >= 2 || (controlCount >= 1 && hasSubmitButton && prims.length <= 16))) {
    return false;
  }
  const childOwnsAllControls = node.children.some((child) => {
    const childControls = collectPrimitives(child).filter(
      (p) => p.kind === 'input' || p.kind === 'select' || p.kind === 'checkbox'
    ).length;
    return childControls === controlCount && childControls > 0;
  });
  return !childOwnsAllControls;
}

function extractCardSignature(node: LayoutNode): string {
  return collectLeafKinds(node).join('|');
}

function extractRepeatingGroup(node: LayoutNode, groupIndex: number): RepeatingGroupSpec | undefined {
  if (node.children.length < 3) {
    return undefined;
  }
  const sig0 = extractCardSignature(node.children[0]);
  if (!sig0) {
    return undefined;
  }
  const allMatch = node.children.every((child) => extractCardSignature(child) === sig0);
  if (!allMatch) {
    return undefined;
  }

  const firstPrims = collectPrimitives(node.children[0]).filter((p) => p.kind !== 'box');
  if (firstPrims.length === 0) {
    return undefined;
  }

  const kindCounts = new Map<PrimitiveKind, number>();
  const fields: RepeatingFieldSpec[] = firstPrims.map((prim) => {
    const count = (kindCounts.get(prim.kind) ?? 0) + 1;
    kindCounts.set(prim.kind, count);
    const baseName =
      prim.kind === 'heading'
        ? 'title'
        : prim.kind === 'text'
          ? 'subtitle'
          : prim.kind === 'badge'
            ? 'badge'
            : prim.kind === 'avatar'
              ? 'initials'
              : prim.kind === 'button'
                ? 'actionLabel'
                : 'value';
    const name = count === 1 ? baseName : `${baseName}${count}`;
    return {
      name,
      kind: prim.kind,
      sample: prim.label || prim.placeholder || prim.id
    };
  });

  const items = node.children.map((child) => {
    const childPrims = collectPrimitives(child).filter((p) => p.kind !== 'box');
    const record: Record<string, string> = {};
    fields.forEach((field, idx) => {
      const prim = childPrims[idx];
      record[field.name] = prim?.label || prim?.placeholder || field.sample;
    });
    return record;
  });

  const suffix = groupIndex > 1 ? String(groupIndex) : '';
  return {
    itemPropName: `cards${suffix}`,
    itemTypeName: `CardItem${suffix}`,
    fields,
    items
  };
}

export function buildSemanticTree(layoutTree: LayoutNode, spec: WireframeSpec): SemanticNode {
  let idCounter = 0;
  let hasMain = false;
  let repeatingGroupCounter = 0;

  function nextId(role: SemanticRole): string {
    idCounter += 1;
    return `sem-${role}-${idCounter}`;
  }

  function convertNode(node: LayoutNode, depth: number, insideForm = false): SemanticNode {
    const prim = node.primitive;
    let role: SemanticRole = prim ? primitiveToRole(prim.kind) : 'div';

    if (prim?.kind === 'modal') {
      role = 'dialog';
    } else if (depth > 0 && isTopHeaderBar(node, spec)) {
      role = 'header';
    } else if (depth > 0 && isLeftAsideRail(node, spec)) {
      role = 'aside';
    } else if (depth > 0 && isBottomFooterBar(node, spec)) {
      role = 'footer';
    } else if (depth > 0 && !insideForm && node.children.length > 0 && isFormSubtree(node)) {
      role = 'form';
    } else if (
      depth > 0 &&
      !hasMain &&
      node.children.length > 0 &&
      node.bounds.width >= spec.viewportWidth * 0.45 &&
      node.bounds.height >= spec.viewportHeight * 0.35
    ) {
      role = 'main';
      hasMain = true;
    } else if (prim?.kind === 'box' && node.children.length > 0 && depth <= 2) {
      role = 'section';
    }

    const nextInsideForm = insideForm || role === 'form';
    const children = node.children.map((child) => convertNode(child, depth + 1, nextInsideForm));

    if (role === 'header') {
      const wrapHeaderNav = (list: SemanticNode[]): boolean => {
        const linkChildren = list.filter((c) => c.role === 'p' || c.role === 'span');
        if (linkChildren.length < 2) {
          return false;
        }
        const otherChildren = list.filter((c) => c.role !== 'p' && c.role !== 'span');
        const navNode: SemanticNode = {
          id: nextId('nav'),
          layoutNodeId: `${node.id}-nav`,
          role: 'nav',
          bounds: node.bounds,
          ariaLabel: 'Primary navigation',
          classes: ['flex', 'items-center', 'gap-6'],
          children: linkChildren
        };
        const ordered = [...otherChildren];
        const insertAt = list.length === children.length ? Math.min(1, ordered.length) : 0;
        ordered.splice(insertAt, 0, navNode);
        list.splice(0, list.length, ...ordered);
        return true;
      };

      if (!wrapHeaderNav(children)) {
        for (const sub of children) {
          if (sub.role === 'div' && wrapHeaderNav(sub.children)) {
            break;
          }
        }
      }
    }

    if (role === 'aside' && children.length > 0) {
      const navNode: SemanticNode = {
        id: nextId('nav'),
        layoutNodeId: `${node.id}-nav`,
        role: 'nav',
        bounds: node.bounds,
        ariaLabel: 'Sidebar navigation',
        classes: ['flex', 'flex-col', 'gap-2'],
        children: [...children]
      };
      children.splice(0, children.length, navNode);
    }

    let repeatingGroup: RepeatingGroupSpec | undefined;
    if (node.axis === 'grid' && node.children.length >= 3) {
      repeatingGroupCounter += 1;
      repeatingGroup = extractRepeatingGroup(node, repeatingGroupCounter);
    }

    const semNode: SemanticNode = {
      id: nextId(role),
      layoutNodeId: node.id,
      role,
      bounds: { ...node.bounds },
      sourcePrimitiveId: prim?.id,
      text: prim?.label,
      placeholder: prim?.placeholder,
      classes: [...node.tailwindClasses],
      children,
      repeatingGroup
    };

    if (role === 'h2') {
      semNode.headingLevel = 2;
    }
    if (role === 'dialog') {
      semNode.ariaModal = true;
    }
    if (role === 'input') {
      const hint = `${prim?.label ?? ''} ${prim?.placeholder ?? ''}`.toLowerCase();
      semNode.inputType =
        hint.includes('email') || hint.includes('@')
          ? 'email'
          : hint.includes('password')
            ? 'password'
            : 'text';
    }

    return semNode;
  }

  const root = convertNode(layoutTree, 0);
  if (!hasMain) {
    const contentChild = root.children.find(
      (c) => c.role === 'section' || c.role === 'div' || c.role === 'form'
    );
    if (contentChild && contentChild.role !== 'form') {
      contentChild.role = 'main';
      hasMain = true;
    }
  }

  return root;
}
