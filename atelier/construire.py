"""Construit les pages statiques à partir des notices et des textes du site Louis Peyré."""
import html
import json
import re
from pathlib import Path
import yaml
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'atelier'
DOMAIN = 'https://' + (ROOT / 'CNAME').read_text().strip()
escape = html.escape

def read(path):
    return (SRC / path).read_text(encoding="utf-8")

def write(path, value):
    out = ROOT / path
    out.parent.mkdir(exist_ok=True, parents=True)
    out.write_text(value, encoding="utf-8")

def text(path):
    return (ROOT / f'{path}.md').read_text(encoding='utf-8').split('---', 2)[2].strip()

def load_yaml(name):
    return yaml.safe_load((ROOT / '_data' / f'{name}.yml').read_text(encoding='utf-8'))

def clean(val):
    return html.unescape(str(val or '')).strip()

def typeset(value):
    """Typographie de présentation. Les notices YAML restent intactes."""
    value = value.replace("'", "’").replace(' - ', ' – ').replace(' . ', '. ')
    value = value.replace('St-Nicolas', 'St‑Nicolas')
    return re.sub(r'"([^"]+)"', r'« \1 »', value)

def dimensions(value):
    return re.sub(r'(?<=\d)x(?=\d)', ' × ', value)

def linked(string):
    # Le corpus d’origine utilise seulement les liens Markdown simples.
    return re.sub(r'\[([^\]]+)\]\(([^)]+)\)', r'<a href="\2">\1</a>', string)

def encode(data):
    return json.dumps(data, ensure_ascii=False, separators=(',', ':'))

def join(items):
    return ''.join(items)

def icon(name, size=22):
    return f'<svg class="icon" width="{size}" height="{size}" aria-hidden="true"><use href="#i-{name}"/></svg>'

def button(name, label, attrs='', style='round', size=22):
    return f'<button type="button" class="{style}" aria-label="{label}" title="{label}" {attrs}>{icon(name,size)}</button>'

def page_url(slug):
    directory, _, fragment = slug.partition('#')
    directory, _, query = directory.partition('?')
    return ('@@' + (directory + '/' if directory else '') + 'index.html'
            + ('?' + query if query else '') + ('#' + fragment if fragment else ''))

def more(slug, label, style='under', ico='ne'):
    return f'<a class="{style}" href="{page_url(slug)}">{label}{icon(ico,19)}</a>'

def logo():
    return f'<a class="brand" href="{page_url("")}" aria-label="Louis Peyré, accueil"><img src="@@assets/signature.svg" width="145" height="70" alt="L. Peyré"></a>'

def nav_link(slug, label, active, css=''):
    current = ' aria-current="page"' if slug == active else ''
    return f'<a class="{css}" href="{page_url(slug)}"{current}>{label}</a>'

def header(active):
    selected = active in ('tableaux','oeuvres','en-regard') or active in galleries
    return f'''<a href="#contenu" class="skip">Aller au contenu</a>
<header class="masthead">
  <div class="wrap mast">
    {logo()}
    <nav id="navigation" aria-label="Navigation principale">
      {nav_link('','Accueil',active,'main-link')}
      <div class="dropdown">
        <button type="button" class="main-link {'current' if selected else ''}" aria-controls="collections" aria-expanded="false">Œuvres {icon('down',15)}</button>
        <div id="collections" hidden>
          {nav_link('oeuvres','Toutes les œuvres',active)}
          {nav_link('tableaux','Tableaux',active)}
          {nav_link('gravures','Gravures',active)}
          {nav_link('sculptures','Sculptures et poteries',active)}
          {nav_link('#palette','Par couleur',None,'enhanced')}
          {nav_link('en-regard','Peindre et graver',active)}
        </div>
      </div>
      {nav_link('apropos','Biographie',active,'main-link')}
      {nav_link('apropos#expositions','Expositions',active,'main-link')}
      {nav_link('contact','Contact',active,'main-link')}
    </nav>
    <div class="tools">
      {button('search','Rechercher une œuvre','data-search-open','plain',23)}
      <a href="{page_url('favoris')}" class="plain saved-link" aria-label="Mes favoris" title="Mes favoris">{icon('heart',23)}<span hidden></span></a>
      {button('menu','Menu','aria-expanded="false" aria-controls="navigation" id="menu-toggle"','plain',27)}
    </div>
  </div>
</header>'''

