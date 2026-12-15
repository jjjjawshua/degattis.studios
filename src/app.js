import { FINISHES, PRODUCTS, product, LINKS, CLOSED as SITE_CLOSED, MAILCHIMP, PREVIEW_HASH } from './data.js';
import { Viewer } from './viewer.js';
import { createDrawing } from './art/drawing.js';
import { WEEK } from './art/week.js';
import { startClock } from './clock.js';

(function(){
  'use strict';
  function $(id){ return document.getElementById(id); }
  function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function money(n){ return '$' + n.toFixed(0); }
  var MAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

  /* ---------- preview password: the right one opens a closed site in this browser ---------- */
  var PV_KEY = 'dgsPreview';
  function pvGet(){ try { return localStorage.getItem(PV_KEY); } catch (e){ return null; } }
  var PREVIEW_ON = !!(SITE_CLOSED && PREVIEW_HASH && pvGet() === PREVIEW_HASH);
  var CLOSED = SITE_CLOSED && !PREVIEW_ON;
  function reloadHome(){ location.replace(location.pathname + location.search); }

  /* ---------- render snapshots: cached, drawn one at a time so the page stays responsive ---------- */
  var GL = !CLOSED && Viewer.available();
  var snaps = {}, queue = [], busy = false;
  function pump(){
    if (busy || !queue.length) return; busy = true;
    setTimeout(function(){
      var j = queue.shift();
      if (j.img.isConnected){ if (!(j.k in snaps)) snaps[j.k] = Viewer.snapshot(j.id, j.o); put(j.img, snaps[j.k]); }
      busy = false; pump();
    }, 0);
  }
  function put(img, url){ if (url) img.src = url; }
  function fill(img, id, o){
    if (!GL) return;
    var k = id + '|' + JSON.stringify(o);
    if (k in snaps) put(img, snaps[k]); else { queue.push({img:img, id:id, o:o, k:k}); pump(); }
  }
  function fillAll(root, o){ root.querySelectorAll('img[data-id]').forEach(function(img){ fill(img, img.dataset.id, o); }); }

  var tt; function toast(msg){ var t = $('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(function(){ t.classList.remove('on'); }, 2200); }

  /* ---------- cart ---------- */
  var cart = [];
  try { cart = JSON.parse(localStorage.getItem('kram-cart') || '[]') || []; } catch (e) { cart = []; }
  cart = cart.filter(function(it){ return product(it.id); });
  function finishName(id){ var f = FINISHES.filter(function(x){ return x.id === id; })[0]; return f ? f.name : ''; }
  function option(it){ return [it.finish ? finishName(it.finish) : '', it.size || ''].filter(Boolean).join(', '); }
  function cartChanged(){
    try { localStorage.setItem('kram-cart', JSON.stringify(cart)); } catch (e) {}
    countCart(); if (page === 'cart') renderCart();
  }
  function countCart(){ var n = cart.reduce(function(a, it){ return a + it.qty; }, 0); $('cartCount').textContent = n ? ' (' + n + ')' : ''; }
  function addToCart(p, size){
    var finish = p.finishes ? 'polished' : null, key = p.id + '|' + (finish || '') + '|' + (size || '');
    var hit = cart.filter(function(x){ return x.key === key; })[0];
    if (hit) hit.qty++; else cart.push({key:key, id:p.id, finish:finish, size:size || null, qty:1});
    cartChanged(); toast('added ' + p.name);
  }
  function renderCart(){
    $('cartNote').textContent = '';
    if (!cart.length){ $('cartRows').innerHTML = '<p>your cart is empty. <a href="#shop">go to the shop</a></p>'; return; }
    var sub = 0;
    $('cartRows').innerHTML = cart.map(function(it, i){
      var p = product(it.id); sub += p.price*it.qty;
      return '<div class="crow"><img data-id="' + p.id + '" alt=""><div><a href="#product-' + p.id + '">' + esc(p.name) + '</a><p class="soft">' + esc(option(it)) + '</p></div>'
        + '<div class="qty"><button type="button" data-q="-1" data-i="' + i + '" aria-label="One less ' + esc(p.name) + '">-</button><span>' + it.qty + '</span><button type="button" data-q="1" data-i="' + i + '" aria-label="One more ' + esc(p.name) + '">+</button></div>'
        + '<span class="r">' + money(p.price*it.qty) + '</span></div>';
    }).join('') + '<div class="ctotal"><span>subtotal</span><span>' + money(sub) + '</span></div><button class="bar" type="button" id="checkout">checkout</button>';
    fillAll($('cartRows'), {w:200, h:200, dist:15});
  }
  $('cartRows').addEventListener('click', function(e){
    var b = e.target.closest('[data-q]');
    if (b){ var i = +b.dataset.i, q = b.dataset.q; cart[i].qty = Math.min(99, cart[i].qty + +q); if (cart[i].qty < 1) cart.splice(i, 1); cartChanged();
      var again = $('cartRows').querySelector('[data-i="' + i + '"][data-q="' + q + '"]'); if (again) again.focus(); }
    if (e.target.closest('#checkout')) $('cartNote').textContent = 'checkout isn\'t connected yet, so nothing was charged.';
  });

  /* ---------- home: a different drawing each day; and the clock at the bottom right of every page ---------- */
  var drawing = createDrawing($('art')), asked = (new URLSearchParams(location.search).get('day') || '').toLowerCase();   // ?day=friday shows that day's drawing
  startClock($('clock'), function(today){ drawing.show(WEEK[asked] || WEEK[today]); });

  /* ---------- archive: images only; a piece opens with more views and a small description ---------- */
  function renderArchive(){
    if (!$('archiveGrid').children.length) $('archiveGrid').innerHTML = PRODUCTS.map(function(p){
      return '<a class="tile" href="#archive-' + p.id + '"><img data-id="' + p.id + '" alt="' + esc(p.name) + '"></a>'; }).join('');
    fillAll($('archiveGrid'), {w:480, h:640, ay:.7, ax:-.25, dist:19});
  }
  function renderPiece(id){
    var p = product(id);
    $('aName').textContent = p.name; $('aCopy').textContent = p.copy;
    $('aViews').innerHTML = VIEWS.map(function(v){ return '<div class="tile"><img alt="' + esc(p.name + ', ' + v[0]) + '"></div>'; }).join('');
    $('aViews').querySelectorAll('img').forEach(function(img, i){ fill(img, id, Object.assign({w:720, h:960}, VIEWS[i][1], VIEWS[i][1].detail ? {} : {dist:18})); });
  }

  /* ---------- shop ---------- */
  function renderShop(){
    if (!$('shopGrid').children.length) $('shopGrid').innerHTML = PRODUCTS.map(function(p){
      return '<a class="item" href="#product-' + p.id + '"><span class="tile"><img data-id="' + p.id + '" alt=""></span><span>' + esc(p.name) + '</span><span class="soft">' + money(p.price) + '</span></a>'; }).join('');
    fillAll($('shopGrid'), {w:560, h:616, dist:16});
  }

  /* ---------- product ---------- */
  var cur = null, curSize = null;
  var RING_MM = {'US 5':'15.7', 'US 6':'16.5', 'US 7':'17.3', 'US 8':'18.1', 'US 9':'19.0', 'US 10':'19.8', 'US 11':'20.6', 'US 12':'21.4'};
  var VIEWS = [['front', {dist:16}], ['three-quarter', {ay:.85, ax:-.3, dist:15}], ['profile', {ay:1.5, ax:-.05, dist:15}], ['the cobalt part', {detail:true}], ['from above', {ax:-1.15, ay:.3, dist:15}], ['from the back', {ay:2.7, ax:-.25, dist:15}]];
  function showView(i){
    var v = VIEWS[i], old = $('pMain'), img = old.cloneNode();   // a fresh image, so a late render of the last piece can't land here
    img.removeAttribute('src'); img.alt = cur.name + ', ' + v[0]; old.replaceWith(img);
    fill(img, cur.id, Object.assign({w:960, h:1296}, v[1]));
    $('pThumbs').querySelectorAll('button').forEach(function(b, k){ b.setAttribute('aria-pressed', k === i); });
  }
  function renderSizes(){ $('pSizes').innerHTML = (cur.sizes || []).map(function(s){ return '<button type="button" data-s="' + esc(s) + '" aria-pressed="' + (s === curSize) + '">' + esc(s) + '</button>'; }).join(''); }
  function renderProduct(id){
    cur = product(id); curSize = null;
    $('pName').textContent = cur.name; $('pPrice').textContent = money(cur.price); $('pCopy').textContent = cur.copy;
    $('pSpec').innerHTML = [['Part', cur.code]].concat(cur.spec).map(function(r){ return '<li>' + esc(r[0]) + ': ' + esc(r[1]) + '</li>'; }).join('');
    $('pSizeInfo').hidden = !cur.sizes;
    $('pSizeList').innerHTML = (cur.sizes || []).map(function(s){ return '<li>' + esc(s) + ': ' + (RING_MM[s] || '—') + ' mm</li>'; }).join('');
    renderSizes();
    $('pThumbs').innerHTML = VIEWS.map(function(v){ return '<button type="button" aria-label="' + v[0] + '"><img alt=""></button>'; }).join('');
    showView(0);
    $('pThumbs').querySelectorAll('img').forEach(function(img, i){ fill(img, cur.id, Object.assign({w:120, h:120}, VIEWS[i][1])); });
  }
  $('pThumbs').addEventListener('click', function(e){ var b = e.target.closest('button'); if (b) showView(Array.prototype.indexOf.call(this.children, b)); });
  $('pSizes').addEventListener('click', function(e){ var b = e.target.closest('[data-s]'); if (!b) return; curSize = b.dataset.s; this.querySelectorAll('[data-s]').forEach(function(x){ x.setAttribute('aria-pressed', x === b); }); });
  $('pAdd').onclick = function(){ if (cur.sizes && !curSize){ toast('choose a size first'); $('pSizes').querySelector('button').focus(); return; } addToCart(cur, curSize); };

  /* ---------- contact ---------- */
  $('cForm').addEventListener('submit', function(e){
    e.preventDefault();
    var need = ['cTopic', 'cName', 'cEmail', 'cMsg'], mail = $('cEmail').value.trim();
    var miss = need.filter(function(id){ return !$(id).value.trim(); }), badMail = mail && !MAIL_RE.test(mail);
    need.forEach(function(id){ $(id).setAttribute('aria-invalid', !!(miss.indexOf(id) > -1 || (id === 'cEmail' && badMail))); });
    if (miss.length){ $('cNote').textContent = 'fill in the topic, your name, email and a message.'; $(miss[0]).focus(); return; }
    if (badMail){ $('cNote').textContent = 'enter an email address like name@example.com.'; $('cEmail').focus(); return; }
    $('cNote').textContent = 'the form isn\'t connected yet, so nothing was sent. email us directly for now.';
  });

  /* ---------- sign-ups: Mailchimp's JSONP endpoint, so they work on a static host and stay on the page ---------- */
  var mcN = 0;
  document.querySelectorAll('[data-signup]').forEach(function(form){
    var msg = form.querySelector('.msg'), btn = form.querySelector('button'), input = form.querySelector('input[type=email]'), trap = form.querySelector('[data-trap]');
    function say(t, ok){ msg.textContent = t; msg.classList.toggle('bad', !ok); }
    form.addEventListener('submit', function(e){
      e.preventDefault();
      var v = input.value.trim();
      if (!MAIL_RE.test(v)){ say('enter an email like name@example.com.', false); input.focus(); return; }
      if (trap.value) return;                                            // a bot filled the hidden field
      if (!MAILCHIMP){ say('sign-up isn\'t connected yet, so nothing was saved.', false); return; }
      var u = MAILCHIMP.match(/[?&]u=([^&]+)/), id = MAILCHIMP.match(/[?&]id=([^&]+)/), cb = 'dgsMc' + (++mcN) + Date.now();
      var sc = document.createElement('script'), done = false;
      function finish(){ done = true; btn.disabled = false; btn.textContent = 'submit'; delete window[cb]; sc.remove(); }
      function fail(){ if (!done){ finish(); say('couldn\'t reach the sign-up service. please try again.', false); } }
      window[cb] = function(r){
        finish();
        if (r && r.result === 'success'){ input.value = ''; say('you\'re on the list. check your inbox to confirm.', true); return; }
        var t = String((r && r.msg) || '').replace(/<[^>]*>/g, '').replace(/^\d+\s*-\s*/, ''), already = /already subscribed/i.test(t);
        say(already ? 'you\'re already on the list.' : (t || 'something went wrong. please try again.'), already);
      };
      btn.disabled = true; btn.textContent = 'sending'; say('', true);
      sc.src = MAILCHIMP.replace('/post?', '/post-json?') + '&EMAIL=' + encodeURIComponent(v) + (u && id ? '&b_' + u[1] + '_' + id[1] + '=' : '') + '&c=' + cb;
      sc.onerror = fail; setTimeout(fail, 12000);
      document.head.appendChild(sc);
    });
  });

  /* ---------- preview login (closed page) and lock ---------- */
  $('pvLock').hidden = !PREVIEW_ON;
  $('pvLock').addEventListener('click', function(){ try { localStorage.removeItem(PV_KEY); } catch (e){} reloadHome(); });
  $('cpass').addEventListener('submit', function(e){
    e.preventDefault();
    var inp = $('cpassIn'), pw = inp.value;
    function say(t){ $('cpassMsg').textContent = t; }
    if (!pw){ say('enter the password.'); return; }
    if (!PREVIEW_HASH){ say('no preview password is set yet.'); return; }
    if (!(window.crypto && crypto.subtle)){ say('this browser can\'t check the password.'); return; }
    crypto.subtle.digest('SHA-256', new TextEncoder().encode(pw)).then(function(buf){
      var hex = Array.prototype.map.call(new Uint8Array(buf), function(b){ return ('0' + b.toString(16)).slice(-2); }).join('');
      if (hex !== PREVIEW_HASH){ inp.value = ''; say('wrong password.'); return; }
      try { localStorage.setItem(PV_KEY, hex); } catch (err){ say('couldn\'t save the login in this browser.'); return; }
      reloadHome();
    });
  });

  document.querySelectorAll('[data-link]').forEach(function(a){ a.href = LINKS[a.dataset.link]; });

  /* ---------- router ---------- */
  var page = null;
  document.body.classList.toggle('closed', CLOSED);
  // privacy lives on the terms page; about is the old name for info
  var ALIAS = {about:'info', privacy:'terms', work:'archive'}, PAGES = ['info', 'archive', 'shop', 'terms', 'cart', 'contact'];
  var PARENT = {product:'shop', piece:'archive'};   // which list item a detail page belongs to
  function route(){
    var h = location.hash.slice(1), next = ALIAS[h] || h, arg = null;
    if (next.indexOf('product-') === 0 && product(next.slice(8))){ arg = next.slice(8); next = 'product'; }
    else if (next.indexOf('archive-') === 0 && product(next.slice(8))){ arg = next.slice(8); next = 'piece'; }
    else if (next.indexOf('shop-') === 0) next = 'shop';
    else if (PAGES.indexOf(next) < 0) next = 'home';
    if (CLOSED && next !== 'terms') next = 'closed';
    if ((next === 'home' || next === 'closed') && h) history.replaceState(null, '', location.pathname + location.search);
    page = next;
    document.querySelectorAll('[data-page]').forEach(function(el){ el.hidden = el.dataset.page !== next; });
    document.querySelectorAll('[data-nav]').forEach(function(a){ if (a.dataset.nav === (PARENT[next] || next)) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    if (next === 'home') drawing.start(); else drawing.stop();
    if (next === 'archive') renderArchive(); else if (next === 'piece') renderPiece(arg); else if (next === 'shop') renderShop(); else if (next === 'product') renderProduct(arg); else if (next === 'cart') renderCart();
    if (h === 'privacy') $('privacySec').scrollIntoView(); else window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);
  countCart(); route();
})();
