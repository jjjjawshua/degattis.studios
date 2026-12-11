import * as THREE from 'three';
import { KramSpectral } from './spectral.js';
import { CATS, FINISHES, PRODUCTS, product, POSTS, post, LINKS, CLOSED as SITE_CLOSED, MAILCHIMP, PREVIEW_HASH } from './data.js';

/* ---------- preview password: the right one opens a closed site in this browser ---------- */
var PV_KEY = 'dgsPreview';
function pvGet(){ try { return localStorage.getItem(PV_KEY); } catch (e){ return null; } }
var PREVIEW_ON = !!(SITE_CLOSED && PREVIEW_HASH && pvGet() === PREVIEW_HASH);
var CLOSED = SITE_CLOSED && !PREVIEW_ON;
import { Viewer } from './viewer.js';
import { Covers } from './covers.js';

(function(){
  'use strict';
  var KS = KramSpectral, RM = KS.reducedMotion;
  function $(id){ return document.getElementById(id); }
  function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function money(n){ return '$' + n.toFixed(0); }
  function after(fn){ requestAnimationFrame(function(){ requestAnimationFrame(fn); }); }
  var GL = Viewer.available();

  /* ---------- wordmark ---------- */
  var kmN = 0;
  function kmark(kind){ var word = '<span class="wm">degattis studios</span>'; return '<span class="lock" role="img" aria-label="degattis studios"><svg class="kmk" aria-hidden="true"><use href="#kmark"/></svg>' + word + '</span>'; }
  document.querySelectorAll('[data-kmark]').forEach(function(el){ el.innerHTML = kmark(el.dataset.kmark); });
  // hero fills the screen below the header, so the shop starts just out of frame
  /* ---------- stills: spectral plates drawn when their page is visible ---------- */
  function paint(canvas, opts){ if (canvas.offsetParent === null) return; KS.still(canvas, opts, 1.5); }
  function plateHTML(extra){ return '<canvas aria-hidden="true"></canvas>' + (extra || ''); }

  /* ---------- render snapshots (cached) ---------- */
  var snaps = {}, queue = [], busy = false;
  function snapKey(id, o){ return id + '|' + JSON.stringify(o || {}); }
  function snap(id, o){ var k = snapKey(id, o); if (!(k in snaps)) snaps[k] = GL ? Viewer.snapshot(id, o) : null; return snaps[k]; }
  function snapLater(id, o, cb){ var k = snapKey(id, o); if (k in snaps){ cb(snaps[k]); return; } queue.push([id, o, cb]); pump(); }
  function pump(){ if (busy || !queue.length) return; busy = true; setTimeout(function(){ var j = queue.shift(); var url = snap(j[0], j[1]); try { j[2](url); } catch (e) {} busy = false; pump(); }, 0); }
  // stay hidden until the render has decoded, so the alt text never flashes in its place
  function fillImg(img, id, o){ if (!GL){ img.hidden = true; return; } snapLater(id, o, function(u){ if (!u) return; img.hidden = true; img.onload = function(){ img.hidden = false; }; img.src = u; }); }

  /* ---------- toast ---------- */
  var tt; function toast(msg){ var t = $('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(function(){ t.classList.remove('on'); }, 2200); }

  /* ---------- cart: dropdown under the header, full Cart page at #cart ---------- */
  var cart = [];
  try { cart = JSON.parse(localStorage.getItem('kram-cart') || '[]') || []; } catch (e) { cart = []; }
  cart = cart.filter(function(it){ return product(it.id); });
  function saveCart(){ try { localStorage.setItem('kram-cart', JSON.stringify(cart)); } catch (e) {} }
  function finishName(id){ var f = FINISHES.filter(function(x){ return x.id === id; })[0]; return f ? f.name : ''; }
  function option(it){ return [it.finish ? finishName(it.finish) : '', it.size || ''].filter(Boolean).join(' · '); }
  function addToCart(id, finish, size){
    var p = product(id), key = id + '|' + (finish || '') + '|' + (size || '');
    var hit = cart.filter(function(x){ return x.key === key; })[0];
    if (hit) hit.qty++; else cart.push({key:key, id:id, finish:finish || null, size:size || null, qty:1});
    saveCart(); renderCart(); if (page !== 'cart') openMini(); toast('Added ' + p.name + ' to cart');
  }
  function thumb(img, it){ fillImg(img, it.id, {finish:it.finish || 'polished', w:200, h:160, dist:16}); }
  function totals(){ var n = 0, sub = 0; cart.forEach(function(it){ n += it.qty; sub += it.qty*product(it.id).price; }); return {n:n, sub:sub}; }
  function renderCart(){
    var t = totals();
    $('cartCount').textContent = t.n; $('miniSub').textContent = money(t.sub); $('miniCheckout').disabled = !cart.length; $('miniNote').textContent = '';
    $('miniItems').innerHTML = cart.length ? cart.map(function(it, i){ var p = product(it.id);
      return '<div class="mrow"><img alt="" data-mi="' + i + '" hidden><b>' + esc(p.name) + (it.qty > 1 ? ' × ' + it.qty : '') + '</b><span>' + money(p.price*it.qty) + '</span></div>'; }).join('')
      : '<p class="mempty">Your cart is empty.</p>';
    $('miniItems').querySelectorAll('[data-mi]').forEach(function(img){ thumb(img, cart[+img.dataset.mi]); });
    if (page === 'cart') renderCartPage();
  }
  function renderCartPage(){
    var t = totals(), tb = $('cartTable');
    if (!cart.length){ tb.innerHTML = '<tbody><tr><td style="padding:24px 0;font-size:15px;color:var(--ink-2)">Your cart is empty. <a href="#shop">Back to the shop</a></td></tr></tbody>'; return; }
    tb.innerHTML = '<thead><tr><th>Product name</th><th>ID</th><th>Quantity</th><th>Option</th><th class="r">Price</th></tr></thead><tbody>'
      + cart.map(function(it, i){ var p = product(it.id);
        return '<tr><td><span class="pn"><img alt="" data-ci="' + i + '" hidden><a href="#product-' + p.id + '">' + esc(p.name) + '</a></span></td><td>' + esc(p.code) + '</td>'
          + '<td><label class="sr" for="q' + i + '" style="position:absolute;left:-9999px">Quantity for ' + esc(p.name) + '</label><input type="number" id="q' + i + '" min="0" max="99" value="' + it.qty + '"><button class="tlink" type="button" data-up="' + i + '">Update</button></td>'
          + '<td>' + (option(it) ? esc(option(it)) + '<br>' : '') + '<button class="tlink rm" type="button" data-rm="' + i + '">Remove</button></td><td class="r">' + money(p.price*it.qty) + '</td></tr>'; }).join('')
      + '</tbody><tfoot><tr><td>Subtotal</td><td></td><td></td><td></td><td class="r">' + money(t.sub) + '</td></tr><tr><td colspan="2"></td><td colspan="3"><button class="checkout" type="button" id="pageCheckout">Checkout</button></td></tr></tfoot>';
    tb.querySelectorAll('[data-ci]').forEach(function(img){ thumb(img, cart[+img.dataset.ci]); });
  }
  $('cartTable').addEventListener('click', function(e){
    var up = e.target.closest('[data-up]'), rm = e.target.closest('[data-rm]'), co = e.target.closest('#pageCheckout');
    if (up){ var i = +up.dataset.up, v = Math.max(0, Math.min(99, parseInt($('q' + i).value, 10) || 0)); if (v === 0) cart.splice(i, 1); else cart[i].qty = v; saveCart(); renderCart(); toast('Cart updated'); }
    if (rm){ cart.splice(+rm.dataset.rm, 1); saveCart(); renderCart(); }
    if (co) $('cartNote').textContent = 'Checkout isn\'t connected yet, so nothing was charged. It opens with Collection 001.';
  });
  function openMini(){ renderCart(); $('miniCart').hidden = false; $('cartBtn').setAttribute('aria-expanded', 'true'); }
  function closeMini(){ $('miniCart').hidden = true; $('cartBtn').setAttribute('aria-expanded', 'false'); }
  $('cartBtn').onclick = function(e){ e.stopPropagation(); if ($('miniCart').hidden) openMini(); else closeMini(); };
  document.addEventListener('click', function(e){ if (!$('miniCart').hidden && !e.target.closest('#miniCart') && !e.target.closest('[data-add]') && !e.target.closest('#pAdd')) closeMini(); });
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && !$('miniCart').hidden){ closeMini(); $('cartBtn').focus(); } });
  $('miniEdit').onclick = function(){ closeMini(); };
  $('miniCheckout').onclick = function(){ $('miniNote').textContent = 'Checkout isn\'t connected yet, so nothing was charged.'; };

  /* ---------- product tile (Index mosaic): [number] left, name right ---------- */
  function card(p, ar){
    var d = document.createElement('div'); d.className = 'gcard'; d.dataset.id = p.id; d.dataset.ar = ar;
    var num = (p.code || '').replace(/\D/g, '').replace(/^0(?=\d\d)/, '');
    d.innerHTML = '<a class="gimg" href="#product-' + p.id + '" style="aspect-ratio:1/' + ar + '" aria-label="' + esc(p.name + ', ' + money(p.price)) + '"><img class="snap a" alt="" hidden><img class="snap b" alt="" hidden></a>'
      + '<div class="ginfo"><span class="gnum">[' + esc(num) + ']</span><a class="gname" href="#product-' + p.id + '" tabindex="-1">' + esc(p.name) + '</a></div>';
    return d;
  }
  // first a straight-on render, then a closer second angle that shows on hover; each sized to its tile's shape
  function paintCards(root){
    var cs = root.querySelectorAll('.gcard');
    cs.forEach(function(c){ var h = Math.round(720 * c.dataset.ar); fillImg(c.querySelector('.a'), c.dataset.id, {w:720, h:h, dist:16.5}); });
    cs.forEach(function(c){ var h = Math.round(720 * c.dataset.ar); fillImg(c.querySelector('.b'), c.dataset.id, {w:720, h:h, ay:1.3, ax:-.4, dist:16.5}); });
  }
  // rows of three with mixed widths (flex share) and shapes (height ÷ width), cycling like a contact sheet
  var ROWS = [
    [[24, 1.29], [30, 1.29], [46, .72]],
    [[29, 1.05], [43, .74], [28, 1.25]],
    [[40, .8], [26, 1.3], [34, 1]]
  ];

  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-add]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var p = product(b.dataset.add); addToCart(p.id, p.finishes ? 'polished' : null, p.sizes ? 'US 9' : null);
  });

  /* ---------- home / shop ---------- */
  var cat = 'all';
  CATS.forEach(function(c){ var b = document.createElement('button'); b.type = 'button'; b.textContent = c[1]; b.dataset.c = c[0]; b.onclick = function(){ location.hash = c[0] === 'all' ? 'shop' : 'shop-' + c[0]; }; $('catChips').appendChild(b); });
  function list(){ return PRODUCTS.filter(function(p){ return cat === 'all' || p.cat === cat; }); }
  function renderShop(){
    var L = list();
    $('catChips').querySelectorAll('button').forEach(function(b){ b.setAttribute('aria-pressed', b.dataset.c === cat); });
    Viewer.unmount(); $('grid').innerHTML = '';
    for (var i = 0, r = 0; i < L.length; i += 3, r++){
      var row = document.createElement('div'), pat = ROWS[r % ROWS.length]; row.className = 'grow';
      L.slice(i, i + 3).forEach(function(p, k){ var c = card(p, pat[k][1]); c.style.flexGrow = pat[k][0]; row.appendChild(c); });
      $('grid').appendChild(row);
    }
    after(function(){ paintCards($('grid')); });
  }

  function postCard(p){ return '<a class="pcard" href="#post-' + p.id + '"><div class="plate">' + plateHTML() + '</div><div style="display:flex;justify-content:space-between;gap:8px"><span class="mono">' + esc(p.tag) + ' · ' + esc(p.date) + '</span><span class="mono" style="color:var(--accent)">Draft</span></div><b>' + esc(p.title) + '</b><span class="small">' + esc(p.dek) + '</span></a>'; }
  var coverSalt = (Math.random()*1e6)|0;
  function cover(cv, p){ if (cv.offsetParent === null) return; KS.fit(cv, 1.5); Covers.draw(cv, p, coverSalt); }
  function paintPosts(root, L){ root.querySelectorAll('.pcard').forEach(function(c, i){ cover(c.querySelector('canvas'), L[i]); }); }

  // hero
  var hc = $('heroCv'), hero = KS.create(hc, {palette:'echo', layout:'ring', count:9, seed:4, size:1.2, spread:1.1, cx:.5, cy:.5, spin:.00005});
  var ptr = {x:.5, y:.5, s:0}, tgt = {x:.5, y:.5, s:0}, heroOn = true, last = 0;
  hc.addEventListener('pointermove', function(e){ var r = hc.getBoundingClientRect(); tgt.x = (e.clientX - r.left) / r.width; tgt.y = (e.clientY - r.top) / r.height; tgt.s = 1; });
  hc.addEventListener('pointerleave', function(){ tgt.s = 0; });
  if ('IntersectionObserver' in window) new IntersectionObserver(function(es){ heroOn = es[0].isIntersecting; }).observe(hc);
  function heroFrame(t){
    requestAnimationFrame(heroFrame);
    if (!heroOn || page !== 'home' || t - last < 33) return; last = t;
    ptr.x += (tgt.x - ptr.x)*.08; ptr.y += (tgt.y - ptr.y)*.08; ptr.s += (tgt.s - ptr.s)*.05;
    var sp = Math.max(0, Math.min(1, (window.scrollY || 0) / (hc.clientHeight || 1)));
    hero.set({pointer: ptr.s > .01 ? {x:ptr.x, y:ptr.y, s:ptr.s} : null, veil:.1 + sp*.45, spread:1.1 + sp*.25}); hero.render(RM ? 0 : t);
  }
  requestAnimationFrame(heroFrame);

  // the footer mark lines up under "Shop the collection": its column takes the button's width (and, on phones, its left edge)
  function enterHome(){ after(function(){ KS.fit(hc, 1.25); hero.render(0); }); }

  /* ---------- product page: big still or live 3D on the left, details on the right, more views on scroll ---------- */
  var cur = null, curFinish = 'polished', curSize = null, mediaMode = 'images';
  var RING_MM = {'US 5':'15.7', 'US 6':'16.5', 'US 7':'17.3', 'US 8':'18.1', 'US 9':'19.0', 'US 10':'19.8', 'US 11':'20.6', 'US 12':'21.4'};
  function renderMedia(){
    var p = cur;
    $('mImages').setAttribute('aria-pressed', mediaMode === 'images'); $('m3d').setAttribute('aria-pressed', mediaMode === '3d');
    $('mImagesView').hidden = mediaMode !== 'images'; $('m3dView').hidden = mediaMode !== '3d';
    if (mediaMode === 'images'){
      Viewer.unmount();
      var img = $('pMainImg'); img.alt = p.name + ' in ' + finishName(curFinish).toLowerCase(); fillImg(img, p.id, {w:1000, h:960, finish:curFinish});
    } else {
      $('noGL').hidden = GL;
      after(function(){ if (GL){ Viewer.mount($('p3dHost')); Viewer.finish(curFinish); if (Viewer.current() !== p.id) Viewer.show(p.id); Viewer.inspect(false); } });
    }
  }
  // scrolling down shows the object large and close up, one angle after another
  function renderDetails(){
    var p = cur, D = [{ay:.85, ax:-.3, dist:10.5, cap:'Three-quarter'}, {ay:1.5, ax:-.05, dist:8, cap:'Profile'}, {detail:true, cap:'The cobalt part'}, {ax:-1.15, ay:.3, dist:9, cap:'From above'}, {ay:-.6, ax:.35, dist:7, cap:'Edge and finish'}, {ay:2.7, ax:-.25, dist:12, cap:'From the back'}];
    document.querySelectorAll('#pGal [data-d]').forEach(function(t){ var d = D[+t.dataset.d]; t.innerHTML = '<div class="plate clean"><img class="snap" alt="' + esc(p.name + ', ' + d.cap.toLowerCase()) + '" hidden></div>'; });
    after(function(){ document.querySelectorAll('#pGal [data-d]').forEach(function(t){
      var r = t.getBoundingClientRect(), k = window.innerWidth < 600 ? 800 : 1300, w = k, h = Math.round(k * (r.height / (r.width || 1)) || k);
      var o = Object.assign({w:w, h:h, finish:curFinish}, D[+t.dataset.d]); delete o.cap; fillImg(t.querySelector('img'), p.id, o); }); });
  }
  function renderSide(){
    var p = cur;
    $('pSizeWrap').innerHTML = p.sizes ? p.sizes.map(function(s){ return '<button type="button" data-s="' + esc(s) + '" aria-pressed="' + (s === curSize) + '">' + esc(s) + '</button>'; }).join('') : '';
  }
  $('pSizeWrap').addEventListener('click', function(e){ var b = e.target.closest('[data-s]'); if (!b) return; curSize = b.dataset.s; $('pSizeWrap').querySelectorAll('[data-s]').forEach(function(x){ x.setAttribute('aria-pressed', x === b); }); });
  $('mImages').onclick = function(){ mediaMode = 'images'; renderMedia(); };
  $('m3d').onclick = function(){ mediaMode = '3d'; renderMedia(); };
  $('zIn').onclick = function(){ Viewer.zoomBy(.85); }; $('zOut').onclick = function(){ Viewer.zoomBy(1.18); };
