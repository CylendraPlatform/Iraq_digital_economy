import type { Handler } from '@netlify/functions';
import { verifySession } from '../shared/auth-crypto';

export const handler: Handler = async (event) => {
  const cookieHeader = event.headers.cookie || '';
  const match = cookieHeader.match(/madhmun_session=([^;]+)/);
  const session = match ? verifySession(match[1]) : null;

  if (!session) {
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store, private',
      },
      body: JSON.stringify({ authenticated: false, roles: [] }),
    };
  }

  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store, private',
    },
    body: JSON.stringify({
      authenticated: true,
      roles: session.roles,
    }),
  };
};
