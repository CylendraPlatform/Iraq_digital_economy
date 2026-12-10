import type { Plugin, ViteDevServer, PreviewServer } from 'vite';
import type { IncomingMessage, ServerResponse } from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { signSession, verifySession, MIN_SECRET_LENGTH } from '../netlify/shared/auth-crypto';
import { matchesAccessCode, resolveLabAccessCodes } from '../netlify/shared/proposal-access';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const distRoot = path.resolve(__dirname, '../dist');

function loadLocalEnvFile() {
  try {
    const envPath = path.resolve(__dirname, '../.env');
    if (fs.existsSync(envPath)) {
      const envContent = fs.readFileSync(envPath, 'utf8');
      for (const line of envContent.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
          const idx = trimmed.indexOf('=');
          const k = trimmed.slice(0, idx).trim();
          const v = trimmed.slice(idx + 1).trim();
          // The process environment wins, matching how `netlify dev` resolves
          // .env files ("Ignored .env file env var: X (defined in process)").
          // Without this, a developer .env silently overrides the deterministic
          // credentials playwright.config.ts passes to the preview server.
          if (k && process.env[k] === undefined) process.env[k] = v;
        }
      }
    }
  } catch (err) {
    console.error('Failed to load local .env file:', err);
  }
}

// Initial load
loadLocalEnvFile();

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.pdf': 'application/pdf',
  '.mp4': 'video/mp4',
  '.mp3': 'audio/mpeg',
};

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

// Sliding window rate limiter for dev / preview (Best-effort burst defense)
interface RateLimitRecord {
  count: number;
  resetAt: number;
}
const rateLimitMap = new Map<string, RateLimitRecord>();
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 60_000;

function isRateLimited(ip: string): { limited: boolean; retryAfterSeconds?: number } {
  const now = Date.now();
  const rec = rateLimitMap.get(ip);
  if (!rec || now > rec.resetAt) return { limited: false };
  if (rec.count >= MAX_ATTEMPTS) {
    return { limited: true, retryAfterSeconds: Math.max(1, Math.ceil((rec.resetAt - now) / 1000)) };
  }
  return { limited: false };
}

function recordFailedAttempt(ip: string): void {
  const now = Date.now();
  const rec = rateLimitMap.get(ip);
  if (!rec || now > rec.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + WINDOW_MS });
  } else {
    rec.count += 1;
  }
}

function clearRateLimit(ip: string): void {
  rateLimitMap.delete(ip);
}

/**
 * Resolves a URL sub-path (still percent-encoded, e.g. "slides/slide%20(1).jpg") to a file inside `root`.
 * Returns null for malformed encoding or anything that would escape `root` (e.g. "%2e%2e/").
 */
function resolveInside(root: string, encodedSubPath: string): string | null {
  let decoded: string;
  try {
    decoded = decodeURIComponent(encodedSubPath);
  } catch {
    return null;
  }
  if (decoded.includes('\0')) return null;
  const base = path.resolve(root);
  const full = path.resolve(base, decoded);
  return full.startsWith(base + path.sep) ? full : null;
}

function serveStaticFile(filePath: string, res: ServerResponse): boolean {
  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const data = fs.readFileSync(filePath);
    res.setHeader('Content-Type', contentType);
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');

    // Byte ranges let <audio>/<video> seek, as they can on Netlify's static host.
    const range = /^bytes=(\d*)-(\d*)$/.exec(res.req?.headers.range ?? '');
    if (range && (range[1] || range[2])) {
      const size = data.length;
      const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
      const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
      if (start >= size || start > end) {
        res.statusCode = 416;
        res.setHeader('Content-Range', `bytes */${size}`);
        res.end();
        return true;
      }
      const chunk = data.subarray(start, end + 1);
      res.statusCode = 206;
      res.setHeader('Content-Range', `bytes ${start}-${end}/${size}`);
      res.setHeader('Content-Length', chunk.length);
      res.end(chunk);
      return true;
    }

    res.statusCode = 200;
    res.setHeader('Content-Length', Buffer.byteLength(data));
    res.end(data);
    return true;
  }
  return false;
}

function parseRequestBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve) => {
    const customReq = req as IncomingMessage & { body?: unknown };
    if (customReq.body && typeof customReq.body === 'object') {
      return resolve(JSON.stringify(customReq.body));
    }
    if (typeof customReq.body === 'string') {
      return resolve(customReq.body);
    }
    let body = '';
    req.on('data', (chunk: Buffer | string) => {
      body += chunk.toString();
    });
    req.on('end', () => {
      resolve(body);
    });
    req.on('error', () => {
      resolve('');
    });
    if (req.complete) {
      resolve(body);
    }
  });
}

function send403Forbidden(res: ServerResponse, reason = 'Access Denied'): void {
  res.statusCode = 403;
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.end(`Access Denied: ${reason}`);
}

function createAuthMiddleware(isProductionPreview = false, devServer?: ViteDevServer) {
  return (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    (async () => {
      loadLocalEnvFile();

      const rawUrl = req.url || '/';
      const host = req.headers.host || '127.0.0.1:3000';
      const url = new URL(rawUrl, `http://${host}`);
      const pathname = url.pathname;
      const clientIp = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.socket.remoteAddress || '127.0.0.1';

      // 1. Handle /api/auth/login
      if (pathname === '/api/auth/login' && req.method === 'POST') {
        const bodyStr = await parseRequestBody(req);
        let body: { code?: unknown; role?: unknown };
        try {
          body = JSON.parse(bodyStr || '{}');
        } catch {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ success: false, error: 'طلب الدخول غير صالح' }));
          return;
        }

        const { code } = body;
        const targetRole = body.role === 'lab' ? 'lab' : 'proposal';
        const rateStatus = isRateLimited(clientIp);
        if (targetRole === 'lab' && rateStatus.limited) {
          res.statusCode = 429;
          res.setHeader('Content-Type', 'application/json');
          res.setHeader('Retry-After', String(rateStatus.retryAfterSeconds || 60));
          res.end(
            JSON.stringify({
              success: false,
              error: 'تم تجاوز عدد محاولات الدخول المسموح بها. يرجى الانتظار دقيقة قبل المحاولة ثانية.',
            })
          );
          return;
        }

        const sessionSecret = process.env.ACCESS_SESSION_SECRET;
        const labCodes = resolveLabAccessCodes(process.env);
        const validLabCodes = labCodes.ok ? labCodes.codes : [];
        const testSimulateMissingEnv = req.headers['x-test-simulate-missing-env'] === 'true';

        if (
          testSimulateMissingEnv ||
          (targetRole === 'lab' && !labCodes.ok) ||
          !sessionSecret ||
          sessionSecret.trim().length < MIN_SECRET_LENGTH
        ) {
          // Names the offending variable only, never a configured value, and is
          // logged rather than returned: the 503 body stays generic.
          const configReason = targetRole === 'lab' && !labCodes.ok
            ? labCodes.reason
            : 'ACCESS_SESSION_SECRET is missing or shorter than the required minimum';
          console.error(`[AUTH CONFIG ERROR] ${configReason}.`);
          res.statusCode = 503;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ success: false, error: 'الخدمة غير متوفرة حاليًا. يرجى مراجعة إدارة المنظومة.' }));
          return;
        }

        if (targetRole === 'lab' && (!code || typeof code !== 'string')) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ success: false, error: 'رمز الدخول مطلوب' }));
          return;
        }

        // Proposal access is intentionally passwordless. The lab remains
        // isolated and continues to require its independent access code.
        if (targetRole === 'lab' && !matchesAccessCode(code as string, validLabCodes)) {
          recordFailedAttempt(clientIp);
          await new Promise((resolve) => setTimeout(resolve, 350));
          res.statusCode = 401;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ success: false, error: 'رمز الدخول غير صحيح' }));
          return;
        }

        clearRateLimit(clientIp);

        // Preserve existing session roles
        const cookieHeader = req.headers.cookie || '';
        const match = cookieHeader.match(/madhmun_session=([^;]+)/);
        const existingSession = match ? verifySession(match[1]) : null;

        const currentRoles = new Set<string>(existingSession ? existingSession.roles : []);
        currentRoles.add(targetRole);

        const token = signSession(Array.from(currentRoles), 28800);
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Set-Cookie', `madhmun_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=28800`);
        res.end(JSON.stringify({ success: true, roles: Array.from(currentRoles) }));
        return;
      }

      // 2. Handle /api/auth/session
      if (pathname === '/api/auth/session' && req.method === 'GET') {
        const cookieHeader = req.headers.cookie || '';
        const match = cookieHeader.match(/madhmun_session=([^;]+)/);
        const session = match ? verifySession(match[1]) : null;

        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json');
        res.end(
          JSON.stringify({
            authenticated: !!session,
            roles: session ? session.roles : [],
          })
        );
        return;
      }

      // 3. Handle /api/auth/logout
      if (pathname === '/api/auth/logout' && req.method === 'POST') {
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Set-Cookie', 'madhmun_session=; Path=/; HttpOnly; SameSite=Lax; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Max-Age=0');
        res.end(JSON.stringify({ success: true, message: 'Session terminated' }));
        return;
      }

      // 4. Handle Route & Asset Gatekeeper
      const isProtectedPath = pathname.startsWith('/protected/');
      const isProposalPath = pathname === '/proposal' || pathname.startsWith('/proposal/');
      const isLabPath = pathname === '/lab' || pathname.startsWith('/lab/');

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

      const cookieHeader = req.headers.cookie || '';
      const match = cookieHeader.match(/madhmun_session=([^;]+)/);
      const session = match ? verifySession(match[1]) : null;

      const hasProposal = Boolean(session?.roles?.includes('proposal') || session?.roles?.includes('admin'));
      const hasLab = Boolean(session?.roles?.includes('lab') || session?.roles?.includes('admin'));

      // 4A. Direct /protected/* Requests (Strict Fail-Closed Default)
      if (isProtectedPath) {
        if (pathname.startsWith('/protected/proposal/')) {
          if (!hasProposal) return send403Forbidden(res, 'Protected Proposal');
          if (isProductionPreview) {
            const subPath = pathname.slice('/protected/proposal/'.length);
            const filePath = path.join(distRoot, 'protected/proposal', subPath);
            if (serveStaticFile(filePath, res)) return;
          }
        } else if (pathname.startsWith('/protected/lab/')) {
          if (!hasLab) return send403Forbidden(res, 'Protected Lab');
          if (isProductionPreview) {
            const subPath = pathname.slice('/protected/lab/'.length);
            const filePath = path.join(distRoot, 'protected/lab', subPath);
            if (serveStaticFile(filePath, res)) return;
          }
        } else if (pathname.startsWith('/protected/images/')) {
          if (!hasProposal) return send403Forbidden(res, 'Protected Proposal Image');
          if (isProductionPreview) {
            const subPath = pathname.slice('/protected/images/'.length);
            const filePath = path.join(distRoot, 'protected/images', subPath);
            if (serveStaticFile(filePath, res)) return;
          }
        } else if (
          pathname.startsWith('/protected/slides/') ||
          pathname.startsWith('/protected/audio/') ||
          pathname.startsWith('/protected/video/') ||
          pathname.startsWith('/protected/visuals/') ||
          pathname.startsWith('/protected/documentations/') ||
          pathname.endsWith('.pdf') ||
          pathname === '/protected/customer-app-design.html'
        ) {
          if (!hasProposal) return send403Forbidden(res, 'Protected Proposal Asset');
          if (isProductionPreview) {
            const filePath = resolveInside(path.join(distRoot, 'protected'), pathname.slice('/protected/'.length));
            if (filePath && serveStaticFile(filePath, res)) return;
          }
        } else {
          // FAIL-CLOSED DEFAULT FOR ANY UNRECOGNIZED /protected/* PATH
          return send403Forbidden(res, 'Unrecognized Protected Path');
        }
      }

      // 4B. Proposal Aliases & Routes
      if (isProposalPath || isProposalMediaAlias || isSensitiveImageAlias) {
        if (!hasProposal) {
          if (isProposalPath && (req.headers.accept || '').includes('text/html')) {
            res.statusCode = 302;
            res.setHeader('Location', '/?error=auth_required');
            res.end();
            return;
          }
          return send403Forbidden(res, 'Protected Proposal Resource');
        }

        if (isProductionPreview) {
          if (isProposalPath && (req.headers.accept || '').includes('text/html')) {
            const filePath = path.join(distRoot, 'protected/proposal/index.html');
            if (serveStaticFile(filePath, res)) return;
          } else if (pathname.startsWith('/proposal/assets/')) {
            const subPath = pathname.slice('/proposal/assets/'.length);
            const filePath = path.join(distRoot, 'protected/proposal/assets', subPath);
            if (serveStaticFile(filePath, res)) return;
          } else if (matchedSensitiveImage) {
            const filePath = path.join(distRoot, 'protected/images', matchedSensitiveImage);
            if (serveStaticFile(filePath, res)) return;
          } else {
            const filePath = resolveInside(path.join(distRoot, 'protected'), pathname.slice(1));
            if (filePath && serveStaticFile(filePath, res)) return;
          }
        } else if (devServer && isProposalPath && (req.headers.accept || '').includes('text/html')) {
          // In Vite dev mode, serve and transform proposal/index.html
          const templatePath = path.resolve(rootDir, 'proposal/index.html');
          if (fs.existsSync(templatePath)) {
            const templateHtml = fs.readFileSync(templatePath, 'utf8');
            const transformedHtml = await devServer.transformIndexHtml('/proposal/index.html', templateHtml);
            res.statusCode = 200;
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            res.end(transformedHtml);
            return;
          }
        }
      }

      // 4C. Lab Aliases & Routes
      if (isLabPath) {
        if (pathname.startsWith('/lab/assets/')) {
          if (!hasLab) return send403Forbidden(res, 'Protected Lab Bundle');
          if (isProductionPreview) {
            const subPath = pathname.slice('/lab/assets/'.length);
            const filePath = path.join(distRoot, 'protected/lab/assets', subPath);
            if (serveStaticFile(filePath, res)) return;
          }
        } else if (hasLab) {
          if (isProductionPreview) {
            const filePath = path.join(distRoot, 'protected/lab/index.html');
            if (serveStaticFile(filePath, res)) return;
          } else if (devServer && (req.headers.accept || '').includes('text/html')) {
            // In Vite dev mode, serve and transform lab/index.html
            const templatePath = path.resolve(rootDir, 'lab/index.html');
            if (fs.existsSync(templatePath)) {
              const templateHtml = fs.readFileSync(templatePath, 'utf8');
              const transformedHtml = await devServer.transformIndexHtml('/lab/index.html', templateHtml);
              res.statusCode = 200;
              res.setHeader('Content-Type', 'text/html; charset=utf-8');
              res.end(transformedHtml);
              return;
            }
          }
        } else {
          if (isProductionPreview) {
            const filePath = path.join(distRoot, 'lab/index.html');
            if (serveStaticFile(filePath, res)) return;
          } else if (devServer && (req.headers.accept || '').includes('text/html')) {
            // In Vite dev mode, serve and transform lab/gate.html
            const templatePath = path.resolve(rootDir, 'lab/gate.html');
            if (fs.existsSync(templatePath)) {
              const templateHtml = fs.readFileSync(templatePath, 'utf8');
              const transformedHtml = await devServer.transformIndexHtml('/lab/gate.html', templateHtml);
              res.statusCode = 200;
              res.setHeader('Content-Type', 'text/html; charset=utf-8');
              res.end(transformedHtml);
              return;
            }
          }
        }
      }

      next();
    })().catch((err: unknown) => {
      console.error('[AUTH GATEKEEPER ERROR]', err);
      res.statusCode = 500;
      res.end(JSON.stringify({ error: 'Internal server error' }));
    });
  };
}

export function viteAuthPlugin(): Plugin {
  return {
    name: 'vite-auth-gatekeeper',
    configureServer(server: ViteDevServer) {
      server.middlewares.use(createAuthMiddleware(false, server));
    },
    configurePreviewServer(server: PreviewServer) {
      server.middlewares.use(createAuthMiddleware(true));
    },
  };
}
