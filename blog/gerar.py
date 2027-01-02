#!/usr/bin/env python3
"""Gera o blog do site (site/blog em inglês, site/pt/blog em português) e o site/sitemap.xml a partir de blog/textos.

Uso, na raiz do repositório: python3 blog/gerar.py
Cada artigo são dois arquivos em blog/textos, <nome>.pt.html e <nome>.en.html, com o mesmo "par".
O inglês mora na raiz do site, o português em /pt/ e o francês em /fr/. Um artigo em francês é opcional: basta criar o <nome>.fr.html de todos.
As páginas soltas, como a de privacidade, ficam em blog/paginas, com a url no cabeçalho.
O cabeçalho (chave: valor) vai até a primeira linha vazia; o resto é o texto em HTML.
Ao mudar um texto, mude também a data em "atualizado". Não edite as páginas geradas.
Criado em 2026-12-30. Atualizado em 2026-12-31: inglês na raiz e francês na privacidade.
"""
import json
from datetime import date
from html import escape
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
SITE = RAIZ / 'site'
ORIGEM = 'https://boobreak.com'   # também nas três páginas iniciais e em robots.txt; desvio do endereço antigo em functions/_middleware.js
ORDEM = ['regra', 'programar', 'apps', 'pet']
INICIO_ATUALIZADO = '2027-01-01'        # data da última mudança de texto nas páginas iniciais
MESES = {'pt': 'janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro'.split(),
         'en': 'January February March April May June July August September October November December'.split(),
         'fr': 'janvier février mars avril mai juin juillet août septembre octobre novembre décembre'.split()}
L = {
    'pt': dict(lang='pt-BR', og='pt_BR', base='/pt/', blog='/pt/blog/', rotulo_blog='Blog', baixar='Baixar', nome='Português', capa='compartilhar.jpg',
               titulo='Blog do BooBreak: pausas, olhos e o Boo', h1='Para ler numa pausa',
               descricao='Textos curtos sobre pausas no computador, descanso para os olhos e o fantasminha que lembra você de parar um pouco.',
               apoio='Textos curtos sobre descansar no meio do trabalho, escritos por quem faz o Boo.',
               privacidade=('Privacidade', '/pt/privacidade/'), secoes='Seções', publicado='Publicado em', atualizado='Atualizado em', mais='Continue lendo',
               chamada='Leve o Boo para casa', chamada_p='O fantasminha que te lembra de fazer pausas, piscar, beber água e arrumar a postura. Para Mac, Windows e Linux, grátis durante a beta.', botao='Baixar o BooBreak'),
    'en': dict(lang='en', og='en_US', base='/', blog='/blog/', rotulo_blog='Blog', baixar='Download', nome='English', capa='compartilhar-en.jpg',
               titulo='The BooBreak blog: breaks, eyes and Boo', h1='Something to read on a break',
               descricao='Short reads about computer breaks, resting your eyes and the little ghost who reminds you to stop for a bit.',
               apoio='Short reads about resting in the middle of work, from the people who make Boo.',
               privacidade=('Privacy', '/privacy/'), secoes='Sections', publicado='Published', atualizado='Updated', mais='Keep reading',
               chamada='Take Boo home', chamada_p='The little ghost who reminds you to take breaks, blink, drink water and sit up straight. For Mac, Windows and Linux, free during the beta.', botao='Download BooBreak'),
    # Sem artigos em francês por enquanto: o link do blog leva ao inglês.
    'fr': dict(lang='fr', og='fr_FR', base='/fr/', blog='/blog/', rotulo_blog='Blog (en anglais)', baixar='Télécharger', nome='Français',
               capa='compartilhar-fr.jpg' if (SITE / 'midia/compartilhar-fr.jpg').exists() else 'compartilhar-en.jpg',
               privacidade=('Confidentialité', '/fr/confidentialite/'), secoes='Sections', atualizado='Mis à jour le'),
}


