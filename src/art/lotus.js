/* A lotus, with a bud and a round leaf. */
import { TAU, add, around, basis, curve, plotAll, shape, unit } from './shape.js';

var LIGHT = {base:.52, gain:.5, dir:[-.5, .6, .62]};
function still(build){ var P = null; return function(put){ P = P || build().points(); plotAll(P, put); }; }

function lotus(){
  var S = shape(), ROOT = -1.16;
  function tone(u, v){ return .62*Math.pow(1 - u, 1.6) - .1 + .06*Math.sin(v*50); }
  function stem(to, bend, r){ S.tube(curve([to[0]*.06, ROOT, to[2]*.06], [to[0]*bend, (to[1] + ROOT)/2, to[2]*bend], to), r, 320, .4); }
  // the open flower: three rings of boat-shaped petals, flatter outside and more upright inside, round a seed pod and its stamens
  var c = [0, -.1, 0], axis = unit([.14, 1, .24]), b = basis(axis), s = 1.12;
  stem(c, 0, .026);
  S.petals(c, axis, {count:6, len:.74*s, wide:.22*s, from:1.8, to:.75, cup:.4, tip:1.2, tone:tone});
  S.petals(c, axis, {count:6, shift:.5, len:.82*s, wide:.25*s, from:1.45, to:.1, cup:.4, tip:1.2, tone:tone});
  S.petals(c, axis, {count:5, shift:.2, len:.74*s, wide:.22*s, from:1.1, to:-.2, cup:.4, tip:1.2, tone:tone});
  S.surface(function(u, v){ return around(add(c, axis, s*(u < .6 ? .06 + .16*u/.6 : .22)), b, v*TAU, s*(u < .6 ? .05 + .07*u/.6 : .12*(1 - (u - .6)/.4))); }, 60, 90, function(u){ return u < .6 ? .4 : .55; });
  for (var i = 0; i < 26; i++){ var a = i/26*TAU; S.tube(curve(around(c, b, a, .05*s), around(add(c, axis, .08*s), b, a, .17*s), around(add(c, axis, (.2 + .03*(i % 3))*s), b, a, .19*s)), .007, 40, .45, 8); }
  // a tall closed bud behind it, and a round leaf: a shallow dish with a wavy rim and veins
  stem([-.5, .6, -.36], .55, .017); S.bud([-.5, .58, -.36], [-.12, 1, -.1], .48, .12);
  var p = [.38, -.72, .26], up = unit([.28, 1, .3]), d = basis(up), R = .4; stem(p, .45, .016);
  S.surface(function(u, v){ var a = v*TAU; return around(add(p, up, R*(.3*u*u + .13*u*u*u*Math.sin(a*4) + .06*u*u*Math.sin(a*7 + 2))), d, a, R*u*(1 + .05*Math.sin(a*3 + 1))); },
    110, 420, function(u, v){ return .1 + (Math.abs((v*18) % 1 - .5) > .5 - .05/Math.max(.15, u) ? .22 : 0) + (u > .96 ? .22 : 0); });
  return S;
}

export var LOTUS = {label:'A lotus', fit:[.91, 1.27, 1.19], spin:true, shade:LIGHT, plot:still(lotus)};
