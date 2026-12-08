const fs = require('fs');
const path = require('path');

const BUILT_INS = new Set([
  'Fragment',
  'React',
  'Suspense',
  'StrictMode',
  'Profiler',
  'Outlet',
  'Routes',
  'Route',
  'Navigate',
  'Link',
  'NavLink'
]);

function getFiles(dir) {
  let res = [];
  for (const item of fs.readdirSync(dir)) {
    const full = path.join(dir, item);
    if (fs.statSync(full).isDirectory()) {
      res = res.concat(getFiles(full));
    } else if (full.endsWith('.jsx') || full.endsWith('.tsx')) {
      res.push(full);
    }
  }
  return res;
}

const srcDir = path.resolve(__dirname, '../src');
const files = getFiles(srcDir);
let errors = 0;

for (const filePath of files) {
  const content = fs.readFileSync(filePath, 'utf8');
  const lines = content.split('\n');

  // Find all JSX component usage like <SquaresFour or <Icon
  for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
    const line = lines[lineIdx];
    // Skip single-line comments
    if (line.trim().startsWith('//')) continue;

    const matches = [...line.matchAll(/(?<![A-Za-z0-9_$])<([A-Z][A-Za-z0-9_]*)(?=[\s/>])/g)];
    for (const match of matches) {
      const tag = match[1];
      if (BUILT_INS.has(tag)) continue;

      // Check if tag is declared in imports, functions, consts, lets, vars, or props
      const isImported = new RegExp('\\bimport\\s+[^;]*?\\b' + tag + '\\b').test(content);
      const isDeclared = new RegExp('\\b(function|const|let|var|class)\\s+' + tag + '\\b').test(content);
      const isProp = new RegExp('\\b(function|const)\\s+[A-Za-z0-9_]+\\s*=\\s*\\([^)]*\\b' + tag + '\\b').test(content) ||
                     new RegExp('function\\s+[A-Za-z0-9_]+\\s*\\([^)]*\\b' + tag + '\\b').test(content);

      if (!isImported && !isDeclared && !isProp) {
        const relPath = path.relative(path.resolve(__dirname, '..'), filePath);
        console.error(`\x1b[31m[ERROR]\x1b[0m ${relPath}:${lineIdx + 1} - Tag <${tag}> is used but NOT imported or declared!`);
        errors++;
      }
    }
  }
}

if (errors > 0) {
  console.error(`\n\x1b[31mFound ${errors} undefined JSX component tag(s).\x1b[0m Please import them to prevent runtime crashes.`);
  process.exit(1);
} else {
  console.log(`\x1b[32m✓ All ${files.length} JSX files verified: zero missing imports or undefined components.\x1b[0m`);
  process.exit(0);
}
