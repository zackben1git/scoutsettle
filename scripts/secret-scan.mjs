import { readdir, readFile } from 'node:fs/promises';
import { relative, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const ignored = new Set(['.git', 'dist', 'node_modules']);
const self = 'scripts/secret-scan.mjs';
const findings = [];

async function visit(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (ignored.has(entry.name)) continue;
    const absolute = resolve(directory, entry.name);
    if (entry.isDirectory()) {
      await visit(absolute);
      continue;
    }
    const path = relative(root, absolute);
    if (path === self) continue;
    let contents;
    try {
      contents = await readFile(absolute, 'utf8');
    } catch {
      continue;
    }
    const lines = contents.split('\n');
    lines.forEach((line, index) => {
      const assignment = /(BEGIN [A-Z ]*PRIVATE KEY|privateKey\s*[:=]|mnemonic\s*[:=]|recoveryPhrase\s*[:=])/i.test(line);
      const serviceToken = /sk_[A-Za-z0-9]{20,}/.test(line);
      const allowedPublicTestnetKey = path === 'src/infrastructure/live-runtime.ts' && line.includes('TESTNET_API_KEY');
      if (assignment || (serviceToken && !allowedPublicTestnetKey)) findings.push(`${path}:${index + 1}`);
    });
  }
}

await visit(root);
if (findings.length > 0) {
  console.error(`Potential secret material found at:\n${findings.join('\n')}`);
  process.exitCode = 1;
} else {
  console.log('Secret scan passed; only the documented public Testnet key is allowlisted.');
}
