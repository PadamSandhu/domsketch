import { NextResponse } from 'next/server';
import { compileWireframe } from '../../../compiler';
import { evaluateCompilation } from '../../../eval/benchmark';
import { compileRequestSchema } from '../../../shared/validation';

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = await request.json();
    const parsed = compileRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid compile payload', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const compiled =
      'spec' in parsed.data
        ? compileWireframe(parsed.data.spec)
        : compileWireframe(parsed.data.svg, {
            id: parsed.data.id,
            name: parsed.data.name
          });

    const evaluation = evaluateCompilation(compiled.spec, compiled);
    return NextResponse.json({ compiled, evaluation }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Compilation failed';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
