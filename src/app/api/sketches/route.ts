import { NextResponse } from 'next/server';
import { parseSvgWireframe } from '../../../compiler';
import { getDefaultStore } from '../../../db/store';
import { createSketchSchema } from '../../../shared/validation';

export async function GET(request: Request): Promise<NextResponse> {
  const url = new URL(request.url);
  const id = url.searchParams.get('id');
  const store = getDefaultStore();

  if (id) {
    const sketch = await store.getSketch(id);
    if (!sketch) {
      return NextResponse.json({ error: 'Sketch not found' }, { status: 404 });
    }
    const evaluations = await store.listEvaluations(id);
    return NextResponse.json({ sketch, evaluations }, { status: 200 });
  }

  const sketches = await store.listSketches();
  return NextResponse.json({ sketches }, { status: 200 });
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = await request.json();
    const parsed = createSketchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid sketch payload', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const slug = (parsed.data.id || parsed.data.name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || `sketch-${Date.now()}`;

    const spec =
      parsed.data.spec ??
      parseSvgWireframe(parsed.data.rawSvg!, {
        id: slug,
        name: parsed.data.name
      });

    const store = getDefaultStore();
    const sketch = await store.saveSketch({
      id: slug,
      name: parsed.data.name,
      description: parsed.data.description,
      sourceType: parsed.data.sourceType,
      spec,
      rawSvg: parsed.data.rawSvg
    });

    return NextResponse.json({ sketch }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to save sketch';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(request: Request): Promise<NextResponse> {
  const url = new URL(request.url);
  const id = url.searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'Missing id query parameter' }, { status: 400 });
  }

  const store = getDefaultStore();
  const deleted = await store.deleteSketch(id);
  if (!deleted) {
    return NextResponse.json({ error: 'Sketch not found' }, { status: 404 });
  }
  return NextResponse.json({ deleted: true, id }, { status: 200 });
}