def linguas(par, conjunto):
    return [l for l in ('en', 'pt', 'fr') if (par, l) in conjunto]


def ler():
    artigos = {}
    for arquivo in sorted((RAIZ / 'blog/textos').glob('*.html')):
        lingua = arquivo.suffixes[0][1:]
        cabeca, corpo = arquivo.read_text('utf-8').split('\n\n', 1)
        a = dict(linha.split(': ', 1) for linha in cabeca.splitlines())
        date.fromisoformat(a['publicado']), date.fromisoformat(a['atualizado'])
        a.update(lingua=lingua, corpo=corpo.strip(), url=f"{L[lingua]['blog']}{a['slug']}/")
        artigos[a['par'], lingua] = a
    assert {p for p, _ in artigos} == set(ORDEM), 'ORDEM e blog/textos não batem'
    assert all(linguas(p, artigos) == ['en', 'pt'] for p in ORDEM), 'falta uma das línguas'
    return artigos


def ler_paginas():
    paginas = {}
    for arquivo in sorted((RAIZ / 'blog/paginas').glob('*.html')):
        lingua = arquivo.suffixes[0][1:]
        cabeca, corpo = arquivo.read_text('utf-8').split('\n\n', 1)
        a = dict(linha.split(': ', 1) for linha in cabeca.splitlines())
        date.fromisoformat(a['atualizado'])
        paginas[a['par'], lingua] = dict(a, lingua=lingua, corpo=corpo.strip())
    assert all((p, l) in paginas for p, _ in paginas for l in L), 'falta uma das línguas'
    return paginas


def dia(iso, lingua):
    d = date.fromisoformat(iso)
    mes = MESES[lingua][d.month - 1]
    if lingua == 'fr':
        return f"{'1er' if d.day == 1 else d.day} {mes} {d.year}"
    return f'{d.day} de {mes} de {d.year}' if lingua == 'pt' else f'{mes} {d.day}, {d.year}'


def dados(*itens):
    texto = json.dumps({'@context': 'https://schema.org', '@graph': list(itens)}, ensure_ascii=False).replace('</', '<\\/')
    return f'<script type="application/ld+json">{texto}</script>'


def marca():
    return {'@type': 'Organization', '@id': f'{ORIGEM}/#marca', 'name': 'BooBreak', 'url': f'{ORIGEM}/', 'logo': f'{ORIGEM}/midia/icone.png'}


def trilha(t, *passos):
    return {'@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': i, 'name': n, 'item': ORIGEM + u} for i, (n, u) in enumerate(passos, 1)]}


def alternativas(urls):
    return [*urls.items(), ('x-default', urls['en'])]


def pagina(lingua, urls, titulo, descricao, cor, imagem, tipo, ld, miolo, extra=''):
    t, url = L[lingua], urls[lingua]
    ligas = '\n'.join(f'<link rel="alternate" hreflang="{h}" href="{ORIGEM}{u}">' for h, u in alternativas(urls))
    outras = [o for o in urls if o != lingua]
    trocas = ''.join(f'<a class="idioma" href="{urls[o]}" lang="{L[o]["lang"]}" hreflang="{o}"' + (f'>{L[o]["nome"]}</a>' if len(outras) == 1 else f' aria-label="{o.upper()}, {L[o]["nome"]}">{o.upper()}</a>') for o in outras)
    return f'''<!DOCTYPE html>
<html lang="{t['lang']}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{escape(titulo)}</title>
<meta name="description" content="{escape(descricao)}">
<meta name="robots" content="max-image-preview:large">
<link rel="canonical" href="{ORIGEM}{url}">
{ligas}
<meta property="og:site_name" content="BooBreak">
<meta property="og:type" content="{tipo}">
<meta property="og:title" content="{escape(titulo)}">
<meta property="og:description" content="{escape(descricao)}">
<meta property="og:url" content="{ORIGEM}{url}">
<meta property="og:locale" content="{t['og']}">
<meta property="og:image" content="{ORIGEM}{imagem}">
{extra}<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="{'#5b2f45' if cor == 'noite' else '#a9cdf0' if cor == 'manha' else '#9cc7bd'}">
<link rel="icon" type="image/png" sizes="32x32" href="/midia/favicon-32.png">
<link rel="icon" type="image/png" sizes="48x48" href="/midia/favicon-48.png">
<link rel="icon" type="image/png" sizes="192x192" href="/midia/favicon-192.png">
<link rel="apple-touch-icon" href="/midia/favicon-toque.png">
<link rel="stylesheet" href="/blog/blog.css">
<script src="/blog/blog.js" defer></script>
{ld}
</head>
<body class="{cor}">
<header>
  <a class="marca" href="{t['base']}" data-lingua="{lingua}">BooBreak</a>
  <nav aria-label="{t['secoes']}"><a href="{t['blog']}">{t['rotulo_blog'].split(' (')[0]}</a><a href="{t['base']}#baixar" data-lingua="{lingua}">{t['baixar']}</a></nav>
  {trocas}
</header>
<main>
{miolo}
</main>
<footer><a href="{t['base']}" data-lingua="{lingua}">BooBreak</a><a href="{t['blog']}">{t['rotulo_blog']}</a><a href="{t['privacidade'][1]}">{t['privacidade'][0]}</a></footer>
</body>
</html>
'''


