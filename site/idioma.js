// Abre a página inicial na língua do sistema da pessoa: português, francês ou, para todo o resto, inglês.
// A escolha feita no menu de línguas chega como ?lingua=en, pt ou fr, fica guardada e vale mais.
// Roda no <head>, antes de a página aparecer, para ninguém ver a língua errada piscar.
(() => {
  const CASAS = { en: '/', pt: '/pt/', fr: '/fr/' };
  const url = new URL(location.href), aqui = document.documentElement.lang.slice(0, 2);
  const via = url.pathname.match(/\/(via-[^/]+)\/?$/)?.[1] ?? '';
  let quer = url.searchParams.get('lingua'), guardada = null;
  if (Object.hasOwn(CASAS, quer ?? '')) {
    try { localStorage.setItem('lingua', quer); } catch { /* sem armazenamento, vale só nesta visita */ }
    url.searchParams.delete('lingua');
    if (quer === aqui) return history.replaceState(null, '', url);
  } else {
    // Buscadores leem as páginas como elas são.
    if (/bot|crawl|spider|slurp|google-|inspectiontool|lighthouse/i.test(navigator.userAgent)) return;
    try { quer = localStorage.getItem('lingua'); } catch { quer = null; }
    if (!Object.hasOwn(CASAS, quer ?? '')) {
      // Um /via-NOME sem língua só aparece em posts em português: sem escolha guardada, fica em português.
      if (via && url.pathname.startsWith('/via-')) return;
      quer = (navigator.languages ?? [navigator.language]).map(l => l.slice(0, 2).toLowerCase()).find(l => Object.hasOwn(CASAS, l)) ?? 'en';
    }
    if (quer === aqui) return;
  }
  // Se a escolha não pôde ser guardada, ela segue no endereço.
  try { guardada = localStorage.getItem('lingua'); } catch { /* idem */ }
  if (url.href !== location.href && guardada !== quer) url.searchParams.set('lingua', quer);
  // O nome da comunidade (/via-tabnews, veja _redirects) segue junto, senão a visita perde a origem. Em inglês ele
  // leva o /en/ na frente, porque /via-NOME sozinho mostra a página em português.
  url.pathname = via ? `/${quer}/${via}` : CASAS[quer];
  location.replace(url);
})();
