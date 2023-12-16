import { A11yAnnotation, SemanticNode } from '../shared/types';

function slugify(text: string): string {
  const cleaned = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'field';
}

function isFormControl(node: SemanticNode): boolean {
  return node.role === 'input' || node.role === 'select' || node.role === 'checkbox';
}

function flattenTextNodes(nodes: SemanticNode[]): SemanticNode[] {
  const out: SemanticNode[] = [];
  for (const node of nodes) {
    if (node.role === 'p' || node.role === 'span' || node.role === 'label') {
      out.push(node);
    } else if (node.role === 'div' && node.children.length > 0) {
      out.push(...flattenTextNodes(node.children));
    }
  }
  return out;
}

export function applyA11yFixes(root: SemanticNode): A11yAnnotation[] {
  const annotations: A11yAnnotation[] = [];
  const usedControlIds = new Set<string>();

  function uniqueControlId(base: string): string {
    let candidate = slugify(base);
    let idx = 1;
    while (usedControlIds.has(candidate)) {
      idx += 1;
      candidate = `${slugify(base)}-${idx}`;
    }
    usedControlIds.add(candidate);
    return candidate;
  }

  const allHeadings: Array<{ node: SemanticNode; inMain: boolean }> = [];
  function collectHeadings(node: SemanticNode, inMain: boolean): void {
    const nextInMain = inMain || node.role === 'main' || node.role === 'form';
    if (node.role === 'h1' || node.role === 'h2' || node.role === 'h3') {
      allHeadings.push({ node, inMain: nextInMain });
    }
    for (const child of node.children) {
      collectHeadings(child, nextInMain);
    }
  }
  collectHeadings(root, false);

  if (allHeadings.length > 0) {
    const primary = allHeadings.find((h) => h.inMain) ?? allHeadings[0];
    let assignedH1 = false;
    for (const entry of allHeadings) {
      if (!assignedH1 && entry.node === primary.node) {
        entry.node.role = 'h1';
        entry.node.headingLevel = 1;
        assignedH1 = true;
        annotations.push({
          nodeId: entry.node.id,
          rule: 'heading-hierarchy',
          detail: `Promoted "${entry.node.text ?? entry.node.id}" to primary <h1>`
        });
      } else {
        entry.node.role = 'h2';
        entry.node.headingLevel = 2;
      }
    }
  }

  function pairLabelsAndControls(node: SemanticNode): void {
    const children = node.children;
    for (let i = 0; i < children.length; i += 1) {
      const child = children[i];
      if (child.role === 'input' || child.role === 'select') {
        const prev = i > 0 ? children[i - 1] : null;
        const prevTexts = prev && (prev.role === 'p' || prev.role === 'span' || prev.role === 'label')
          ? [prev]
          : prev && prev.role === 'div'
            ? flattenTextNodes([prev])
            : [];

        const labelNode = prevTexts.find((t) => {
          const dy = child.bounds.y - (t.bounds.y + t.bounds.height);
          const dx = Math.abs(child.bounds.x - t.bounds.x);
          return dy >= -8 && dy <= 44 && dx <= 48 && Boolean(t.text);
        });

        const baseName =
          labelNode?.text || child.placeholder || child.text || child.sourcePrimitiveId || 'input';
        const controlId = child.controlId || uniqueControlId(baseName);
        child.controlId = controlId;

        if (labelNode && labelNode.text) {
          labelNode.role = 'label';
          labelNode.htmlFor = controlId;
          labelNode.classes = ['block', 'text-sm', 'font-medium', 'text-slate-700'];
          if (child.role === 'input') {
            const lowerLbl = labelNode.text.toLowerCase();
            if (lowerLbl.includes('email')) {
              child.inputType = 'email';
            } else if (lowerLbl.includes('password')) {
              child.inputType = 'password';
            }
          }
          annotations.push({
            nodeId: child.id,
            rule: 'form-label-association',
            detail: `Linked <label htmlFor="${controlId}"> to control "${child.id}"`
          });
        } else if (!child.ariaLabel) {
          child.ariaLabel = child.placeholder || child.text || 'Text input';
          annotations.push({
            nodeId: child.id,
            rule: 'input-aria-label',
            detail: `Added aria-label="${child.ariaLabel}" to unlabeled ${child.role}`
          });
        }
      } else if (child.role === 'checkbox') {
        const controlId = child.controlId || uniqueControlId(child.text || 'checkbox');
        child.controlId = controlId;
        if (!child.text && !child.ariaLabel) {
          child.ariaLabel = 'Toggle option';
        }
      }

      if (child.children.length > 0) {
        pairLabelsAndControls(child);
      }
    }

    if (isFormControl(node) && !node.controlId) {
      node.controlId = uniqueControlId(node.placeholder || node.text || node.role);
    }
  }
  pairLabelsAndControls(root);

  let navCounter = 0;
  function enforceInteractiveAndLandmarks(node: SemanticNode): void {
    if (node.role === 'button') {
      if (!node.text && !node.ariaLabel) {
        node.ariaLabel = 'Action button';
        annotations.push({
          nodeId: node.id,
          rule: 'button-name',
          detail: 'Added fallback aria-label to icon-only button'
        });
      }
    } else if (node.role === 'img' && !node.ariaLabel) {
      node.ariaLabel = node.text || 'Wireframe illustration';
      annotations.push({
        nodeId: node.id,
        rule: 'img-alt',
        detail: `Added alt text "${node.ariaLabel}"`
      });
    } else if (node.role === 'nav') {
      navCounter += 1;
      if (!node.ariaLabel) {
        node.ariaLabel = navCounter === 1 ? 'Primary navigation' : `Navigation ${navCounter}`;
      }
    } else if (node.role === 'dialog') {
      node.ariaModal = true;
      const heading = node.children.find((c) => c.role === 'h1' || c.role === 'h2' || c.role === 'h3');
      if (heading) {
        const headingId = uniqueControlId(`${node.id}-title`);
        heading.controlId = headingId;
        node.ariaLabelledBy = headingId;
        annotations.push({
          nodeId: node.id,
          rule: 'dialog-labelledby',
          detail: `Bound <dialog aria-labelledby="${headingId}">`
        });
      } else if (!node.ariaLabel) {
        node.ariaLabel = node.text || 'Modal dialog';
      }
    }

    for (const child of node.children) {
      enforceInteractiveAndLandmarks(child);
    }
  }
  enforceInteractiveAndLandmarks(root);

  return annotations;
}
