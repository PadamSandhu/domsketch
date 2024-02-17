import { WireframeSpec } from './types';

export const PRESET_WIREFRAMES: WireframeSpec[] = [
  {
    id: 'checkout-flow',
    name: 'Checkout & Payment Flow',
    description: 'Two-column commerce checkout with top navigation bar, labeled shipping form, and order summary panel.',
    viewportWidth: 1200,
    viewportHeight: 820,
    primitives: [
      { id: 'hdr-bg', kind: 'box', x: 0, y: 0, width: 1200, height: 64, label: 'header-bar' },
      { id: 'hdr-brand', kind: 'heading', x: 24, y: 18, width: 180, height: 28, label: 'Northstar Store' },
      { id: 'hdr-nav-1', kind: 'text', x: 780, y: 20, width: 80, height: 24, label: 'Catalog' },
      { id: 'hdr-nav-2', kind: 'text', x: 884, y: 20, width: 80, height: 24, label: 'Orders' },
      { id: 'hdr-cart-btn', kind: 'button', x: 1016, y: 14, width: 148, height: 36, label: 'Cart (2)' },

      { id: 'main-wrap', kind: 'box', x: 48, y: 96, width: 1104, height: 660, label: 'checkout-main' },
      { id: 'form-panel', kind: 'box', x: 64, y: 112, width: 660, height: 628, label: 'shipping-panel' },
      { id: 'form-title', kind: 'heading', x: 88, y: 136, width: 320, height: 32, label: 'Shipping & Payment' },
      { id: 'lbl-name', kind: 'text', x: 88, y: 188, width: 180, height: 20, label: 'Full Name' },
      { id: 'inp-name', kind: 'input', x: 88, y: 214, width: 588, height: 42, placeholder: 'Alex Rivera' },
      { id: 'lbl-email', kind: 'text', x: 88, y: 274, width: 180, height: 20, label: 'Receipt Email' },
      { id: 'inp-email', kind: 'input', x: 88, y: 300, width: 588, height: 42, placeholder: 'alex@northstar.dev' },
      { id: 'lbl-region', kind: 'text', x: 88, y: 360, width: 180, height: 20, label: 'Shipping Region' },
      { id: 'sel-region', kind: 'select', x: 88, y: 386, width: 588, height: 42, label: 'United States' },
      { id: 'lbl-card', kind: 'text', x: 88, y: 446, width: 180, height: 20, label: 'Card Number' },
      { id: 'inp-card', kind: 'input', x: 88, y: 472, width: 588, height: 42, placeholder: '4242 4242 4242 4242' },
      { id: 'chk-save', kind: 'checkbox', x: 88, y: 536, width: 360, height: 24, label: 'Save payment method for next order' },
      { id: 'btn-submit', kind: 'button', x: 88, y: 588, width: 220, height: 44, label: 'Complete Order' },

      { id: 'summary-panel', kind: 'box', x: 756, y: 112, width: 372, height: 340, label: 'order-summary' },
      { id: 'sum-title', kind: 'heading', x: 780, y: 136, width: 220, height: 28, label: 'Order Summary' },
      { id: 'sum-sub', kind: 'text', x: 780, y: 188, width: 324, height: 24, label: 'Subtotal: $184.00' },
      { id: 'sum-ship', kind: 'text', x: 780, y: 228, width: 324, height: 24, label: 'Express Shipping: $12.00' },
      { id: 'sum-div', kind: 'divider', x: 780, y: 272, width: 324, height: 2 },
      { id: 'sum-total', kind: 'heading', x: 780, y: 294, width: 324, height: 28, label: 'Total: $196.00' },
      { id: 'sum-badge', kind: 'badge', x: 780, y: 344, width: 180, height: 28, label: 'Verified Merchant' }
    ]
  },
  {
    id: 'analytics-kpi',
    name: 'Telemetry KPI Dashboard',
    description: 'Sidebar-rail observability console with 4-column KPI grid and recent service deployments table.',
    viewportWidth: 1280,
    viewportHeight: 860,
    primitives: [
      { id: 'top-bar', kind: 'box', x: 0, y: 0, width: 1280, height: 64, label: 'header-bar' },
      { id: 'top-title', kind: 'heading', x: 24, y: 18, width: 220, height: 28, label: 'Telemetry Core' },
      { id: 'top-search', kind: 'input', x: 420, y: 14, width: 380, height: 36, placeholder: 'Filter services or clusters' },
      { id: 'top-avatar', kind: 'avatar', x: 1212, y: 14, width: 36, height: 36, label: 'AS' },

      { id: 'aside-rail', kind: 'box', x: 0, y: 64, width: 232, height: 796, label: 'sidebar-nav' },
      { id: 'nav-overview', kind: 'text', x: 24, y: 96, width: 184, height: 28, label: 'Overview' },
      { id: 'nav-latency', kind: 'text', x: 24, y: 140, width: 184, height: 28, label: 'Latency' },
      { id: 'nav-alerts', kind: 'text', x: 24, y: 184, width: 184, height: 28, label: 'Incidents' },
      { id: 'nav-audit', kind: 'text', x: 24, y: 228, width: 184, height: 28, label: 'Audit Logs' },

      { id: 'dash-main', kind: 'box', x: 256, y: 88, width: 1000, height: 740, label: 'dashboard-main' },
      { id: 'dash-h1', kind: 'heading', x: 280, y: 112, width: 360, height: 32, label: 'Cluster Performance' },

      { id: 'kpi-1', kind: 'box', x: 280, y: 168, width: 220, height: 128, label: 'kpi-card-1' },
      { id: 'kpi-1-lbl', kind: 'text', x: 296, y: 184, width: 160, height: 20, label: 'Requests / sec' },
      { id: 'kpi-1-val', kind: 'heading', x: 296, y: 216, width: 140, height: 32, label: '48,290' },
      { id: 'kpi-1-bdg', kind: 'badge', x: 296, y: 258, width: 88, height: 22, label: '+12.4%' },

      { id: 'kpi-2', kind: 'box', x: 524, y: 168, width: 220, height: 128, label: 'kpi-card-2' },
      { id: 'kpi-2-lbl', kind: 'text', x: 540, y: 184, width: 160, height: 20, label: 'P95 Latency' },
      { id: 'kpi-2-val', kind: 'heading', x: 540, y: 216, width: 140, height: 32, label: '24.6 ms' },
      { id: 'kpi-2-bdg', kind: 'badge', x: 540, y: 258, width: 88, height: 22, label: '-3.1%' },

      { id: 'kpi-3', kind: 'box', x: 768, y: 168, width: 220, height: 128, label: 'kpi-card-3' },
      { id: 'kpi-3-lbl', kind: 'text', x: 784, y: 184, width: 160, height: 20, label: 'Error Budget' },
      { id: 'kpi-3-val', kind: 'heading', x: 784, y: 216, width: 140, height: 32, label: '99.98%' },
      { id: 'kpi-3-bdg', kind: 'badge', x: 784, y: 258, width: 88, height: 22, label: 'Healthy' },

      { id: 'kpi-4', kind: 'box', x: 1012, y: 168, width: 220, height: 128, label: 'kpi-card-4' },
      { id: 'kpi-4-lbl', kind: 'text', x: 1028, y: 184, width: 160, height: 20, label: 'Active Nodes' },
      { id: 'kpi-4-val', kind: 'heading', x: 1028, y: 216, width: 140, height: 32, label: '142' },
      { id: 'kpi-4-bdg', kind: 'badge', x: 1028, y: 258, width: 88, height: 22, label: '+4 pods' },

      { id: 'deploy-table', kind: 'table', x: 280, y: 324, width: 952, height: 320, label: 'Recent Service Deployments' }
    ]
  },
  {
    id: 'workspace-settings',
    name: 'Workspace Settings & Confirmation Dialog',
    description: 'Settings view with sidebar navigation, labeled preference controls, and a modal confirmation dialog overlay.',
    viewportWidth: 1200,
    viewportHeight: 820,
    primitives: [
      { id: 'ws-hdr', kind: 'box', x: 0, y: 0, width: 1200, height: 64, label: 'header-bar' },
      { id: 'ws-brand', kind: 'heading', x: 24, y: 18, width: 210, height: 28, label: 'LedgerFlow Admin' },
      { id: 'ws-save-hdr', kind: 'button', x: 1032, y: 14, width: 140, height: 36, label: 'Publish' },

      { id: 'ws-rail', kind: 'box', x: 0, y: 64, width: 224, height: 756, label: 'sidebar-nav' },
      { id: 'ws-link-1', kind: 'text', x: 24, y: 96, width: 176, height: 26, label: 'General' },
      { id: 'ws-link-2', kind: 'text', x: 24, y: 138, width: 176, height: 26, label: 'API Tokens' },
      { id: 'ws-link-3', kind: 'text', x: 24, y: 180, width: 176, height: 26, label: 'Webhooks' },

      { id: 'ws-main', kind: 'box', x: 256, y: 96, width: 904, height: 640, label: 'settings-main' },
      { id: 'ws-h1', kind: 'heading', x: 288, y: 120, width: 320, height: 32, label: 'Organization Profile' },
      { id: 'ws-lbl-org', kind: 'text', x: 288, y: 176, width: 180, height: 20, label: 'Workspace Name' },
      { id: 'ws-inp-org', kind: 'input', x: 288, y: 202, width: 480, height: 40, placeholder: 'Northstar Core' },
      { id: 'ws-lbl-tz', kind: 'text', x: 288, y: 264, width: 180, height: 20, label: 'Default Timezone' },
      { id: 'ws-sel-tz', kind: 'select', x: 288, y: 290, width: 480, height: 40, label: 'America/Chicago (UTC-6)' },
      { id: 'ws-chk-mfa', kind: 'checkbox', x: 288, y: 356, width: 360, height: 24, label: 'Enforce hardware MFA for admins' },
      { id: 'ws-btn-save', kind: 'button', x: 288, y: 408, width: 180, height: 42, label: 'Save Changes' },

      { id: 'ws-modal', kind: 'modal', x: 380, y: 488, width: 460, height: 208, zIndex: 40, label: 'Confirm Key Rotation' },
      { id: 'ws-modal-h2', kind: 'heading', x: 404, y: 512, width: 280, height: 26, zIndex: 41, label: 'Confirm Key Rotation' },
      { id: 'ws-modal-txt', kind: 'text', x: 404, y: 552, width: 412, height: 44, zIndex: 41, label: 'Rotating signing keys invalidates active sessions immediately.' },
      { id: 'ws-modal-cancel', kind: 'button', x: 404, y: 620, width: 120, height: 40, zIndex: 41, label: 'Cancel' },
      { id: 'ws-modal-ok', kind: 'button', x: 544, y: 620, width: 148, height: 40, zIndex: 41, label: 'Rotate Keys' }
    ]
  },
  {
    id: 'sprint-kanban',
    name: 'Engineering Sprint Board',
    description: '3-column kanban board with filter bar, task cards, priority badges, and assignee avatars.',
    viewportWidth: 1280,
    viewportHeight: 820,
    primitives: [
      { id: 'kb-hdr', kind: 'box', x: 0, y: 0, width: 1280, height: 64, label: 'header-bar' },
      { id: 'kb-title', kind: 'heading', x: 24, y: 18, width: 240, height: 28, label: 'Sprint 42 Board' },
      { id: 'kb-filter', kind: 'badge', x: 880, y: 20, width: 120, height: 26, label: 'Cycle: Active' },
      { id: 'kb-new', kind: 'button', x: 1096, y: 14, width: 152, height: 36, label: 'New Task' },

      { id: 'kb-main', kind: 'box', x: 32, y: 92, width: 1216, height: 688, label: 'kanban-board' },
      { id: 'lane-1', kind: 'box', x: 48, y: 112, width: 376, height: 640, label: 'lane-backlog' },
      { id: 'lane-1-h', kind: 'heading', x: 68, y: 132, width: 160, height: 26, label: 'Backlog' },
      { id: 'card-1a', kind: 'box', x: 68, y: 176, width: 336, height: 124, label: 'task-card-1' },
      { id: 'card-1a-t', kind: 'heading', x: 84, y: 192, width: 260, height: 24, label: 'AST Token Quantizer' },
      { id: 'card-1a-b', kind: 'badge', x: 84, y: 228, width: 72, height: 22, label: 'Compiler' },
      { id: 'card-1a-a', kind: 'avatar', x: 356, y: 252, width: 32, height: 32, label: 'PS' },

      { id: 'lane-2', kind: 'box', x: 452, y: 112, width: 376, height: 640, label: 'lane-progress' },
      { id: 'lane-2-h', kind: 'heading', x: 472, y: 132, width: 160, height: 26, label: 'In Progress' },
      { id: 'card-2a', kind: 'box', x: 472, y: 176, width: 336, height: 124, label: 'task-card-2' },
      { id: 'card-2a-t', kind: 'heading', x: 488, y: 192, width: 260, height: 24, label: 'IoU Bipartite Matcher' },
      { id: 'card-2a-b', kind: 'badge', x: 488, y: 228, width: 72, height: 22, label: 'Eval' },
      { id: 'card-2a-a', kind: 'avatar', x: 760, y: 252, width: 32, height: 32, label: 'MR' },

      { id: 'lane-3', kind: 'box', x: 856, y: 112, width: 376, height: 640, label: 'lane-review' },
      { id: 'lane-3-h', kind: 'heading', x: 876, y: 132, width: 160, height: 26, label: 'In Review' },
      { id: 'card-3a', kind: 'box', x: 876, y: 176, width: 336, height: 124, label: 'task-card-3' },
      { id: 'card-3a-t', kind: 'heading', x: 892, y: 192, width: 260, height: 24, label: 'ARIA Landmark Pass' },
      { id: 'card-3a-b', kind: 'badge', x: 892, y: 228, width: 72, height: 22, label: 'A11y' },
      { id: 'card-3a-a', kind: 'avatar', x: 1164, y: 252, width: 32, height: 32, label: 'KL' }
    ]
  }
];