def welcome():
    intro = text('index').replace('oeuvres','œuvres').replace('1923-2012','1923–2012')
    for slug in ['tableaux','apropos','contact']:
        intro=intro.replace('('+slug+'/)','('+page_url(slug)+')')
    return '<p class="welcome">'+linked(intro)+'</p>'

def footer(slug):
    return f'''<footer class="footer"><div class="wrap">
      <div class="foot-top">
        <div class="foot-sign">{logo()}{welcome() if not slug else ''}</div>
        <nav aria-label="Pied de page">
          <div>{nav_link('oeuvres','Toutes les œuvres',None)}{nav_link('tableaux','Tableaux',None)}
            {nav_link('gravures','Gravures',None)}{nav_link('sculptures','Sculptures et poteries',None)}</div>
          <div>{nav_link('en-regard','Peindre et graver',None)}{nav_link('apropos','Biographie',None)}
            {nav_link('apropos#expositions','Expositions',None)}{nav_link('contact','Contact',None)}</div>
        </nav>
        <a href="#haut" class="round" aria-label="Haut de page">{icon('up',20)}</a>
      </div>
      <div class="foot-base"><span>Louis Peyré &nbsp; 1923 – 2012</span>
      <a href="{page_url('contact#credits')}">Crédits photographiques</a>
      <a href="{page_url('louise')}">Louise Bonfils {icon('ne',14)}</a></div>
    </div></footer>'''

names = {'gravures':'Gravures', 'sculptures':'Sculptures et poteries'}
themes = load_yaml('galleries')
paintings = {t['page']:typeset(t['name']) for t in themes}
galleries = {**paintings, **names}
covers = {g['page']:str(g['img']) for g in themes}
covers.update({'gravures':'2057','sculptures':'s8'})
descriptions = json.loads(read('descriptions.json')) if (SRC/'descriptions.json').exists() else {}
works = {}
groups = {}
for slug in galleries:
    groups[slug] = []
    for row in load_yaml(slug.removeprefix('tableaux-')):
        key = str(row['id'])
        assert key not in works, f'doublon {key}'
        with Image.open(ROOT/f'tableaux/imgs/{key}.jpg') as photo:
            w,h = photo.size
        works[key] = dict(id=key, name=clean(row['name']), date=clean(row['date']),size=clean(row['size']),
                          gallery=slug, width=w, height=h, alt=descriptions.get(key,''))
        works[key]['label'] = typeset(works[key]['name'])
        works[key]['format'] = dimensions(works[key]['size'])
        groups[slug].append(key)
motifs = json.loads(read('motifs.json'))
related = {pair[k]:pair['slug'] for pair in motifs for k in ('tableau','gravure')}
assert set(related).issubset(works)
slides = ['773','1093','1585','1134','797','1272']
data = f'''window.works = {encode(list(works.values()))};
window.galleries = {encode(galleries)};
window.slides = {encode(slides)};
window.related = {encode(related)};
'''
write('assets/catalogue.js', data)
icons = read('icones.svg')
dialogs = read('fenetres.tpl')
pages = []

