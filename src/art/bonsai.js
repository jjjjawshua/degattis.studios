/* A bonsai in a shallow tray. */
import { TAU, curve, plotAll, shape, spline } from './shape.js';

function bonsai(){
  var S = shape();
  // tray: a rounded rectangle that narrows toward its base, with a lip and two feet
  function tray(a, w, d){ var c = Math.cos(a), s = Math.sin(a), k = 1/Math.pow(Math.pow(Math.abs(c), 5) + Math.pow(Math.abs(s), 5), .2); return [c*k*w, s*k*d]; }
  S.surface(function(u, v){ var g = u > .84 ? 1.06 : .84 + .16*u/.84, p = tray(v*TAU, .6*g, .36*g); return [p[0], -1.06 + u*.24, p[1]]; }, 60, 420, function(u){ return u > .84 ? .12 : .3 + (u < .08 ? .2 : 0); });
  S.surface(function(u, v){ var p = tray(v*TAU, .62*u, .37*u); return [p[0], -.84 + .075*(1 - u*u) + .008*Math.sin(p[0]*40)*Math.sin(p[1]*37), p[1]]; }, 80, 300, function(u, v){ return .3 + .16*Math.sin(u*60 + Math.sin(v*80)*2); });
  [-.36, .36].forEach(function(x){ S.surface(function(u, v){ var p = tray(v*TAU, .1, .28); return [x + p[0], -1.12 + u*.07, p[1]]; }, 12, 160, .5); });
  // trunk: thick at the roots, leaning one way and then back
  var trunk = spline([[.12, -.84, .02], [.02, -.6, .06], [-.2, -.34, .05], [-.16, -.06, -.04], [.1, .16, -.06], [.13, .42, 0], [.0, .62, .02]]);
  function bark(u, v){ return .34 + .2*Math.sin(v*TAU*5 + Math.sin(u*26)*1.6) + .08*Math.sin(u*90); }
  S.tube(trunk, function(u, v){ return (.034 + .085*Math.pow(Math.max(0, 1 - u), 1.2) + .09*Math.pow(Math.max(0, 1 - u*8), 2))*(1 + .1*Math.sin(v*TAU*5 + Math.sin(u*26)*1.6)); }, 340, bark, 90);
  [[.5, .34, .2], [2.2, .3, .12], [3.6, .36, .2], [5.1, .28, .16]].forEach(function(r){ var x = Math.cos(r[0]), z = Math.sin(r[0])*.7; S.tube(curve([.12 + x*.05, -.72, .02 + z*.05], [.12 + x*r[2], -.75, z*r[2]], [.12 + x*r[1], -.83, z*r[1]]), function(u){ return .045*(1 - u*.8); }, 80, .4, 26); });
  // branches, each ending in a flat cloud of leaves: where it leaves the trunk, where the cloud sits, its size
  [[.36, [-.62, -.16, .12], .3], [.5, [.5, -.04, .16], .31], [.62, [-.46, .22, -.22], .27], [.74, [.56, .36, -.12], .28], [.78, [-.1, .34, .36], .25], [.88, [-.3, .6, .06], .26], [1, [.1, .86, .0], .34]].forEach(function(L, n){
    var a = trunk(L[0]), c = L[1], r = L[2];
    S.tube(curve(a, [(a[0] + c[0])/2, Math.max(a[1], c[1]) - .02, (a[2] + c[2])/2], [c[0], c[1] - .03, c[2]]), function(u){ return .03 - .014*u; }, 110, .45, 24);
    S.surface(function(u, v){
      var p = u*Math.PI, q = v*TAU, y = Math.cos(p), k = 1 + .1*Math.sin(q*5 + n)*Math.sin(p*3) + .05*Math.sin(q*11 + n*2)*Math.sin(p*8);
      return [c[0] + Math.sin(p)*Math.cos(q)*r*k, c[1] + y*r*(y > 0 ? .5 : .2)*k, c[2] + Math.sin(p)*Math.sin(q)*r*.82*k];
    }, Math.round(r*330), Math.round(r*900), function(u, v){ return .14 + .26*Math.sin(v*TAU*13 + Math.sin(u*21 + n)*2.2)*Math.sin(u*34 + Math.sin(v*40)) + (u > .56 ? .28 : 0); });
  });
  return S;
}

var P = null;
export var BONSAI = {label:'A bonsai tree', fit:[1, 1.12, 1.29], spin:true, shade:{base:.62, gain:.62, dir:[-.45, .72, .5]}, plot:function(put){ P = P || bonsai().points(); plotAll(P, put); }};
