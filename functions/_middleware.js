// Roda antes de cada página, no Cloudflare Pages. Criado em 2027-01-02, na mudança para boobreak.com.
// Leva boobreak.pages.dev e www.boobreak.com para boobreak.com, com o mesmo caminho: /via-NOME, /oi e links já divulgados continuam valendo.
// Não apagar: o Google pede pelo menos 180 dias de desvio, e o app já instalado abre boobreak.pages.dev/oi.
// As prévias (<nome>.boobreak.pages.dev) não desviam. O que fica fora daqui está em site/_routes.json.
const ANTIGOS = new Set(['boobreak.pages.dev', 'www.boobreak.com']);

export function onRequest({ request, next }) {
  const url = new URL(request.url);
  if (!ANTIGOS.has(url.hostname)) return next();
  return Response.redirect(`https://boobreak.com${url.pathname}${url.search}`, 301);
}
