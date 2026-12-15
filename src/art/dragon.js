/* A bold dragon in one solid shape, rippling slowly and waving its raised claw.
   It is drawn flat on a 736 by 1308 sheet (y runs down), as brush strokes that swell and taper: [x, y, half width] along each one. */
import { STRIDE, plotAll, shape, spline } from './shape.js';

var UNIT = 545;
function at(x, y){ return [(x - 368)/UNIT, (654 - y)/UNIT]; }

// z lifts a stroke toward the viewer; strokes in one piece join up without a gap
function piece(){
  var S = shape(), first = true, O = {};
  function add(f, nu, nv){ S.surface(f, Math.ceil(nu), Math.ceil(nv), 0, !first); first = false; }
  O.stroke = function(points, z){
    var path = spline(points), long = 0, wide = 0;
    points.forEach(function(p, i){ wide = Math.max(wide, p[2]); if (i) long += Math.hypot(p[0] - points[i-1][0], p[1] - points[i-1][1]); });
    add(function(u, v){
      var p = path(u), a = path(Math.max(0, u - .01)), b = path(Math.min(.9999, u + .01)), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, w = v*2 - 1, r = Math.max(.5, p[2]), q = at(p[0] - dy/l*w*r, p[1] + dx/l*w*r);
      return [q[0], q[1], (z || 0) + .55*r/UNIT*Math.sqrt(Math.max(0, 1 - w*w))];
    }, long/3 + 8, wide*.7 + 8);
    return O;
  };
  // swept points: each is [from x, y, half width, bend x, y, tip x, y]
  O.spikes = function(list, z){ list.forEach(function(s){ O.stroke([[s[0], s[1], s[2]], [s[3], s[4], s[2]*.62], [s[5], s[6], .5]], z); }); return O; };
  // a filled outline, with any holes left open
  O.fill = function(outline, holes, z){
    var xs = outline.map(function(p){ return p[0]; }), ys = outline.map(function(p){ return p[1]; }), x0 = Math.min.apply(0, xs), x1 = Math.max.apply(0, xs), y0 = Math.min.apply(0, ys), y1 = Math.max.apply(0, ys);
    function inside(L, x, y){ for (var hit = false, i = 0, j = L.length - 1; i < L.length; j = i++) if (L[i][1] > y !== L[j][1] > y && x < (L[j][0] - L[i][0])*(y - L[i][1])/(L[j][1] - L[i][1]) + L[i][0]) hit = !hit; return hit; }
    add(function(u, v){
      var x = x0 + (x1 - x0)*u, y = y0 + (y1 - y0)*v, q = at(x, y), solid = inside(outline, x, y) && !holes.some(function(h){ return inside(h, x, y); });
      return [q[0], q[1], solid ? (z || 0) + .05 - .03*Math.pow(v*2 - 1, 2) : -99];
    }, (x1 - x0)/3, (y1 - y0)/3);
    return O;
  };
  O.points = function(){
    var P = S.points(), keep = []; for (var i = 0; i < P.length; i += STRIDE) if (P[i+2] > -9) for (var k = 0; k < STRIDE; k++) keep.push(P[i+k]);
    return new Float32Array(keep);
  };
  return O;
}

