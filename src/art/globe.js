/* The globe turning on its tilted axis, with the moon in orbit round it. */
import { TAU, plotAll, shape, STRIDE } from './shape.js';
import { stars } from './sky.js';

// rough coastlines, as longitude, latitude pairs
var LAND = [
  [-168,66,-156,71,-130,70,-110,68,-95,69,-82,68,-94,60,-90,57,-82,55,-79,52,-78,58,-77,62,-70,61,-64,59,-56,52,-65,49,-60,46,-70,43,-75,38,-81,31,-80,25,-83,29,-90,30,-97,27,-97,21,-91,18,-87,21,-88,16,-83,14,-83,9,-78,8,-82,7,-92,14,-105,20,-112,29,-110,23,-115,29,-117,33,-124,41,-124,48,-133,56,-145,60,-153,58,-164,55,-158,59,-165,62],
  [-78,8,-72,12,-62,10,-51,4,-50,0,-35,-6,-39,-14,-41,-22,-48,-26,-54,-34,-58,-38,-65,-42,-68,-50,-69,-55,-74,-50,-73,-40,-71,-30,-70,-18,-76,-14,-81,-5,-80,1],
  [-6,35,10,37,11,33,20,31,32,31,37,21,43,12,51,12,48,5,40,-4,40,-15,35,-20,32,-28,26,-34,18,-34,12,-18,13,-8,9,0,9,4,-4,5,-9,5,-17,14,-16,22,-10,30],
  [-9,37,-9,43,-1,44,-4,48,3,51,8,54,9,57,12,54,20,55,24,59,30,60,22,60,25,65,18,61,16,56,11,59,5,60,12,66,20,70,30,70,41,67,45,68,60,69,70,73,90,75,105,78,115,73,140,73,160,70,180,69,180,65,170,60,163,60,162,56,157,51,156,58,143,59,137,54,140,48,131,43,127,39,129,35,126,35,125,40,118,39,122,37,120,34,122,30,117,23,108,21,109,12,105,9,101,13,104,2,100,6,98,16,92,22,87,21,80,15,80,10,77,8,73,17,72,21,67,25,57,26,50,30,52,25,57,24,59,22,55,17,44,13,35,28,35,36,27,37,27,41,23,40,23,37,19,41,13,45,18,40,16,38,10,44,3,43,0,39,-5,36],
  [114,-22,122,-18,130,-12,136,-12,136,-15,140,-17,142,-11,146,-19,153,-26,150,-37,144,-39,138,-35,130,-32,115,-34],
  [-73,78,-60,82,-30,83,-20,75,-22,70,-40,65,-43,60,-52,65,-55,70], [49,-12,50,-16,47,-25,44,-22,44,-16], [130,32,136,34,141,36,142,43,140,41,137,37], [-5,50,1,52,-2,56,-5,58,-4,54],
  [109,1,117,6,118,1,115,-4,110,-2], [95,5,106,-5,103,-5], [131,-1,141,-3,150,-10,142,-9,133,-4], [173,-35,178,-38,174,-41,167,-46,172,-41], [-24,65,-18,67,-14,65,-19,63], [-180,69,-170,66,-180,65]
];
function inside(L, x, y){ for (var hit = false, i = 0, j = L.length - 2; i < L.length; j = i, i += 2) if (L[i+1] > y !== L[j+1] > y && x < (L[j] - L[i])*(y - L[i+1])/(L[j+1] - L[i+1]) + L[i]) hit = !hit; return hit; }
function isLand(lon, lat){ return lat < -72 || LAND.some(function(L){ return inside(L, lon, lat); }); }

var R = .72, FAR = 1.06, TILT = .41, earth = null, moon = null;
function ball(r, nu, nv, tone){ return shape().surface(function(u, v){ var a = u*Math.PI, b = v*TAU; return [Math.sin(a)*Math.cos(b)*r, Math.cos(a)*r, -Math.sin(a)*Math.sin(b)*r]; }, nu, nv, tone).points(); }
function build(){
  earth = ball(R, 200, 520, function(u, v){
    var lat = 90 - u*180, lon = v*360 - 180;
    if (isLand(lon, lat)) return .56 + .1*Math.sin(lon*.6 + Math.sin(lat*.4)*2)*Math.sin(lat*.7);
    return Math.abs(lat % 30) < 1.1 || Math.abs(30 - Math.abs(lat % 30)) < 1.1 || Math.abs(((lon + 180) % 30) - 15) > 14.2 ? .12 : -.02;   // open sea, with faint map lines
  });
  moon = ball(.12, 50, 110, function(u, v){ return .18 + .16*Math.sin(v*19)*Math.sin(u*13); });
}

export var GLOBE = {label:'The globe, with the moon in orbit', fit:[1.22, 1.02, 1.02], shade:{base:.36, gain:.34, dir:[-.5, .34, .8]},
  plot:function(put, t){
    if (!earth) build();
    var a = t*.32, c = Math.cos(a), s = Math.sin(a), ct = Math.cos(TILT), st = Math.sin(TILT), i;
    function turned(x, y, z, nx, ny, nz, tone, part){ var X = x*c + z*s, N = nx*c + nz*s; put(X*ct + y*st, y*ct - X*st, z*c - x*s, N*ct + ny*st, ny*ct - N*st, nz*c - nx*s, tone, part); }
    plotAll(earth, turned);
    // the orbit leans the other way; its path is dotted
    function orbit(b){ return [Math.cos(b)*FAR, Math.cos(b)*-.2 + Math.sin(b)*-.3, Math.sin(b)*FAR*.94]; }
    for (i = 0; i < 120; i++){ var p = orbit(i/120*TAU); put(p[0], p[1], p[2], 0, 0, 1, -.1, 60000); }
    var m = orbit(-t*.45 + 1.2);
    plotAll(moon, function(x, y, z, nx, ny, nz, tone, part){ put(x + m[0], y + m[1], z + m[2], nx, ny, nz, tone, part); });
  },
  under:function(grid, view, t){ stars(grid, view, t, view.rows, 44); }};
