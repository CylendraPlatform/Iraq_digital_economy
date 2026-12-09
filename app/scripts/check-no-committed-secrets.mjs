/**
 * Guard against environment secrets being committed again.
 *
 * app/.env was tracked in this repository's history, which is why the production
 * access codes and session secret have to be rotated. This check makes a repeat
 * loud instead of silent.
 *
 * It fails when:
 *   - any .env file other than .env.example is tracked by git, or
 *   - a tracked file assigns a non-empty value to one of the secret-bearing
 *     environment variable names.
 *
 * Test-only fixtures that need deterministic credentials are allowlisted below.
 *
 * Run with `npm run check:secrets`.
 */

import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..', '..');

// PROPOSAL_ACCESS_CODES holds a JSON array of live access codes, so it is just
// as secret-bearing as the single-code variables. Listed before
// PROPOSAL_ACCESS_CODE so the alternation prefers the longer name.
const SECRET_VARS = [
  'PROPOSAL_ACCESS_CODES',
  'PROPOSAL_ACCESS_CODE',
  'LAB_ACCESS_CODE',
  'ACCESS_SESSION_SECRET',
];

// Files permitted to carry deterministic, test-only credentials. Production must
// never depend on these values; they exist so the local Netlify runtime can boot.
const TEST_FIXTURE_ALLOWLIST = new Set([
  'app/playwright.config.ts',
  'app/playwright.netlify.config.ts',
  'app/tests/access-control.spec.ts',
  'app/tests-netlify/netlify-runtime.spec.ts',
  'app/scripts/check-no-committed-secrets.mjs',
]);

const TEXT_EXTENSIONS = new Set([
  '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.mts', '.cts',
  '.json', '.toml', '.yml', '.yaml', '.md', '.html', '.txt', '.sh', '.env', '.example',
]);

let trackedFiles;
try {
  trackedFiles = execFileSync('git', ['ls-files'], { cwd: repoRoot, encoding: 'utf8' })
    .split(/\r?\n/)
    .filter(Boolean);
} catch (err) {
  console.error('[check:secrets] Unable to list tracked files via git:', err.message);
  process.exit(1);
}

const errors = [];

// 1. No tracked .env files other than .env.example.
for (const file of trackedFiles) {
  const base = path.basename(file);
  if (base === '.env.example') continue;
  if (base === '.env' || base.startsWith('.env.')) {
    errors.push(
      `${file} is tracked by git. Environment files must stay local. ` +
        `Run: git rm --cached "${file}"  (this keeps your local copy).`
    );
  }
}

// 2. No non-empty secret assignments in tracked files.
const assignmentPattern = new RegExp(`\\b(${SECRET_VARS.join('|')})\\s*=\\s*(.+)$`);

for (const file of trackedFiles) {
  if (TEST_FIXTURE_ALLOWLIST.has(file)) continue;

  const ext = path.extname(file).toLowerCase();
  const base = path.basename(file);
  if (ext && !TEXT_EXTENSIONS.has(ext) && base !== '.env.example') continue;

  const absolute = path.join(repoRoot, file);
  if (!fs.existsSync(absolute)) continue;

  let contents;
  try {
    contents = fs.readFileSync(absolute, 'utf8');
  } catch {
    continue;
  }

  contents.split(/\r?\n/).forEach((line, index) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('//') || trimmed.startsWith('*')) return;

    const match = trimmed.match(assignmentPattern);
    if (!match) return;

    const value = match[2].trim().replace(/[,;]$/, '');
    if (value === '' || value === '""' || value === "''") return;

    errors.push(
      `${file}:${index + 1} assigns a value to ${match[1]}. ` +
        `Secrets belong in Netlify environment variables, not in tracked source.`
    );
  });
}

if (errors.length > 0) {
  console.error('\n[check:secrets] FAILED\n');
  for (const error of errors) {
    console.error(`  - ${error}\n`);
  }
  process.exit(1);
}

console.log('[check:secrets] OK — no environment files or secret values are tracked.');