def page(slug, title, main, description='', picture='773', file=None):
    if file is None:
        file = (slug+'/' if slug else '') + 'index.html'
        pages.append(file.removesuffix('index.html'))
    prefix = '../' * file.count('/')
    canonical = DOMAIN + '/' + file.removesuffix('index.html')
    desc = escape(description or 'Découvrez les tableaux, les gravures, les sculptures et la biographie du peintre Louis Peyré (1923–2012).')
    title = escape(title + ' — Louis Peyré' if slug else 'Louis Peyré — Artiste peintre, 1923–2012')
    image = (f'tableaux/imgs/{picture}.jpg' if '/' not in picture else picture)
    preload = f'<link rel="preload" href="@@{image}" as="image" fetchpriority="high">' if not slug else ''
    result = f'''<!doctype html>
<html lang="fr" id="haut">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{title}</title>
  <meta name="description" content="{desc}">
  <link rel="canonical" href="{canonical}">
  {'<meta name="robots" content="noindex">' if slug=="favoris" else ""}
  <meta name="theme-color" content="#faf8f2">
  <meta property="og:type" content="website">
  <meta property="og:title" content="{title}">
  <meta property="og:url" content="{canonical}">
  <meta property="og:description" content="{desc}">
  <meta property="og:image" content="{DOMAIN}/{image}">
  <link rel="icon" href="@@img/favicon.png">
  <link rel="alternate" type="application/rss+xml" href="@@feed.xml" title="Louis Peyré">
  {preload}
  <link rel="preload" href="@@assets/fonts/caslon.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="@@assets/gestes.css">
  {'<link rel="stylesheet" href="@@assets/lisiere.css">' if not slug else ''}
  <link rel="stylesheet" href="@@assets/style.css">
  <script>document.documentElement.classList.add('js')</script>
  {'<noscript><style>.saved-link{display:none}</style></noscript>' if slug=='favoris' else ''}
  <script defer src="@@assets/catalogue.js"></script>
  {f'<script defer src="@@assets/album.js"></script>' if slug=='louise' and 'target' in file else ''}
  <script defer src="@@assets/site.js"></script>
</head>
<body data-root="@@" data-page="{slug}">
{icons}
{header(slug)}
<main id="contenu">
{main}
</main>
{footer(slug)}
{dialogs}
</body>
</html>
'''
    write(file, result.replace('@@', prefix or './'))

def work_name(key):
    return works[key]['label'] or f'Œuvre n° {key.upper()}'

def work_photo(key, lazy=True, alt=True):
    item = works[key]
    attrs = 'loading="lazy" decoding="async"' if lazy else 'fetchpriority="high"'
    label = escape(item['alt'] or work_name(key)) if alt else ''
    return f'<img src="@@tableaux/imgs/{key}.jpg" width="{item["width"]}" height="{item["height"]}" {attrs} alt="{label}">'

def paint(label=''):
    return f'<span class="brush" aria-hidden="true"></span>{label}'

def thumb(slug,key=None,pos='50% 50%',tag='h3'):
    key = key or covers[slug]
    count = len(groups[slug])
    return f'''<a class="theme" href="{page_url(slug)}">
      <div class="theme-photo" style="--pos:{pos}">{work_photo(key,alt=False)}</div>
      <div class="theme-caption"><{tag}>{escape(galleries[slug])}</{tag}>{icon('ne',22)}</div>
      <span class="count">{count} œuvres</span>
    </a>'''

def carousel():
    order = [('tableaux-interieurs','104','50% 55%'),('tableaux-portraits','379','50% 9%'),
             ('tableaux-paysages-sete','1093'),('tableaux-natures-mortes','343'),
             ('gravures','891'),('tableaux-scenes','1636'),('tableaux-paysages-paris','1445'),
             ('tableaux-famille','797'),('sculptures','s8','50% 25%'),('tableaux-paysages-orb','156'),
             ('tableaux-paysages-beauce','566'),('tableaux-nus','1654'),('tableaux-copies','146')]
    return f'''<section class="wrap home-themes" id="galeries" aria-labelledby="genres">
     <div class="row-title"><h2 id="genres">Les galeries</h2>
       <div class="rail-tools">
        <a class="under color-link enhanced" href="#palette"><span aria-hidden="true"><i></i><i></i><i></i></span>Explorer par couleur{icon('down',17)}</a>
        {button('left','Galeries précédentes','data-rail="-1" aria-controls="themes"')}
        {button('right','Galeries suivantes','data-rail="1" aria-controls="themes"')}
       </div>
     </div>
     <div class="rail" id="themes" tabindex="0">{join(thumb(*t) for t in order)}</div>
    </section>'''

