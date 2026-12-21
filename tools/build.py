#!/usr/bin/env python3
"""Build the Aixent site.

  python3 tools/build.py

- Renders every page in tools/pages/*.html (front matter + body) to <slug>.html at the repo root,
  wrapped in the shared head, navigation and footer.
- Copies the shared navigation and footer into the hand-written pages (index, privacy, terms)
  between their <!-- nav --> / <!-- footer --> markers, and refreshes the home page's structured data.
- Writes sitemap.xml.

Change SITE below if the domain changes. Pages link to each other with relative, extension-less
URLs (e.g. href="pricing"), which work on GitHub Pages, on a custom domain and in sub-folders.
"""
import subprocess
import html, json, os, re, sys, datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://aixent.io/'
BRAND = 'Aixent'
TODAY = datetime.date.today().isoformat()
FONTS = 'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap'
BASE_JS = ['config.js', 'site.js', 'auth.js', 'fx.js', 'ui.js']

CHEV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>'
ARROW = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>'

PRODUCTS = [
    ('ai-voice-agent', '🎙️', 'AI voice agents', 'Answer and make calls 24/7, in English and Hindi'),
    ('ai-chat-agent', '💬', 'Chat agents', 'Resolve support questions on your website'),
    ('whatsapp-ai-agent', '📱', 'WhatsApp agents', 'Orders, updates and leads on WhatsApp'),
    ('ai-sales-outreach', '📧', 'Sales outreach', 'Personalised sequences that book meetings'),
]
SOLUTIONS = [
    ('real-estate-ai-agent', '🏠', 'Real estate', 'Qualify buyers and book site visits'),
    ('healthcare-ai-agent', '🩺', 'Clinics & healthcare', 'Book, move and confirm appointments'),
    ('education-ai-agent', '🎓', 'Education', 'Answer admission enquiries and follow up'),
    ('ecommerce-ai-agent', '🛍️', 'E-commerce & D2C', 'Order status, returns and delivery updates'),
    ('finance-ai-agent', '🏦', 'Financial services', 'Qualify loan and policy leads, send reminders'),
]
GUIDES = [
    ('what-is-an-ai-voice-agent', 'What is an AI voice agent?'),
    ('ai-voice-agent-cost-india', 'AI voice agent cost in India'),
    ('ai-voice-agent-vs-ivr-vs-call-center', 'AI agent vs IVR vs call center'),
]


def drop(items):
    return ''.join(f'<a href="{s}"><span class="nd-ico">{i}</span><span><b>{t}</b><small>{d}</small></span></a>' for s, i, t, d in items)


NAV = f'''<nav class="site-nav">
<div class="nav-inner">
  <a href="./" class="logo" aria-label="Aixent home"><div class="logo-mark"></div><span class="logo-text">aix<span>ent</span></span></a>
  <ul class="nav-links" id="navLinks">
    <li class="nav-menu"><button class="nav-menu-btn" type="button" aria-expanded="false">Product {CHEV}</button><div class="nav-drop">{drop(PRODUCTS)}</div></li>
    <li class="nav-menu"><button class="nav-menu-btn" type="button" aria-expanded="false">Solutions {CHEV}</button><div class="nav-drop">{drop(SOLUTIONS)}</div></li>
    <li><a href="./#demo">Live demo</a></li>
    <li><a href="pricing">Pricing</a></li>
    <li><a href="resources">Guides</a></li>
    <li class="nav-mobile-only"><a href="login" data-auth="out">Log in</a></li>
  </ul>
  <div class="nav-right">
    <a href="login" class="nav-login" data-auth="out">Log in</a>
    <a href="signup" class="btn-violet" data-auth-cta>Start free {ARROW}</a>
    <button class="nav-toggle" type="button" aria-label="Menu" aria-expanded="false" aria-controls="navLinks"><span></span></button>
  </div>
</div>
</nav>'''


def col(title, links):
    return f'<div class="ft-col"><h4>{title}</h4><ul>' + ''.join(f'<li><a href="{h}">{t}</a></li>' for h, t in links) + '</ul></div>'