;
  $('pAdd').onclick = function(e){ e.stopPropagation(); if (cur.sizes && !curSize){ toast('Choose a size first'); $('pSizeWrap').querySelector('button').focus(); return; } addToCart(cur.id, curFinish, cur.sizes ? curSize : null); };
  // Product information / Shipping & returns: the open panel folds shut while the other unfolds, as on UVU
  var TABS = [['tabInfo', 'panInfo'], ['tabShip', 'panShip']], tabBusy = false;
  function openTab(id, instant){
    var from = TABS.filter(function(t){ return !$(t[1]).hidden; })[0], to = TABS.filter(function(t){ return t[0] === id; })[0];
    TABS.forEach(function(t){ var on = t === to; $(t[0]).setAttribute('aria-selected', on); $(t[0]).tabIndex = on ? 0 : -1; });
    if (!from || from === to) return;
    var a = $(from[1]), b = $(to[1]);
    if (instant || tabBusy || matchMedia('(prefers-reduced-motion: reduce)').matches){ a.hidden = true; b.hidden = false; a.style.height = b.style.height = ''; return; }
    tabBusy = true;
    var h = a.offsetHeight; b.hidden = false; var h2 = b.offsetHeight;
    a.style.height = h + 'px'; b.style.height = '0px'; a.offsetHeight;
    a.style.height = '0px'; b.style.height = h2 + 'px';
    setTimeout(function(){ a.hidden = true; a.style.height = b.style.height = ''; tabBusy = false; }, 420);
  }
  TABS.forEach(function(t, i){
    $(t[0]).onclick = function(){ openTab(t[0]); };
    $(t[0]).onkeydown = function(e){ if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return; var n = TABS[(i + 1) % 2][0]; openTab(n); $(n).focus(); };
  });

  function enterProduct(id){
    var p = product(id); if (!p){ location.hash = 'shop'; return; }
    cur = p; curFinish = 'polished'; curSize = null; mediaMode = 'images';
    $('pNum').textContent = '[' + (p.code || '').replace(/\D/g, '').replace(/^0(?=\d\d)/, '') + ']';
    $('pName').textContent = p.name; $('pPrice').textContent = money(p.price);
    $('pCopy').textContent = p.copy;
    $('pSpec').innerHTML = [['Part', p.code]].concat(p.spec).map(function(r){ return '<li>' + esc(r[0]) + ': ' + esc(r[1]) + '</li>'; }).join('');
    $('pSizeChartWrap').hidden = !p.sizes;
    $('pSizeChart').innerHTML = p.sizes ? '<thead><tr><th>Size</th><th>Inside diameter</th></tr></thead><tbody>' + p.sizes.map(function(s){ return '<tr><td>' + esc(s) + '</td><td>' + (RING_MM[s] || '—') + ' mm</td></tr>'; }).join('') + '</tbody>' : '';
    openTab('tabInfo', true);
    renderSide(); renderMedia(); renderDetails();
  }

  /* ---------- journal ---------- */
  var topic = 'All';
  var TOPICS = ['All'].concat(POSTS.map(function(p){ return p.tag; }).filter(function(t, i, a){ return a.indexOf(t) === i; }));
  TOPICS.forEach(function(t){ var b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = t; b.onclick = function(){ topic = t; renderJournal(); }; $('jChips').appendChild(b); });
  $('jShuffle').onclick = function(){ coverSalt = (Math.random()*1e6)|0; renderJournal(); };
  function renderJournal(){
    var L = POSTS.filter(function(p){ return topic === 'All' || p.tag === topic; });
    $('jChips').querySelectorAll('.chip').forEach(function(b){ b.setAttribute('aria-pressed', b.textContent === topic); });
    $('jCount').textContent = L.length + (L.length === 1 ? ' post' : ' posts');
    $('posts').innerHTML = L.map(postCard).join(''); after(function(){ paintPosts($('posts'), L); });
  }
  /* ---------- contact ---------- */
  $('cForm').addEventListener('submit', function(e){
    e.preventDefault();
    var miss = ['cTopic', 'cName', 'cEmail', 'cMsg'].filter(function(id){ return !$(id).value.trim(); });
    var badMail = $('cEmail').value.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test($('cEmail').value.trim());
    ['cTopic', 'cName', 'cEmail', 'cMsg'].forEach(function(id){ $(id).setAttribute('aria-invalid', miss.indexOf(id) > -1 || (id === 'cEmail' && badMail)); });
    if (miss.length){ $('cNote').textContent = 'Fill in the topic, your name, email and a message.'; $(miss[0]).focus(); return; }
    if (badMail){ $('cNote').textContent = 'Enter an email address like name@example.com.'; $('cEmail').focus(); return; }
    $('cNote').textContent = 'Thanks. The form isn\'t connected yet, so nothing was sent. Email us directly for now.';
  });
  function enterPost(id){
    var p = post(id); if (!p){ location.hash = 'journal'; return; }
    $('postTag').textContent = p.tag;
    var h = '<span class="mono">' + esc(p.tag) + ' · ' + esc(p.date) + ' · <span style="color:var(--accent)">Draft</span></span><h1 style="margin-top:12px">' + esc(p.title) + '</h1><p class="dek">' + esc(p.dek) + '</p><div class="plate hero-art" data-art="-1">' + plateHTML() + '</div><div class="body">';
    p.body.forEach(function(b, i){
      if (b.p) h += '<p>' + esc(b.p) + '</p>';
      else if (b.h) h += '<h3>' + esc(b.h) + '</h3>';
      else if (b.quote) h += '<blockquote>' + esc(b.quote) + '</blockquote>';
      else { var paper = !!b.wire; h += '<figure class="' + (paper ? 'paper' : '') + '"><div class="plate" data-art="' + i + '">' + (paper ? '' : plateHTML()) + (b.art ? '' : '<img class="snap" alt="" hidden>') + '</div><figcaption class="small">' + esc(b.cap) + '</figcaption></figure>'; }
    });
    if (p.product){ var pr = product(p.product); h += '<div class="buy" style="margin-top:8px"><span class="lab">In the shop</span><div style="display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap"><b style="font:700 22px/1.1 var(--f-display)">' + esc(pr.name) + ' · ' + money(pr.price) + '</b><a class="btn" href="#product-' + pr.id + '">View object</a></div></div>'; }
    h += '</div>'; $('article').innerHTML = h;
    after(function(){
      $('article').querySelectorAll('[data-art]').forEach(function(el){
        var i = +el.dataset.art, b = i < 0 ? {art:p.art} : p.body[i], cv = el.querySelector('canvas'), img = el.querySelector('img');
        if (cv && i < 0) cover(cv, p); else if (cv) paint(cv, b.art || Object.assign({}, product(b.render || b.detail).art, {veil:.2}));
        if (img){ var id = b.wire || b.render || b.detail; img.alt = b.cap; fillImg(img, id, {w:1100, h:700, wire:!!b.wire, detail:!!b.detail, ax:b.wire ? -.2 : 0, ay:b.wire ? .3 : 0}); }
      });
    });
    var more = POSTS.filter(function(x){ return x.id !== id; }).slice(0, 3); $('postMore').innerHTML = more.map(postCard).join(''); after(function(){ paintPosts($('postMore'), more); });
  }

  /* ---------- spinning chrome sphere (footer): the worn ball photo wraps the sphere and turns under fixed studio reflections ---------- */
  (function(){
    var el = $('spinLogo'), T = THREE; if (!el) return;
    var SRC = import.meta.env.BASE_URL + 'chrome-sphere.jpg';
    var fallback = '<img src="' + SRC + '" alt="" style="width:100%;height:100%;object-fit:contain">';
    if (!T){ el.innerHTML = fallback; return; }
    var rd; try { rd = new T.WebGLRenderer({antialias:true, alpha:true}); } catch (e) { el.innerHTML = fallback; return; }
    rd.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); rd.outputEncoding = T.sRGBEncoding; rd.toneMapping = T.ACESFilmicToneMapping; rd.toneMappingExposure = 1.1;
    el.appendChild(rd.domElement); rd.domElement.style.width = '100%'; rd.domElement.style.height = '100%';
    var scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, .1, 50); cam.position.set(0, 0, 5.6);
    // a soft studio: bright softboxes, mid-grey floor, so the worn steel reads like the photo
    var ec = document.createElement('canvas'); ec.width = 1024; ec.height = 512; var x = ec.getContext('2d');
    var gr = x.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.35, '#dcdce0'); gr.addColorStop(.5, '#a2a2aa'); gr.addColorStop(.62, '#6e6e76'); gr.addColorStop(1, '#bdbdc4'); x.fillStyle = gr; x.fillRect(0, 0, 1024, 512);
    x.fillStyle = '#ffffff'; [[60, 70, 180, 60], [420, 40, 90, 150], [700, 90, 230, 50], [880, 300, 60, 120]].forEach(function(b){ x.fillRect(b[0], b[1], b[2], b[3]); });
    x.fillStyle = '#4a4a52'; x.fillRect(300, 120, 40, 330); x.fillStyle = '#ffffff'; x.fillRect(0, 230, 1024, 14);
    var et = new T.CanvasTexture(ec); et.mapping = T.EquirectangularReflectionMapping; et.encoding = T.sRGBEncoding;
    scene.environment = new T.PMREMGenerator(rd).fromEquirectangular(et).texture;
    // crop the ball out of the photo and mirror it side by side, so it wraps the sphere with no seam
    var g = new T.Group(), chrome = new T.MeshStandardMaterial({color:0xffffff, metalness:1, roughness:.28, envMapIntensity:1.9});
    var ball = new T.Mesh(new T.SphereGeometry(1.05, 96, 64), chrome); g.add(ball);
    var im = new Image(); im.onload = function(){
      var c = document.createElement('canvas'); c.width = 1024; c.height = 512; var cx = c.getContext('2d'), sx = im.width*.07, sw = im.width*.86;
      cx.drawImage(im, sx, sx, sw, sw, 0, 0, 512, 512); cx.save(); cx.translate(1024, 0); cx.scale(-1, 1); cx.drawImage(im, sx, sx, sw, sw, 0, 0, 512, 512); cx.restore();
      var tx = new T.CanvasTexture(c); tx.encoding = T.sRGBEncoding; tx.anisotropy = 4;
      chrome.map = tx; chrome.bumpMap = tx; chrome.bumpScale = .012; chrome.needsUpdate = true;
    };
    im.src = SRC;
    scene.add(g);
    function size(){ var w = el.clientWidth, h = el.clientHeight; if (!w) return; rd.setSize(w, h, false); cam.aspect = w/h; cam.updateProjectionMatrix(); }
    size(); window.addEventListener('resize', size);
    var on = true; if ('IntersectionObserver' in window) new IntersectionObserver(function(es){ on = es[0].isIntersecting; }).observe(el);
    // drag to spin it; let go and it coasts, then eases back into its slow idle turn
    var AUTO = RM ? 0 : .0075, vy = AUTO, vx = 0, drag = null;
    g.rotation.set(.18, .6, 0);
    el.addEventListener('pointerdown', function(e){ drag = {x:e.clientX, y:e.clientY, t:performance.now()}; vy = vx = 0; el.setPointerCapture(e.pointerId); el.classList.add('grab'); e.preventDefault(); });
    el.addEventListener('pointermove', function(e){ if (!drag) return;
      var now = performance.now(), dt = Math.max(8, now - drag.t), k = 3.2 / (el.clientWidth || 72);
      var dy = (e.clientX - drag.x) * k, dx = (e.clientY - drag.y) * k;
      g.rotation.y += dy; g.rotation.x = Math.max(-1.2, Math.min(1.2, g.rotation.x + dx));
      vy = dy * 16 / dt; vx = dx * 16 / dt; drag = {x:e.clientX, y:e.clientY, t:now}; });
    function release(){ if (!drag) return; if (performance.now() - drag.t > 80) vy = vx = 0; drag = null; el.classList.remove('grab'); }
    el.addEventListener('pointerup', release); el.addEventListener('pointercancel', release);
    var last = 0;
    function frame(t){ requestAnimationFrame(frame); var dt = last ? Math.min(3, (t - last) / 16.7) : 1; last = t; if (!on || document.hidden) return;
      if (!drag){
        vy += (AUTO - vy) * .03 * dt; vx *= Math.pow(.92, dt);
        g.rotation.y += vy * dt; g.rotation.x = Math.max(-1.2, Math.min(1.2, g.rotation.x + vx * dt));
        g.rotation.x += (.18 - g.rotation.x) * .01 * dt;
      }
      rd.render(scene, cam); }
    requestAnimationFrame(frame);
  })();

  /* ---------- outside links: degattis radio lives on Spotify ---------- */
  document.querySelectorAll('[data-link]').forEach(function(el){
    var url = LINKS[el.dataset.link];
    if (url){ el.href = url; return; }
    el.removeAttribute('href'); el.removeAttribute('target'); el.setAttribute('aria-disabled', 'true');
    el.classList.add('soon'); if (el.classList.contains('flink')){ el.title = 'Coming soon'; return; }
    if (el.classList.contains('spotify')) el.textContent = 'degattis radio on Spotify · coming soon';
    else { var s = el.querySelector('.small'); if (s) s.textContent = 'A new playlist every two weeks · coming soon'; }
  });

  /* ---------- footer: date and live New York time, newsletter ---------- */
  var fmtDate = new Intl.DateTimeFormat('en-GB', {timeZone:'America/New_York', weekday:'long', day:'2-digit', month:'short', year:'numeric'});
  var fmtTime = new Intl.DateTimeFormat('en-GB', {timeZone:'America/New_York', hour:'2-digit', minute:'2-digit', second:'2-digit', hour12:false});
  function tick(){ var n = new Date(); $('fDate').textContent = fmtDate.format(n).toUpperCase(); $('fDate').setAttribute('datetime', n.toISOString()); $('fTime').textContent = fmtTime.format(n) + ' ET'; }
  tick(); setInterval(tick, 1000);
  // mailing list (home hero)
  $('fnl').addEventListener('submit', function(e){ e.preventDefault(); var v = $('fnlEmail').value.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)){ toast('Enter an email like name@example.com'); $('fnlEmail').focus(); return; }
    $('fnlEmail').value = ''; toast('Thanks. Sign-up isn\'t connected yet, so nothing was saved.'); });

  /* ---------- closed-page sign-up: Mailchimp's JSONP endpoint, so it works on a static host and stays on the page ---------- */
  (function(){
    var form = $('csub'); if (!form) return;
    var msg = $('csubMsg'), btn = $('csubGo'), input = $('csubEmail'), n = 0;
    function say(t, ok){ msg.textContent = t; msg.classList.toggle('bad', !ok); }
    form.addEventListener('submit', function(e){
      e.preventDefault();
      var v = input.value.trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)){ say('Enter an email like name@example.com.', false); input.focus(); return; }
      if ($('csubTrap').value) return;                                   // a bot filled the hidden field
      if (!MAILCHIMP){ say('Sign-up isn\'t connected yet, so nothing was saved.', false); return; }
      var url = MAILCHIMP.replace(/&amp;/g, '&'), u = url.match(/[?&]u=([^&]+)/), id = url.match(/[?&]id=([^&]+)/), cb = 'dgsMc' + (++n) + Date.now();
      var sc = document.createElement('script'), done = false;
      function finish(){ done = true; btn.disabled = false; btn.textContent = 'Subscribe'; delete window[cb]; sc.remove(); }
      window[cb] = function(r){
        finish();
        if (r && r.result === 'success'){ input.value = ''; say('You\'re on the list. Check your inbox to confirm.', true); return; }
        var t = String((r && r.msg) || '').replace(/<[^>]*>/g, '').replace(/^\d+\s*-\s*/, '');
        say(/already subscribed/i.test(t) ? 'You\'re already on the list.' : (t || 'Something went wrong. Please try again.'), /already subscribed/i.test(t));
      };
      btn.disabled = true; btn.textContent = 'Subscribing…'; say('', true);
      sc.src = url.replace('/post?', '/post-json?') + '&EMAIL=' + encodeURIComponent(v) + (u && id ? '&b_' + u[1] + '_' + id[1] + '=' : '') + '&c=' + cb;
      sc.onerror = function(){ if (!done){ finish(); say('Couldn\'t reach the sign-up service. Please try again.', false); } };
      setTimeout(function(){ if (!done){ finish(); say('Couldn\'t reach the sign-up service. Please try again.', false); } }, 12000);
      document.head.appendChild(sc);
    });
  })();

  /* ---------- preview login (closed home page) and lock ---------- */
  (function(){
    var f = $('cpass'), inp = $('cpassIn'), msg = $('cpassMsg'), lock = $('pvLock');
    if (PREVIEW_ON){ lock.hidden = false; }
    lock.addEventListener('click', function(){
      try { localStorage.removeItem(PV_KEY); } catch (e){}
      location.replace(location.pathname + location.search);
    });
    if (!f) return;
    function say(t){ msg.textContent = t; }
    f.addEventListener('submit', function(e){
      e.preventDefault();
      var pw = inp.value;
      if (!pw){ say('Enter the password.'); return; }
      if (!PREVIEW_HASH){ say('No preview password is set yet.'); return; }
      if (!(window.crypto && crypto.subtle)){ say('This browser can\'t check the password.'); return; }
      crypto.subtle.digest('SHA-256', new TextEncoder().encode(pw)).then(function(buf){
        var hex = Array.prototype.map.call(new Uint8Array(buf), function(b){ return ('0' + b.toString(16)).slice(-2); }).join('');
        if (hex !== PREVIEW_HASH){ inp.value = ''; say('Wrong password.'); return; }
        try { localStorage.setItem(PV_KEY, hex); } catch (err){ say('Couldn\'t save the login in this browser.'); return; }
        location.replace(location.pathname + location.search);
      });
    });
  })();

  /* ---------- router ---------- */
  var page = null, prevPage = null;
  if (CLOSED) document.body.classList.add('closed');
  function route(){
    var h = (location.hash || '').slice(1), next = 'home', arg = null;
    // closed: any page link lands on the home page instead
    if (CLOSED && h && h !== 'privacy' && h !== 'terms'){ history.replaceState(null, '', location.pathname + location.search); h = ''; }
    if (h.indexOf('product-') === 0){ next = 'product'; arg = h.slice(8); }
    else if (h.indexOf('post-') === 0){ next = 'post'; arg = h.slice(5); }
    else if (h.indexOf('shop-') === 0){ next = 'shop'; var c0 = h.slice(5); if (CATS.some(function(c){ return c[0] === c0; })) cat = c0; }
    else if (h === 'shop'){ next = 'shop'; cat = 'all'; }
    else if (h === 'journal' || h === 'about' || h === 'contact' || h === 'cart' || h === 'terms' || h === 'privacy' || h === 'account') next = h;
    Viewer.unmount();
    document.querySelectorAll('[data-page]').forEach(function(el){ el.hidden = el.dataset.page !== next; });
    document.querySelectorAll('[data-nav]').forEach(function(a){ var on = a.dataset.nav === next || ((next === 'product' || next === 'shop') && a.dataset.nav === 'shop') || (next === 'post' && a.dataset.nav === 'journal'); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    document.body.classList.toggle('onhero', next === 'home');
    var prev = page; prevPage = prev; page = next; closeMini();
    if (next === 'home') enterHome(); else if (next === 'shop') renderShop(); else if (next === 'product') enterProduct(arg); else if (next === 'journal') renderJournal(); else if (next === 'post') enterPost(arg); else if (next === 'cart') renderCartPage();
    window.scrollTo(0, 0);
  }
  try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (e) {}
  window.addEventListener('hashchange', route);
  // clicking Shop or the logo while already on #shop changes no hash, so scroll up here
  document.addEventListener('click', function(e){ var l = e.target.closest('a[href="#shop"]'); if (l && location.hash === '#shop'){ e.preventDefault(); toTop(); } });
  // smooth where it can animate; instant with reduced motion or in a background tab
  function toTop(){ window.scrollTo({top:0, behavior: RM || document.visibilityState !== 'visible' ? 'auto' : 'smooth'}); }
  var rt; window.addEventListener('resize', function(){ clearTimeout(rt); rt = setTimeout(function(){
    if (page === 'home'){ KS.fit(hc, 1.25); }
    if (page === 'shop') paintCards($('grid'));
  }, 180); });
  renderCart(); route();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ if (page === 'home') KS.fit(hc, 1.25); });
})();
