#!/usr/bin/env python3
"""Gera o blog do site (site/blog, site/en/blog) e o site/sitemap.xml a partir de blog/textos.

Uso, na raiz do repositório: python3 blog/gerar.py
Cada artigo são dois arquivos em blog/textos, <nome>.pt.html e <nome>.en.html, com o mesmo "par".
As páginas soltas, como a de privacidade, ficam em blog/paginas, com a url no cabeçalho.
O cabeçalho (chave: valor) vai até a primeira linha vazia; o resto é o texto em HTML.
Ao mudar um texto, mude também a data em "atualizado". Não edite as páginas geradas.
Criado em 2026-12-30. Atualizado em 2026-12-30: páginas soltas.
"""
import json
from datetime import date
from html import escape
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
SITE = RAIZ / 'site'
ORIGEM = 'https://boobreak.pages.dev'   # se o site ganhar domínio próprio, troque aqui, em index.html, en/index.html e robots.txt
ORDEM = ['regra', 'programar', 'apps', 'pet']
INICIO_ATUALIZADO = '2026-12-30'        # data da última mudança de texto nas páginas iniciais
MESES = {'pt': 'janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro'.split(),
         'en': 'January February March April May June July August September October November December'.split()}
L = {
    'pt': dict(lang='pt-BR', og='pt_BR', base='/', blog='/blog/', baixar='Baixar', outra='English', curta='EN',
               titulo='Blog do BooBreak: pausas, olhos e o Boo', h1='Para ler numa pausa',
               descricao='Textos curtos sobre pausas no computador, descanso para os olhos e a vida com um fantasminha na tela.',
               apoio='Textos curtos sobre descansar no meio do trabalho, escritos por quem faz o Boo.',
               privacidade=('Privacidade', '/privacidade/'), secoes='Seções', publicado='Publicado em', atualizado='Atualizado em', mais='Continue lendo',
               chamada='Leve o Boo para casa', chamada_p='Ele lembra você de fazer pausas, piscar e beber água. Para Mac, Windows e Linux, grátis durante a beta.', botao='Baixar o BooBreak'),
    'en': dict(lang='en', og='en_US', base='/en/', blog='/en/blog/', baixar='Download', outra='Português', curta='PT',
               titulo='The BooBreak blog: breaks, eyes and Boo', h1='Something to read on a break',
               descricao='Short reads about computer breaks, resting your eyes and life with a little ghost on your screen.',
               apoio='Short reads about resting in the middle of work, from the people who make Boo.',
               privacidade=('Privacy', '/en/privacy/'), secoes='Sections', publicado='Published', atualizado='Updated', mais='Keep reading',
               chamada='Take Boo home', chamada_p='It reminds you to take breaks, blink and drink water. For Mac, Windows and Linux, free during the beta.', botao='Download BooBreak'),
}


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
    assert all((p, l) in artigos for p in ORDEM for l in L), 'falta uma das línguas'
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
    return f'{d.day} de {mes} de {d.year}' if lingua == 'pt' else f'{mes} {d.day}, {d.year}'


def dados(*itens):
    texto = json.dumps({'@context': 'https://schema.org', '@graph': list(itens)}, ensure_ascii=False).replace('</', '<\\/')
    return f'<script type="application/ld+json">{texto}</script>'


def marca():
    return {'@type': 'Organization', '@id': f'{ORIGEM}/#marca', 'name': 'BooBreak', 'url': f'{ORIGEM}/', 'logo': f'{ORIGEM}/midia/icone.png'}


def trilha(t, *passos):
    return {'@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': i, 'name': n, 'item': ORIGEM + u} for i, (n, u) in enumerate(passos, 1)]}


def pagina(lingua, url, par_url, titulo, descricao, cor, imagem, tipo, ld, miolo, extra=''):
    t, o = L[lingua], 'en' if lingua == 'pt' else 'pt'
    pt, en = (url, par_url) if lingua == 'pt' else (par_url, url)
    return f'''<!DOCTYPE html>
<html lang="{t['lang']}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{escape(titulo)}</title>
<meta name="description" content="{escape(descricao)}">
<meta name="robots" content="max-image-preview:large">
<link rel="canonical" href="{ORIGEM}{url}">
<link rel="alternate" hreflang="pt" href="{ORIGEM}{pt}">
<link rel="alternate" hreflang="en" href="{ORIGEM}{en}">
<link rel="alternate" hreflang="x-default" href="{ORIGEM}{en}">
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
  <nav aria-label="{t['secoes']}"><a href="{t['blog']}">Blog</a><a href="{t['base']}#baixar" data-lingua="{lingua}">{t['baixar']}</a></nav>
  <a class="idioma" href="{par_url}" lang="{L[o]['lang']}" hreflang="{o}">{t['outra']}</a>
</header>
<main>
{miolo}
</main>
<footer><a href="{t['base']}" data-lingua="{lingua}">BooBreak</a><a href="{t['blog']}">Blog</a><a href="{t['privacidade'][1]}">{t['privacidade'][0]}</a></footer>
</body>
</html>
'''


