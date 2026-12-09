import { expect, test } from '@playwright/test';
import {
  matchesAccessCode,
  resolveLabAccessCodes,
  resolveProposalAccessCodes,
  type EnvSource,
} from '../netlify/shared/proposal-access';

/**
 * Configuration matrix for the shared access-code module.
 *
 * These are pure-logic tests with no browser: the same module backs both the
 * deployed Netlify Function and the local preview middleware, so proving the
 * parsing and matching rules here covers both runtimes. The end-to-end paths are
 * covered by tests/access-control.spec.ts (vite preview) and
 * tests-netlify/netlify-runtime.spec.ts (real Netlify runtime).
 *
 * Every value below is a test-only literal.
 */

const SECRET = 'test-only-session-secret-value-32-chars-min';

/**
 * Characters that normalizeAccessCode strips but String.prototype.trim does not,
 * so a value made only of these survives a raw trim check yet normalizes away to
 * nothing. Written as escapes on purpose: literal invisible characters in source
 * cannot be reviewed and are silently mangled by editors and formatters.
 */
const ZERO_WIDTH = '\u200B'; // zero-width space
const BIDI_MARKS = '\u200E\u202E'; // left-to-right mark, right-to-left override
const BOM = '\uFEFF'; // byte order mark

function env(overrides: EnvSource): EnvSource {
  return { ACCESS_SESSION_SECRET: SECRET, LAB_ACCESS_CODE: 'test-lab-code', ...overrides };
}

/** Resolves and asserts success, returning the codes. */
function codesOf(source: EnvSource): readonly string[] {
  const result = resolveProposalAccessCodes(source);
  expect(result.ok, `expected a valid configuration, got: ${result.ok ? '' : result.reason}`).toBe(true);
  return result.ok ? result.codes : [];
}

test.describe('proposal access configuration', () => {
  test('legacy PROPOSAL_ACCESS_CODE alone is still accepted', () => {
    const codes = codesOf(env({ PROPOSAL_ACCESS_CODE: 'legacy-a' }));

    expect(matchesAccessCode('legacy-a', codes)).toBe(true);
    expect(matchesAccessCode('not-the-code', codes)).toBe(false);
  });

  test('PROPOSAL_ACCESS_CODES alone accepts every entry', () => {
    const codes = codesOf(env({ PROPOSAL_ACCESS_CODES: '["list-a","list-b"]' }));

    expect(matchesAccessCode('list-a', codes)).toBe(true);
    expect(matchesAccessCode('list-b', codes)).toBe(true);
    expect(matchesAccessCode('list-c', codes)).toBe(false);
  });

  test('migration mode accepts the legacy code and every list entry', () => {
    const codes = codesOf(
      env({ PROPOSAL_ACCESS_CODE: 'legacy-a', PROPOSAL_ACCESS_CODES: '["list-b","list-c"]' }),
    );

    for (const code of ['legacy-a', 'list-b', 'list-c']) {
      expect(matchesAccessCode(code, codes), `${code} should authenticate`).toBe(true);
    }
    expect(matchesAccessCode('list-d', codes)).toBe(false);
  });

  test('codes that normalize to the same value are deduplicated', () => {
    // normalizeAccessCode trims, lowercases, and strips bidi/zero-width marks,
    // so these four spellings are one code.
    const codes = codesOf(
      env({
        PROPOSAL_ACCESS_CODE: 'Duplicate-A',
        PROPOSAL_ACCESS_CODES: '["duplicate-a","  duplicate-a  ","DUPLICATE-A"]',
      }),
    );

    expect(codes).toHaveLength(1);
    expect(matchesAccessCode('duplicate-a', codes)).toBe(true);
    expect(matchesAccessCode('  DUPLICATE-A ', codes)).toBe(true);
  });

  test('an empty list is accepted when the legacy code supplies one', () => {
    const codes = codesOf(env({ PROPOSAL_ACCESS_CODE: 'legacy-a', PROPOSAL_ACCESS_CODES: '[]' }));

    expect(codes).toHaveLength(1);
    expect(matchesAccessCode('legacy-a', codes)).toBe(true);
  });

  test('a blank PROPOSAL_ACCESS_CODES counts as unconfigured, not malformed', () => {
    // .env.example ships the key with an empty value; that must not fail closed.
    for (const blank of ['', '   ']) {
      const result = resolveProposalAccessCodes(
        env({ PROPOSAL_ACCESS_CODE: 'legacy-a', PROPOSAL_ACCESS_CODES: blank }),
      );
      expect(result.ok).toBe(true);
    }
  });
});

