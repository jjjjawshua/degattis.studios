/* Draws a scene as characters. Each frame takes the scene's points, turns them, keeps the nearest one per character
   cell and picks a character by how dark it is. Scenes are listed in week.js; a scene is an object with
     label   what it shows, for screen readers
     fit     [half width, top, bottom]: how far it reaches through a full turn or a full movement
     spin    turns all the way round at this speed (true: the usual one). Otherwise it faces the viewer and only tilts
     shade   {base, gain, dir}: darkness in shadow, how much light takes away, where light comes from
     plot    (put, t): hands over every point at time t, in seconds; a tone of -9 hides what is behind but draws nothing
     horizon optional: nothing is drawn below this height
     fade    optional (t): how much of it shows, 0 to 1
     size    optional: character height in pixels, instead of one worked out from the space
     digit   optional (column, row, t): the character for a cell, when shading should come from greys instead of characters
     under   optional (grid, view, t): fills empty cells, for water and sky */

var RAMP = ' .\'`^",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@', TOP = RAMP.length - 1;   // light to dark
var GREYS = ['#c4c4c4', '#929292', '#5c5c5c', '#111'];

// opts.drag: false stops people turning it by dragging
export function createDrawing(host, opts){
  var RM = matchMedia('(prefers-reduced-motion: reduce)').matches, pre = document.createElement('pre'), scene = null;
  host.append(pre);
  var cols = 0, rows = 0, cw = 1, ch = 1, depth, dark, owner, alive = false, raf = 0, last = 0, time = 8, turn = 0, push = 0, drag = null;

  function layout(){
    var W = host.clientWidth, H = host.clientHeight; if (!W || !H) return;
    var size = scene && scene.size || Math.max(5, Math.min(8, Math.min(W/1.6, H/2.2)/52)); pre.style.fontSize = size + 'px'; pre.style.lineHeight = size + 'px';
    pre.textContent = '0'.repeat(100); cw = pre.getBoundingClientRect().width/100 || size*.6; ch = size;
    cols = Math.floor(W/cw); rows = Math.floor(H/ch); depth = new Float32Array(cols*rows); dark = new Float32Array(cols*rows); owner = new Uint16Array(cols*rows);
  }
  // a thin gap where one part passes in front of another, so each shape stays readable
  function over(a, b){ var gap = depth[b] - depth[a]; return owner[a] !== owner[b] && gap > .015 || gap > .2; }
  function draw(){
    if (!cols || !scene) return;
    var fit = scene.fit, k = Math.min(rows*ch/(fit[1] + fit[2]), cols*cw/(2*fit[0]))*.98, a = turn + (scene.spin || RM ? 0 : .22*Math.sin(time*.21)), c = Math.cos(a), s = Math.sin(a);
    var mx = cols/2, my = rows/2 + (fit[1] - fit[2])/2*k/ch, kx = k/cw, ky = k/ch, floor = scene.horizon === undefined ? -9 : scene.horizon, show = scene.fade && !RM ? scene.fade(time) : 1, base = scene.shade.base, gain = scene.shade.gain, L = scene.shade.dir, i;
    depth.fill(-9); dark.fill(0);
    scene.plot(function(X, y, Z, NX, ny, NZ, tone, part){
      var x = X*c + Z*s, z = Z*c - X*s, e = 4.2/(4.2 - z), px = Math.floor(mx + x*e*kx), py = Math.floor(my - y*e*ky);
      if (px < 0 || py < 0 || px >= cols || py >= rows || y*e < floor) return;
      var cell = py*cols + px; if (z <= depth[cell]) return; depth[cell] = z; owner[cell] = part;
      var nx = NX*c + NZ*s, nz = NZ*c - NX*s; if (nz < 0){ nx = -nx; ny = -ny; nz = -nz; }
      dark[cell] = base - Math.max(0, nx*L[0] + ny*L[1] + nz*L[2])*gain + tone - z*.06;
    }, time);
    var grid = [], text = '', r, q;
    for (r = 0; r < rows; r++) for (q = 0; q < cols; q++){
      i = r*cols + q;
      if (depth[i] < -8 || show < 1 && (i*.754877 + r*.56984) % 1 > show){ grid.push(''); continue; }
      grid.push(q && over(i, i - 1) || q < cols - 1 && over(i, i + 1) || r && over(i, i - cols) || r < rows - 1 && over(i, i + cols) ? ' ' : dark[i] < -3 ? ' ' : RAMP[Math.round(Math.min(1, Math.max(.02, dark[i]))*TOP)]);
    }
    if (scene.under) scene.under(grid, {cols:cols, rows:rows, mx:mx, my:my, kx:kx, ky:ky}, time);
    if (scene.digit){ pre.innerHTML = greys(grid); return; }
    for (r = 0; r < rows; r++){ var line = ''; for (q = 0; q < cols; q++) line += grid[r*cols + q] || ' '; text += line.trimEnd() + '\n'; }
    pre.textContent = text;
  }
  // the same grid in the scene's own digits, darker where the ramp would have used a heavier character
  function greys(grid){
    var html = '', now = -1;
    for (var r = 0; r < rows; r++){
      for (var q = 0; q < cols; q++){
        var i = r*cols + q, blank = !grid[i] || grid[i] === ' ', tone = blank ? now : Math.round(Math.min(1, Math.max(0, dark[i]))*(GREYS.length - 1));
        if (tone !== now){ html += (now < 0 ? '' : '</span>') + '<span style="color:' + GREYS[tone] + '">'; now = tone; }
        html += blank ? ' ' : scene.digit(q, r, time);
      }
      html += '\n';
    }
    return html + (now < 0 ? '' : '</span>');
  }
  function frame(t){
    raf = requestAnimationFrame(frame); if (document.hidden || t - last < 40) return;   // 25 a second is plenty for text
    var dt = Math.min(100, t - last)/1000, before = turn; last = t; if (!RM) time += dt;
    if (drag === null && scene){
      if (scene.spin){ turn += (RM ? 0 : dt*(scene.spin === true ? .28 : scene.spin)) + push; push *= .92; if (Math.abs(push) < .0005) push = 0; }
      else turn = Math.abs(turn) < .002 ? 0 : turn*Math.pow(.25, dt);   // let go and it settles back
    }
    if (!RM || drag !== null || turn !== before) draw();
  }
  if (!opts || opts.drag !== false){
  host.classList.add('drag');
  host.addEventListener('pointerdown', function(e){ drag = e.clientX; push = 0; host.setPointerCapture(e.pointerId); });
  host.addEventListener('pointermove', function(e){ if (drag === null) return; push = (e.clientX - drag)*.008; turn += push; if (scene && !scene.spin) turn = Math.max(-1.3, Math.min(1.3, turn)); drag = e.clientX; });
  ['pointerup', 'pointercancel'].forEach(function(n){ host.addEventListener(n, function(){ drag = null; }); });
  }
  new ResizeObserver(function(){ if (alive){ layout(); draw(); } }).observe(host);

  return {
    show: function(next){ if (next === scene) return; scene = next; time = 8; turn = scene.spin ? .5 : 0; push = 0; host.setAttribute('aria-label', scene.label + ', drawn in characters'); if (alive) draw(); },
    start: function(){ if (alive) return; alive = true; layout(); draw(); document.fonts.ready.then(function(){ if (alive){ layout(); draw(); } }); raf = requestAnimationFrame(frame); },
    stop: function(){ alive = false; cancelAnimationFrame(raf); }
  };
}
