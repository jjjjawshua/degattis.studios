/* The sun setting and the moon rising, both over the same sea. */
import { TAU, plotAll, shape, STRIDE } from './shape.js';

var SHORE = -.5;

// the sea: broken ripples, thicker under the light in the sky; `glow` is how bright that is, 0 to 1
function sea(grid, view, t, glow){
  var from = Math.round(view.my - SHORE*view.ky), reach = 1.02*view.kx;
  for (var r = from; r < view.rows; r++) for (var q = 0; q < view.cols; q++){
    var x = q - view.mx, down = (r - from)/(view.rows - from), side = Math.abs(x)/reach; if (side > 1) continue;
    var wave = Math.sin(q*.22 + Math.sin(r*1.9 + t*.5)*2.6 + t*(r % 2 ? .9 : -.7)) + .8*Math.sin(q*.09 - t*.4 + r*2.3), lit = Math.abs(x) < view.kx*(.2 + .3*down)*(1 + .3*Math.sin(r*2.1 + t));
    var level = wave + (lit ? -.5 + 1.75*glow : -.5) - side*.7;
    if (level > .55) grid[r*view.cols + q] = level > 2.1 ? '0' : level > 1.7 ? '=' : level > 1.2 ? '~' : level > .85 ? '-' : '.';
  }
}
function ease(x){ x = Math.max(0, Math.min(1, x)); return x*x*(3 - 2*x); }

/* ---- sunset: sinks for most of a minute, then comes back ---- */
var SUN_R = .56, SUN_TIME = 56, sunPoints = null;
function sunAt(t){ var c = t % SUN_TIME; return .42 - 1.6*Math.pow(c/SUN_TIME, 1.25); }
function sun(){
  return shape().surface(function(u, v){ var a = u*Math.PI, b = v*TAU; return [Math.sin(a)*Math.cos(b)*SUN_R, Math.cos(a)*SUN_R, Math.sin(a)*Math.sin(b)*SUN_R]; }, 170, 420, function(u, v){
    return .12*Math.sin(v*TAU*9 + Math.sin(u*31)*2)*Math.sin(u*44 + Math.sin(v*TAU*4)*2);
  }).points();
}
export var SUNSET = {label:'The sun setting over water', fit:[1.02, 1.2, 1.14], spin:true, horizon:SHORE, shade:{base:1.02, gain:.4, dir:[0, .35, .94]},
  fade:function(t){ return ease((t % SUN_TIME)/4); },
  plot:function(put, t){
    var P = sunPoints = sunPoints || sun(), y0 = sunAt(t);
    for (var i = 0; i < P.length; i += STRIDE){
      // bands open up across the lower half, wider toward the bottom
      var y = P[i+1], low = .16 - y/SUN_R; if (low > 0 && (low*6.2) % 1 < .16 + low*.34) continue;
      put(P[i], y0 + y, P[i+2], P[i+3], P[i+4], P[i+5], P[i+6] - (y/SUN_R)*.16, P[i+7]);
    }
  },
  // rays, long and short in turn, breathing slowly
  under:function(grid, view, t){
    var y0 = sunAt(t), cy = view.my - y0*view.ky, from = Math.round(view.my - SHORE*view.ky), seen = this.fade(t);
    for (var n = 0; n < 48; n++){
      var a = (n + .5)/48*TAU, long = n % 2 ? .2 : .42, start = SUN_R*1.12, end = SUN_R*1.12 + long*(1 + .18*Math.sin(t*.9 + n*1.7));
      if ((n*.61803) % 1 > seen) continue;
      for (var d = start; d < end; d += .012){
        var q = Math.round(view.mx + Math.cos(a)*d*view.kx), r = Math.round(cy - Math.sin(a)*d*view.ky), i = r*view.cols + q;
        if (r < 0 || r >= from || q < 0 || q >= view.cols || grid[i]) continue;
        grid[i] = d < start + long*.35 ? '+' : d < start + long*.7 ? ':' : '.';
      }
    }
    sea(grid, view, t, seen*ease((y0 + SUN_R - SHORE)/.7));
  }};

