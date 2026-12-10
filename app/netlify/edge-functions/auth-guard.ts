// Netlify Edge Function: auth-guard.ts
// Strict Edge Gatekeeper: Enforces default-closed protection on /protected/*, 3-tier role isolation,
// and dynamic rewrites for sensitive assets.

interface SessionPayload {
  roles: string[];
  iat: number;
  exp: number;
}

const MIN_SECRET_LENGTH = 32;

const SENSITIVE_IMAGES = new Set([
  'design-customer-app.jpg',
  'design-finance-portal.jpg',
  'hero-bg.jpg',
  'hero-phone.png',
  'podcast-cover.jpg',
  'trust-hub-poster.jpg',
  'trust-hub.jpg',
  'ui-admin-console.jpg',
  'ui-api-docs.jpg',
  'ui-bank-portal.jpg',
  'ui-customer-app.jpg',
  'ui-merchant-dashboard.jpg',
  'ui-trust-hub.jpg',
]);

async function verifyEdgeToken(token: string | undefined | null, secretStr: string): Promise<SessionPayload | null> {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [payloadBase64, signature] = parts;
  try {
    const encoder = new TextEncoder();
    const keyData = encoder.encode(secretStr);
    const key = await crypto.subtle.importKey(
      'raw',
      keyData,
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );

    const dataToSign = encoder.encode(payloadBase64);
    const sigBuffer = await crypto.subtle.sign('HMAC', key, dataToSign);

    const sigArray = Array.from(new Uint8Array(sigBuffer));
    const expectedSig = btoa(String.fromCharCode(...sigArray))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');

    if (signature !== expectedSig) {
      return null;
    }

    const binString = atob(payloadBase64.replace(/-/g, '+').replace(/_/g, '/'));
    const payloadStr = decodeURIComponent(
      Array.from(binString, (c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join('')
    );
    const payload: SessionPayload = JSON.parse(payloadStr);

    const now = Math.floor(Date.now() / 1000);
    if (payload.exp && payload.exp < now) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

interface EdgeContext {
  next: () => Promise<Response>;
  rewrite: (url: string | URL) => Promise<Response>;
}

// Netlify Edge Functions expose a global `Netlify` object; `Netlify.env.get` is the
// supported way to read environment variables in the Edge runtime. The legacy `Deno.env`
// accessor is kept as a fallback so the guard keeps working on older runtime versions.
declare const Netlify:
  | { env: { get(name: string): string | undefined } }
  | undefined;
declare const Deno:
  | { env: { get(name: string): string | undefined } }
  | undefined;

function readEdgeEnv(name: string): string | undefined {
  try {
    if (typeof Netlify !== 'undefined' && Netlify?.env) {
      const value = Netlify.env.get(name);
      if (value !== undefined) return value;
    }
  } catch {
    // Fall through to the legacy accessor below.
  }

  try {
    if (typeof Deno !== 'undefined' && Deno?.env) {
      return Deno.env.get(name);
    }
  } catch {
    // No environment accessor available: treated as missing, which fails closed.
  }

  return undefined;
}

// netlify.toml [[headers]] rules are not applied to paths served by an edge
// function, so the guard has to re-apply the site-wide baseline itself. Without
// this, widening the guard to /images/* and /video/* would silently drop these
// headers from the public assets served through those paths.
function applyBaselineSecurityHeaders(response: Response): Response {
  response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  return response;
}

function make403Forbidden(reason = 'Access Denied'): Response {
  return new Response(`Access Denied: ${reason}`, {
    status: 403,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'private, no-store, no-cache, must-revalidate',
      'CDN-Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  });
}

function make503ServiceUnavailable(): Response {
  return new Response(
    JSON.stringify({ error: 'الخدمة غير متوفرة حاليًا. يرجى مراجعة إدارة المنظومة.' }),
    {
      status: 503,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'private, no-store, no-cache, must-revalidate',
        'X-Robots-Tag': 'noindex, nofollow',
      },
    }
  );
}

export default async (request: Request, context: EdgeContext) => {
  const url = new URL(request.url);
  const pathname = url.pathname;

  // Check if this path falls within protected or sensitive categories
  const isProtectedPath = pathname.startsWith('/protected/');
  const isProposalPath = pathname === '/proposal' || pathname.startsWith('/proposal/');
  const isLabPath = pathname === '/lab' || pathname.startsWith('/lab/');

  // Public sensitive aliases
  const isProposalMediaAlias =
    pathname.startsWith('/slides/') ||
    pathname.startsWith('/audio/') ||
    (pathname.startsWith('/video/') && pathname !== '/video/trust-hub-bg.mp4') ||
    pathname.startsWith('/visuals/') ||
    pathname.startsWith('/documentations/') ||
    pathname.endsWith('.pdf') ||
    pathname === '/customer-app-design.html';

  let matchedSensitiveImage: string | null = null;
  if (pathname.startsWith('/images/')) {
    const filename = pathname.replace('/images/', '');
    if (SENSITIVE_IMAGES.has(filename)) matchedSensitiveImage = filename;
  }

  const isSensitiveImageAlias = matchedSensitiveImage !== null;

  // If path is completely public (e.g. /, /api/auth/*, public branding images, favicon)
  if (
    !isProtectedPath &&
    !isProposalPath &&
    !isLabPath &&
    !isProposalMediaAlias &&
    !isSensitiveImageAlias
  ) {
    return applyBaselineSecurityHeaders(await context.next());
  }

  // 2. Secret Verification & Fail-Closed Guard (Min 32 characters)
  const secret = readEdgeEnv('ACCESS_SESSION_SECRET');

  if (!secret || secret.trim().length < MIN_SECRET_LENGTH) {
    console.error('[EDGE AUTH CONFIG ERROR] ACCESS_SESSION_SECRET is missing or insufficiently long (min 32 chars required).');
    return make503ServiceUnavailable();
  }

  // 3. Verify Session Cookie
  const cookieHeader = request.headers.get('cookie') || '';
  const match = cookieHeader.match(/madhmun_session=([^;]+)/);
  const token = match ? match[1] : null;
  const session = await verifyEdgeToken(token, secret);

  const hasProposalRole = Boolean(session?.roles?.includes('proposal') || session?.roles?.includes('admin'));
  const hasLabRole = Boolean(session?.roles?.includes('lab') || session?.roles?.includes('admin'));

  // 4. Handle Direct /protected/* Access (Default: Fail-Closed 403 unless explicitly matched)
  if (isProtectedPath) {
    // 4A. /protected/proposal/* -> requires proposal role
    if (pathname.startsWith('/protected/proposal/')) {
      if (!hasProposalRole) return make403Forbidden('Protected Proposal Resource');
      const response = await context.next();
      response.headers.set('Cache-Control', 'private, no-store, no-cache, must-revalidate');
      response.headers.set('CDN-Cache-Control', 'no-store');
      response.headers.set('X-Robots-Tag', 'noindex, nofollow');
      return response;
    }

    // 4B. /protected/lab/* -> requires lab role
    if (pathname.startsWith('/protected/lab/')) {
      if (!hasLabRole) return make403Forbidden('Protected Lab Resource');
      const response = await context.next();
      response.headers.set('Cache-Control', 'private, no-store, no-cache, must-revalidate');
      response.headers.set('CDN-Cache-Control', 'no-store');
      response.headers.set('X-Robots-Tag', 'noindex, nofollow');
      return response;
    }

    // 4C. /protected/images/* -> requires proposal role
    if (pathname.startsWith('/protected/images/')) {
      if (!hasProposalRole) return make403Forbidden('Protected Proposal Image');
      const response = await context.next();
      response.headers.set('Cache-Control', 'private, no-store, no-cache, must-revalidate');
      response.headers.set('CDN-Cache-Control', 'no-store');
      response.headers.set('X-Robots-Tag', 'noindex, nofollow');
      return response;
    }

    // 4D. /protected/slides/, /protected/audio/, /protected/video/, /protected/visuals/, /protected/documentations/, *.pdf
    if (
      pathname.startsWith('/protected/slides/') ||
      pathname.startsWith('/protected/audio/') ||
      pathname.startsWith('/protected/video/') ||
      pathname.startsWith('/protected/visuals/') ||
      pathname.startsWith('/protected/documentations/') ||
      pathname.endsWith('.pdf') ||
      pathname === '/protected/customer-app-design.html'
    ) {
      if (!hasProposalRole) return make403Forbidden('Protected Proposal Asset');
      const response = await context.next();
      response.headers.set('Cache-Control', 'private, no-store, no-cache, must-revalidate');
      response.headers.set('CDN-Cache-Control', 'no-store');
      response.headers.set('X-Robots-Tag', 'noindex, nofollow');
      return response;
    }

    // 4E. FAIL-CLOSED DEFAULT FOR ANY OTHER /protected/* PATH
    return make403Forbidden('Unrecognized Protected Path');
  }

  // 5. Handle Public Aliases & Routes
  // 5A. /proposal*
  if (isProposalPath) {
    if (!hasProposalRole) {
      if ((request.headers.get('accept') || '').includes('text/html')) {
        const redirectUrl = new URL('/', request.url);
        redirectUrl.searchParams.set('error', 'auth_required');
        return Response.redirect(redirectUrl.toString(), 302);
      }
      return make403Forbidden('Protected Proposal');
    }

    if ((request.headers.get('accept') || '').includes('text/html')) {
      const response = await context.rewrite('/protected/proposal/index.html');
      response.headers.set('Cache-Control', 'private, no-store, no-cache, must-revalidate');
      response.headers.set('CDN-Cache-Control', 'no-store');
      response.headers.set('X-Robots-Tag', 'noindex, nofollow');
      return response;
    }

    if (pathname.startsWith('/proposal/assets/')) {
      const subPath = pathname.slice('/proposal/'.length);
      const response = await context.rewrite(`/protected/proposal/${subPath}`);
      response.headers.set('Cache-Control', 'private, no-store, no-cache, must-revalidate');
      response.headers.set('CDN-Cache-Control', 'no-store');
      response.headers.set('X-Robots-Tag', 'noindex, nofollow');
      return response;
    }
  }

  // 5B. Sensitive Images (/images/<name>) -> Rewrite to /protected/images/<name>
  if (isSensitiveImageAlias && matchedSensitiveImage) {
    if (!hasProposalRole) return make403Forbidden('Protected Image Requires Proposal Session');
    const response = await context.rewrite(`/protected/images/${matchedSensitiveImage}`);
    response.headers.set('Cache-Control', 'private, no-store, no-cache, must-revalidate');
    response.headers.set('CDN-Cache-Control', 'no-store');
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
    return response;
  }

  // 5C. Proposal Media Aliases (/slides/, /audio/, etc.) -> Rewrite to /protected/...
  if (isProposalMediaAlias) {
    if (!hasProposalRole) return make403Forbidden('Protected Media Requires Proposal Session');
    const response = await context.rewrite(`/protected${pathname}`);
    response.headers.set('Cache-Control', 'private, no-store, no-cache, must-revalidate');
    response.headers.set('CDN-Cache-Control', 'no-store');
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
    return response;
  }

  // 5D. /lab*
  if (isLabPath) {
    if (pathname.startsWith('/lab/assets/')) {
      if (!hasLabRole) return make403Forbidden('Protected Lab Bundle Requires Lab Session');
      const subPath = pathname.slice('/lab/'.length);
      const response = await context.rewrite(`/protected/lab/${subPath}`);
      response.headers.set('Cache-Control', 'private, no-store, no-cache, must-revalidate');
      response.headers.set('CDN-Cache-Control', 'no-store');
      response.headers.set('X-Robots-Tag', 'noindex, nofollow');
      return response;
    }

    if (hasLabRole) {
      // Authenticated lab user -> deliver protected lab workbench
      const response = await context.rewrite('/protected/lab/index.html');
      response.headers.set('Cache-Control', 'private, no-store, no-cache, must-revalidate');
      response.headers.set('CDN-Cache-Control', 'no-store');
      response.headers.set('X-Robots-Tag', 'noindex, nofollow');
      return response;
    } else {
      // Unauthenticated user -> deliver public lab login gate
      const response = await context.rewrite('/lab/index.html');
      response.headers.set('Cache-Control', 'private, no-store, no-cache, must-revalidate');
      response.headers.set('CDN-Cache-Control', 'no-store');
      response.headers.set('X-Robots-Tag', 'noindex, nofollow');
      return response;
    }
  }

  return applyBaselineSecurityHeaders(await context.next());
};
