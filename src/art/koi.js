/* Three koi swimming upstream, seen from above, with the current running down past them. */
import { STRIDE, TAU, shape } from './shape.js';

var LEN = .96;

/* where each koi swims (its nose), which way it leans, how fast it beats, and its markings:
   dark patches as [how far back, left to right, length, width], on a body 1 long and 2 wide */
var KOI = [
  {x:-.38, y:1.12, z:-.1, lean:.06, beat:4.1, ph:0, patches:[[.1, .1, .065, .6], [.33, .35, .12, .8], [.57, -.35, .1, .8], [.76, .1, .06, 1.2]]},
  {x:.4, y:.7, z:.1, lean:-.1, beat:4.7, ph:2.1, patches:[[.03, 0, .05, 1.2], [.2, -.7, .13, .75], [.4, .4, .13, 1], [.63, -.2, .11, 1.3], [.82, 0, .05, 1.2]]},
  {x:-.02, y:-.04, z:0, lean:.12, beat:3.7, ph:4.2, patches:[[.115, 0, .055, .5], [.47, -.6, .07, .5], [.66, .5, .06, .5]]}
];

/* half the body's width at a distance s behind the nose */
var GIRTH = [[0, .012], [.03, .045], [.09, .076], [.2, .1], [.36, .112], [.5, .102], [.64, .074], [.76, .046], [.86, .028], [.9, .024]];
function girth(s){
  for (var i = 1; i < GIRTH.length - 1 && s > GIRTH[i][0]; i++);
  var a = GIRTH[i-1], b = GIRTH[i], t = (s - a[0])/(b[0] - a[0]); t = t*t*(3 - 2*t)*.5 + t*.5; return (a[1] + (b[1] - a[1])*t)*1.18;
}

/* one fish lying straight: x to its right, s back from the nose, z up out of the water */
function koi(look){
  var S = shape(), surface = S.surface;
  function marked(s, x){ return look.patches.some(function(p){ var d = (s - p[0])/p[2], e = (x - p[1])/p[3]; return d*d + e*e < 1 + .28*Math.sin(x*7 + s*31 + look.ph); }); }
  // body, with scales behind the head
  surface(function(u, v){ var s = u*.9, a = v*TAU, r = girth(s); return [Math.cos(a)*r, s, Math.sin(a)*r*1.05]; }, 150, 130, function(u, v){
    var s = u*.9, a = v*TAU, x = Math.cos(a), row = s*34, scale = s > .22 && s < .84 ? .08*Math.sin(row*TAU/2)*Math.sin(x*9 + Math.floor(row)*Math.PI) : 0;
    return (Math.sin(a) > -.3 && marked(s, x) ? .52 : -.04) + scale + (Math.abs(s - .2 - .03*x*x) < .006 ? .25 : 0);   // the last one is the gill line
  });
  // a fin fans out from its root; stripes are its rays
  function fin(root, from, to, len, side, drop, rays){
    surface(function(u, v){ var a = from + (to - from)*v, r = u*len(v); return [root[0]*side + Math.cos(a)*r*side, root[1] + Math.sin(a)*r, root[2] + drop*u]; }, 60, 60, function(u, v){ return .05 + .2*(1 - u) + .16*Math.sin(v*rays*TAU); });
  }
  [1, -1].forEach(function(side){
    fin([.1, .23, -.02], .1, 1.25, function(v){ return .21*Math.pow(Math.sin(Math.PI*(.2 + v*.66)), .6); }, side, -.05, 6);
    fin([.085, .53, -.03], .55, 1.35, function(v){ return .125*Math.pow(Math.sin(Math.PI*(.2 + v*.66)), .6); }, side, -.03, 4);
    // eyes and barbels
    surface(function(u, v){ var a = u*Math.PI, b = v*TAU; return [side*(.066 + .012*Math.sin(a)*Math.cos(b)), .075 + .013*Math.cos(a), .042 + .014*Math.sin(a)*Math.sin(b)]; }, 14, 20, function(){ return .8; });
    surface(function(u, v){ var b = v*TAU; return [side*(.022 + .05*u) + .004*Math.cos(b), .02 - .045*Math.sin(u*2.2), .004*Math.sin(b) - .01]; }, 30, 6, function(){ return .4; });
  });
  // tail, forked and slightly twisted so it shows from above
  surface(function(u, v){ var w = v*2 - 1, r = u*(.17 + .15*Math.pow(Math.abs(w), 1.3)), a = w*.62; return [w*.02 + Math.sin(a)*r, .87 + Math.cos(a)*r, w*u*.06]; }, 80, 90, function(u, v){ return .04 + .28*(1 - u) + .16*Math.sin(v*11*TAU); });
  // back fin: a low sail along the spine
  surface(function(u, v){ var s = .33 + u*.3; return [.016*v, s + v*.03, girth(s)*1.05 + v*.06*Math.pow(Math.sin(Math.PI*Math.pow(u, .6)), .6)]; }, 90, 14, function(){ return .42; });
  return S.points();
}