FOOTER = f'''<footer class="site-footer">
  <div class="ft-inner">
    <div class="ft-brand">
      <a href="./" class="logo" aria-label="Aixent home"><div class="logo-mark"></div><span class="logo-text">aix<span>ent</span></span></a>
      <p>AI voice, chat, WhatsApp and outreach agents for growing businesses. Set up in about 5 days, managed by our team every month after.</p>
      <a class="ft-mail" href="mailto:upgate.in@gmail.com" data-contact-email>upgate.in@gmail.com</a>
      <div class="ft-ctas"><a href="signup" class="btn-violet" data-auth-cta>Start free</a><a href="contact" class="ft-ghost">Book a demo</a></div>
    </div>
    {col('Product', [(s, t) for s, i, t, d in PRODUCTS] + [('./#demo', 'Live demo'), ('pricing', 'Pricing')])}
    {col('Solutions', [(s, t) for s, i, t, d in SOLUTIONS])}
    {col('Resources', [('resources', 'All guides')] + GUIDES[:3] + [('./#roi', 'ROI calculator'), ('./#faq', 'FAQ')])}
    {col('Company', [('contact', 'Contact us'), ('login', 'Log in'), ('signup', 'Create account'), ('privacy', 'Privacy'), ('terms', 'Terms')])}
  </div>
  <div class="ft-giant" aria-hidden="true">aixent</div>
  <div class="ft-bottom"><p>© 2026 Aixent Technologies Pvt. Ltd. All rights reserved.</p><p>Made in India 🇮🇳 · Voice, chat &amp; WhatsApp agents in English, Hindi and Hinglish</p></div>
</footer>'''

ORG = {
    '@type': 'Organization', '@id': SITE + '#org', 'name': BRAND, 'legalName': 'Aixent Technologies Pvt. Ltd.',
    'url': SITE, 'logo': SITE + 'assets/icons/icon-512.png', 'email': 'upgate.in@gmail.com',
    'areaServed': 'IN', 'description': 'Aixent builds and manages AI voice agents, chat agents, WhatsApp agents and sales outreach agents for businesses.',
    'contactPoint': {'@type': 'ContactPoint', 'contactType': 'sales', 'email': 'upgate.in@gmail.com', 'availableLanguage': ['English', 'Hindi']},
}


def faq_schema(body):
    qs = re.findall(r'<details class="faq-item"[^>]*>\s*<summary>(.*?)</summary>\s*<div class="faq-a">(.*?)</div>\s*</details>', body, re.S)
    if not qs:
        return None
    strip = lambda t: html.unescape(re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', '', t))).strip()
    return {'@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': strip(q), 'acceptedAnswer': {'@type': 'Answer', 'text': strip(a)}} for q, a in qs]}


def ld(items):
    return '<script type="application/ld+json">' + json.dumps({'@context': 'https://schema.org', '@graph': items}, ensure_ascii=False, separators=(',', ':')) + '</script>'


def url_of(slug):
    return SITE if slug in ('', 'index') else SITE + slug


def head(m, extra_ld=()):
    slug, kind = m['slug'], m.get('type', 'page')
    robots = 'noindex,nofollow' if kind in ('app', '404') else 'index,follow,max-image-preview:large,max-snippet:-1'
    t, d = html.escape(m['title'], quote=True), html.escape(m['description'], quote=True)
    css = ['main.css', 'ui.css', 'site.css'] + m.get('css', '').split()
    out = ['<!DOCTYPE html>', '<html lang="en">', '<head>', '<meta charset="UTF-8">',
           '<meta name="viewport" content="width=device-width, initial-scale=1.0">',
           '<script>document.documentElement.classList.add(\'js\')</script>']
    if kind == '404':  # a missing page can sit at any depth: point relative links back at the site root
        out.append('<script>(function(){var b=document.createElement(\'base\');b.href=/github\\.io$/.test(location.hostname)?\'/\'+location.pathname.split(\'/\')[1]+\'/\':\'/\';document.head.appendChild(b)})()</script>')
    out += [f'<title>{t}</title>', f'<meta name="description" content="{d}">', f'<meta name="robots" content="{robots}">']
    if kind not in ('app', '404'):
        u = url_of(slug)
        out += [f'<link rel="canonical" href="{u}">',
                '<meta property="og:type" content="' + ('article' if kind == 'article' else 'website') + '">',
                f'<meta property="og:site_name" content="{BRAND}">', f'<meta property="og:title" content="{t}">',
                f'<meta property="og:description" content="{d}">', f'<meta property="og:url" content="{u}">',
                f'<meta property="og:image" content="{SITE}assets/og.png">', '<meta property="og:image:width" content="1200">',
                '<meta property="og:image:height" content="630">', '<meta property="og:locale" content="en_IN">',
                '<meta name="twitter:card" content="summary_large_image">', f'<meta name="twitter:title" content="{t}">',
                f'<meta name="twitter:description" content="{d}">', f'<meta name="twitter:image" content="{SITE}assets/og.png">']
    out += ['<meta name="theme-color" content="#5B4FE8">', '<link rel="icon" href="favicon.svg" type="image/svg+xml">',
            '<link rel="icon" href="assets/icons/icon-32.png" sizes="32x32" type="image/png">',
            '<link rel="apple-touch-icon" href="assets/icons/icon-180.png">', '<link rel="manifest" href="manifest.webmanifest">',
            '<link rel="preconnect" href="https://fonts.googleapis.com">', '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>',
            f'<link href="{FONTS}" rel="stylesheet">'] + [f'<link rel="stylesheet" href="assets/{c}">' for c in css]
    if m.get('shell') == 'bare':  # app, login, signup redirect on load: no cross-page transition into or out of them
        out.append('<style>@view-transition{navigation:none}</style>')
    if extra_ld:
        out.append(ld(list(extra_ld)))
    out.append('</head>')
    return '\n'.join(out)


