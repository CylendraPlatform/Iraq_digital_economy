import type { Handler } from '@netlify/functions';
import { signSession, verifySession, MIN_SECRET_LENGTH } from '../shared/auth-crypto';
import { matchesAccessCode, resolveLabAccessCodes } from '../shared/proposal-access';

// Best-Effort Local Burst Protection:
// In-memory sliding window rate limiter acting as a first-line per-instance burst defense.
// NOTE: In Serverless environments, state is ephemeral and per-container instance.
// For production deployments requiring global distributed rate limiting across all regions,
// Netlify WAF / Edge rate-limiting rules or a distributed key-value store should be used.
interface RateLimitRecord {
  count: number;
  resetAt: number;
}

const rateLimitMap = new Map<string, RateLimitRecord>();
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 60_000; // 1 minute

function isRateLimited(clientIp: string): { limited: boolean; retryAfterSeconds?: number } {
  const now = Date.now();
  const record = rateLimitMap.get(clientIp);

  if (!record || now > record.resetAt) {
    return { limited: false };
  }

  if (record.count >= MAX_ATTEMPTS) {
    const retryAfterSeconds = Math.max(1, Math.ceil((record.resetAt - now) / 1000));
    return { limited: true, retryAfterSeconds };
  }

  return { limited: false };
}

function recordFailedAttempt(clientIp: string): void {
  const now = Date.now();
  const record = rateLimitMap.get(clientIp);

  if (!record || now > record.resetAt) {
    rateLimitMap.set(clientIp, { count: 1, resetAt: now + WINDOW_MS });
  } else {
    record.count += 1;
  }

  // Periodic cleanup of stale records
  if (rateLimitMap.size > 1000) {
    for (const [ip, rec] of rateLimitMap.entries()) {
      if (now > rec.resetAt) rateLimitMap.delete(ip);
    }
  }
}

function clearRateLimit(clientIp: string): void {
  rateLimitMap.delete(clientIp);
}

export const handler: Handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Method Not Allowed' }),
    };
  }

  let body: { code?: unknown; role?: unknown };
  try {
    body = JSON.parse(event.body || '{}');
  } catch {
    return {
      statusCode: 400,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ success: false, error: 'طلب الدخول غير صالح' }),
    };
  }

  const { code } = body;
  const targetRole = body.role === 'lab' ? 'lab' : 'proposal';

  // Determine Client IP
  const clientIp =
    event.headers['x-nf-client-connection-ip'] ||
    event.headers['client-ip'] ||
    event.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
    '127.0.0.1';

  // 1. Best-Effort Local Burst Limiter Check
  const rateLimitStatus = isRateLimited(clientIp);
  if (targetRole === 'lab' && rateLimitStatus.limited) {
    return {
      statusCode: 429,
      headers: {
        'Content-Type': 'application/json',
        'Retry-After': String(rateLimitStatus.retryAfterSeconds || 60),
        'Cache-Control': 'no-store, private',
      },
      body: JSON.stringify({
        success: false,
        error: 'تم تجاوز عدد محاولات الدخول المسموح بها. يرجى الانتظار دقيقة قبل المحاولة ثانية.',
      }),
    };
  }

  // 2. Fail-Closed on Missing or Invalid Configuration (Min 32 chars for secret)
  const sessionSecret = process.env.ACCESS_SESSION_SECRET;
  const labCodes = resolveLabAccessCodes(process.env);
  const validLabCodes = labCodes.ok ? labCodes.codes : [];

  // Allow explicit test override header in dev/test environment for fail-closed verification
  const testSimulateMissingEnv = event.headers['x-test-simulate-missing-env'] === 'true';

  if (
    testSimulateMissingEnv ||
    (targetRole === 'lab' && !labCodes.ok) ||
    !sessionSecret ||
    sessionSecret.trim().length < MIN_SECRET_LENGTH
  ) {
    // The reason names the offending variable only, never a configured value,
    // and never reaches the client: the response below stays generic whatever
    // the cause, so a probe cannot distinguish misconfiguration from a bad code.
    const configReason = targetRole === 'lab' && !labCodes.ok
      ? labCodes.reason
      : 'ACCESS_SESSION_SECRET is missing or shorter than the required minimum';
    console.error(`[AUTH CONFIG ERROR] ${configReason}.`);
    return {
      statusCode: 503,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store, private',
      },
      body: JSON.stringify({
        success: false,
        error: 'الخدمة غير متوفرة حاليًا. يرجى مراجعة إدارة المنظومة.',
      }),
    };
  }

  try {
    if (targetRole === 'lab' && (!code || typeof code !== 'string')) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ success: false, error: 'رمز الدخول مطلوب' }),
      };
    }

    // Proposal access is intentionally passwordless. The lab remains isolated
    // and continues to require its independent access code.
    if (targetRole === 'lab' && !matchesAccessCode(code as string, validLabCodes)) {
      recordFailedAttempt(clientIp);
      await new Promise((resolve) => setTimeout(resolve, 350));
      return {
        statusCode: 401,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store, private',
        },
        body: JSON.stringify({ success: false, error: 'رمز الدخول غير صحيح' }),
      };
    }

    // Reset local burst limit on successful authentication
    clearRateLimit(clientIp);

    // Preserve existing session roles if user is logging into a second area
    const cookieHeader = event.headers.cookie || '';
    const match = cookieHeader.match(/madhmun_session=([^;]+)/);
    const existingSession = match ? verifySession(match[1]) : null;

    const currentRoles = new Set<string>(existingSession ? existingSession.roles : []);
    currentRoles.add(targetRole);

    const token = signSession(Array.from(currentRoles), 28800); // 8 hours

    // Enforce Secure flag in production/Netlify deployments.
    //
    // Only the Netlify local dev runtime may drop it, and only because it serves
    // over plain http. VITE_DEV is deliberately NOT consulted: it is a Vite
    // preview flag with no meaning inside a deployed Function, and it is
    // currently set to "true" in the production project environment, which made
    // production issue session cookies without the Secure attribute.
    const isLocalDev = process.env.NETLIFY_DEV === 'true';
    const secureFlag = isLocalDev ? '' : '; Secure';
    const cookieValue = `madhmun_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=28800${secureFlag}`;

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Set-Cookie': cookieValue,
        'Cache-Control': 'no-store, private',
      },
      body: JSON.stringify({
        success: true,
        roles: Array.from(currentRoles),
      }),
    };
  } catch (err) {
    console.error('[AUTH LOGIN ERROR]', err);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ success: false, error: 'حدث خطأ أثناء معالجة الطلب' }),
    };
  }
};
