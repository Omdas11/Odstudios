// Missile.io is a static Next export served by the existing LOGIN Worker.
// Its runtime requests chunks and artwork from the origin root.
const gameAssets = new Set(['/pixel.woff2', '/ui.woff2', '/sky.webp']);

export async function onRequest({ request, env, next }) {
  const url = new URL(request.url);
  const path = url.pathname;
  if (path === '/missile-io') {
    url.pathname = '/missile-io/';
    return Response.redirect(url.href, 308);
  }
  if (path === '/missile-io/') url.pathname = '/';
  else if (!path.startsWith('/_next/') && !gameAssets.has(path)) return next();
  if (!['GET', 'HEAD'].includes(request.method)) {
    return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
  }
  const response = await env.LOGIN.fetch(new Request(url, request));
  if (path !== '/missile-io/' || request.method !== 'GET' || !response.ok ||
      !response.headers.get('content-type')?.includes('text/html')) return response;
  return new HTMLRewriter().on('head', {
    element(el) {
      el.append('<script defer src="/console.js"></script><script defer src="/player.js"></script>', {html:true});
    }
  }).transform(response);
}
