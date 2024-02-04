import { A11yAuditIssue, A11yAuditResult, SemanticNode } from '../shared/types';

export function auditAccessibility(root: SemanticNode): A11yAuditResult {
  const issues: A11yAuditIssue[] = [];
  const labelTargets = new Set<string>();
  const headingLevels: Array<{ id: string; level: number }> = [];
  const controls: SemanticNode[] = [];
  const buttons: SemanticNode[] = [];
  let mainCount = 0;

  function collect(node: SemanticNode): void {
    if (node.role === 'label' && node.htmlFor) {
      labelTargets.add(node.htmlFor);
    }
    if (node.role === 'h1') {
      headingLevels.push({ id: node.id, level: 1 });
    } else if (node.role === 'h2') {
      headingLevels.push({ id: node.id, level: 2 });
    } else if (node.role === 'h3') {
      headingLevels.push({ id: node.id, level: 3 });
    }
    if (node.role === 'input' || node.role === 'select' || node.role === 'checkbox') {
      controls.push(node);
    }
    if (node.role === 'button') {
      buttons.push(node);
    }
    if (node.role === 'main') {
      mainCount += 1;
    }
    if (node.role === 'nav' && !node.ariaLabel) {
      issues.push({
        severity: 'warning',
        rule: 'nav-aria-label',
        nodeId: node.id,
        message: 'Navigation landmark is missing an accessible aria-label.'
      });
    }
    if (node.role === 'img' && !node.ariaLabel) {
      issues.push({
        severity: 'error',
        rule: 'img-alt',
        nodeId: node.id,
        message: 'Image element is missing alt text.'
      });
    }
    if (node.role === 'dialog') {
      if (!node.ariaModal || (!node.ariaLabelledBy && !node.ariaLabel)) {
        issues.push({
          severity: 'error',
          rule: 'dialog-accessible-name',
          nodeId: node.id,
          message: 'Dialog landmark must specify aria-modal and an accessible title.'
        });
      }
    }
    for (const child of node.children) {
      collect(child);
    }
  }

  collect(root);

  let headingErrors = 0;
  const h1Count = headingLevels.filter((h) => h.level === 1).length;
  if (headingLevels.length > 0 && h1Count === 0) {
    headingErrors += 1;
    issues.push({
      severity: 'error',
      rule: 'heading-h1-required',
      nodeId: headingLevels[0].id,
      message: 'Document has headings but lacks a primary <h1>.'
    });
  } else if (h1Count > 1) {
    headingErrors += h1Count - 1;
    issues.push({
      severity: 'error',
      rule: 'heading-single-h1',
      nodeId: headingLevels.find((h) => h.level === 1)?.id || root.id,
      message: `Expected single <h1>, found ${h1Count}.`
    });
  }

  for (let i = 1; i < headingLevels.length; i += 1) {
    if (headingLevels[i].level - headingLevels[i - 1].level > 1) {
      headingErrors += 1;
      issues.push({
        severity: 'error',
        rule: 'heading-no-skip',
        nodeId: headingLevels[i].id,
        message: `Heading level jumped from h${headingLevels[i - 1].level} to h${headingLevels[i].level}.`
      });
    }
  }

  let missingInputLabels = 0;
  let labeledControls = 0;
  for (const ctrl of controls) {
    const hasHtmlLabel = Boolean(ctrl.controlId && labelTargets.has(ctrl.controlId));
    const hasCheckboxText = ctrl.role === 'checkbox' && Boolean(ctrl.text && ctrl.text.trim());
    const hasAria = Boolean(ctrl.ariaLabel && ctrl.ariaLabel.trim());
    if (hasHtmlLabel || hasCheckboxText || hasAria) {
      labeledControls += 1;
    } else {
      missingInputLabels += 1;
      issues.push({
        severity: 'error',
        rule: 'control-label',
        nodeId: ctrl.id,
        message: `Form control "${ctrl.id}" has no <label htmlFor> or aria-label.`
      });
    }
  }

  let unnamedButtons = 0;
  for (const btn of buttons) {
    const hasName = Boolean((btn.text && btn.text.trim()) || (btn.ariaLabel && btn.ariaLabel.trim()));
    if (!hasName) {
      unnamedButtons += 1;
      issues.push({
        severity: 'error',
        rule: 'button-name',
        nodeId: btn.id,
        message: `Button "${btn.id}" lacks visible text or aria-label.`
      });
    }
  }

  let landmarkIssues = 0;
  if (mainCount > 1) {
    landmarkIssues += 1;
    issues.push({
      severity: 'error',
      rule: 'unique-main',
      nodeId: root.id,
      message: `Expected at most one <main> landmark, found ${mainCount}.`
    });
  }

  const errorCount = issues.filter((i) => i.severity === 'error').length;
  const warningCount = issues.filter((i) => i.severity === 'warning').length;
  const score = Math.max(0, Math.min(100, 100 - errorCount * 15 - warningCount * 5));

  return {
    score,
    passed: errorCount === 0,
    headingErrors,
    missingInputLabels,
    unnamedButtons,
    landmarkIssues,
    totalControls: controls.length,
    labeledControls,
    issues
  };
}
