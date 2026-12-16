/** Compiles and bundles the package entry points. */

import { components } from './components.mjs';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import ts from 'typescript';

const config = ts.readConfigFile('tsconfig.json', ts.sys.readFile);
const settings = ts.parseJsonConfigFileContent(config.config, ts.sys, process.cwd(), {
  noEmit: false, declaration: true, rootDir: path.resolve('src'), outDir: path.resolve('dist'),
});
const program = ts.createProgram(settings.fileNames, settings.options);
const diagnostics = [...settings.errors, ...ts.getPreEmitDiagnostics(program)];
if (diagnostics.length) {
  console.error(ts.formatDiagnosticsWithColorAndContext(diagnostics, {
    getCurrentDirectory: process.cwd, getNewLine: () => '\n', getCanonicalFileName: file => file,
  }));
  process.exit(1);
}
const emitted = new Set();
const result = program.emit(undefined, (file, contents) => {
  emitted.add(path.resolve(file));
  ts.sys.writeFile(file, contents);
});
if (result.emitSkipped) throw new Error('Failed to emit UI');

execFileSync(process.execPath, ['node_modules/@angular/compiler-cli/bundles/src/bin/ngc.js', '-p', 'tsconfig.angular.json'], { stdio: 'inherit' });

function walk(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const file = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(file) : [file];
  });
}
for (const css of walk('src').filter(file => file.endsWith('.css'))) {
  const target = path.join('dist', path.relative('src', css));
  mkdirSync(path.dirname(target), { recursive: true });
  copyFileSync(css, target);
  emitted.add(path.resolve(target));
}
for (const file of walk('dist')) {
  if (!emitted.has(path.resolve(file))) unlinkSync(file);
}
for (const file of walk('dist').filter(file => file.endsWith('.js') || file.endsWith('.d.ts'))) {
  const source = readFileSync(file, 'utf8').replace(/^import ['"][^'"]+\.css['"];\r?\n/gm, '');
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  const edits = [];
  function visit(node) {
    if (ts.isStringLiteralLike(node) && node.text.startsWith('.') && !/\.(?:[cm]?js|css|json)$/.test(node.text)
        && (ts.isImportDeclaration(node.parent) || ts.isExportDeclaration(node.parent)
        || ts.isLiteralTypeNode(node.parent) && ts.isImportTypeNode(node.parent.parent)
        || ts.isCallExpression(node.parent) && node.parent.expression.kind === ts.SyntaxKind.ImportKeyword)) {
      const target = path.resolve(path.dirname(file), node.text);
      const suffix = existsSync(target + '.js') ? '.js' : '/index.js';
      if (!existsSync(target + suffix)) throw new Error('Unresolved ' + node.text + ' in ' + file);
      edits.push(node.end - 1, suffix);
    }
    ts.forEachChild(node, visit);
  }
  visit(tree);
  let result = source;
  for (let index = edits.length - 2; index >= 0; index -= 2) {
    const offset = edits[index];
    result = result.slice(0, offset) + edits[index + 1] + result.slice(offset);
  }
  if (file.endsWith('.js') && file.split(path.sep).includes('vue'))
    result = result.replace(/^((?:export )?const \w+ = )((?:settingsComponent|component|defineComponent)\()/gm, '$1/* @__PURE__ */ $2');
  if (file.endsWith('.js') && file.split(path.sep).includes('angular')) {
    const aliases = [];
    const declarations = result.replace(/^export \{ ([^}]+) \};$/gm, (_, list) => {
      for (const alias of list.split(', ')) aliases.push('export { ' + alias + ' } from "./' + alias.split(' ')[0] + '.js";\n');
      return '';
    });
    const [header, ...classes] = declarations.split(/(?=^export class )/m);
    if (classes.length > 1) {
      result = classes.map(body => {
        const name = body.match(/^export class (\w+)/)[1];
        const imports = name === 'CodeBlock' ? header : header.replace(/^import \{ createCodeBlock \} from .*;$/gm, '');
        const parent = body.match(/^export class \w+ extends (\w+)/)?.[1];
        const base = parent ? 'import { ' + parent + ' } from "./' + parent + '.js";\n' : '';
        writeFileSync(path.join(path.dirname(file), name + '.js'), imports + base + body);
        return 'export { ' + name + ' } from "./' + name + '.js";\n';
      }).join('') + aliases.join('');
    }
  }
  writeFileSync(file, result);
}

const manifest = JSON.parse(readFileSync('package.json', 'utf8'));
for (const [entry, target] of Object.entries(manifest.exports)) {
  if (!target.browser || entry.includes('*')) continue;
  const file = target.browser;
  const name = path.posix.relative(path.posix.dirname(file), target.import);
  const component = entry.split('/')[1];
  const css = manifest.exports['./' + component + '.css'] ?? manifest.exports['./dom.css'];
  const stylesheet = path.posix.relative(path.posix.dirname(file), css);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, `import "${stylesheet}";\nexport * from "${name}";\n`);
}

components(program, manifest.exports);
