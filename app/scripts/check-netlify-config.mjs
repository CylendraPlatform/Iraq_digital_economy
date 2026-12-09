/**
 * Netlify configuration parity check.
 *
 * Two failure modes have already reached production once and this script exists to
 * make both of them loud:
 *
 *  1. Duplicated configuration. Netlify reads the repository root netlify.toml only
 *     to learn the base directory, then changes into that directory and reads the
 *     netlify.toml found there, which wins. Any build/redirect/header/edge setting
 *     left in the root file is dead config that drifts out of sync in silence. The
 *     root file must therefore declare `base` and nothing else.
 *
 *  2. Edge route gaps. auth-guard.ts can only protect a path if that path is also
 *     declared as an [[edge_functions]] route. A path the guard believes it owns
 *     but which is not declared is served as an ordinary public static file.
 *
 * Run with `npm run check:netlify-config`.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const appDir = path.resolve(__dirname, '..');
const repoRoot = path.resolve(appDir, '..');

const rootTomlPath = path.join(repoRoot, 'netlify.toml');
const appTomlPath = path.join(appDir, 'netlify.toml');
const guardPath = path.join(appDir, 'netlify', 'edge-functions', 'auth-guard.ts');

const errors = [];

function stripComments(toml) {
  return toml
    .split(/\r?\n/)
    .map((line) => line.replace(/(^|\s)#.*$/, ''))
    .join('\n');
}

// --- Check 1: the root config is a base pointer and nothing more -------------

if (!fs.existsSync(rootTomlPath)) {
  errors.push(`Missing ${path.relative(repoRoot, rootTomlPath)}. Netlify needs it to resolve the base directory.`);
} else {
  const rootToml = stripComments(fs.readFileSync(rootTomlPath, 'utf8'));

  const rootKeys = [...rootToml.matchAll(/^\s*([A-Za-z_][\w-]*)\s*=/gm)].map((m) => m[1]);
  const unexpectedKeys = rootKeys.filter((key) => key !== 'base');
  if (unexpectedKeys.length > 0) {
    errors.push(
      `Root netlify.toml declares ${unexpectedKeys.join(', ')}. Only "base" is allowed there — ` +
        `every other setting is overridden by app/netlify.toml and will drift silently. Move it to app/netlify.toml.`
    );
  }

  const rootTables = [...rootToml.matchAll(/^\s*\[{1,2}([^\]]+)\]{1,2}\s*$/gm)].map((m) => m[1].trim());
  const unexpectedTables = rootTables.filter((table) => table !== 'build');
  if (unexpectedTables.length > 0) {
    errors.push(
      `Root netlify.toml declares table(s) [${unexpectedTables.join('], [')}]. Only [build] with "base" is allowed there.`
    );
  }

  if (!/^\s*base\s*=\s*"app"\s*$/m.test(rootToml)) {
    errors.push('Root netlify.toml must declare base = "app".');
  }
}

// --- Check 2: every path the guard protects is declared as an edge route -----

if (!fs.existsSync(appTomlPath)) {
  errors.push('Missing app/netlify.toml, the canonical Netlify configuration.');
}
if (!fs.existsSync(guardPath)) {
  errors.push('Missing app/netlify/edge-functions/auth-guard.ts.');
}

if (fs.existsSync(appTomlPath) && fs.existsSync(guardPath)) {
  const appToml = stripComments(fs.readFileSync(appTomlPath, 'utf8'));
  const guardSource = fs.readFileSync(guardPath, 'utf8');

  // Declared [[edge_functions]] blocks, as (function, path) pairs.
  const declared = [];
  for (const block of appToml.split(/\[\[edge_functions\]\]/).slice(1)) {
    const head = block.split(/\[\[/)[0];
    const fn = head.match(/^\s*function\s*=\s*"([^"]+)"\s*$/m)?.[1];
    const routePath = head.match(/^\s*path\s*=\s*"([^"]+)"\s*$/m)?.[1];
    if (fn && routePath) declared.push({ fn, path: routePath });
  }

  if (declared.length === 0) {
    errors.push('app/netlify.toml declares no [[edge_functions]] routes, so auth-guard would never run.');
  }

  const edgeDir = path.join(appDir, 'netlify', 'edge-functions');
  for (const { fn } of declared) {
    const exists = ['.ts', '.js', '.mts', '.mjs'].some((ext) => fs.existsSync(path.join(edgeDir, `${fn}${ext}`)));
    if (!exists) {
      errors.push(`app/netlify.toml routes to edge function "${fn}", but no such file exists in netlify/edge-functions/.`);
    }
  }

  const guardRoutes = declared.filter((d) => d.fn === 'auth-guard').map((d) => d.path);
  const declaredPrefixes = guardRoutes.filter((p) => p.endsWith('/*')).map((p) => p.slice(0, -1)); // "/audio/*" -> "/audio/"
  const declaredExact = new Set(guardRoutes.filter((p) => !p.includes('*')));
  const declaredSuffixes = guardRoutes
    .filter((p) => p.startsWith('/*') && p.length > 2)
    .map((p) => p.slice(2)); // "/*.pdf" -> ".pdf"

  // Paths auth-guard.ts believes it owns, read straight out of its source so the
  // two cannot drift apart.
  const required = [];
  for (const m of guardSource.matchAll(/pathname\.startsWith\(\s*'(\/[^']*)'\s*\)/g)) {
    required.push({ kind: 'prefix', value: m[1] });
  }
  for (const m of guardSource.matchAll(/pathname\s*===\s*'(\/[^']*)'/g)) {
    required.push({ kind: 'exact', value: m[1] });
  }
  for (const m of guardSource.matchAll(/pathname\.endsWith\(\s*'(\.[^']*)'\s*\)/g)) {
    required.push({ kind: 'suffix', value: m[1] });
  }

  const isCovered = (req) => {
    if (req.kind === 'prefix') {
      return declaredPrefixes.some((prefix) => req.value.startsWith(prefix));
    }
    if (req.kind === 'exact') {
      return (
        declaredExact.has(req.value) ||
        declaredPrefixes.some((prefix) => req.value.startsWith(prefix)) ||
        declaredSuffixes.some((suffix) => req.value.endsWith(suffix))
      );
    }
    return declaredSuffixes.some((suffix) => req.value === suffix);
  };

  const seen = new Set();
  for (const req of required) {
    const key = `${req.kind}:${req.value}`;
    if (seen.has(key)) continue;
    seen.add(key);

    if (!isCovered(req)) {
      const suggestion =
        req.kind === 'prefix' ? `${req.value}*` : req.kind === 'suffix' ? `/*${req.value}` : req.value;
      errors.push(
        `auth-guard.ts inspects "${req.value}" (${req.kind}) but no [[edge_functions]] route in app/netlify.toml ` +
          `covers it. Requests to that path bypass the guard entirely and are served as public static files. ` +
          `Add an [[edge_functions]] block with function = "auth-guard" and path = "${suggestion}".`
      );
    }
  }
}

if (errors.length > 0) {
  console.error('\n[check:netlify-config] FAILED\n');
  for (const error of errors) {
    console.error(`  - ${error}\n`);
  }
  process.exit(1);
}

console.log('[check:netlify-config] OK — root config is a base pointer only and every guarded path is routed to auth-guard.');