def cartoes(lista, nivel):
    return '<ul class="cartoes">\n' + '\n'.join(
        f'''  <li class="{a['cor']}"><canvas data-boo="{a['cor']}" aria-hidden="true"></canvas><{nivel}><a href="{a['url']}">{a['curto']}</a></{nivel}><p>{a['descricao']}</p></li>''' for a in lista) + '\n</ul>'


def artigo(a, artigos):
    lingua, t = a['lingua'], L[a['lingua']]
    imagem = f"/blog/img/{a['imagem']}-{lingua}.jpg"
    outros = [artigos[p, lingua] for p in ORDEM if p != a['par']]
    datas = f"{t['publicado']} <time datetime=\"{a['publicado']}\">{dia(a['publicado'], lingua)}</time>"
    if a['atualizado'] != a['publicado']:
        datas += f". {t['atualizado']} <time datetime=\"{a['atualizado']}\">{dia(a['atualizado'], lingua)}</time>"
    ld = dados(marca(), {
        '@type': 'BlogPosting', 'headline': a['titulo'], 'description': a['descricao'], 'inLanguage': t['lang'],
        'datePublished': a['publicado'] + 'T12:00:00-03:00', 'dateModified': a['atualizado'] + 'T12:00:00-03:00',
        'image': ORIGEM + imagem, 'mainEntityOfPage': ORIGEM + a['url'],
        'author': {'@type': 'Organization', 'name': 'BooBreak', 'url': f'{ORIGEM}{t["base"]}'}, 'publisher': {'@id': f'{ORIGEM}/#marca'},
    }, trilha(t, ('BooBreak', t['base']), ('Blog', t['blog']), (a['curto'], a['url'])))
    resposta, resto = a['corpo'].split('\n', 1)
    miolo = f'''<article>
<p class="trilha"><a href="{t['blog']}">Blog</a></p>
<h1>{a['titulo']}</h1>
<p class="data">{datas}</p>
{resposta}
<figure><img src="{imagem}" width="1280" height="720" alt="{escape(a['alt'])}" fetchpriority="high"><figcaption>{a['legenda']}</figcaption></figure>
{resto.strip()}
</article>
<aside class="chamada"><canvas data-boo="{a['cor']}" aria-hidden="true"></canvas><div><h2>{t['chamada']}</h2><p>{t['chamada_p']}</p><a class="botao" href="{t['base']}#baixar" data-lingua="{lingua}">{t['botao']}</a></div></aside>
<section class="mais"><h2>{t['mais']}</h2>
{cartoes(outros, 'h3')}
</section>'''
    extra = (f'<meta property="og:image:width" content="1280">\n<meta property="og:image:height" content="720">\n<meta property="og:image:alt" content="{escape(a["alt"])}">\n'
             f'<meta property="article:published_time" content="{a["publicado"]}">\n<meta property="article:modified_time" content="{a["atualizado"]}">\n')
    return pagina(lingua, {l: artigos[a['par'], l]['url'] for l in linguas(a['par'], artigos)}, a['titulo'], a['descricao'], a['cor'], imagem, 'article', ld, miolo, extra)