def crumbs_ld(m):
    items = [('Home', SITE)]
    if m.get('parent'):
        p_slug, p_name = m['parent'].split('|')
        items.append((p_name, url_of(p_slug)))
    items.append((m.get('crumb', m['title']), url_of(m['slug'])))
    return {'@type': 'BreadcrumbList', 'itemListElement': [{'@type': 'ListItem', 'position': i + 1, 'name': n, 'item': u} for i, (n, u) in enumerate(items)]}


def crumbs_html(m):
    parts = ['<a href="./">Home</a>']
    if m.get('parent'):
        p_slug, p_name = m['parent'].split('|')
        parts.append(f'<a href="{p_slug}">{p_name}</a>')
    parts.append(f'<span aria-current="page">{m.get("crumb", m["title"])}</span>')
    return '<nav class="crumbs" aria-label="Breadcrumb">' + ' <span aria-hidden="true">/</span> '.join(parts) + '</nav>'


def nav_for(slug):
    n = NAV
    if slug:
        n = n.replace(f'<a href="{slug}">', f'<a href="{slug}" aria-current="page">', 1)
    return n


def parse(path):
    raw = open(path, encoding='utf-8').read()
    fm, body = raw.split('\n---\n', 1)
    m = {}
    for line in fm.strip().splitlines():
        k, v = line.split(':', 1)
        m[k.strip()] = v.strip()
    return m, body


def render(m, body):
    kind = m.get('type', 'page')
    body = body.replace('{{crumbs}}', crumbs_html(m))
    if '{{demo:' in body:  # reuse the live demo blocks marked in index.html
        idx = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
        body = re.sub(r'\{\{demo:(\w+)\}\}', lambda d: re.search(r'<!-- demo:%s -->(.*?)<!-- /demo:%s -->' % (d.group(1), d.group(1)), idx, re.S).group(1), body)
    lds = []
    if kind not in ('app', '404'):
        lds.append(crumbs_ld(m))
        if kind == 'article':
            lds.append({'@type': 'Article', 'headline': m['title'].split(' — ')[0].split(' | ')[0], 'description': m['description'],
                        'datePublished': m.get('published', TODAY), 'dateModified': m.get('updated', m.get('published', TODAY)),
                        'author': {'@id': SITE + '#org'}, 'publisher': {'@id': SITE + '#org'}, 'image': SITE + 'assets/og.png',
                        'mainEntityOfPage': url_of(m['slug']), 'inLanguage': 'en-IN'})
            lds.append(ORG)
        if m.get('service'):
            lds.append({'@type': 'Service', 'name': m['service'], 'serviceType': m['service'], 'description': m['description'],
                        'provider': {'@id': SITE + '#org'}, 'areaServed': {'@type': 'Country', 'name': 'India'}, 'url': url_of(m['slug']),
                        'offers': {'@type': 'AggregateOffer', 'priceCurrency': 'INR', 'lowPrice': '15000', 'highPrice': '35000', 'offerCount': '3'}})
            lds.append(ORG)
        if m.get('offers'):
            lds.append({'@type': 'Product', 'name': 'Aixent managed AI agents', 'description': m['description'], 'brand': {'@type': 'Brand', 'name': BRAND},
                        'image': SITE + 'assets/og.png', 'offers': [
                            {'@type': 'Offer', 'name': 'Starter', 'price': '15000', 'priceCurrency': 'INR', 'url': url_of('pricing'), 'availability': 'https://schema.org/InStock',
                             'priceSpecification': {'@type': 'UnitPriceSpecification', 'price': '15000', 'priceCurrency': 'INR', 'unitText': 'MONTH'}},
                            {'@type': 'Offer', 'name': 'Growth', 'price': '35000', 'priceCurrency': 'INR', 'url': url_of('pricing'), 'availability': 'https://schema.org/InStock',
                             'priceSpecification': {'@type': 'UnitPriceSpecification', 'price': '35000', 'priceCurrency': 'INR', 'unitText': 'MONTH'}}]})
        f = faq_schema(body)
        if f:
            lds.append(f)
    js = BASE_JS + m.get('js', '').split()
    shell = m.get('shell', 'site')  # site: nav + footer; bare: page draws its own chrome
    parts = [head(m, lds), f'<body class="{m.get("bodyclass", "")}">'.replace(' class=""', '')]
    if shell == 'site':
        parts += ['<!-- nav -->', nav_for(m['slug']), '<!-- /nav -->']
    parts.append(body.strip())
    if shell == 'site':
        parts += ['<!-- footer -->', FOOTER, '<!-- /footer -->']
    parts += [f'<script src="assets/{j}"></script>' for j in js]
    parts += ['</body>', '</html>', '']
    return '\n'.join(parts)