export const SAMPLE_WIREFRAME_SVG = `<svg viewBox="0 0 960 640" width="960" height="640" xmlns="http://www.w3.org/2000/svg">
  <rect id="hdr" data-kind="box" data-label="header-bar" x="0" y="0" width="960" height="64" rx="0" />
  <text x="24" y="40" data-kind="heading">Relay Docs</text>
  <rect id="hdr-cta" data-kind="button" data-label="Sign In" x="804" y="14" width="128" height="36" rx="8" />
  <rect id="hero" data-kind="box" data-label="hero-section" x="48" y="96" width="864" height="220" rx="12" />
  <text x="80" y="148" data-kind="heading">Deterministic UI Compilation</text>
  <text x="80" y="192" data-kind="text">Convert bounding boxes and SVG wireframes into semantic TSX.</text>
  <rect id="hero-btn" data-kind="button" data-label="Launch Studio" x="80" y="236" width="180" height="44" rx="8" />
  <rect id="card-1" data-kind="box" data-label="feature-1" x="48" y="344" width="272" height="200" rx="10" />
  <text x="72" y="388" data-kind="heading">XY-Cut Solver</text>
  <rect id="card-2" data-kind="box" data-label="feature-2" x="344" y="344" width="272" height="200" rx="10" />
  <text x="368" y="388" data-kind="heading">Grid Tracks</text>
  <rect id="card-3" data-kind="box" data-label="feature-3" x="640" y="344" width="272" height="200" rx="10" />
  <text x="664" y="388" data-kind="heading">A11y Audit</text>
</svg>`;

export function getPresetById(id: string): WireframeSpec | undefined {
  return PRESET_WIREFRAMES.find((preset) => preset.id === id);
}
