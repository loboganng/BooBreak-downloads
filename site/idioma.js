// Abre a página na língua da pessoa: português para quem usa o navegador em português, inglês para o resto.
// A escolha feita no botão de língua chega como ?lingua=pt ou ?lingua=en, fica guardada e vale mais.
// Roda no <head>, antes de a página aparecer, para ninguém ver a língua errada piscar.
(() => {
  const url = new URL(location.href), aqui = document.documentElement.lang.slice(0, 2);
  let quer = url.searchParams.get('lingua');
  if (quer === 'pt' || quer === 'en') {
    try { localStorage.setItem('lingua', quer); } catch { /* sem armazenamento, vale só nesta visita */ }
    url.searchParams.delete('lingua');
    if (quer === aqui) return history.replaceState(null, '', url);
  } else {
    // Buscadores leem as duas páginas como elas são.
    if (/bot|crawl|spider|slurp|google-|inspectiontool|lighthouse/i.test(navigator.userAgent)) return;
    try { quer = localStorage.getItem('lingua'); } catch { quer = null; }
    if (quer !== 'pt' && quer !== 'en') quer = /^pt\b/i.test(navigator.languages?.[0] || navigator.language || '') ? 'pt' : 'en';
    if (quer === aqui) return;
  }
  // Se a escolha não pôde ser guardada, ela segue no endereço.
  let guardada; try { guardada = localStorage.getItem('lingua'); } catch { /* idem */ }
  if (url.href !== location.href && guardada !== quer) url.searchParams.set('lingua', quer);
  // O nome da comunidade (/via-tabnews, veja _redirects) segue junto, senão a visita perde a origem.
  const via = url.pathname.match(/\/(via-[^/]+)$/)?.[1] ?? '';
  url.pathname = (quer === 'en' ? '/en/' : '/') + via;
  location.replace(url);
})();
