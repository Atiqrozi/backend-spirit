import appHandler from '../src/main';

export default async function handler(req: any, res: any) {
  // Vercel rewrites API paths to this single function. Restore the original
  // NestJS path so its global `/api/v1` prefix continues to match.
  const requestUrl = new URL(req.url || '/', `https://${req.headers.host || 'localhost'}`);
  const originalPath = requestUrl.searchParams.get('__path');

  if (originalPath) {
    requestUrl.searchParams.delete('__path');
    req.url = `${originalPath}${requestUrl.search ? `?${requestUrl.searchParams.toString()}` : ''}`;
  }

  return appHandler(req, res);
}
