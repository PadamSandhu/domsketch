import fs from 'fs';
import path from 'path';
import initSqlJs, { Database } from 'sql.js';
import { parseSvgWireframe } from '../compiler';
import { PRESET_WIREFRAMES, SAMPLE_WIREFRAME_SVG } from '../shared/presets';
import { EvaluationReport, SketchRecord, WireframeSpec } from '../shared/types';

export interface StoredEvaluationRow {
  id: number;
  sketchId: string;
  meanIoU: number;
  alignmentErrorPx: number;
  kendallTau: number;
  a11yScore: number;
  overallScore: number;
  report: EvaluationReport;
  evaluatedAt: string;
}

export class SketchStore {
  private readonly dbPath: string;
  private db: Database | null = null;
  private initPromise: Promise<Database> | null = null;

  constructor(dbPath?: string) {
    this.dbPath =
      dbPath ??
      process.env.DOMSKETCH_DB_PATH ??
      path.join(process.cwd(), 'data', 'domsketch.sqlite');
  }

  private async getDb(): Promise<Database> {
    if (this.db) {
      return this.db;
    }
    if (this.initPromise) {
      return this.initPromise;
    }

    this.initPromise = (async () => {
      const wasmPath = path.join(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm');
      const wasmBinary = fs.existsSync(wasmPath) ? fs.readFileSync(wasmPath) : undefined;
      const SQL = await initSqlJs(
        wasmBinary
          ? { wasmBinary }
          : { locateFile: (file) => path.join(process.cwd(), 'node_modules/sql.js/dist', file) }
      );

      let initialBytes: Buffer | undefined;
      if (this.dbPath !== ':memory:' && fs.existsSync(this.dbPath)) {
        initialBytes = fs.readFileSync(this.dbPath);
      }

      const db = initialBytes ? new SQL.Database(initialBytes) : new SQL.Database();
      db.run(`
        CREATE TABLE IF NOT EXISTS sketches (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          description TEXT NOT NULL,
          source_type TEXT NOT NULL,
          spec_json TEXT NOT NULL,
          raw_svg TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS evaluations (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          sketch_id TEXT NOT NULL,
          mean_iou REAL NOT NULL,
          alignment_error_px REAL NOT NULL,
          kendall_tau REAL NOT NULL,
          a11y_score REAL NOT NULL,
          overall_score REAL NOT NULL,
          report_json TEXT NOT NULL,
          evaluated_at TEXT NOT NULL
        );
      `);

      this.db = db;
      this.seedPresetsIfEmpty(db);
      this.flush();
      return db;
    })();

    return this.initPromise;
  }

  private seedPresetsIfEmpty(db: Database): void {
    const stmt = db.prepare('SELECT COUNT(*) AS cnt FROM sketches');
    stmt.step();
    const row = stmt.getAsObject();
    stmt.free();
    const count = Number(row.cnt ?? 0);
    if (count > 0) {
      return;
    }

    const now = new Date().toISOString();
    for (const preset of PRESET_WIREFRAMES) {
      db.run(
        `INSERT INTO sketches (id, name, description, source_type, spec_json, raw_svg, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          preset.id,
          preset.name,
          preset.description ?? '',
          'json',
          JSON.stringify(preset),
          null,
          now,
          now
        ]
      );
    }

    const svgSpec = parseSvgWireframe(SAMPLE_WIREFRAME_SVG, {
      id: 'relay-docs-svg',
      name: 'Relay Docs Hero & Feature Grid (SVG)'
    });
    svgSpec.description =
      'Annotated SVG wireframe featuring header bar, hero section, and 3-column feature grid.';
    db.run(
      `INSERT INTO sketches (id, name, description, source_type, spec_json, raw_svg, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        svgSpec.id,
        svgSpec.name,
        svgSpec.description ?? '',
        'svg',
        JSON.stringify(svgSpec),
        SAMPLE_WIREFRAME_SVG,
        now,
        now
      ]
    );
  }

  private flush(): void {
    if (!this.db || this.dbPath === ':memory:') {
      return;
    }
    const dir = path.dirname(this.dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const data = this.db.export();
    fs.writeFileSync(this.dbPath, Buffer.from(data));
  }

  private rowToSketch(row: Record<string, string | number | Uint8Array | null>): SketchRecord {
    return {
      id: String(row.id),
      name: String(row.name),
      description: String(row.description ?? ''),
      sourceType: row.source_type === 'svg' ? 'svg' : 'json',
      spec: JSON.parse(String(row.spec_json)) as WireframeSpec,
      rawSvg: row.raw_svg ? String(row.raw_svg) : undefined,
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at)
    };
  }

  async listSketches(): Promise<SketchRecord[]> {
    const db = await this.getDb();
    const stmt = db.prepare('SELECT * FROM sketches ORDER BY updated_at DESC, id ASC');
    const records: SketchRecord[] = [];
    while (stmt.step()) {
      records.push(this.rowToSketch(stmt.getAsObject()));
    }
    stmt.free();
    return records;
  }

  async getSketch(id: string): Promise<SketchRecord | null> {
    const db = await this.getDb();
    const stmt = db.prepare('SELECT * FROM sketches WHERE id = ?');
    stmt.bind([id]);
    if (!stmt.step()) {
      stmt.free();
      return null;
    }
    const row = stmt.getAsObject();
    stmt.free();
    return this.rowToSketch(row);
  }

  async saveSketch(input: {
    id: string;
    name: string;
    description?: string;
    sourceType: 'json' | 'svg';
    spec: WireframeSpec;
    rawSvg?: string;
  }): Promise<SketchRecord> {
    const db = await this.getDb();
    const existing = await this.getSketch(input.id);
    const now = new Date().toISOString();
    const createdAt = existing ? existing.createdAt : now;

    if (existing) {
      db.run(
        `UPDATE sketches
         SET name = ?, description = ?, source_type = ?, spec_json = ?, raw_svg = ?, updated_at = ?
         WHERE id = ?`,
        [
          input.name,
          input.description ?? '',
          input.sourceType,
          JSON.stringify(input.spec),
          input.rawSvg ?? null,
          now,
          input.id
        ]
      );
    } else {
      db.run(
        `INSERT INTO sketches (id, name, description, source_type, spec_json, raw_svg, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          input.id,
          input.name,
          input.description ?? '',
          input.sourceType,
          JSON.stringify(input.spec),
          input.rawSvg ?? null,
          createdAt,
          now
        ]
      );
    }

    this.flush();
    return {
      id: input.id,
      name: input.name,
      description: input.description ?? '',
      sourceType: input.sourceType,
      spec: input.spec,
      rawSvg: input.rawSvg,
      createdAt,
      updatedAt: now
    };
  }

  async deleteSketch(id: string): Promise<boolean> {
    const db = await this.getDb();
    const existing = await this.getSketch(id);
    if (!existing) {
      return false;
    }
    db.run('DELETE FROM sketches WHERE id = ?', [id]);
    this.flush();
    return true;
  }

  async saveEvaluation(report: EvaluationReport): Promise<StoredEvaluationRow> {
    const db = await this.getDb();
    db.run(
      `INSERT INTO evaluations
       (sketch_id, mean_iou, alignment_error_px, kendall_tau, a11y_score, overall_score, report_json, evaluated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        report.sketchId,
        report.iou.meanIoU,
        report.iou.alignmentErrorPx,
        report.readingOrder.kendallTau,
        report.a11y.score,
        report.overallScore,
        JSON.stringify(report),
        report.evaluatedAt
      ]
    );
    const stmt = db.prepare('SELECT last_insert_rowid() AS id');
    stmt.step();
    const id = Number(stmt.getAsObject().id ?? 0);
    stmt.free();
    this.flush();

    return {
      id,
      sketchId: report.sketchId,
      meanIoU: report.iou.meanIoU,
      alignmentErrorPx: report.iou.alignmentErrorPx,
      kendallTau: report.readingOrder.kendallTau,
      a11yScore: report.a11y.score,
      overallScore: report.overallScore,
      report,
      evaluatedAt: report.evaluatedAt
    };
  }

  async listEvaluations(sketchId?: string): Promise<StoredEvaluationRow[]> {
    const db = await this.getDb();
    const stmt = sketchId
      ? db.prepare('SELECT * FROM evaluations WHERE sketch_id = ? ORDER BY id DESC LIMIT 50')
      : db.prepare('SELECT * FROM evaluations ORDER BY id DESC LIMIT 50');
    if (sketchId) {
      stmt.bind([sketchId]);
    }
    const rows: StoredEvaluationRow[] = [];
    while (stmt.step()) {
      const r = stmt.getAsObject();
      rows.push({
        id: Number(r.id),
        sketchId: String(r.sketch_id),
        meanIoU: Number(r.mean_iou),
        alignmentErrorPx: Number(r.alignment_error_px),
        kendallTau: Number(r.kendall_tau),
        a11yScore: Number(r.a11y_score),
        overallScore: Number(r.overall_score),
        report: JSON.parse(String(r.report_json)) as EvaluationReport,
        evaluatedAt: String(r.evaluated_at)
      });
    }
    stmt.free();
    return rows;
  }

  close(): void {
    if (this.db) {
      this.db.close();
      this.db = null;
      this.initPromise = null;
    }
  }
}

let defaultStore: SketchStore | null = null;

export function getDefaultStore(): SketchStore {
  if (!defaultStore) {
    defaultStore = new SketchStore();
  }
  return defaultStore;
}