def cartoes(lista, nivel):
    return '<ul class="cartoes">\n' + '\n'.join(
        f'''  <li class="{a['cor']}"><canvas data-boo="{a['cor']}" aria-hidden="true"></canvas><{nivel}><a href="{a['url']}">{a['curto']}</a></{nivel}><p>{a['descricao']}</p></li>''' for a in lista) + '\n</ul>'


def artigo(a, artigos):
    lingua, t = a['lingua'], L[a['lingua']]
    par = artigos[a['par'], 'en' if lingua == 'pt' else 'pt']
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
    return pagina(lingua, a['url'], par['url'], a['titulo'], a['descricao'], a['cor'], imagem, 'article', ld, miolo, extra)


def solta(a, paginas):
    lingua, t = a['lingua'], L[a['lingua']]
    par = paginas[a['par'], 'en' if lingua == 'pt' else 'pt']
    miolo = f'''<article>
<h1>{a['titulo']}</h1>
<p class="data">{t['atualizado']} <time datetime="{a['atualizado']}">{dia(a['atualizado'], lingua)}</time></p>
{a['corpo']}
</article>'''
    ld = dados(marca(), {'@type': 'WebPage', 'name': a['titulo'], 'url': ORIGEM + a['url'], 'inLanguage': t['lang'], 'dateModified': a['atualizado'], 'publisher': {'@id': f'{ORIGEM}/#marca'}})
    return pagina(lingua, a['url'], par['url'], a['titulo'], a['descricao'], 'manha', '/midia/compartilhar.jpg' if lingua == 'pt' else '/midia/compartilhar-en.jpg', 'website', ld, miolo)


def indice(lingua, artigos):
    t = L[lingua]
    lista = [artigos[p, lingua] for p in ORDEM]
    ld = dados(marca(), {'@type': 'Blog', 'name': t['titulo'], 'description': t['descricao'], 'url': ORIGEM + t['blog'], 'inLanguage': t['lang'], 'publisher': {'@id': f'{ORIGEM}/#marca'}},
               trilha(t, ('BooBreak', t['base']), ('Blog', t['blog'])))
    miolo = f'''<div class="abre"><h1>{t['h1']}</h1><p>{t['apoio']}</p></div>
{cartoes(lista, 'h2')}'''
    par_url = L['en' if lingua == 'pt' else 'pt']['blog']
    return pagina(lingua, t['blog'], par_url, t['titulo'], t['descricao'], 'manha', '/midia/compartilhar.jpg' if lingua == 'pt' else '/midia/compartilhar-en.jpg', 'website', ld, miolo)


def sitemap(artigos, paginas):
    ultimo = max(a['atualizado'] for a in artigos.values())
    pares = [('/', '/en/', INICIO_ATUALIZADO), ('/blog/', '/en/blog/', ultimo)]
    pares += [(artigos[p, 'pt']['url'], artigos[p, 'en']['url'], max(artigos[p, l]['atualizado'] for l in L)) for p in ORDEM]
    pares += [(paginas[p, 'pt']['url'], paginas[p, 'en']['url'], max(paginas[p, l]['atualizado'] for l in L)) for p in sorted({p for p, _ in paginas})]
    linhas = []
    for pt, en, quando in pares:
        ligas = ''.join(f'<xhtml:link rel="alternate" hreflang="{h}" href="{ORIGEM}{u}"/>' for h, u in (('pt', pt), ('en', en), ('x-default', en)))
        linhas += [f'<url><loc>{ORIGEM}{u}</loc><lastmod>{quando}</lastmod>{ligas}</url>' for u in (pt, en)]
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
    for lingua in L:
        gravar(L[lingua]['blog'], indice(lingua, artigos))
    (SITE / 'sitemap.xml').write_text(sitemap(artigos, paginas), 'utf-8')
    print(f'{len(artigos)} artigos, 2 índices, {len(paginas)} páginas soltas e o sitemap')
