/**
 * Test-only credentials for the Netlify runtime integration suite.
 *
 * These values exist purely so `netlify dev` can boot with a valid configuration
 * in CI. Production must never depend on them: the real values live in the
 * Netlify project's environment variables and are never committed.
 */

/**
 * Two proposal codes, configured through the two different variables, so the
 * runtime suite exercises migration mode: the legacy single variable and the
 * JSON list are both live and both must authenticate.
 */
export const TEST_PROPOSAL_CODE_A = 'netlify-it-proposal-code-a';
export const TEST_PROPOSAL_CODE_B = 'netlify-it-proposal-code-b';

/** Back-compat alias for the legacy-configured code. */
export const TEST_PROPOSAL_CODE = TEST_PROPOSAL_CODE_A;

export const TEST_LAB_CODE = 'netlify-it-lab-code';

// Must be at least 32 characters, matching MIN_SECRET_LENGTH in auth-crypto.ts
// and auth-guard.ts.
export const TEST_SESSION_SECRET = 'madhmun-netlify-integration-test-secret-key-0001';

export const NETLIFY_DEV_PORT = 8899;
export const NETLIFY_DEV_URL = `http://127.0.0.1:${NETLIFY_DEV_PORT}`;

/** Environment handed to the `netlify dev` child process. */
export const netlifyTestEnv = {
  PROPOSAL_ACCESS_CODE: TEST_PROPOSAL_CODE_A,
  PROPOSAL_ACCESS_CODES: JSON.stringify([TEST_PROPOSAL_CODE_B]),
  LAB_ACCESS_CODE: TEST_LAB_CODE,
  ACCESS_SESSION_SECRET: TEST_SESSION_SECRET,
  NETLIFY_DEV: 'true',
};
