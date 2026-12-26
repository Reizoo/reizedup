const CANONICAL_HOST = "reizedup.cc";
const GONE = /^\/work(\/|\.html$|$)/;

export async function onRequest({ request, next }) {
  const url = new URL(request.url);
  if (url.hostname === `www.${CANONICAL_HOST}`) {
    url.hostname = CANONICAL_HOST;
    return Response.redirect(url.toString(), 301);
  }
  if (GONE.test(url.pathname)) return Response.redirect(new URL("/", url).toString(), 301);
  return next();
}
