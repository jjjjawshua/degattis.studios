/* Builds a drawing out of points. Every surface is sampled into points of 8 numbers:
   x, y, z, normal x, y, z, tone (added darkness), part (each petal, stem or wing has its own number). */
export var STRIDE = 8, TAU = Math.PI*2;

export function add(a, b, k){ return [a[0] + b[0]*k, a[1] + b[1]*k, a[2] + b[2]*k]; }
export function cross(a, b){ return [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]]; }
export function unit(a){ var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0]/l, a[1]/l, a[2]/l]; }
export function basis(axis){ var x = unit(cross(Math.abs(axis[1]) > .9 ? [1, 0, 0] : [0, 1, 0], axis)); return [x, cross(axis, x)]; }
// a point at angle a and distance r round an axis
export function around(c, b, a, r){ return add(add(c, b[0], Math.cos(a)*r), b[1], Math.sin(a)*r); }
export function curve(a, b, c){ return function(t){ var s = 1 - t; return [0, 1, 2].map(function(i){ return s*s*a[i] + 2*s*t*b[i] + t*t*c[i]; }); }; }
// a smooth line through any number of points
export function spline(L){
  return function(t){
    var f = Math.max(0, Math.min(.9999, t))*(L.length - 1), i = f | 0, u = f - i, a = L[Math.max(0, i-1)], b = L[i], c = L[i+1], d = L[Math.min(L.length - 1, i+2)];
    return [0, 1, 2].map(function(k){ return .5*(2*b[k] + (c[k] - a[k])*u + (2*a[k] - 5*b[k] + 4*c[k] - d[k])*u*u + (3*b[k] - a[k] - 3*c[k] + d[k])*u*u*u); });
  };
}

var parts = 0;
export function shape(){
  var P = [], S = {};
  // samples a surface f(u, v) and works its normals out from neighbouring samples; tone is a number or a function of u, v;
  // joined: counts as part of the surface before it, so no gap is drawn between them
  S.surface = function(f, nu, nv, tone, joined){
    if (!joined) parts++;
    for (var i = 0; i < nu; i++) for (var j = 0; j < nv; j++){
      var u = (i + .5)/nu, v = (j + .5)/nv, p = f(u, v), n = unit(cross(add(f(u + .004, v), p, -1), add(f(u, v + .004), p, -1)));
      P.push(p[0], p[1], p[2], n[0], n[1], n[2], typeof tone === 'function' ? tone(u, v) : tone || 0, parts);
    }
    return S;
  };
  S.tube = function(path, r, n, tone, sides){
    return S.surface(function(u, v){ var b = basis(unit(add(path(u + .01), path(u - .01), -1))); return around(path(u), b, v*TAU, typeof r === 'function' ? r(u, v) : r); }, n, sides || 14, tone);
  };
  S.ball = function(c, r, tone){ return S.surface(function(u, v){ var a = u*Math.PI, b = v*TAU; return [c[0] + r*Math.sin(a)*Math.cos(b), c[1] + r*Math.cos(a), c[2] + r*Math.sin(a)*Math.sin(b)]; }, 26, 40, tone); };
  // one ring of petals round an axis: they leave it at angle `from` and bend to angle `to`; `cup` folds the sides up
  S.petals = function(c, axis, o){
    var b = basis(axis);
    for (var k = 0; k < o.count; k++) (function(k){
      var out = around([0, 0, 0], b, (k + (o.shift || 0))/o.count*TAU, 1), side = cross(axis, out), wob = Math.sin(k*2.4 + o.count)*.1, run = [[0, 0]];
      for (var s = 1; s <= 44; s++){ var f = o.from + (o.to - o.from)*s/40 + wob*s/40; run.push([run[s-1][0] + Math.sin(f)*o.len/40, run[s-1][1] + Math.cos(f)*o.len/40]); }
      S.surface(function(u, v){
        var i = Math.min(43, Math.floor(u*40)), t = u*40 - i, r = run[i][0] + (run[i+1][0] - run[i][0])*t, h = run[i][1] + (run[i+1][1] - run[i][1])*t;
        var w = (v - .5)*2, half = o.wide*(.14 + .86*Math.pow(Math.max(0, Math.sin(Math.PI*Math.pow(Math.min(1, u), o.tip))), .7)) * (u > .9 ? Math.sqrt(Math.max(0, (1.004 - u)/.104)) : 1);
        var f = o.from + (o.to - o.from)*u, lift = o.cup*w*w*half + (o.ruffle || 0)*Math.sin(w*7 + k)*u*u;
        return add(add(add(c, out, r - Math.cos(f)*lift), axis, h + Math.sin(f)*lift), side, w*half);
      }, Math.round(o.len*190), Math.round(o.wide*380) + 4, o.tone);
    })(k);
    return S;
  };
  S.leaf = function(a, b, c, wide){
    var path = curve(a, b, c);
    return S.surface(function(u, v){ var p = path(u), s = basis(unit(add(path(u + .01), p, -1)))[0], w = (v - .5)*2; return add([p[0], p[1] + Math.abs(w)*wide*.5, p[2]], s, w*wide*Math.pow(Math.max(0, Math.sin(Math.PI*Math.min(1, u*.97 + .03))), .8)); }, 130, 40, function(u, v){ return .22 + (Math.abs(v - .5) < .05 ? .25 : 0); });
  };
  // a closed bud along an axis, with seams where its petals meet
  S.bud = function(c, axis, len, r){
    axis = unit(axis); var b = basis(axis);
    return S.surface(function(u, v){ var a = v*TAU; return around(add(c, axis, u*len), b, a, r*Math.pow(Math.max(0, Math.sin(Math.PI*Math.pow(u, .8))), .75)*(1 + .12*Math.cos(a*3))); }, Math.round(len*200), 70, function(u, v){ return .22*(1 - u) + (Math.cos(v*TAU*3) < -.75 ? .2 : 0); });
  };
  S.points = function(){ return new Float32Array(P); };
  return S;
}

// draws a still shape as it is
export function plotAll(P, put){ for (var i = 0, n = P.length; i < n; i += STRIDE) put(P[i], P[i+1], P[i+2], P[i+3], P[i+4], P[i+5], P[i+6], P[i+7]); }