test.describe('proposal access configuration fails closed', () => {
  const invalidConfigurations: Array<{ label: string; source: EnvSource }> = [
    { label: 'malformed JSON', source: { PROPOSAL_ACCESS_CODES: 'not-json' } },
    { label: 'truncated JSON', source: { PROPOSAL_ACCESS_CODES: '["a",' } },
    { label: 'object instead of array', source: { PROPOSAL_ACCESS_CODES: '{}' } },
    { label: 'number instead of array', source: { PROPOSAL_ACCESS_CODES: '123' } },
    { label: 'bare string instead of array', source: { PROPOSAL_ACCESS_CODES: '"single-string"' } },
    { label: 'null instead of array', source: { PROPOSAL_ACCESS_CODES: 'null' } },
    { label: 'non-string entries', source: { PROPOSAL_ACCESS_CODES: '[123, true]' } },
    { label: 'nested array entry', source: { PROPOSAL_ACCESS_CODES: '[["a"]]' } },
    { label: 'empty string entry', source: { PROPOSAL_ACCESS_CODES: '["a", ""]' } },
    { label: 'whitespace-only entry', source: { PROPOSAL_ACCESS_CODES: '["a", "   "]' } },
    { label: 'no proposal code at all', source: {} },
    { label: 'empty list and no legacy code', source: { PROPOSAL_ACCESS_CODES: '[]' } },
  ];

  for (const { label, source } of invalidConfigurations) {
    test(`rejects ${label}`, () => {
      const result = resolveProposalAccessCodes(env(source));

      expect(result.ok, `${label} must not resolve`).toBe(false);
      if (!result.ok) {
        // The diagnostic names the variable and the problem, never a value.
        expect(result.reason.length).toBeGreaterThan(0);
        expect(result.reason).not.toContain('legacy-a');
      }
    });
  }

  test('a malformed list is rejected even when the legacy code is valid', () => {
    // Fail closed rather than quietly falling back to the legacy code, which
    // would hide a broken production configuration.
    const result = resolveProposalAccessCodes(
      env({ PROPOSAL_ACCESS_CODE: 'legacy-a', PROPOSAL_ACCESS_CODES: 'not-json' }),
    );

    expect(result.ok).toBe(false);
  });
});

test.describe('proposal and lab areas stay isolated', () => {
  const source = env({
    PROPOSAL_ACCESS_CODE: 'legacy-a',
    PROPOSAL_ACCESS_CODES: '["list-b"]',
    LAB_ACCESS_CODE: 'test-lab-code',
  });

  test('a proposal code never matches the lab set', () => {
    const lab = resolveLabAccessCodes(source);
    expect(lab.ok).toBe(true);
    if (!lab.ok) return;

    expect(matchesAccessCode('legacy-a', lab.codes)).toBe(false);
    expect(matchesAccessCode('list-b', lab.codes)).toBe(false);
    expect(matchesAccessCode('test-lab-code', lab.codes)).toBe(true);
  });

  test('a lab code never matches the proposal set', () => {
    const proposal = codesOf(source);

    expect(matchesAccessCode('test-lab-code', proposal)).toBe(false);
    expect(matchesAccessCode('legacy-a', proposal)).toBe(true);
    expect(matchesAccessCode('list-b', proposal)).toBe(true);
  });

  test('lab configuration fails closed when LAB_ACCESS_CODE is absent', () => {
    expect(resolveLabAccessCodes({ PROPOSAL_ACCESS_CODE: 'legacy-a' }).ok).toBe(false);
    expect(resolveLabAccessCodes({ LAB_ACCESS_CODE: '   ' }).ok).toBe(false);
  });
});

