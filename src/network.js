/* Home page drawing: this season's pieces (ten at most) as a network. Every centre is a piece:
   weight = width of its burst, price = number of lines, longest side = height of its spike at the edge, number at the edge = grams.
   Pieces of one category sit along one branch; signals run between neighbours. */

// the branch each category grows along, in fractions of the drawing (crossing near the middle)
var BRANCHES = {
  carry:     [[.2, .13], [.33, .3], [.4, .45]],
  jewellery: [[.6, .12], [.82, .22], [.88, .4], [.62, .42]],
  desk:      [[.1, .72], [.27, .64], [.45, .66]],
  home:      [[.6, .68], [.7, .8], [.86, .88]]
};
function rng(a){ return function(){ a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function spec(p, key){ var r = p.spec.filter(function(s){ return s[0] === key; })[0]; return r ? r[1] : ''; }
function along(P, t){
  var L = P.slice(1).map(function(q, i){ return Math.hypot(q[0] - P[i][0], q[1] - P[i][1]); }), d = t * L.reduce(function(a, b){ return a + b; }, 0), i = 0;
  while (i < L.length - 1 && d > L[i]) d -= L[i++];
  var k = d / L[i]; return [P[i][0] + (P[i+1][0] - P[i][0])*k, P[i][1] + (P[i+1][1] - P[i][1])*k];
}

export function createNetwork(host, products, season, onOpen){
  var RM = matchMedia('(prefers-reduced-motion: reduce)').matches, FONT = '9px "Kode Mono",monospace';
  var cv = document.createElement('canvas'), g = cv.getContext('2d'), tip = document.createElement('span');
  tip.className = 'lk nettip'; tip.hidden = true; host.append(cv, tip);

  /* ---- nodes and links, the same on every visit, rearranged each season ---- */
  var r = rng(10 + season), nodes = [], links = [];
  Object.keys(BRANCHES).forEach(function(cat){
    var L = products.filter(function(p){ return p.cat === cat; });
    L.forEach(function(p, i){
      var at = along(BRANCHES[cat], L.length > 1 ? Math.min(1, Math.max(0, (i + (r() - .5)*.7) / (L.length - 1))) : .5);
      var grams = parseFloat((spec(p, 'Weight').match(/[\d.]+/) || [0])[0]), mm = Math.max.apply(0, (spec(p, 'Size').match(/\d+(\.\d+)?/g) || [20]).map(Number));
      nodes.push({p:p, u:at[0] + (r() - .5)*.05, v:at[1] + (r() - .5)*.05, grams:grams, weight:Math.sqrt((grams || 12) / 480), lines:Math.round(26 + p.price*.95), spike:Math.sqrt(Math.min(mm, 210) / 210), turn:r()*6.28, ph:r()*6.28, glow:0});
      if (i) links.push([nodes.length - 2, nodes.length - 1]);
    });
  });
  // join the branches at their shortest gaps until everything is one network
  var joined = nodes.length ? [nodes[0].p.cat] : [];
  for (;;){
    var pair = null, bd = 9;
    nodes.forEach(function(a, i){ if (joined.indexOf(a.p.cat) > -1) nodes.forEach(function(b, j){ var d = Math.hypot(a.u - b.u, a.v - b.v); if (joined.indexOf(b.p.cat) < 0 && d < bd){ bd = d; pair = [i, j]; } }); });
    if (!pair) break; links.push(pair); joined.push(nodes[pair[1]].p.cat);
  }
  // uneven lines: each burst leans out in a few directions, and every line has its own length and a slightly loose angle
  nodes.forEach(function(n, i){
    var q = rng(100*(10 + season) + i), a = q()*6.28, b = q()*6.28; n.rays = [];
    for (var k = 0; k < n.lines; k++){ var w = k/n.lines*6.28319, lean = .68 + .16*Math.sin(w*2 + a) + .12*Math.sin(w*3 + b); n.rays.push([w + (q() - .5)*9/n.lines, Math.max(.16, lean*(.4 + .85*Math.pow(q(), .8)) + (q() < .06 ? .3 : 0))]); }
  });
  var pulses = []; for (var i = 0; i < 5; i++) pulses.push({l:links[r()*links.length | 0], t:r(), v:.004 + r()*.006, back:r() < .5});

  /* ---- layout ---- */
  var W = 0, H = 0, box, edges, hot = null, born = 0, alive = false, raf = 0, last = 0;
  function layout(){
    W = host.clientWidth; H = host.clientHeight; if (!W || !H) return;
    var dpr = Math.min(devicePixelRatio || 1, 2); cv.width = W*dpr; cv.height = H*dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    var m = 24; box = {x:m, y:m, w:W - 2*m, h:H - 2*m};
    var S = Math.min(box.w, box.h*1.1), far = Math.min(box.w, box.h)*.27;
    nodes.forEach(function(n){ n.x = box.x + box.w*(.1 + n.u*.8); n.y = box.y + box.h*(.1 + n.v*.8); n.R = S*(.025 + n.weight*.15); n.len = far*(.15 + n.spike*n.spike*.85); });
    // every node reports to its nearest side edge and its nearest top or bottom edge
    edges = {left:[], right:[], top:[], bottom:[]};
    nodes.forEach(function(n){ edges[n.x < W/2 ? 'left' : 'right'].push(n); edges[n.y < H/2 ? 'top' : 'bottom'].push(n); });
    edges.left.sort(byY); edges.right.sort(byY); edges.top.sort(byX); edges.bottom.sort(byX);
  }
  function byX(a, b){ return a.x - b.x; } function byY(a, b){ return a.y - b.y; }

  /* ---- drawing ---- */
  function edge(name, k){
    var L = edges[name], side = name === 'left' || name === 'right', near = name === 'left' || name === 'top';
    var base = side ? (near ? box.x : box.x + box.w) : (near ? box.y : box.y + box.h), dir = near ? 1 : -1;
    if (!L.length) return;
    function P(a, o){ return side ? [base + dir*o, a] : [a, base + dir*o]; }
    function pos(n){ return side ? n.y : n.x; }
    // a straight line along the edge that breaks into a needle at every piece; it stops just past the first and last, leaving the corners open
    function to(x1, o1, x2, o2, x3, o3){ var a = P(x1, o1), b = P(x2, o2), c = P(x3, o3); g.bezierCurveTo(a[0], a[1], b[0], b[1], c[0], c[1]); }
    var tail = 34, p = P(pos(L[0]) - tail, 0); g.beginPath(); g.moveTo(p[0], p[1]);
    L.forEach(function(n, i){
      var b = pos(n), h = n.len*k, before = i ? (b - pos(L[i-1]))/2 : tail, after = i < L.length - 1 ? (pos(L[i+1]) - b)/2 : tail;
      var f1 = Math.min(before, 10 + n.len*.1), f2 = Math.min(after, 10 + n.len*.1);   // how far the foot of the needle flares
      p = P(b - f1, 0); g.lineTo(p[0], p[1]); to(b - f1*.3, 0, b - f1*.06, h*.12, b, h); to(b + f2*.06, h*.12, b + f2*.3, 0, b + f2, 0);
      p = P(b + after, 0); g.lineTo(p[0], p[1]);
    });
    g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = .6; g.stroke();
    // hairlines from the edge to the centre, then the grams
    g.font = FONT; var prev = -99;
    L.forEach(function(n){
      var b = pos(n), s = P(b, 0), on = n === hot;
      g.beginPath(); g.moveTo(s[0], s[1]); if (side) g.lineTo(s[0] + (n.x - s[0])*k, n.y); else g.lineTo(n.x, s[1] + (n.y - s[1])*k);
      g.strokeStyle = on ? '#000' : 'rgba(0,0,0,.16)'; g.lineWidth = on ? .9 : .5; g.stroke();
      if (!n.grams || (b - prev < 10 && !on)) return; prev = b;
      var t = P(b, -5); g.save(); g.translate(t[0], t[1]); if (!side) g.rotate(-Math.PI/2);
      g.textBaseline = 'middle'; g.textAlign = (side ? near : !near) ? 'right' : 'left'; g.fillStyle = on ? '#000' : '#9f9fa3'; g.fillText(n.grams, 0, 0); g.restore();
    });
  }
  function burst(n, t, k){
    var R = n.R*k*(1 + .035*Math.sin(t*.0007 + n.ph)) * (1 + n.glow*.12), turn = n.turn + t*.00002*(n.ph > 3 ? 1 : -1), hole = Math.min(1.5, R*.05);
    var gr = g.createRadialGradient(n.x, n.y, 0, n.x, n.y, R), a = .34 + n.glow*.4;
    gr.addColorStop(0, 'rgba(0,0,0,' + Math.min(1, a + .4) + ')'); gr.addColorStop(.25, 'rgba(0,0,0,' + a + ')'); gr.addColorStop(1, 'rgba(0,0,0,' + a*.75 + ')');
    g.beginPath();
    n.rays.forEach(function(y){ var c = Math.cos(turn + y[0]), s = Math.sin(turn + y[0]); g.moveTo(n.x + c*hole, n.y + s*hole); g.lineTo(n.x + c*R*y[1], n.y + s*R*y[1]); });
    g.strokeStyle = gr; g.lineWidth = .5; g.stroke();
    g.beginPath(); g.arc(n.x, n.y, 1.6 + n.weight*1.6, 0, 6.2832); g.fillStyle = '#000'; g.fill();
  }
  function draw(t){
    var k = RM ? 1 : Math.max(.001, Math.min(1, (t - born) / 1800)); k = 1 - Math.pow(1 - k, 3);
    g.clearRect(0, 0, W, H);
    ['left', 'right', 'top', 'bottom'].forEach(function(e){ edge(e, k); });
    g.beginPath(); links.forEach(function(l){ var a = nodes[l[0]], b = nodes[l[1]]; g.moveTo(a.x, a.y); g.lineTo(a.x + (b.x - a.x)*k, a.y + (b.y - a.y)*k); });
    g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = .7; g.stroke();
    nodes.forEach(function(n){ n.glow += ((n === hot ? 1 : 0) - n.glow) * (n === hot ? .25 : .05); burst(n, t, k); });
    if (RM || k < 1) return;
    g.fillStyle = '#000';
    pulses.forEach(function(p){
      p.t += p.v;
      var a = nodes[p.l[p.back ? 1 : 0]], b = nodes[p.l[p.back ? 0 : 1]];
      if (p.t >= 1){   // arrived: the piece fires, and the signal leaves along another link
        b.glow = Math.max(b.glow, .6); var id = nodes.indexOf(b), next = links.filter(function(l){ return l !== p.l && (l[0] === id || l[1] === id); });
        if (next.length){ p.l = next[Math.random()*next.length | 0]; p.back = p.l[1] === id; } else p.back = !p.back;
        p.t = 0; return;
      }
      g.beginPath(); g.arc(a.x + (b.x - a.x)*p.t, a.y + (b.y - a.y)*p.t, 2, 0, 6.2832); g.fill();
    });
  }
  function frame(t){ raf = requestAnimationFrame(frame); if (document.hidden || t - last < 30) return; last = t; draw(t); }
  function still(){ if (alive && RM && W) draw(0); }

  /* ---- pointing at a piece ---- */
  function pick(e){
    var b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, best = null, bd = 1e9;
    nodes.forEach(function(n){ var d = Math.hypot(n.x - x, n.y - y); if (d < Math.max(16, n.R*.8) && d < bd){ bd = d; best = n; } });
    return best;
  }
  function setHot(n){
    if (n === hot) return; hot = n; tip.hidden = !n; host.classList.toggle('on', !!n);
    if (n){ tip.textContent = n.p.name; var w = tip.offsetWidth; tip.style.left = Math.max(0, Math.min(W - w, n.x + 10)) + 'px'; tip.style.top = Math.max(0, n.y - 24) + 'px'; }
    still();
  }
  cv.addEventListener('pointermove', function(e){ setHot(pick(e)); });
  cv.addEventListener('pointerleave', function(){ setHot(null); });
  cv.addEventListener('click', function(e){ var n = pick(e); if (n) onOpen(n.p.id); });
  new ResizeObserver(function(){ if (alive){ layout(); still(); } }).observe(host);

  return {
    start: function(){ if (alive) return; alive = true; layout(); born = performance.now(); if (RM){ still(); document.fonts.ready.then(still); } else raf = requestAnimationFrame(frame); },
    stop: function(){ if (!alive) return; alive = false; cancelAnimationFrame(raf); setHot(null); }
  };
}
