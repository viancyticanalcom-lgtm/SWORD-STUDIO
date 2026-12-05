import { readFileSync, existsSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8');
const app = readFileSync('app.js', 'utf8');
const ids = new Set([...html.matchAll(/\bid=["']([^"']+)["']/g)].map(match => match[1]));
const selectors = [...app.matchAll(/document\.querySelector\(['"]#([^'"]+)['"]\)/g)].map(match => match[1]);
const missing = [...new Set(selectors.filter(id => !ids.has(id)))];
const imports = [...app.matchAll(/from\s+['"]\.\/([^'"]+)['"]/g)].map(match => match[1]);
const missingImports = imports.filter(path => !existsSync(path));
if (missing.length || missingImports.length) {
  console.error('UI consistency check failed.');
  if (missing.length) console.error('Missing HTML ids:', missing.join(', '));
  if (missingImports.length) console.error('Missing local modules:', missingImports.join(', '));
  process.exit(1);
}
console.log('UI consistency check passed: ' + selectors.length + ' selectors and ' + imports.length + ' local imports resolved.');
