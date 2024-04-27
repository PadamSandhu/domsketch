import { NextResponse } from 'next/server';
import { compileWireframe } from '../../../compiler';
import { getDefaultStore } from '../../../db/store';
import { evaluateCompilation, runBenchmarkSuite } from '../../../eval/benchmark';
import { evaluateRequestSchema } from '../../../shared/validation';

export async function GET(): Promise<NextResponse> {
  const summary = runBenchmarkSuite();
  return NextResponse.json({ summary }, { status: 200 });
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = await request.json();
    const parsed = evaluateRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid evaluation payload', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const store = getDefaultStore();
    let spec = parsed.data.spec;

    if (!spec && parsed.data.svg) {
      const compiledSvg = compileWireframe(parsed.data.svg, {
        id: parsed.data.sketchId || 'svg-eval',
        name: 'SVG Evaluation'
      });
      const report = evaluateCompilation(compiledSvg.spec, compiledSvg);
      if (parsed.data.sketchId) {
        await store.saveEvaluation(report);
      }
      return NextResponse.json({ report, compiled: compiledSvg }, { status: 200 });
    }

    if (!spec && parsed.data.sketchId) {
      const existing = await store.getSketch(parsed.data.sketchId);
      if (!existing) {
        return NextResponse.json({ error: 'Sketch not found' }, { status: 404 });
      }
      spec = existing.rawSvg
        ? compileWireframe(existing.rawSvg, { id: existing.id, name: existing.name }).spec
        : existing.spec;
    }

    if (!spec) {
      return NextResponse.json({ error: 'Missing wireframe spec' }, { status: 400 });
    }

    const compiled = compileWireframe(spec);
    const report = evaluateCompilation(spec, compiled);
    if (parsed.data.sketchId) {
      await store.saveEvaluation(report);
    }

    return NextResponse.json({ report, compiled }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Evaluation failed';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