def palette():
    colors = [
        ('Bleus', '#39668a', ['1674','1272','366'], 'Du bleu vif du tee-shirt aux eaux de l’étang de Thau, puis au turquoise d’un mur.'),
        ('Verts', '#576945', ['384','674','1110'], 'Des feuillages derrière un modèle, de l’herbe dans une brouette, des reflets sur l’eau.'),
        ('Jaunes', '#cd8c26', ['646','1953','611'], 'Le jaune éclaire une table, traverse la vallée de l’Orb et revient dans un bouquet.'),
        ('Rouges', '#b4492c', ['1382','1093','2331'], 'Trois touches de rouge dans les géraniums, les filets d’un chalutier et les carreaux d’une nappe.'),
        ('Violets', '#775b81', ['392','1130','1774'], 'Les mauves d’un ciel parisien après la pluie font écho à ceux du rivage à Sète.'),
    ]
    buttons, panels = [], []
    for i, (name, color, ids, line) in enumerate(colors):
        buttons.append(f'''<button type="button" class="pigment" aria-label="{name}" title="{name}" aria-pressed="{'false' if i else 'true'}"
                aria-controls="color-{i}" style="--pigment:{color};--shape:var(--touche{i%4})"><span></span></button>''')
        photos = []
        for key in ids:
            w = works[key]
            photos.append(f'''<a href="@@tableaux/imgs/{key}.jpg" data-open="{key}" style="--ratio:{w['width']/w['height']:.5f}" >
              {work_photo(key)}<span class="color-label">{escape(work_name(key))}<small>{escape(w['date'])}</small></span></a>''')
        panels.append(f'''<div id="color-{i}" class="triptych" {'hidden' if i else ''}>
            <div class="triptych-art">{join(photos)}</div>
            <p><strong>{name}</strong> {line}</p>
          </div>''')
    return f'''<section id="palette" class="palette enhanced" aria-labelledby="color-title">
      <div class="wrap">
        <div class="palette-heading">
          <div class="overline">{paint("Par couleur")}</div>
          <h2 id="color-title">La palette de<br> Louis Peyré</h2>
          <div class="swatches" role="group" aria-label="Choisir une couleur">{join(buttons)}</div>
        </div>
        <div class="pal-works" aria-live="polite">{join(panels)}</div>
      </div>
    </section>'''

def parallels():
    """Un parcours de huit motifs, chaque paire a sa propre adresse."""
    chapters = []
    panels = []
    for n, pair in enumerate(motifs):
        a,b = pair['tableau'],pair['gravure']
        slug = pair['slug']
        chapters.append(f'''<option value="{slug}">{n+1:02} · {escape(pair['titre'])}</option>''')
        photos = []
        for label, key in [('Tableau',a),('Gravure',b)]:
            w = works[key]
            photos.append(f'''<figure style="--aspect:{w["width"]/w["height"]:.6f}">
              <a class="detail" data-open="{key}" href="@@tableaux/imgs/{key}.jpg">
                {work_photo(key, lazy=n>0)}<span class="round">{icon("expand",18)}</span>
              </a>
              <figcaption>
                <span>{label} &nbsp;·&nbsp; {escape(w["date"])}</span>
                <strong>{escape(work_name(key))}</strong>
              </figcaption>
            </figure>''')
        panels.append(f'''<article class="diptych" id="motif-{slug}" data-motif="{slug}">
          <div class="duo">{join(photos)}</div>
          <div class="observation">
            <h2>{escape(pair['titre'])}</h2><p>{escape(pair['texte'])}</p>
          </div>
        </article>''')
    return f'''<div class="wrap pairs sub">
      <div class="pair-heading">
        {lead('Œuvres en regard','Peindre et graver')}
        <div class="pair-nav enhanced">
          {button("left","Motif précédent",'data-pair="-1"')}
          <label><span class="sr">Choisir un motif</span>
            <select id="motif">{join(chapters)}</select>{icon("down",16)}</label>
          {button("right","Motif suivant",'data-pair="1"')}
        </div>
      </div>
      <div id="comparisons" aria-live="polite">
        {join(panels)}
      </div>
      <div class="after-gallery">
        {more('tableaux','Les tableaux')}{more('gravures','Les gravures')}
      </div>
    </div>'''

