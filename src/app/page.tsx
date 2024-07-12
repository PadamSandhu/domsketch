import React from 'react';
import { compileWireframe } from '../compiler';
import { StudioWorkspace } from '../components/StudioWorkspace';
import { evaluateCompilation } from '../eval/benchmark';
import { PRESET_WIREFRAMES } from '../shared/presets';

export default function StudioPage() {
  const defaultSpec = PRESET_WIREFRAMES[0];
  const initialCompiled = compileWireframe(defaultSpec);
  const initialReport = evaluateCompilation(defaultSpec, initialCompiled);

  return (
    <StudioWorkspace
      presets={PRESET_WIREFRAMES}
      initialCompiled={initialCompiled}
      initialReport={initialReport}
    />
  );
}
