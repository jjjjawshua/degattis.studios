/* A closed padlock turning round, drawn only in 0s and 1s that run down it. Shown on the closed page. */
import { TAU, plotAll, shape } from './shape.js';

var W = .74, TOP = .22, LOW = -1, DEEP = .3, ROUND = .2;   // the body: half width, top, bottom, half depth, corner radius
var P = null;

// the body's outline, once round: a rectangle with round corners
function outline(v){
  var mid = (TOP + LOW)/2, a = W - ROUND, b = (TOP - LOW)/2 - ROUND, arc = ROUND*TAU/4, side = [2*b, arc, 2*a, arc, 2*b, arc, 2*a, arc], d = ((v % 1) + 1) % 1*(4*a + 4*b + 4*arc), i = 0;
  while (i < 7 && d > side[i]) d -= side[i++];
  var f = d/side[i], q = i >> 1, sx = q === 0 || q === 3 ? 1 : -1, sy = q < 2 ? 1 : -1, g = (q + f)*TAU/4;
  if (i % 2) return [sx*a + ROUND*Math.cos(g), mid + sy*b + ROUND*Math.sin(g)];
  return [[W, mid - b + d], [a - d, TOP], [-W, mid + b - d], [-a + d, LOW]][q];
}
function keyhole(x, y){ return Math.hypot(x, y + .3) < .15 || y < -.3 && y > -.68 && Math.abs(x) < .075; }

function lock(){
  var S = shape(), mid = (TOP + LOW)/2;
  S.surface(function(u, v){ var p = outline(v); return [p[0], p[1], (u - .5)*2*DEEP]; }, 40, 320, -.02);
  [DEEP, -DEEP].forEach(function(z){
    function face(u, v){ var p = outline(v); return [p[0]*u, mid + (p[1] - mid)*u, z]; }
    S.surface(face, 60, 320, function(u, v){ var p = face(u, v); return keyhole(p[0], p[1]) ? -9 : .48; }, true);
  });
  // the shackle: two straight legs and a half circle
  S.tube(function(t){
    var r = .46, leg = .36, d = t*(2*leg + Math.PI*r), y = TOP - .04;
    if (d < leg) return [r, y + d, 0];
    if (d > leg + Math.PI*r) return [-r, y + 2*leg + Math.PI*r - d, 0];
    var a = (d - leg)/r; return [r*Math.cos(a), y + leg + r*Math.sin(a), 0];
  }, .125, 160, .22, 40);
  return S.points();
}

function chance(a, b){ var n = Math.sin(a*127.1 + b*311.7)*43758.5453; return n - Math.floor(n); }

export var LOCK = {
  label:'A padlock', fit:[.86, 1.2, 1.08], spin:.8, size:8, shade:{base:1, gain:.95, dir:[-.45, .45, .77]},
  plot:function(put){ P = P || lock(); plotAll(P, put); },
  // each column of digits runs down at its own speed
  digit:function(q, r, t){ return chance(q, r - Math.floor(t*(3 + 5*chance(q, 7)))) < .5 ? '0' : '1'; }
};