def home():
    key=slides[0]
    # Une teinte de chaque toile pour le sélecteur de l’accueil.
    tints=['#526334','#b34828','#b26c16','#bf6246','#8b5881','#285c89']
    markers=join(f'''<button data-index="{i}" style="--pigment:{tone};--shape:var(--touche{i%4})"
        aria-label="Afficher {escape(work_name(ref))}, {escape(works[ref]['date'])}"
        aria-pressed="{str(i==0).lower()}" title="{escape(work_name(ref))}"></button>'''
        for i,(ref,tone) in enumerate(zip(slides,tints,strict=True)))
    return f'''<section class="hero" aria-label="Sélection d’œuvres" aria-roledescription="carrousel">
    <a class="panorama" href="@@tableaux/imgs/{key}.jpg" aria-label="Agrandir {escape(work_name(key))}, {escape(works[key]['date'])}" data-hero>
      {work_photo(key,False)}
      <span class="hero-caption" aria-live="polite">
        <span class="caption-text"><em>{work_name(key)}</em>, {works[key]['date']}</span>
        <span class="round">{icon("expand",20)}</span>
      </span>
    </a>
    <div class="wrap hero-inner">
      <div class="hero-copy">
        <div class="overline">{paint()}Artiste peintre <span class="middot">·</span> 1923 – 2012</div>
        <h1>Louis Peyré</h1>
        <p>Entre Paris et le Midi, la lumière du quotidien<br class="wide-break"> dans l’œuvre d’un peintre figuratif.</p>
        {more('oeuvres','Explorer les œuvres','primary','right')}
      </div>
      <div class="slide-controls">
        {button('left','Œuvre précédente','data-shift="-1"')}
        {button('right','Œuvre suivante','data-shift="1"')}
        <div class="progress"><span id="number">01</span><div class="strokes" role="group" aria-label="Choisir une œuvre">{markers}</div><span>{len(slides):02}</span></div>
      </div>
    </div>
  </section>
  {carousel()}
  {palette()}
  <section class="wrap painter">
    <a href="{page_url('apropos')}" class="painter-img">{work_photo('103')}</a>
    <div>
      <div class="overline">{paint('Biographie')}</div>
      <h2>Le peintre</h2>
      <p>Louis Peyré est un peintre figuratif proche du mouvement de la Nouvelle École de Paris des années 1950.</p>
      <p>Au cours de sa longue vie, centrée sur sa femme et ses enfants, il peint et dessine quotidiennement, à Paris ou dans le sud.</p>
      {more('apropos','Lire la biographie')}
    </div>
  </section>'''

def lead(crumb,title,label=''):
    return f'''<div class="lead">
      <div class="overline">{paint(crumb)}</div>
      <h1>{escape(title)}</h1>
      {f'<p class="lead-note">{label}</p>' if label else ''}
    </div>'''

def gallery_index():
    n_paintings = sum(len(groups[slug]) for slug in paintings)
    return f'''<div class="wrap sub">
      <div class="intro-pair">
        {lead(nav_link("oeuvres","Œuvres",None),"Tableaux",f"{n_paintings} tableaux réunis en {len(paintings)} galeries thématiques.")}
        {more('en-regard','Peindre et graver')}
      </div>
      <div class="index-themes">
        {join(thumb(slug, tag='h2', pos={'tableaux-portraits':'50% 6%', 'tableaux-copies':'50% 14%', 'tableaux-famille':'50% 43%'}.get(slug,'50% 50%')) for slug in paintings)}
        <div class="bottom-link"><a class="theme" href="{page_url('oeuvres?galerie=tableaux')}">
          <div class="theme-photo salon">{join(work_photo(key,alt=False) for key in ['1682','611','1534'])}</div>
          <div class="theme-caption"><h2>Voir tous les tableaux</h2>{icon('right',22)}</div>
          <span class="count">{n_paintings} œuvres</span>
        </a></div>
      </div>
    </div>'''

