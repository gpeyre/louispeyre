/* Le site est statique. La recherche et les favoris fonctionnent dans le navigateur. */
(() => {
  'use strict';
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const {root, page} = document.body.dataset;
  const local = location.protocol === 'file:';
  const href = slug => root + slug + '/' + (local ? 'index.html' : '');
  const {works, galleries, slides, related, album = []} = window;
  const byId = new Map([...works,...album].map(w => [w.id, w]));
  const isLouise = id => id.startsWith('louise-');
  const path = (id, dir = 'imgs') => isLouise(id) ? 'images/' + byId.get(id).name
    : root + 'tableaux/' + dir + '/' + id + '.jpg';
  const artTitle = w => w.label || w.name || 'Œuvre n° ' + w.id.toUpperCase();
  const join = parts => parts.filter(Boolean).join(' · ');
  const count = n => n + (n > 1 ? ' œuvres' : ' œuvre');
  const pad = n => String(n).padStart(2, '0');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const wrap = (i, n) => (i % n + n) % n;
  const viewer = $('#viewer');
  const search = $('#search');
  const catalog = $('.catalog');
  const isSelection = page === 'favoris';
  const searchBox = $('#searchbox');
  const standardClick = e => !(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button);
  const plainText = str => str.toLowerCase().replaceAll('œ','oe').normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, ' ').trim();
  const haystack = new Map(works.map(w => [w.id, plainText(join([artTitle(w), w.date, w.size, w.id,
    galleries[w.gallery], w.gallery.startsWith('tableaux') ? 'tableaux' : '', w.alt]))]));
  const matches = term => {
    const words = plainText(term).split(/\s+/);
    return id => words.every(word => haystack.get(id).includes(word));
  };

  // Les mêmes fichiers peuvent s’ouvrir par double-clic ou depuis un sous-répertoire web.
  if (!local) for (const a of $$('a[href*="index.html"]')) {
    a.setAttribute('href', a.getAttribute('href').replace(/index\.html(?=[?#]|$)/, ''));
  }
  function changeAddress(url, push = false, state = history.state) {
    try {
      if (push) history.pushState(state, '', url);
      else history.replaceState(state, '', url);
    } catch { /* Certains navigateurs limitent l’historique des fichiers locaux. */ }
  }

  // Menus
  const nav = $('#navigation'), menu = $('#menu-toggle'), sub = $('#collections');
  const worksMenu = $('[aria-controls="collections"]');
  function openWorks(on) {
    worksMenu.setAttribute('aria-expanded', on);
    sub.hidden = !on;
  }
  function openMenu(on) {
    nav.classList.toggle('open', on);
    menu.setAttribute('aria-expanded', on);
    $('use',menu).setAttribute('href',on ? '#i-x' : '#i-menu');
    if (!on) openWorks(false);
  }
  worksMenu.onclick = () => openWorks(sub.hidden);
  menu.onclick = event => {
    const opening = !nav.classList.contains('open');
    openMenu(opening);
    if (opening && !event.detail) $('a',nav).focus();
  };
  document.addEventListener('click', e => {
    if (!e.target.closest('.dropdown') || e.target.closest('a')) openWorks(false);
    if (!e.target.closest('.mast') || e.target.closest('a,[data-search-open]')) openMenu(false);
  });
  document.addEventListener('focusin', e => {
    if (!e.target.closest('.dropdown')) openWorks(false);
    if (!e.target.closest('.mast')) openMenu(false);
  });
  function markBio() {
    if (page !== 'apropos') return;
    for (const a of $$('.main-link[href*="apropos"]')) {
      if (a.hash.includes('expositions') === (location.hash === '#expositions')) a.setAttribute('aria-current','page');
      else a.removeAttribute('aria-current');
    }
  }
  markBio();
  window.addEventListener('hashchange', markBio);

  // Diaporama et sélecteur de galeries
  const hero = $('[data-hero]');
  let slide = 0, heroToken = 0;
  function showSlide(index) {
    slide = wrap(index,slides.length);
    const token = ++heroToken;
    const w = byId.get(slides[slide]);
    const img = new Image();
    img.alt = w.alt || artTitle(w);
    img.onload = () => {
      if (token !== heroToken) return;
      const previous = $('img:not(.outgoing)',hero);
      hero.prepend(img);
      previous.classList.add('outgoing');
      setTimeout(() => previous.remove(),motion.matches ? 0 : 680);
      hero.href = img.src;
      hero.dataset.visible = w.id;
      hero.setAttribute('aria-label','Agrandir ' + artTitle(w) + ', ' + w.date);
      const label = document.createElement('em');
      label.textContent = artTitle(w);
      $('.caption-text',hero).replaceChildren(label, w.date ? ', ' + w.date : '');
      $('#number').textContent = pad(slide+1);
      $$('.strokes button').forEach((b,i)=>b.setAttribute('aria-pressed',i===slide));
    };
    img.src = path(w.id);
  }
  if (hero) {
    hero.dataset.visible = slides[0];
    hero.setAttribute('aria-label','Agrandir ' + $('.caption-text',hero).textContent);
    for (const b of $$('[data-shift]')) b.onclick = () => showSlide(slide + Number(b.dataset.shift));
    for (const b of $$('.strokes button')) b.onclick = () => {
      if (slide!==Number(b.dataset.index)) showSlide(Number(b.dataset.index));
    };
    let first, dragged = false;
    hero.onpointerdown = e => {first = [e.clientX,e.clientY]; dragged = false;};
    hero.ondragstart = e => e.preventDefault();
    hero.onpointerup = e => {
      if (!first) return;
      const dx = e.clientX-first[0], dy = e.clientY-first[1];
      if (Math.abs(dx) > Math.max(42,Math.abs(dy)*1.3)) {
        dragged = true;
        showSlide(slide - Math.sign(dx));
      }
      first = null;
    };
    hero.onpointercancel = () => {first=null;};
    hero.onclick = e => {
      if (!standardClick(e)) return;
      e.preventDefault();
      if (!dragged || !e.detail) openWork(hero.dataset.visible, slides);
      dragged = false;
    };
    const rail = $('#themes');
    const railButtons = $$('[data-rail]');
    for (const b of railButtons) b.onclick = () => {
      const stride = rail.children[1].offsetLeft - rail.children[0].offsetLeft;
      const step = Math.max(1,Math.floor((rail.clientWidth+6)/stride));
      let target = rail.scrollLeft + Number(b.dataset.rail)*stride*step;
      if (b.dataset.rail === '-1' && rail.scrollLeft < 2) target = rail.scrollWidth;
      if (b.dataset.rail === '1' && rail.scrollLeft + rail.clientWidth >= rail.scrollWidth-2) target = 0;
      rail.scrollTo({left:target,behavior:motion.matches ? 'instant' : 'smooth'});
    };
  }

  // Cinq rapprochements chromatiques de trois tableaux chacun.
  for (const swatch of $$('.pigment')) swatch.onclick = () => {
    for (const b of $$('.pigment')) b.setAttribute('aria-pressed', b===swatch);
    for (const group of $$('.triptych')) group.hidden = group.id !== swatch.getAttribute('aria-controls');
  };

  // Chaque paire garde une adresse stable au fil de la visite.
  const motif = $('#motif');
  const diptychs = $$('.diptych');
  function showPair(i, sync=true) {
    const index = wrap(i,diptychs.length);
    motif.selectedIndex = index;
    diptychs.forEach((p,n) => p.hidden = n!==index);
    if (!sync) return;
    const url = new URL(location.href);
    url.searchParams.set('motif',motif.value);
    changeAddress(url);
  }
  function restorePair() {
    if (!motif) return;
    const slug = new URLSearchParams(location.search).get('motif');
    showPair(Math.max(0,diptychs.findIndex(p=>p.dataset.motif===slug)),false);
  }
  if (motif) {
    restorePair();
    motif.onchange = () => showPair(motif.selectedIndex);
    for (const b of $$('[data-pair]')) b.onclick = () => showPair(motif.selectedIndex+Number(b.dataset.pair));
  }
  // L’album indépendant de Louise dispose de sa propre recherche.
  const albumFilter = $('#album-filter');
  if (albumFilter) {
    const photos = $$('.album a').map(link=>({
      link, source:link.getAttribute('href'),
      tokens:plainText($('img',link).alt+' '+link.textContent)
    }));
    const filterPhotos = (sync=true) => {
      const term=albumFilter.value.trim();
      const parts=plainText(term).split(/\s+/);
      const query=term ? '?' + new URLSearchParams({album:term}) : '';
      let count=0;
      for (const {link,source,tokens} of photos) {
        link.hidden=!parts.every(part=>tokens.includes(part));
        link.setAttribute('href',source+query);
        if (!link.hidden) count++;
      }
      $('#album-total').textContent=count + (count>1 ? ' images' : ' image');
      $('#no-photo').hidden=count>0;
      if (sync) changeAddress(location.pathname+query);
    };
    albumFilter.value=new URLSearchParams(location.search).get('album') || '';
    filterPhotos(false);
    albumFilter.oninput=()=>filterPhotos();
    $('#clear-album').onclick=()=>{albumFilter.value='';filterPhotos();albumFilter.focus();};
  }
  let albumSequence = album.map(w=>w.id);
  let albumQuery = '';
  const louiseLink = $('.louise-big');
  function nextPhoto(dir) {
    const control = $('.step-louise').children[dir<0 ? 1 : 3];
    if (control.href) location.href=control.href;
  }
  if (louiseLink) {
    louiseLink.dataset.open='louise-'+louiseLink.dataset.louise;
    const term = new URLSearchParams(location.search).get('album');
    if (term) {
      const parts=plainText(term).split(/\s+/);
      const subset=album.filter(w=>{
        const text=plainText(w.alt+' '+w.name);
        return parts.every(part=>text.includes(part));
      }).map(w=>w.id);
      const pos=subset.indexOf(louiseLink.dataset.open);
      if (pos>=0) {
        albumSequence=subset;
        albumQuery='?'+new URLSearchParams({album:term});
        $('.louise-label a').href=href('louise')+albumQuery+'#photo-'+louiseLink.dataset.louise;
        $('.louise-index small').textContent=(pos+1)+' / '+subset.length;
        const controls=Array.from($('.step-louise').children);
        [0,pos-1,null,pos+1,subset.length-1].forEach((to,i)=>{
          if (to===null) return;
          const enabled=subset[to] && to!==pos;
          const item=document.createElement(enabled?'a':'span');
          if (enabled) item.href='target'+subset[to].slice(7)+'.html'+albumQuery;
          else item.setAttribute('aria-disabled','true');
          item.append(...controls[i].childNodes);
          controls[i].replaceWith(item);
        });
      }
    }
    let start;
    louiseLink.addEventListener('touchstart',e=>{
      start=e.touches.length===1 ? e.touches[0] : null;
    },{passive:true});
    louiseLink.addEventListener('touchend',e=>{
      if (!start) return;
      const dx=e.changedTouches[0].clientX-start.clientX;
      const dy=e.changedTouches[0].clientY-start.clientY;
      if (Math.abs(dx)>Math.max(50,Math.abs(dy)*1.5)) {
        if (e.cancelable) e.preventDefault();
        nextPhoto(-Math.sign(dx));
      }
      start=null;
    });
  }

  const copyAddresses = $('#copy-addresses');
  if (copyAddresses) copyAddresses.onclick = async () => {
    const emails = $('.write-actions a').getAttribute('href').slice(7).split(',').join(', ');
    const status = $('.copy-status');
    try {
      await navigator.clipboard.writeText(emails);
      status.textContent = 'Les deux adresses ont été copiées.';
    } catch {
      status.textContent = emails;
    }
  };

  // Sélection locale
  const saveKey = 'louis-peyre.favoris.v1';
  function loadSaved() {
    try {return new Set(JSON.parse(localStorage.getItem(saveKey) || '[]').filter(id => byId.has(id)));}
    catch {return new Set();}
  }
  let saved = loadSaved();
  function markSaved(button) {
    const id = button.dataset.save;
    const on = saved.has(id);
    button.setAttribute('aria-pressed',on);
    button.title = on ? 'Retirer des favoris' : 'Ajouter aux favoris';
    button.setAttribute('aria-label', button.title + (id ? ' · ' + artTitle(byId.get(id)) : ''));
  }
  function refreshSaved() {
    $$('[data-save]').forEach(markSaved);
    const badge = $('.saved-link span');
    badge.textContent = saved.size;
    badge.hidden = !saved.size;
    $('.saved-link').setAttribute('aria-label','Mes favoris, '+count(saved.size));
    if (isSelection) filterCatalog(false);
  }
  for (const b of $$('[data-save]')) b.onclick = () => {
    const id = b.dataset.save;
    const candidate = new Set(saved);
    if (candidate.has(id)) candidate.delete(id);
    else candidate.add(id);
    try {
      localStorage.setItem(saveKey,JSON.stringify([...candidate]));
      saved=candidate;
      refreshSaved();
    } catch {
      const msg = 'Impossible d’enregistrer les favoris dans ce navigateur.';
      if (viewer.open) notify(msg);
      else {
        const warning = $('#storage-warning');
        warning.textContent=msg;
        setTimeout(()=>warning.textContent='',4400);
      }
    }
  };
  window.addEventListener('storage',e => {
    if (e.key === saveKey || e.key === null) {saved = loadSaved(); refreshSaved();}
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) {saved = loadSaved(); refreshSaved();}
  });

  // Catalogue, filtres persistants dans l’adresse et tri
  const cards = $$('.card[data-id]');
  const fields = {q:$('#query'),galerie:$('#theme'),periode:$('#period'),tri:$('#order')};
  let shown = [];
  // Adapter chaque rangée au format des œuvres sans les rogner ni en modifier l’ordre.
  let previousWidth = 0;
  function hangGallery() {
    if (!catalog || catalog.hidden) return;
    const items = $$('.card:not([hidden])',catalog);
    const width = catalog.getBoundingClientRect().width;
    if (!width || !items.length) return;
    previousWidth=width;
    const gap = parseFloat(getComputedStyle(catalog).columnGap);
    const limit = width<315 ? 1 : width<610 ? 2 : width<885 ? 3 : width<1110 ? 4 : 5;
    const aim = width / (limit<3 ? limit : limit===3 ? 2.85 : limit===4 ? 3.35 : 4.05);
    const ratios = items.map(card=>{
      const w=byId.get(card.dataset.id);
      return w.width/w.height;
    });
    const target = Array(items.length+1).fill(Infinity);
    const next = [];
    target[items.length]=0;
    // Répartir les formats verticaux et horizontaux en minimisant les écarts de hauteur.
    for (let i=items.length-1;i>=0;i--) {
      let sum=0;
      for(let n=1;n<=Math.min(limit,items.length-i);n++){
        sum+=ratios[i+n-1];
        const h=(width-gap*(n-1))/sum;
        const last=i+n===items.length;
        const delta=Math.log(h/aim);
        const orphan = n===1 && limit>1 && items.length>1;
        const score=target[i+n] + delta*delta*(last && delta>0 ? .4 : 1)
          + (orphan ? (last ? .36 : 3) : 0);
        if(score<target[i]){target[i]=score;next[i]=n;}
      }
    }
    catalog.classList.add('hung');
    for(let i=0;i<items.length;){
      const n=next[i], row=ratios.slice(i,i+n);
      const space=width-gap*(n-1)-.2;
      const minWidth=Math.min(space/n,limit===2 ? Math.min(space*.415,165) : 186);
      const cap = limit===1 ? width*1.35 : aim*(limit===2 ? 1.18 : 1.32);
      let h=Math.min(cap,space/row.reduce((a,b)=>a+b,0));
      // Réserver assez de largeur pour les titres des portraits très étroits.
      const narrow = new Set();
      for (;;) {
        const old=narrow.size;
        row.forEach((r,j)=>{if(r*h<minWidth)narrow.add(j);});
        if(old===narrow.size || narrow.size===n)break;
        const remaining=row.reduce((acc,r,j)=>acc+(narrow.has(j)?0:r),0);
        h=Math.min(cap,(space-minWidth*narrow.size)/remaining);
      }
      row.forEach((ratio,j)=>{
        const card=items[i+j];
        const w=limit===1 ? space : Math.max(minWidth,h*ratio);
        card.style.setProperty('--frame',w+'px');
        card.style.setProperty('--height',Math.min(h,w/ratio)+'px');
      });
      i+=n;
    }
  }
  if (catalog) {
    if ('ResizeObserver' in window) {
      new ResizeObserver(entries=>{
        if(Math.abs(entries[0].contentRect.width-previousWidth)>.2)hangGallery();
      }).observe(catalog);
    } else window.addEventListener('resize',hangGallery);
  }


  function filterCatalog(sync = true) {
    const tools = $('.catalog-tools');
    const pinned = sync && !tools.hidden && tools.getBoundingClientRect().top<=1
      && getComputedStyle(tools).position==='sticky';
    const category = fields.galerie?.value;
    const decade = fields.periode?.value;
    const sort = fields.tri.value;
    const match = matches(fields.q.value);
    const visible = [];
    for (const card of cards) {
      const w = byId.get(card.dataset.id);
      card.hidden = Boolean(
        (isSelection && !saved.has(w.id)) ||
        (category && (category === 'tableaux' ? !w.gallery.startsWith('tableaux-') : w.gallery !== category)) ||
        (decade && !w.date.includes(decade.slice(0,3))) || !match(w.id)
      );
      if (!card.hidden) visible.push(card);
    }
    if (sort) visible.sort((a,b) => {
      const first=byId.get(a.dataset.id), second=byId.get(b.dataset.id);
      if (sort === 'title') return artTitle(first).localeCompare(artTitle(second),'fr',{numeric:true});
      const yr = w => Number(w.date.match(/[0-9]{4}/)?.[0]);
      if (!first.date || !second.date) return Number(!first.date)-Number(!second.date);
      return (yr(first)-yr(second))*(sort === 'asc'?1:-1);
    });
    const newOrder = visible.map(c => c.dataset.id);
    if (shown.join() !== newOrder.join()) {
      // Réordonner aussi la navigation au clavier.
      const fragment = document.createDocumentFragment();
      for (const c of visible) fragment.append(c);
      catalog.prepend(fragment);
    }
    shown=newOrder;
    $('#total').textContent = count(shown.length);
    catalog.hidden = !shown.length;
    hangGallery();
    const empty = $('.empty');
    empty.hidden = Boolean(shown.length);
    const none = isSelection && !saved.size;
    tools.hidden = none;
    if (pinned && !none) {
      // Repartir du début des résultats, même si la barre de tri est fixée.
      const offset=catalog.hidden ? $('.empty').getBoundingClientRect().top : catalog.getBoundingClientRect().top;
      const line=offset-parseFloat(getComputedStyle(tools).marginBottom)-tools.offsetHeight;
      window.scrollBy({top:line,behavior:'instant'});
    }
    $('h2',empty).textContent = none ? 'Votre sélection est vide' : 'Aucune œuvre trouvée';
    $('p',empty).textContent = none ? 'Touchez le cœur à côté d’une œuvre pour la retrouver ici.' : 'Essayez un autre mot ou une autre période.';
    $('#reset').hidden = none;
    $('.primary',empty).hidden = !none;
    if (!sync) return;
    const url = new URL(location.href);
    for (const [key,field] of Object.entries(fields)) {
      if (field?.value) url.searchParams.set(key,field.value);
      else url.searchParams.delete(key);
    }
    changeAddress(url);
  }
  function restoreFilters() {
    const params = new URLSearchParams(location.search);
    for (const [key,field] of Object.entries(fields)) {
      if (field) field.value = params.get(key) || '';
      if (field?.selectedIndex === -1) field.selectedIndex=0;
    }
    filterCatalog(false);
  }
  if (catalog) {
    restoreFilters();
    Object.values(fields).filter(Boolean).forEach(field => {
      field.addEventListener(field.tagName==='SELECT'?'change':'input', () => filterCatalog());
    });
    $('#reset').onclick = () => {
      for (const el of Object.values(fields)) if (el) el.value='';
      filterCatalog();
      fields.q.focus();
    };
  }
  refreshSaved();

  // Recherche sur l’ensemble de la collection, y compris les descriptions
  let results = [];
  function suggest() {
    const q = searchBox.value.trim();
    const isMatch = matches(q);
    results = q ? works.filter(w=>isMatch(w.id)).map(w=>w.id) : slides;
    $('.hits').textContent = q ? (results.length ? count(results.length) : 'Aucune œuvre trouvée. Essayez un autre mot.') : 'Une sélection d’œuvres';
    const panel = $('.results');
    panel.replaceChildren();
    panel.scrollTop = 0;
    for (const id of results) {
      const w = byId.get(id);
      const b = document.createElement('button');
      b.className = 'hit';
      b.innerHTML = '<img loading="lazy" alt=""><span><strong></strong><small></small></span>';
      $('img',b).src = path(w.id,'thumbs');
      $('strong',b).textContent = artTitle(w);
      $('small',b).textContent = join([galleries[w.gallery],w.date]);
      b.onclick = () => openWork(id,results);
      panel.append(b);
    }
  }
  $('[data-search-open]').onclick = () => {
    searchBox.value='';
    suggest();
    search.showModal();
    searchBox.focus();
  };
  searchBox.oninput = suggest;
  searchBox.onkeydown = e => {
    if (e.key === 'Enter' && results.length) openWork(results[0],results);
    if (e.key === 'ArrowDown') {e.preventDefault();$('.hit')?.focus();}
  };
  $('.results').onkeydown = e => {
    const b = e.target.closest('.hit');
    if (b && (e.key==='ArrowDown' || e.key==='ArrowUp')) {
      e.preventDefault();
      (e.key === 'ArrowDown'? b.nextElementSibling : b.previousElementSibling || searchBox)?.focus();
    }
  };
  search.onclick = e => {
    if (e.target !== search) return;
    const r = search.getBoundingClientRect();
    if (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) search.close();
  };
  $('[data-close]',search).onclick = () => search.close();

  // Visionneuse avec liens stables, zoom et déplacement tactile
  const large = $('#large'), stage = $('.stage');
  let sequence = [], current, originalHash = '', zoom = 1, x = 0, y = 0;
  let timer;
  function notify(message) {
    clearTimeout(timer);
    $('.toast',viewer).textContent = message;
    timer = setTimeout(()=>$('.toast',viewer).textContent='',3500);
  }
  function transform(z=zoom, nx=x, ny=y) {
    zoom=Math.min(5,Math.max(1,z));
    const w = byId.get(current);
    const fit = Math.min(stage.clientWidth/w.width,stage.clientHeight/w.height);
    const limitX = Math.max(0,(w.width*fit*zoom-stage.clientWidth)/2);
    const limitY = Math.max(0,(w.height*fit*zoom-stage.clientHeight)/2);
    x = Math.max(-limitX,Math.min(limitX,nx));
    y = Math.max(-limitY,Math.min(limitY,ny));
    large.style.transform='translate('+x+'px,'+y+'px) scale('+zoom+')';
    $('#scale').textContent = Math.round(100*zoom)+' %';
    $('#scale').setAttribute('aria-label',$('#scale').textContent+', réinitialiser le zoom');
    stage.classList.toggle('zoomed', zoom>1);
    $('[data-zoom="-1"]').disabled=zoom<=1;
    $('[data-zoom="1"]').disabled=zoom>=5;
  }
  function display(id) {
    current = id;
    const w = byId.get(id);
    large.src = path(id);
    large.alt = w.alt || artTitle(w);
    $('#art-name').textContent=artTitle(w);
    const where = document.createElement('a');
    const albumView = isLouise(id);
    where.href = albumView ? href('louise')+(albumSequence.includes(id) ? albumQuery : '')+'#photo-'+id.slice(7) : href(w.gallery);
    where.textContent = albumView ? 'Louise Bonfils · Vignettes' : galleries[w.gallery];
    const info = join([w.date,w.format || w.size]);
    $('.art-info').replaceChildren(where,info ? ' · '+info : '');
    if (related[id] && !motif) {
      const compare=document.createElement('a');
      compare.href=href('en-regard')+'?motif='+related[id];
      compare.textContent=w.gallery==='gravures' ? 'Voir avec le tableau' : 'Voir avec la gravure';
      $('.art-info').append(' · ', compare);
    }
    $('.place').textContent = pad(sequence.indexOf(id)+1)+' / '+pad(sequence.length);
    const btn = $('[data-save]',viewer);
    btn.hidden=albumView;
    btn.dataset.save=albumView ? '' : id;
    if (!albumView) markSaved(btn);
    $$('[data-step]').forEach(b=>b.hidden=sequence.length<2);
    $('.toast',viewer).textContent='';
    transform(1,0,0);
    if (viewer.open && !motion.matches && large.animate) {
      large.getAnimations().forEach(a=>a.cancel());
      large.animate([{opacity:.55},{opacity:1}],{duration:225,easing:'ease-out'});
    }
    if (sequence.length>1) {
      const preload = new Image();
      preload.src = path(sequence[wrap(sequence.indexOf(id)+1,sequence.length)]);
    }
  }
  function openWork(id,list,fromURL=false) {
    if (!byId.has(id)) return;
    if (isLouise(id)) sequence = albumSequence.includes(id) ? albumSequence : album.map(w=>w.id);
    else if (list && list.includes(id)) sequence=list;
    else sequence = works.filter(w => w.gallery === byId.get(id).gallery).map(w=>w.id);
    if (!viewer.open) {
      originalHash = location.hash.startsWith('#oeuvre-') ? '' : location.hash;
      viewer.showModal();
    }
    display(id);
    if (!fromURL) changeAddress('#oeuvre-'+id,true,{lightbox:true,ids:sequence===slides ? 'slides' : sequence});
  }
  function step(n) {
    if (!viewer.open || sequence.length<2) return;
    display(sequence[wrap(sequence.indexOf(current)+n,sequence.length)]);
    changeAddress('#oeuvre-'+current);
  }
  function dismissViewer() {
    if (hero && sequence === slides && hero.dataset.visible !== current) showSlide(slides.indexOf(current));
    viewer.close();
    pointers.clear();
  }
  function closeWork() {
    dismissViewer();
    if (history.state?.lightbox) history.back();
    else {
      const url = new URL(location.href);
      url.hash = originalHash;
      changeAddress(url,false,null);
    }
  }
  function followAddress() {
    const id = location.hash.startsWith('#oeuvre-') && location.hash.slice(8);
    restorePair();
    if (id && byId.has(id)) {
      const ids=history.state?.ids;
      const context=ids === 'slides' ? slides : Array.isArray(ids) ? ids
        : motif ? $$('.diptych:not([hidden]) [data-open]').map(a=>a.dataset.open) : shown;
      openWork(id,context,true);
    } else if (viewer.open) dismissViewer();
  }
  window.addEventListener('popstate',followAddress);
  for (const a of $$('[data-open]')) a.onclick = e => {
    if (!standardClick(e)) return;
    e.preventDefault();
    const group = a.closest('.triptych,.diptych');
    const ids = group ? $$('[data-open]',group).map(link=>link.dataset.open) : shown;
    openWork(a.dataset.open,ids);
  };
  $('[data-close]',viewer).onclick = closeWork;
  viewer.oncancel = e => {e.preventDefault();closeWork();};
  for (const b of $$('[data-step]')) b.onclick = () => step(Number(b.dataset.step));
  for (const b of $$('[data-zoom]')) b.onclick = () => transform(zoom+Number(b.dataset.zoom)*.5);
  $('#scale').onclick = () => transform(1);
  $('#copy').onclick = async () => {
    const url = isLouise(current) ? new URL('target'+current.slice(7)+'.html',location.href)
      : new URL(href(byId.get(current).gallery),location.href);
    if (!isLouise(current)) url.hash = 'oeuvre-'+current;
    try {
      await navigator.clipboard.writeText(url.href);
      notify(local ? 'Lien local copié' : 'Lien copié');
    } catch {notify(url.href);}
  };
  window.addEventListener('resize',()=>{if (viewer.open) transform();});
  // Conserver le détail visé sous le pointeur ou entre les deux doigts.
  const centered = ({clientX,clientY}) => {
    const r=stage.getBoundingClientRect();
    return {x:clientX-r.left-r.width/2,y:clientY-r.top-r.height/2};
  };
  function magnify(z, to, from=to) {
    const ratio=Math.max(1,Math.min(5,z))/zoom;
    transform(z,to.x+(x-from.x)*ratio,to.y+(y-from.y)*ratio);
  }
  stage.addEventListener('wheel',e=>{
    if (e.ctrlKey) return;
    e.preventDefault();
    const dy=e.deltaY*(e.deltaMode===1 ? 16 : e.deltaMode===2 ? stage.clientHeight : 1);
    magnify(zoom*Math.exp(-Math.max(-180,Math.min(180,dy))*.0024),centered(e));
  },{passive:false});
  const pointers = new Map();
  let origin, pinching;
  const span = () => {
    const [a,b] = pointers.values();
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
  };
  stage.onpointerdown = e => {
    if (e.button!==0 || pointers.size>=2) return;
    stage.setPointerCapture(e.pointerId);
    const point=centered(e);
    pointers.set(e.pointerId,point);
    pinching=pointers.size===2;
    if (!pinching) origin=point;
  };
  stage.onpointermove = e => {
    const last=pointers.get(e.pointerId);
    if (!last) return;
    const before=pointers.size===2 && span();
    const point=centered(e);
    pointers.set(e.pointerId,point);
    if (before) {
      const after=span();
      magnify(zoom*after.d/before.d,after,before);
    } else if (zoom>1) transform(zoom,x+point.x-last.x,y+point.y-last.y);
  };
  stage.onpointercancel = e => pointers.delete(e.pointerId);
  stage.onpointerup = e => {
    if (!pointers.delete(e.pointerId) || pinching) return;
    const point=centered(e);
    const dx=point.x-origin.x, dy=point.y-origin.y;
    if (zoom===1 && Math.abs(dx)>Math.max(42,Math.abs(dy)*1.3)) step(-Math.sign(dx));
    else if (Math.hypot(dx,dy)<6) magnify(zoom>1 ? 1 : 2,point);
  };

  document.addEventListener('keydown',e => {
    if (e.altKey || e.metaKey || e.ctrlKey || search.open && !viewer.open) return;
    const dir = e.key==='ArrowLeft' ? -1 : e.key==='ArrowRight' ? 1 : 0;
    if (viewer.open) {
      const vertical = e.key==='ArrowUp' ? -1 : e.key==='ArrowDown' ? 1 : 0;
      if (zoom>1 && (dir || vertical)) {
        e.preventDefault();
        transform(zoom,x-dir*stage.clientWidth*.15,y-vertical*stage.clientHeight*.15);
      } else if (dir) {e.preventDefault();step(dir);}
      if (e.key==='PageUp' || e.key==='PageDown') {
        e.preventDefault();
        step(e.key==='PageUp' ? -1 : 1);
      }
      if (e.key==='+' || e.key==='=') transform(zoom+.5);
      if (e.key==='-') transform(zoom-.5);
      if (e.key==='0') transform(1);
    } else if (e.key==='Escape') {
      if (!sub.hidden) {openWorks(false);worksMenu.focus();}
      else if (nav.classList.contains('open')) {openMenu(false);menu.focus();}
    } else if (dir && hero && (e.target===document.body || e.target.closest('.hero')) && hero.getBoundingClientRect().bottom>0) {
      e.preventDefault();
      showSlide(slide+dir);
      if (e.target.closest('.strokes')) $$('.strokes button')[slide].focus();
    } else if (dir && motif && e.target!==motif) {
      showPair(motif.selectedIndex+dir);
    } else if (dir && $('.step-louise')) {
      nextPhoto(dir);
    }
  });
  followAddress();
})();