function build(){
  // the neck sweeps down from the head and tapers off along the top of the body
  var neck = piece().stroke([[370, 240, 62], [300, 222, 60], [215, 232, 58], [160, 300, 54], [172, 385, 48], [232, 458, 36], [325, 503, 25], [440, 527, 18], [505, 560, 11], [548, 602, 1]])
    .spikes([[300, 180, 24, 258, 172, 238, 138], [258, 192, 24, 215, 184, 178, 192], [205, 212, 22, 172, 206, 143, 202], [172, 242, 22, 132, 226, 105, 244], [150, 280, 24, 112, 284, 72, 297], [190, 440, 16, 155, 420, 126, 418], [235, 480, 14, 200, 478, 172, 470]]);
  // the body: two long bends down to the tail
  var body = piece().stroke([[99, 372, 1], [122, 462, 20], [190, 540, 44], [300, 572, 50], [430, 600, 50], [524, 680, 56], [512, 782, 62], [400, 818, 54], [255, 818, 52], [146, 885, 60], [126, 968, 50], [196, 1042, 37], [305, 1056, 27], [400, 1082, 30]], .1)
    .spikes([[215, 785, 20, 178, 772, 150, 748], [275, 778, 18, 240, 764, 208, 762], [345, 780, 16, 318, 764, 288, 752], [470, 770, 20, 430, 750, 394, 744], [168, 930, 14, 198, 944, 216, 914], [165, 985, 16, 215, 978, 236, 1008]], .1)
    // left arm, thrown back, with a ruffled elbow
    .stroke([[320, 600, 46], [262, 640, 48], [195, 634, 32], [150, 612, 27]], .12)
    .spikes([[290, 640, 30, 345, 668, 396, 676], [285, 650, 30, 335, 690, 364, 728], [280, 655, 32, 295, 715, 326, 750], [300, 630, 26, 340, 650, 368, 652]], .12)
    .stroke([[160, 620, 25], [154, 552, 21], [112, 524, 14], [64, 547, 1]], .12).stroke([[162, 622, 24], [104, 580, 21], [66, 580, 14], [62, 632, 1]], .12).stroke([[158, 620, 24], [172, 666, 20], [150, 694, 13], [106, 686, 1]], .12)
    // right leg, stepping out
    .stroke([[420, 850, 46], [440, 908, 46], [520, 925, 40], [578, 910, 28]], .12)
    .spikes([[425, 910, 34, 350, 918, 282, 933], [425, 900, 28, 360, 892, 304, 884], [430, 930, 24, 372, 940, 332, 952]], .12)
    .stroke([[555, 915, 28], [600, 868, 20], [640, 876, 14], [640, 926, 1]], .12).stroke([[565, 920, 26], [618, 918, 20], [618, 958, 14], [572, 979, 1]], .12).stroke([[500, 930, 28], [474, 968, 20], [486, 1000, 12], [517, 1021, 1]], .12)
    // back foot
    .stroke([[160, 1050, 24], [120, 1078, 30], [94, 1082, 26]], .12)
    .stroke([[115, 1072, 26], [66, 1034, 18], [24, 1040, 12], [32, 1096, 1]], .12).stroke([[110, 1084, 24], [62, 1086, 17], [46, 1108, 11], [75, 1145, 1]], .12).stroke([[112, 1080, 24], [98, 1122, 18], [116, 1142, 9], [150, 1143, 1]], .12)
    // flame at the end of the tail
    .stroke([[385, 1078, 28], [420, 1110, 42], [436, 1160, 34], [452, 1200, 20], [428, 1243, 1]], .1)
    .spikes([[400, 1082, 26, 440, 1048, 464, 1074], [425, 1100, 28, 468, 1094, 493, 1078], [430, 1115, 28, 478, 1122, 502, 1146], [440, 1140, 26, 480, 1162, 517, 1158], [415, 1130, 26, 424, 1190, 392, 1218], [400, 1110, 26, 364, 1150, 378, 1197], [400, 1100, 22, 362, 1130, 332, 1114]], .1);
  var head = piece().fill([[322, 188], [352, 160], [400, 158], [452, 168], [498, 182], [524, 206], [560, 196], [600, 186], [628, 208], [626, 240], [600, 266], [556, 284], [530, 280], [508, 270], [478, 288], [466, 322], [420, 332], [384, 326], [352, 296], [326, 262], [336, 224]], [[[446, 204], [480, 206], [520, 228], [482, 238]], [[552, 222], [574, 226], [560, 232]]], .14)
    .fill([[458, 288], [486, 290], [506, 320], [516, 350], [542, 366], [562, 362], [582, 364], [606, 342], [604, 376], [590, 402], [548, 412], [510, 386], [478, 356]], [], .14)
    // horns, ear, brow, cheek
    .stroke([[385, 190, 34], [350, 138, 21], [322, 96, 12], [307, 50, 1]], .14).stroke([[438, 168, 28], [418, 130, 22], [396, 90, 15], [394, 41, 1]], .14)
    .spikes([[420, 175, 20, 392, 146, 379, 110], [365, 190, 22, 338, 162, 318, 140], [400, 290, 24, 345, 296, 312, 268], [410, 310, 26, 378, 322, 362, 350], [370, 210, 22, 338, 208, 318, 190]], .14)
    // snout, teeth and beard
    .spikes([[600, 215, 14, 620, 190, 632, 178], [605, 235, 14, 628, 236, 637, 226], [590, 255, 12, 612, 258, 632, 248], [596, 200, 10, 600, 182, 594, 168], [540, 366, 9, 552, 350, 550, 332], [578, 364, 11, 574, 344, 580, 326], [598, 358, 10, 600, 340, 598, 326], [500, 365, 14, 482, 362, 466, 336], [515, 385, 14, 498, 384, 486, 386], [545, 398, 12, 540, 404, 538, 412], [575, 390, 12, 582, 400, 574, 408], [594, 370, 12, 602, 384, 600, 398]], .14);
  return {
    still: [neck.points(), body.points()], head: head.points(),
    claw: piece().stroke([[352, 512, 26], [352, 470, 34], [360, 440, 36]], .16).stroke([[345, 455, 28], [316, 412, 20], [340, 384, 13], [388, 392, 1]], .16).stroke([[362, 448, 30], [380, 408, 18], [408, 408, 13], [434, 444, 1]], .16).stroke([[368, 462, 30], [402, 448, 18], [430, 452, 12], [452, 485, 1]], .16).points(),
    upper: piece().stroke([[572, 222, 18], [572, 160, 17], [612, 142, 14], [640, 178, 12], [664, 212, 12], [692, 200, 8], [701, 163, 1]], .15).points(),
    lower: piece().stroke([[524, 284, 7], [560, 300, 11], [606, 274, 10], [644, 256, 9], [662, 278, 8], [652, 324, 1]], .16).points()
  };
}

var D = null;
export var DRAGON = {label:'A dragon, waving', fit:[.72, 1.18, 1.14], shade:{base:1.04, gain:.4, dir:[-.3, .4, .87]},
  plot:function(put, t){
    D = D || build();
    var nod = .035*Math.sin(t*1.1);
    // a slow ripple runs through the whole dragon
    function ripple(x, y, z, nx, ny, nz, tone, part){ put(x + .022*Math.sin(y*4.2 - t*1.5), y + .02*Math.sin(x*4.5 + y*1.5 + t*1.2), z, nx, ny, nz, tone, part); }
    // turns a piece about a point on the sheet, and passes it on
    function turned(px, py, angle, next){
      var o = at(px, py), c = Math.cos(angle), s = Math.sin(angle);
      return function(x, y, z, nx, ny, nz, tone, part){ x -= o[0]; y -= o[1]; next(o[0] + x*c - y*s, o[1] + x*s + y*c, z, nx*c - ny*s, nx*s + ny*c, nz, tone, part); };
    }
    var head = turned(330, 235, nod, ripple);
    D.still.forEach(function(P){ plotAll(P, ripple); }); plotAll(D.head, head);
    plotAll(D.claw, turned(352, 505, .08 + .3*Math.sin(t*3.2), ripple));
    plotAll(D.upper, turned(572, 215, .1*Math.sin(t*1.7), head)); plotAll(D.lower, turned(528, 286, .12*Math.sin(t*1.7 - 1), head));
  }};
