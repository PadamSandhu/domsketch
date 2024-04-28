(globalThis as { UVU_DEFER?: number; UVU_QUEUE?: unknown[][] }).UVU_DEFER = 1;
(globalThis as { UVU_QUEUE?: unknown[][] }).UVU_QUEUE = [[null]];

async function main(): Promise<void> {
  const { exec } = require('uvu') as typeof import('uvu');
  const { compilerLayoutSuite } = require('./compiler-layout.test') as typeof import('./compiler-layout.test');
  const { evalApiSuite } = require('./eval-api.test') as typeof import('./eval-api.test');
  const { ssrUiSuite } = require('./ssr-ui.test') as typeof import('./ssr-ui.test');

  compilerLayoutSuite.run();
  evalApiSuite.run();
  ssrUiSuite.run();

  await exec(true);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