def card(key):
    work=works[key]
    meta=' · '.join(filter(None,[work['date'],work['format']]))
    return f'''<article class="card" data-id="{key}">
      <a data-open="{key}" href="@@tableaux/imgs/{key}.jpg">
        <div class="art">{work_photo(key)}</div>
        <div class="card-name"><h2>{escape(work_name(key))}</h2><p>{escape(meta)}</p></div>
      </a>
      {button("heart","Ajouter aux favoris",f'data-save="{key}" aria-pressed="false"','plain save',19)}
    </article>'''

def collection(slug):
    is_all = slug in ('oeuvres','favoris')
    title = {'oeuvres':'Toutes les œuvres','favoris':'Mes favoris'}.get(slug,galleries.get(slug))
    keys = list(works) if is_all else groups[slug]
    if is_all:
        crumb = 'Louis Peyré'
    elif slug in paintings:
        crumb = nav_link('tableaux','Tableaux',None)
    else:
        crumb = nav_link('oeuvres','Œuvres',None)
    choices = join(f'<option value="{s}">{escape(galleries[s])}</option>' for s in paintings)
    filters = f'''<label><span class="sr">Galerie</span>
      <select id="theme"><option value="">Toutes les galeries</option>
       <option value="tableaux">Tous les tableaux</option>
       <option value="gravures">Gravures</option><option value="sculptures">Sculptures et poteries</option>
       <optgroup label="Tableaux">{choices}</optgroup>
      </select>{icon("down",16)}</label>''' if is_all else ''
    decades = sorted({value[:3]+'0' for k in keys for value in re.findall('[0-9]{4}',works[k]['date'])})
    periods = join(f'<option value="{d}">Années {d}</option>' for d in decades)
    period = f'''<label><span class="sr">Période</span><select id="period">
        <option value="">Toutes les périodes</option>{periods}</select>{icon("down",16)}</label>''' if decades else ''
    next_slug = list(galleries)[(list(galleries).index(slug)+1)%len(galleries)] if not is_all else ''
    after = f'''<div class="after-gallery">
      {more("oeuvres","Toutes les œuvres")}
      <a class="next-collection" href="{page_url(next_slug)}">
        <span><small>Galerie suivante</small><span>{escape(galleries[next_slug])}</span></span>
        {work_photo(covers[next_slug],alt=False)}{icon('right',24)}
      </a>
    </div>''' if next_slug else ''
    fav_note='Votre sélection est enregistrée dans ce navigateur.' if slug=='favoris' else ''
    lead_html = lead(crumb,title,fav_note)
    if slug == 'gravures':
        lead_html = f'''<div class="intro-pair">{lead_html}{more('en-regard','Peindre et graver')}</div>'''
    return f'''<div class="wrap sub collection">
      {lead_html}
      {'<noscript>Activez JavaScript pour consulter vos favoris.</noscript>' if is_all and slug=="favoris" else ""}
      <div class="catalog-tools enhanced">
        <div class="search-small">{icon('search',20)}<input type="search" aria-label="Filtrer les œuvres" id="query" placeholder="Rechercher…"></div>
        {filters}{period}
        <label><span class="sr">Tri</span><select id="order">
          <option value="">Ordre de la galerie</option><option value="asc">Plus anciennes</option>
          <option value="desc">Plus récentes</option><option value="title">Titre A – Z</option>
        </select>{icon("down",16)}</label>
        <span id="total" role="status">{len(keys)} œuvres</span>
      </div>
      <div class="catalog" {'hidden' if slug=='favoris' else ''}>
        {join(card(key) for key in keys)}
      </div>
      <div class="empty" hidden><h2></h2><p></p><button class="under" id="reset">Effacer les filtres {icon('x',17)}</button>{more('oeuvres','Explorer les œuvres','primary','right')}</div>
      {after}
    </div>'''

