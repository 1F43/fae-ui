/** Packs the library and checks its published files and entry points in an isolated consumer. */

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = fileURLToPath(new URL('../', import.meta.url));
const cache = path.join(root, 'node_modules', '.cache');
mkdirSync(cache, { recursive: true });
const consumer = mkdtempSync(path.join(cache, 'ui-consumer-'));
const npm = (cwd, ...args) =>
  execFileSync(process.execPath, [process.env.npm_execpath, ...args], {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, npm_config_cache: path.join(cache, 'npm') },
  });
try {
  const packed = JSON.parse(npm(root, 'pack', '--ignore-scripts', '--json', '--pack-destination', consumer));
  const pkg = Array.isArray(packed) ? packed[0] : packed['@fae-suite/ui'];
  assert.ok(pkg.files.every((file) =>
    /^(?:dist\/|styles\/|package\.json$|README\.md$|LICENSE$|NOTICE$|logo\.svg$)/.test(file.path),
  ));
  assert.equal(pkg.name, '@fae-suite/ui');
  const dependencies = { [pkg.name]: 'file:./' + pkg.filename };
  writeFileSync(
    path.join(consumer, 'package.json'),
    JSON.stringify({ private: true, type: 'module', dependencies }),
  );
  npm(consumer, 'install', '--ignore-scripts', '--no-audit', '--no-fund');
  const installed = JSON.parse(readFileSync(path.join(consumer, 'package-lock.json'))).packages;
  assert.ok(
    Object.keys(installed).every((key) => !/node_modules\/(react|react-dom|vue|@angular\/core)$/.test(key)),
  );
  const source = `import { createNumberInput, createApplicationTabs, createSidebarNavigation, createDialog } from '@fae-suite/ui';
if ([createNumberInput, createApplicationTabs, createSidebarNavigation, createDialog].some(fn => typeof fn !== 'function')) throw Error('Missing UI export');
`;
  const entry = path.join(consumer, 'main.mts');
  writeFileSync(entry, source);
  writeFileSync(path.join(consumer, 'main.mjs'), source);
  const program = ts.createProgram([entry], {
    module: ts.ModuleKind.NodeNext,
    target: ts.ScriptTarget.ES2022,
    strict: true,
    noEmit: true,
    types: [],
  });
  const errors = ts.getPreEmitDiagnostics(program);
  assert.equal(
    errors.length,
    0,
    errors.map((d) => ts.flattenDiagnosticMessageText(d.messageText, '\n')).join('\n'),
  );
  for (const file of program.getSourceFiles()) {
    if (!program.isSourceFileDefaultLibrary(file))
      assert.ok(!path.relative(consumer, file.fileName).startsWith('..'), file.fileName);
  }
  execFileSync(process.execPath, ['main.mjs'], { cwd: consumer, stdio: 'inherit' });
  assert.ok(existsSync(path.join(consumer, 'node_modules/@fae-suite/ui/dist/dom/styles.css')));
  console.log('Packed UI imports and declarations passed without a framework.');
} finally {
  if (path.dirname(consumer) !== cache) throw new Error('Unexpected package fixture directory');
  rmSync(consumer, { recursive: true, force: true });
}
