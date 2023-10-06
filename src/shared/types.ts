export type PrimitiveKind =
  | 'box'
  | 'text'
  | 'heading'
  | 'button'
  | 'input'
  | 'select'
  | 'checkbox'
  | 'badge'
  | 'avatar'
  | 'image'
  | 'table'
  | 'divider'
  | 'modal';

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface WireframePrimitive extends BoundingBox {
  id: string;
  kind: PrimitiveKind;
  label?: string;
  placeholder?: string;
  zIndex?: number;
  meta?: Record<string, string | number | boolean>;
}

export interface WireframeSpec {
  id: string;
  name: string;
  description?: string;
  viewportWidth: number;
  viewportHeight: number;
  primitives: WireframePrimitive[];
}

export interface SceneNode {
  id: string;
  primitive: WireframePrimitive;
  bounds: BoundingBox;
  children: SceneNode[];
  depth: number;
}

export type SplitAxis = 'x' | 'y' | 'grid' | 'leaf' | 'stack';

export interface SplitLine {
  id: string;
  axis: 'horizontal' | 'vertical';
  position: number;
  start: number;
  end: number;
  depth: number;
}

export interface GridTrackSpec {
  columns: number;
  rows: number;
  colGapPx: number;
  rowGapPx: number;
  colWidths: number[];
  responsiveClass: string;
  gapClass: string;
}

export interface PaddingBox {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface LayoutNode {
  id: string;
  bounds: BoundingBox;
  axis: SplitAxis;
  justifyBetween?: boolean;
  paddingPx: PaddingBox;
  gapPx: number;
  gridSpec?: GridTrackSpec;
  primitive?: WireframePrimitive;
  children: LayoutNode[];
  tailwindClasses: string[];
}

export type SemanticRole =
  | 'header'
  | 'nav'
  | 'aside'
  | 'main'
  | 'section'
  | 'form'
  | 'dialog'
  | 'footer'
  | 'table'
  | 'div'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'p'
  | 'button'
  | 'input'
  | 'select'
  | 'checkbox'
  | 'label'
  | 'img'
  | 'hr'
  | 'span';

export interface A11yAnnotation {
  nodeId: string;
  rule: string;
  detail: string;
}

export interface RepeatingFieldSpec {
  name: string;
  kind: PrimitiveKind;
  sample: string;
}

export interface RepeatingGroupSpec {
  itemPropName: string;
  itemTypeName: string;
  fields: RepeatingFieldSpec[];
  items: Array<Record<string, string>>;
}

export interface SemanticNode {
  id: string;
  layoutNodeId: string;
  role: SemanticRole;
  bounds: BoundingBox;
  sourcePrimitiveId?: string;
  text?: string;
  placeholder?: string;
  htmlFor?: string;
  controlId?: string;
  inputType?: string;
  ariaLabel?: string;
  ariaModal?: boolean;
  ariaLabelledBy?: string;
  headingLevel?: 1 | 2 | 3;
  classes: string[];
  children: SemanticNode[];
  repeatingGroup?: RepeatingGroupSpec;
}

export interface EmittedTsx {
  componentName: string;
  code: string;
  imports: string[];
  propFields: string[];
  lineCount: number;
}

export interface ProjectedBox {
  id: string;
  sourcePrimitiveId?: string;
  role: SemanticRole;
  bounds: BoundingBox;
  label?: string;
}

export interface CompiledOutput {
  spec: WireframeSpec;
  sceneRoots: SceneNode[];
  layoutTree: LayoutNode;
  splitLines: SplitLine[];
  semanticTree: SemanticNode;
  a11yAnnotations: A11yAnnotation[];
  tsx: EmittedTsx;
  projectedBoxes: ProjectedBox[];
}

export interface BoxMatch {
  targetId: string;
  projectedId: string | null;
  targetKind: PrimitiveKind;
  targetLabel?: string;
  iou: number;
  centerErrorPx: number;
  matched: boolean;
}

export interface IoUResult {
  meanIoU: number;
  medianIoU: number;
  minIoU: number;
  alignmentErrorPx: number;
  matchedCount: number;
  missingElements: string[];
  hallucinatedElements: string[];
  matches: BoxMatch[];
}

export interface ReadingOrderItem {
  id: string;
  kind: PrimitiveKind;
  label?: string;
  visualRank: number;
  domRank: number;
  centerX: number;
  centerY: number;
}

export interface ReadingOrderResult {
  kendallTau: number;
  concordantPairs: number;
  discordantPairs: number;
  totalPairs: number;
  inversions: Array<{ firstId: string; secondId: string }>;
  sequence: ReadingOrderItem[];
}

export interface A11yAuditIssue {
  severity: 'error' | 'warning';
  rule: string;
  nodeId: string;
  message: string;
}

export interface A11yAuditResult {
  score: number;
  passed: boolean;
  headingErrors: number;
  missingInputLabels: number;
  unnamedButtons: number;
  landmarkIssues: number;
  totalControls: number;
  labeledControls: number;
  issues: A11yAuditIssue[];
}

export interface EvaluationReport {
  sketchId: string;
  sketchName: string;
  iou: IoUResult;
  readingOrder: ReadingOrderResult;
  a11y: A11yAuditResult;
  overallScore: number;
  evaluatedAt: string;
}

export interface SketchRecord {
  id: string;
  name: string;
  description: string;
  sourceType: 'json' | 'svg';
  spec: WireframeSpec;
  rawSvg?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BenchmarkCaseResult {
  id: string;
  name: string;
  primitiveCount: number;
  gridCount: number;
  meanIoU: number;
  alignmentErrorPx: number;
  kendallTau: number;
  a11yScore: number;
  overallScore: number;
  tsxLineCount: number;
  compileMs: number;
}

export interface BenchmarkSummary {
  totalCases: number;
  averageIoU: number;
  averageAlignmentErrorPx: number;
  averageKendallTau: number;
  averageA11yScore: number;
  averageOverallScore: number;
  cases: BenchmarkCaseResult[];
}