test.describe('code matching', () => {
  const codes = codesOf(env({ PROPOSAL_ACCESS_CODES: '["list-a","list-b"]' }));

  test('rejects empty and non-string submissions', () => {
    expect(matchesAccessCode('', codes)).toBe(false);
    expect(matchesAccessCode('   ', codes)).toBe(false);
    expect(matchesAccessCode(undefined as unknown as string, codes)).toBe(false);
    expect(matchesAccessCode(null as unknown as string, codes)).toBe(false);
  });

  test('never matches against an empty configured set', () => {
    expect(matchesAccessCode('list-a', [])).toBe(false);
  });

  test('returns only a boolean, never which entry matched', () => {
    expect(matchesAccessCode('list-b', codes)).toBe(true);
    expect(typeof matchesAccessCode('list-b', codes)).toBe('boolean');
  });
});

test.describe('entries that normalize to an empty code are rejected', () => {
  // These would otherwise pass the raw parse, then be dropped in silence by
  // normalizeAndDedupe - and in migration mode a valid legacy code would hide
  // the loss entirely.

  test('rejects a zero-width-only list entry', () => {
    const result = resolveProposalAccessCodes(
      env({ PROPOSAL_ACCESS_CODES: JSON.stringify(['real-code', ZERO_WIDTH]) }),
    );

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toContain('PROPOSAL_ACCESS_CODES');
  });

  test('rejects a bidi/invisible-only list entry', () => {
    for (const invisible of [BIDI_MARKS, BOM, ZERO_WIDTH + BIDI_MARKS + BOM]) {
      const result = resolveProposalAccessCodes(
        env({ PROPOSAL_ACCESS_CODES: JSON.stringify(['real-code', invisible]) }),
      );
      expect(result.ok, `${JSON.stringify(invisible)} must be rejected`).toBe(false);
    }
  });

  test('a valid legacy code does not hide a zero-width-only list entry', () => {
    const result = resolveProposalAccessCodes(
      env({ PROPOSAL_ACCESS_CODE: 'legacy-a', PROPOSAL_ACCESS_CODES: JSON.stringify([ZERO_WIDTH]) }),
    );

    expect(result.ok).toBe(false);
  });

  test('invisible characters around a real code are stripped, not rejected', () => {
    const decorated = `${ZERO_WIDTH}${BIDI_MARKS}  Real-Code  ${BOM}`;
    const codes = codesOf(env({ PROPOSAL_ACCESS_CODES: JSON.stringify([decorated]) }));

    expect(codes).toEqual(['real-code']);
    expect(matchesAccessCode('real-code', codes)).toBe(true);
    expect(matchesAccessCode(decorated, codes)).toBe(true);
  });

  test('duplicate normalization is unchanged by the stricter entry check', () => {
    const codes = codesOf(
      env({
        PROPOSAL_ACCESS_CODE: 'Duplicate-A',
        PROPOSAL_ACCESS_CODES: JSON.stringify([`${ZERO_WIDTH}duplicate-a`, '  DUPLICATE-A  ']),
      }),
    );

    expect(codes).toEqual(['duplicate-a']);
  });

  test('a single variable made only of invisible characters is a configuration error', () => {
    // Blank still means "not configured"; invisible-only means misconfigured.
    expect(resolveProposalAccessCodes(env({ PROPOSAL_ACCESS_CODE: ZERO_WIDTH })).ok).toBe(false);
    expect(
      resolveProposalAccessCodes(
        env({ PROPOSAL_ACCESS_CODE: ZERO_WIDTH, PROPOSAL_ACCESS_CODES: '["list-b"]' }),
      ).ok,
    ).toBe(false);
    expect(
      resolveLabAccessCodes({ LAB_ACCESS_CODE: BIDI_MARKS, PROPOSAL_ACCESS_CODE: 'legacy-a' }).ok,
    ).toBe(false);
  });
});
