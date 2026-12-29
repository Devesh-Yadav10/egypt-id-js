import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
// When invoked by npm run, use the same npm CLI on Windows and POSIX.
const npm = process.env.npm_execpath;
if (!npm) throw new Error('Run this script with npm run test:smoke.');
const temp = mkdtempSync(join(tmpdir(), 'egypt-id-smoke-'));
const run = (args, cwd = temp, stdio = 'inherit') =>
  execFileSync(process.execPath, args, { cwd, stdio, encoding: 'utf8' });
const npmRun = (args, cwd = temp, stdio = 'inherit') => run([npm, ...args], cwd, stdio);
const packageName = '@mohmad-dev/egypt-id-js';
// Synthetic example, identical to the fabricated fixture used in the README.
const assertions = `
const result = parseEgyptId('29901150101234', new Date(Date.UTC(2026, 11, 24)));
assert.equal(result.birthDate, '1999-01-15');
assert.equal(result.governorateCode, '01');
assert.equal(result.gender, 'male');
assert.equal(result.age, 27);
`;

try {
  npmRun(['run', 'build'], root);
  const packed = JSON.parse(npmRun(['pack', '--json', '--pack-destination', temp], root, 'pipe'));
  const tarball = join(temp, packed[0].filename);
  writeFileSync(join(temp, 'package.json'), JSON.stringify({ name: 'package-smoke-consumer', private: true }));
  npmRun(['install', '--offline', '--ignore-scripts', '--no-audit', '--no-fund', '--omit=optional', tarball]);

  writeFileSync(join(temp, 'consumer.mjs'), `import assert from 'node:assert/strict';\nimport { parseEgyptId } from '${packageName}';\n${assertions}`);
  writeFileSync(join(temp, 'consumer.cjs'), `const assert = require('node:assert/strict');\nconst { parseEgyptId } = require('${packageName}');\n${assertions}`);
  run(['consumer.mjs']);
  run(['consumer.cjs']);

  const types = `import { parseEgyptId, type EgyptIdInfo } from '${packageName}';\nconst info: EgyptIdInfo = parseEgyptId('29901150101234');\nconst birthDate: string = info.birthDate;\nvoid birthDate;\n`;
  writeFileSync(join(temp, 'consumer.mts'), types);
  writeFileSync(join(temp, 'consumer.cts'), types);
  run([join(root, 'node_modules', 'typescript', 'bin', 'tsc'), '--noEmit', '--strict', '--module', 'Node16', '--moduleResolution', 'Node16', 'consumer.mts', 'consumer.cts']);
  console.log('Packed ESM, CJS, and both TypeScript declaration entry points passed.');
} finally {
  rmSync(temp, { recursive: true, force: true });
}