def biography():
    contents = text('apropos').split('Expositions\n---')
    bio = [linked(x.strip()) for x in contents[0].strip().split('\n\n')[1:] if x.strip()]
    shows = contents[1].split('Expositions personnelles :')[1]
    personal, rest = shows.split('Expositions collectives :')
    collective, rest = rest.split('Expositions permanentes :')
    current, licence = rest.split('<a rel="license"',1)
    licence=licence.split('<br />',1)[1]
    def listing(string):
        rows = []
        for line in string.strip().splitlines():
            if not line.startswith('* '):
                continue
            dates,where = re.match(r'^\* (\d{4}(?:, \d{4})*)(?: : |, )(.*)$',line).groups()
            rows.append(f'<li><span>{dates}</span><div>{linked(where.rstrip(",."))}</div></li>')
        return '<ul class="shows">'+join(rows)+'</ul>'
    def paras(items):
        return join(f'<p>{p}</p>' for p in items)
    return f'''<div class="wrap story sub">
      <section id="biographie">
        <div class="bio-intro">
          <div>{lead("Louis Peyré &nbsp; · &nbsp; 1923 – 2012","Biographie")}
            <p class="standfirst">{bio[0]}</p>{more('apropos#expositions','Les expositions','under','down')}
          </div>
          <figure><a data-open="1682" href="@@tableaux/imgs/1682.jpg">{work_photo('1682',False)}</a>
            <figcaption>Autoportrait, années 1980</figcaption></figure>
        </div>
        <div class="prose">{paras(bio[1:5])}</div>
        <figure class="spread"><a data-open="797" href="@@tableaux/imgs/797.jpg">{work_photo('797')}</a>
          <figcaption>Les « 4 heures » sous la véranda, 1994</figcaption></figure>
        <div class="prose">{paras(bio[5:])}</div>
      </section>
      <section id="expositions">
        <div class="ex-head"><div class="overline">{paint("1948 – 2013")}</div><h2>Expositions</h2></div>
        <div class="expo-row"><h3>Expositions personnelles</h3>{listing(personal)}</div>
        <div class="expo-row"><h3>Expositions collectives</h3>{listing(collective)}</div>
        <div class="expo-row"><h3>Expositions permanentes</h3><p>{linked(current.strip())}</p></div>
      </section>
      <div class="licence"><a rel="license" href="http://creativecommons.org/licenses/by/4.0/" aria-label="CC BY 4.0, licence Creative Commons Attribution">CC BY 4.0</a><p>{licence}</p></div>
    </div>'''

def contact():
    parts = text('contact').split('Crédits photographiques')
    message = linked(parts[0].split('\n\n')[1].strip())
    credits = linked(parts[1].strip().split('\n\n')[1].strip())
    mail = re.search('href="([^"]+)"',message).group(1)
    return f'''<div class="wrap contact sub">
      <section>{lead('Contact','Nous écrire')}
      <p>{message}</p>
      <div class="write-actions">
        <a class="primary" href="{mail}">Envoyer un e-mail {icon('ne',19)}</a>
        <button class="under enhanced" id="copy-addresses">Copier les adresses {icon('copy',17)}</button>
      </div>
      <p class="copy-status" role="status"></p>
      <div id="credits"><h2>Crédits photographiques</h2><p>{credits}</p></div></section>
      <figure><img src="@@img/ecriture-1.jpg" width="1180" height="502" alt="Détail d’un dessin représentant une enfant penchée sur sa feuille."></figure>
    </div>'''