/* ---- moonrise: a crescent comes up, hangs there, then goes ---- */
var LIT = [-.82, -.34, -.46];   // the way to the sun: below and behind, as it is before dawn
var MOON_R = .6, MOON_TIME = 80, moonPoints = null;
function moonAt(t){ var c = t % MOON_TIME; return SHORE - .62 + 1.5*ease((c + 5)/34); }
function moon(){
  var k = 1; function rnd(){ k = (k*16807) % 2147483647; return k/2147483647; }
  function spot(min, max){ var z = rnd()*1.7 - .85, a = rnd()*TAU, q = Math.sqrt(1 - z*z); return [q*Math.cos(a), z, q*Math.sin(a), min + rnd()*(max - min)]; }
  var seas = [], craters = []; for (var i = 0; i < 15; i++) seas.push(spot(.2, .46)); for (i = 0; i < 46; i++) craters.push(spot(.05, .13));
  return shape().surface(function(u, v){ var a = u*Math.PI, b = v*TAU; return [Math.sin(a)*Math.cos(b)*MOON_R, Math.cos(a)*MOON_R, Math.sin(a)*Math.sin(b)*MOON_R]; }, 180, 460, function(u, v){
    var a = u*Math.PI, b = v*TAU, x = Math.sin(a)*Math.cos(b), y = Math.cos(a), z = Math.sin(a)*Math.sin(b), t = 0;
    function far(s){ return Math.acos(Math.min(1, x*s[0] + y*s[1] + z*s[2]))/s[3]; }
    seas.forEach(function(s){ var d = far(s) + .12*Math.sin(b*9 + y*14); if (d < 1) t = Math.max(t, .3*Math.min(1, (1 - d)*3)); });
    craters.forEach(function(s){ var d = far(s); if (d < 1) t += d > .7 ? -.12 : .18; });
    return t;
  }).points();
}
// stars that come and go; `low` is the row they stop at
export function stars(grid, view, t, low, count){
  for (var n = 0; n < count; n++){
    var q = Math.round(view.mx + ((n*.61803) % 1*2 - 1)*view.kx*1.02), r = Math.floor((n*.75488 % 1)*low), i = r*view.cols + q, glow = Math.sin(t*(.6 + n % 5*.17) + n*2.4);
    if (q < 1 || q >= view.cols - 1 || grid[i] || grid[i-1] || grid[i+1] || glow < -.35) continue;
    grid[i] = glow > .8 ? (n % 4 ? '+' : '*') : glow > .2 ? ':' : '.';
  }
}
export var MOONRISE = {label:'A crescent moon rising over water', fit:[1.02, 1.2, 1.14], horizon:SHORE, shade:{base:1, gain:.12, dir:[0, 0, 1]},
  fade:function(t){ return 1 - ease((t % MOON_TIME - MOON_TIME + 5)/5); },
  plot:function(put, t){
    var y0 = moonAt(t), c = Math.cos(t*.12), s = Math.sin(t*.12); moonPoints = moonPoints || moon();
    // its craters turn slowly while the crescent stays put; the edge of the light is softer
    plotAll(moonPoints, function(x, y, z, nx, ny, nz, tone, part){
      var X = x*c + z*s, Z = z*c - x*s, light = (X*LIT[0] + y*LIT[1] + Z*LIT[2])/MOON_R;
      put(X + .16, y + y0, Z, X, y, Z, light < 0 ? -9 : -tone*1.3 - .6*(1 - ease(light/.22)), part);
    });
  },
  under:function(grid, view, t){ stars(grid, view, t, Math.round(view.my - SHORE*view.ky) - 2, 60); sea(grid, view, t, this.fade(t)*ease((moonAt(t) + MOON_R - SHORE)/.9)); }};
