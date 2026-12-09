import type { Handler } from '@netlify/functions';

export const handler: Handler = async () => {
  const cookieValue = 'madhmun_session=; Path=/; HttpOnly; SameSite=Lax; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Max-Age=0';

  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'Set-Cookie': cookieValue,
      'Cache-Control': 'no-store, private',
    },
    body: JSON.stringify({ success: true, message: 'تم إنهاء الجلسة بنجاح' }),
  };
};