def build_louise():
    files=json.loads(read('louise.json'))
    captions=json.loads(read('louise-alt.json')) if (SRC/'louise-alt.json').exists() else {}
    thumbs=[]
    album=[]
    for i,filename in enumerate(files):
        with Image.open(ROOT / 'louise/images' / filename) as im:
            w,h=im.size
        album.append(dict(id=f'louise-{i}',name=filename,width=w,height=h,alt=captions.get(filename,filename)))
        caption=escape(captions.get(filename,f'Louise Bonfils, image {filename}'))
        thumbs.append(f'''<a href="target{i}.html" id="photo-{i}"><img width="{w}" height="{h}" loading="lazy"
          src="thumbnails/{filename}" alt="{caption}"><span>{filename}</span></a>''')
        def target(n,label,arrow=''):
            ic=icon(arrow,19) if arrow else ''
            contents=ic+label if n<i else label+ic
            if n==i or not 0<=n<len(files):
                return f'<span aria-disabled="true">{contents}</span>'
            return f'<a href="target{n}.html">{contents}</a>'
        title=f'Louise Bonfils — {filename}'
        viewer=f'''<div class="wrap louise-photo">
          <div class="louise-label"><h1>Louise Bonfils</h1><a class="under" href="./index.html#photo-{i}">{icon("grid",18)}Vignettes</a></div>
          <a class="louise-big" href="images/{filename}" data-louise="{i}"><img src="images/{filename}" width="{w}" height="{h}" alt="{caption}"><span class="round">{icon("expand",18)}</span></a>
          <nav aria-label="Parcourir l’album" class="step-louise">
            {target(0,"Première")}{target(i-1,"Photo précédente","left")}
            <span class="louise-index">{filename}<small>{i+1} / {len(files)}</small></span>{target(i+1,"Photo suivante","right")}{target(len(files)-1,"Dernière")}
          </nav></div>'''
        page('louise',title,viewer,captions.get(filename,'Album de Louise Bonfils, image '+filename),'louise/images/'+filename,f'louise/target{i}.html')
    write('assets/album.js', 'window.album = ' + encode(album) + ';\n')
    main=f'''<div class="wrap sub louise">{lead('Album &nbsp; · &nbsp; 250 images','Louise Bonfils','Cliquez sur une photo pour obtenir une vue agrandie.')}
      <div class="album-tools enhanced">
        <label class="search-small">{icon('search',20)}<input type="search" aria-label="Rechercher dans l’album de Louise Bonfils" id="album-filter" placeholder="Rechercher dans l’album…"></label>
        <span id="album-total" role="status">{len(files)} images</span>
      </div>
      <div class="album">{join(thumbs)}</div>
      <div class="empty" id="no-photo" hidden><h2>Aucune image trouvée</h2>
      <p>Essayez un autre mot, une couleur ou un numéro de photo.</p><button class="under" id="clear-album">Effacer la recherche {icon('x',17)}</button></div></div>'''
    page('louise','Louise Bonfils',main,'Les 250 images de l’album de Louise Bonfils.','louise/images/001.jpg')

page('', 'Louis Peyré', home())
page('en-regard','Peindre et graver',parallels(),'Huit motifs à découvrir côte à côte dans les tableaux et les gravures de Louis Peyré.','1445')
page('tableaux','Tableaux',gallery_index(),'Les onze galeries thématiques des tableaux de Louis Peyré.','104')
page('oeuvres','Toutes les œuvres',collection('oeuvres'))
page('favoris','Mes favoris',collection('favoris'))
for slug,name in galleries.items():
    page(slug,name,collection(slug),f'{name} — Parcourir les {len(groups[slug])} œuvres de Louis Peyré.',covers[slug])
page('apropos','Biographie et expositions',biography(),'Biographie et expositions de Louis Peyré, peintre figuratif né à Campagnan en 1923 et mort à Sète en 2012.','1682')
page('contact','Contact',contact(),'Écrire à la famille de Louis Peyré et consulter les crédits photographiques.','img/ecriture-1.jpg')
build_louise()
write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+
      join(f'  <url><loc>{DOMAIN}/{p}</loc></url>\n' for p in pages if p!='favoris/')+'</urlset>\n')
write('feed.xml',f'''<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
  <title>Louis Peyré</title><description>Site web du peintre Louis Peyré.</description>
  <link>{DOMAIN}/</link><atom:link href="{DOMAIN}/feed.xml" rel="self" type="application/rss+xml"/>
</channel></rss>''')
print(f'{len(works)} œuvres, {len(pages)} rubriques et 250 pages de l’album Louise Bonfils.')