def solta(a, paginas):
    lingua, t = a['lingua'], L[a['lingua']]
    miolo = f'''<article>
<h1>{a['titulo']}</h1>
<p class="data">{t['atualizado']} <time datetime="{a['atualizado']}">{dia(a['atualizado'], lingua)}</time></p>
{a['corpo']}
</article>'''
    ld = dados(marca(), {'@type': 'WebPage', 'name': a['titulo'], 'url': ORIGEM + a['url'], 'inLanguage': t['lang'], 'dateModified': a['atualizado'], 'publisher': {'@id': f'{ORIGEM}/#marca'}})
    return pagina(lingua, {l: paginas[a['par'], l]['url'] for l in linguas(a['par'], paginas)}, a['titulo'], a['descricao'], 'manha', f"/midia/{t['capa']}", 'website', ld, miolo)


def indice(lingua, artigos):
    t = L[lingua]
    lista = [artigos[p, lingua] for p in ORDEM]
    ld = dados(marca(), {'@type': 'Blog', 'name': t['titulo'], 'description': t['descricao'], 'url': ORIGEM + t['blog'], 'inLanguage': t['lang'], 'publisher': {'@id': f'{ORIGEM}/#marca'}},
               trilha(t, ('BooBreak', t['base']), ('Blog', t['blog'])))
    miolo = f'''<div class="abre"><h1>{t['h1']}</h1><p>{t['apoio']}</p></div>
{cartoes(lista, 'h2')}'''
    return pagina(lingua, {l: L[l]['blog'] for l in linguas(ORDEM[0], artigos)}, t['titulo'], t['descricao'], 'manha', f"/midia/{t['capa']}", 'website', ld, miolo)


def sitemap(artigos, paginas):
    ultimo = max(a['atualizado'] for a in artigos.values())
    grupos = [({l: L[l]['base'] for l in ('en', 'pt', 'fr')}, INICIO_ATUALIZADO), ({l: L[l]['blog'] for l in linguas(ORDEM[0], artigos)}, ultimo)]
    for conjunto, pares in (artigos, ORDEM), (paginas, sorted({p for p, _ in paginas})):
        grupos += [({l: conjunto[p, l]['url'] for l in linguas(p, conjunto)}, max(conjunto[p, l]['atualizado'] for l in linguas(p, conjunto))) for p in pares]
    linhas = []
    for urls, quando in grupos:
        ligas = ''.join(f'<xhtml:link rel="alternate" hreflang="{h}" href="{ORIGEM}{u}"/>' for h, u in alternativas(urls))
        linhas += [f'<url><loc>{ORIGEM}{u}</loc><lastmod>{quando}</lastmod>{ligas}</url>' for u in urls.values()]
    return ('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
            + '\n'.join(linhas) + '\n</urlset>\n')


def gravar(url, texto):
    destino = SITE / url.strip('/') / 'index.html'
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.write_text(texto, 'utf-8')


if __name__ == '__main__':
    artigos, paginas = ler(), ler_paginas()
    for a in paginas.values():
        gravar(a['url'], solta(a, paginas))
    for a in artigos.values():
        gravar(a['url'], artigo(a, artigos))
    for lingua in linguas(ORDEM[0], artigos):
        gravar(L[lingua]['blog'], indice(lingua, artigos))
    (SITE / 'sitemap.xml').write_text(sitemap(artigos, paginas), 'utf-8')
    print(f'{len(artigos)} artigos, 2 índices, {len(paginas)} páginas soltas e o sitemap')
