import { normalizeAccessCode, safeCompare } from './auth-crypto';

/**
 * Single source of truth for resolving and matching area access codes.
 *
 * Both the deployed Netlify Function (netlify/functions/auth-login.mts) and the
 * local preview middleware (scripts/vite-auth-plugin.ts) use this module, so the
 * two runtimes cannot drift apart in how they parse configuration or compare a
 * submitted code.
 *
 * Environment model for the proposal area:
 *
 *   PROPOSAL_ACCESS_CODE   legacy single code, still honoured for migration
 *   PROPOSAL_ACCESS_CODES  JSON array of strings, the preferred form
 *
 * The effective set is the union of both, normalized and deduplicated, so a
 * deployment can add a second code without invalidating the one already issued.
 */

export type EnvSource = Record<string, string | undefined>;

export interface AccessCodesResolved {
  readonly ok: true;
  /** Normalized, deduplicated codes. Never logged or returned to a client. */
  readonly codes: readonly string[];
}

export interface AccessCodesInvalid {
  readonly ok: false;
  /**
   * Short, non-secret diagnostic naming the offending variable and the problem.
   * Safe to log server-side; never send it to a browser, because callers must
   * keep returning the same generic 503 regardless of the cause.
   */
  readonly reason: string;
}

export type AccessCodesResult = AccessCodesResolved | AccessCodesInvalid;

/** An env var that is absent, empty, or whitespace-only counts as not configured. */
function readOptional(env: EnvSource, name: string): string | undefined {
  const raw = env[name];
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  return trimmed.length === 0 ? undefined : trimmed;
}

/**
 * Parses a JSON array of non-empty strings. Anything else is a configuration
 * error rather than an empty result: silently ignoring malformed production
 * configuration is how a deployment ends up accepting nothing, or worse,
 * appearing to work while a code is missing.
 */
function parseCodeList(rawValue: string, variableName: string): AccessCodesResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawValue);
  } catch {
    return { ok: false, reason: `${variableName} is not valid JSON` };
  }

  if (!Array.isArray(parsed)) {
    return { ok: false, reason: `${variableName} must be a JSON array of strings` };
  }

  const codes: string[] = [];
  for (const entry of parsed) {
    if (typeof entry !== 'string') {
      return { ok: false, reason: `${variableName} contains a non-string entry` };
    }
    // Validate against the normalized form, not the raw string.
    // normalizeAccessCode strips zero-width and bidi marks, so an entry made
    // only of those survives .trim() but normalizes away to nothing. Checking
    // the raw string would let such an entry parse and then be dropped later by
    // normalizeAndDedupe - silently, and in migration mode a valid legacy code
    // would hide it entirely.
    if (normalizeAccessCode(entry).length === 0) {
      return { ok: false, reason: `${variableName} contains an entry that normalizes to an empty code` };
    }
    codes.push(entry);
  }

  return { ok: true, codes };
}

/**
 * Rejects a configured single code that normalizes to nothing.
 *
 * readOptional has already mapped absent/blank/whitespace-only to undefined, so
 * anything reaching here is configured. If it still normalizes to empty it is
 * made purely of invisible characters, which is a misconfiguration rather than
 * an absent value, and must not be dropped in silence.
 */
function validateSingleCode(raw: string | undefined, variableName: string): AccessCodesInvalid | null {
  if (raw === undefined) return null;
  if (normalizeAccessCode(raw).length === 0) {
    return { ok: false, reason: `${variableName} normalizes to an empty code` };
  }
  return null;
}

/** Normalizes every code and drops duplicates that normalize to the same value. */
function normalizeAndDedupe(rawCodes: readonly string[]): string[] {
  const seen = new Set<string>();
  for (const raw of rawCodes) {
    const normalized = normalizeAccessCode(raw);
    if (normalized.length > 0) seen.add(normalized);
  }
  return [...seen];
}

/**
 * Resolves the proposal access codes from the legacy single variable and the
 * JSON list, in that order. Fails closed unless at least one usable code
 * results.
 */
export function resolveProposalAccessCodes(env: EnvSource = process.env): AccessCodesResult {
  const legacy = readOptional(env, 'PROPOSAL_ACCESS_CODE');
  const listRaw = readOptional(env, 'PROPOSAL_ACCESS_CODES');

  const legacyInvalid = validateSingleCode(legacy, 'PROPOSAL_ACCESS_CODE');
  if (legacyInvalid) return legacyInvalid;

  const collected: string[] = [];
  if (legacy) collected.push(legacy);

  if (listRaw !== undefined) {
    const parsed = parseCodeList(listRaw, 'PROPOSAL_ACCESS_CODES');
    if (!parsed.ok) return parsed;
    collected.push(...parsed.codes);
  }

  const codes = normalizeAndDedupe(collected);
  if (codes.length === 0) {
    return {
      ok: false,
      reason: 'no proposal access code configured in PROPOSAL_ACCESS_CODE or PROPOSAL_ACCESS_CODES',
    };
  }

  return { ok: true, codes };
}

/**
 * Resolves the lab access code. The lab area stays deliberately independent of
 * the proposal area and keeps its single-variable model.
 */
export function resolveLabAccessCodes(env: EnvSource = process.env): AccessCodesResult {
  const legacy = readOptional(env, 'LAB_ACCESS_CODE');

  const legacyInvalid = validateSingleCode(legacy, 'LAB_ACCESS_CODE');
  if (legacyInvalid) return legacyInvalid;

  const codes = normalizeAndDedupe(legacy ? [legacy] : []);

  if (codes.length === 0) {
    return { ok: false, reason: 'no lab access code configured in LAB_ACCESS_CODE' };
  }

  return { ok: true, codes };
}

/**
 * Constant-set comparison of a submitted code against every configured code.
 *
 * Deliberately does not return early on a match, so the number of comparisons
 * does not reveal which entry matched. The caller never learns the index either
 * — the result is a plain boolean.
 */
export function matchesAccessCode(submitted: string, codes: readonly string[]): boolean {
  if (typeof submitted !== 'string') return false;

  const normalizedInput = normalizeAccessCode(submitted);
  if (normalizedInput.length === 0) return false;

  let matched = false;
  for (const code of codes) {
    if (safeCompare(normalizedInput, code)) matched = true;
  }
  return matched;
}