/* bends one fish along its swimming spine and hands its points over */
var SPINE = 64, sx = new Float32Array(SPINE + 2), sy = new Float32Array(SPINE + 2), so = new Float32Array(SPINE + 2);
function swim(f, pts, t, put){
  var lean = f.lean + .07*Math.sin(t*.31 + f.ph), fx = Math.sin(lean), fy = Math.cos(lean), i, n;
  var x0 = f.x + .035*Math.sin(t*.23 + f.ph*2), y0 = f.y + .035*Math.sin(t*.37 + f.ph);
  // the wave runs from nose to tail and grows on the way
  function sway(q){ return (.01 + .085*q*q)*Math.sin(q*6.2 - t*f.beat + f.ph) - .012*Math.sin(-t*f.beat + f.ph); }
  for (i = 0; i < SPINE + 2; i++){ var q = i/SPINE*1.3 - .05, o = sway(q); so[i] = (sway(q + .01) - sway(q - .01))/.02; sx[i] = x0 + (-fx*q + fy*o)*LEN; sy[i] = y0 + (-fy*q - fx*o)*LEN; }
  var flap = .22*Math.sin(t*f.beat*.5 + f.ph);
  for (i = 0, n = pts.length; i < n; i += STRIDE){
    var at = (pts[i+1] + .05)/1.3*SPINE, j = at | 0, m = at - j, d = so[j] + (so[j+1] - so[j])*m, l = 1/Math.sqrt(1 + d*d);
    var lx = (fy + fx*d)*l, ly = (-fx + fy*d)*l, bx = (-fx + fy*d)*l, by = (-fy - fx*d)*l;   // to the fish's right, and back along its spine
    var w = pts[i]*LEN, out = Math.abs(pts[i]) - .13;
    put(sx[j] + (sx[j+1] - sx[j])*m + lx*w, sy[j] + (sy[j+1] - sy[j])*m + ly*w, f.z + (pts[i+2] + (out > 0 ? out*flap : 0))*LEN,
      lx*pts[i+3] + bx*pts[i+4], ly*pts[i+3] + by*pts[i+4], pts[i+5], pts[i+6], pts[i+7]);
  }
}
/* the current: thin wavering threads that run down the screen and pass behind the fish */
function current(grid, view, t){
  var cols = view.cols, rows = view.rows, span = Math.min(cols, 1.86*view.kx), left = (cols - span)/2;
  for (var n = 0; n < 34; n++){
    var g = n*.61803 % 1, long = 5 + n*7 % 11, drop = ((n*.3819 + t*(.05 + .03*(n % 4))) % 1)*(rows + long*2) - long;
    for (var j = 0; j < long; j++){
      var r = Math.floor(drop) - j, q = Math.round(left + g*span + 1.6*Math.sin(r*.16 + n)); if (r < 0 || r >= rows || q < 1 || q >= cols - 1) continue;
      var i = r*cols + q; if (!grid[i] && !grid[i-1] && !grid[i+1]) grid[i] = j < 2 || j > long - 3 ? '.' : j % 3 ? ':' : "'";
    }
  }
}

var shoal = null;
export var KOIS = {label:'Three koi swimming upstream', fit:[.92, 1.2, 1.31], shade:{base:.8, gain:.74, dir:[-.14, .16, .98]}, under:current,
  plot:function(put, t){ shoal = shoal || KOI.map(koi); KOI.forEach(function(f, n){ swim(f, shoal[n], t, put); }); }};