def sync_markers(fname, slug):
    p = os.path.join(ROOT, fname)
    s = open(p, encoding='utf-8').read()
    s = re.sub(r'<!-- nav -->.*?<!-- /nav -->', lambda _: '<!-- nav -->\n' + nav_for(slug) + '\n<!-- /nav -->', s, flags=re.S)
    s = re.sub(r'<!-- footer -->.*?<!-- /footer -->', lambda _: '<!-- footer -->\n' + FOOTER + '\n<!-- /footer -->', s, flags=re.S)
    if fname == 'index.html':
        site_ld = [ORG,
                   {'@type': 'WebSite', '@id': SITE + '#site', 'url': SITE, 'name': BRAND, 'publisher': {'@id': SITE + '#org'}, 'inLanguage': 'en-IN'},
                   {'@type': 'SoftwareApplication', 'name': 'Aixent', 'applicationCategory': 'BusinessApplication', 'operatingSystem': 'Web',
                    'description': 'Managed AI voice, chat, WhatsApp and sales outreach agents that answer calls, resolve support, qualify leads and book meetings in English, Hindi and Hinglish.',
                    'url': SITE, 'publisher': {'@id': SITE + '#org'},
                    'offers': {'@type': 'AggregateOffer', 'priceCurrency': 'INR', 'lowPrice': '15000', 'highPrice': '35000', 'offerCount': '3'}}]
        f = faq_schema(s)
        if f:
            site_ld.append(f)
        s = re.sub(r'<!-- jsonld -->.*?<!-- /jsonld -->', lambda _: '<!-- jsonld -->\n' + ld(site_ld) + '\n<!-- /jsonld -->', s, flags=re.S)
    open(p, 'w', encoding='utf-8').write(s)


def changed(*paths):
    """Date a page last changed: its newest commit among the given files, or today if any has uncommitted edits."""
    rel = [os.path.relpath(x, ROOT) for x in paths]
    try:
        if subprocess.run(['git', 'status', '--porcelain', '--'] + rel, cwd=ROOT, capture_output=True, text=True).stdout.strip():
            return TODAY
        out = subprocess.run(['git', 'log', '-1', '--format=%cs', '--'] + rel, cwd=ROOT, capture_output=True, text=True).stdout.strip()
        return out or TODAY
    except OSError:
        return TODAY


def main():
    pages_dir = os.path.join(ROOT, 'tools', 'pages')
    entries, built = [], 0
    for fn in sorted(os.listdir(pages_dir)):
        if not fn.endswith('.html'):
            continue
        m, body = parse(os.path.join(pages_dir, fn))
        m.setdefault('slug', fn[:-5])
        open(os.path.join(ROOT, m['slug'] + '.html'), 'w', encoding='utf-8').write(render(m, body))
        built += 1
        if m.get('type', 'page') not in ('app', '404'):
            entries.append((m['slug'], m.get('updated') or changed(os.path.join(pages_dir, fn)), m.get('priority', '0.7')))
    for fname, slug in (('index.html', ''), ('privacy.html', 'privacy'), ('terms.html', 'terms')):
        sync_markers(fname, slug)
    entries = [('', changed(os.path.join(ROOT, 'index.html')), '1.0')] + entries + \
              [('privacy', changed(os.path.join(ROOT, 'privacy.html')), '0.2'), ('terms', changed(os.path.join(ROOT, 'terms.html')), '0.2')]
    sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for slug, mod, pr in entries:
        sm.append(f'  <url><loc>{url_of(slug)}</loc><lastmod>{mod}</lastmod><priority>{pr}</priority></url>')
    sm.append('</urlset>')
    open(os.path.join(ROOT, 'sitemap.xml'), 'w').write('\n'.join(sm) + '\n')
    print(f'built {built} pages from tools/pages, synced home, privacy and terms; sitemap has {len(entries)} URLs')


if __name__ == '__main__':
    main()
