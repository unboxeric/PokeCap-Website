/**
 * A stop-gap Cloudflare Worker. The PokeCap site is hosted on Vercel; this
 * Worker only sends visitors there, keeping the page and any query they asked
 * for. It is a temporary redirect (302) on purpose, so search engines do not
 * remember it once the domain points at Vercel directly.
 */
const SITE = "https://pokecap-two.vercel.app";

const worker = {
  fetch(request) {
    const url = new URL(request.url);
    return Response.redirect(`${SITE}${url.pathname}${url.search}`, 302);
  },
};

export default worker;
