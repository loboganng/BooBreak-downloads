// GET /versao: o número da última versão publicada em Releases, como {"versao":"0.3.0"}.
// Roda no Cloudflare Pages. Lê para onde o GitHub manda "releases/latest", que não tem o limite de uso da API,
// e guarda a resposta por 10 minutos. Se falhar, a página fica com o número escrito no HTML.
const ULTIMA = 'https://github.com/loboganng/BooBreak-downloads/releases/latest';

export async function onRequestGet({ request, waitUntil }) {
  const chave = new Request(new URL('/versao', request.url));
  const guardada = await caches.default.match(chave);
  if (guardada) return guardada;
  let versao;
  try {
    const r = await fetch(ULTIMA, { redirect: 'manual' });
    versao = r.headers.get('location')?.match(/\/tag\/v(\d+(?:\.\d+)+)$/)?.[1];
  } catch { /* sem GitHub, responde 503 abaixo */ }
  if (!versao) return new Response(null, { status: 503, headers: { 'cache-control': 'no-store' } });
  const resposta = Response.json({ versao }, { headers: { 'cache-control': 'public, max-age=600' } });
  waitUntil(caches.default.put(chave, resposta.clone()));
  return resposta;
}
