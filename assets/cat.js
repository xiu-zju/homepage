/* 桌上的猫。坐着和炸毛是同一副骨架的两个极端，中间每一帧都按比例算出来，所以是连续变形，不是换图。
   对外只有两个动作：Cat.fright() 受惊，Cat.pet() 摸头 */
window.Cat = (function () {
  'use strict';
  var svg = document.querySelector('.pile');
  var hop = svg.querySelector('.hop');
  var tail = svg.querySelector('.tail');
  var trunk = svg.querySelector('.trunk');
  var head = svg.querySelector('.head');
  var skull = svg.querySelector('.skull');
  var balls = svg.querySelectorAll('.ball');
  var slits = svg.querySelectorAll('.slit');
  var lids = svg.querySelector('.lids');
  var mark = svg.querySelector('.mark');

  function mix(a, b, k) { return a + (b - a) * k; }
  function cubic(p, t) {
    var u = 1 - t;
    return [0, 1].map(function (i) { return u * u * u * p[0][i] + 3 * u * u * t * p[1][i] + 3 * u * t * t * p[2][i] + t * t * t * p[3][i]; });
  }

  /* ---- 两个姿势的轮廓，点数相同，一一对应 ---- */
  var BACK = 30;                                  // 背上的点数，隔一个是一撮毛
  var sitting = [], arched = [], i, t, a;
  for (i = 0; i <= BACK; i++) {
    t = i / BACK;
    sitting.push(t < .45 ? cubic([[35, 150], [24, 122], [34, 96], [46, 76]], t / .45)
      : t > .55 ? cubic([[84, 76], [96, 96], [106, 122], [95, 150]], (t - .55) / .45)
      : [mix(46, 84, (t - .45) / .1), 76]);
    if (i < 4) arched.push([mix(9, 12, i / 3), mix(150, 106, i / 3)]);
    else if (i > BACK - 4) arched.push([mix(103, 106, (BACK - i) / 3), mix(150, 112, (BACK - i) / 3)]);
    else {
      a = Math.PI * (1 - (i - 3) / (BACK - 6) * .95);
      arched.push([57 + 46 * Math.cos(a), 106 - 72 * Math.sin(a)]);
    }
  }
  // 肚子和四条腿：坐着时都收在底边上，站起来才撑开
  var under = [[90, 150], [85, 120], [80, 150], [67, 150], [71, 114], [63, 104], [49, 104], [41, 114], [45, 150], [32, 150], [28, 122], [22, 150]];
  under.forEach(function (p, n) { arched.push(p); sitting.push([mix(91, 39, n / (under.length - 1)), 150]); });

  var LINKS = 14;
  var curled = [], raised = [];
  for (i = 0; i <= LINKS; i++) {
    t = i / LINKS;
    curled.push(t < .6 ? cubic([[42, 143], [10, 148], [0, 128], [9, 111]], t / .6) : cubic([[9, 111], [14, 101], [10, 92], [2, 90]], (t - .6) / .4));
    raised.push(cubic([[20, 110], [2, 86], [-6, 44], [10, 8]], t));
  }
  var CALM = [27, 46, 25, 13, 25, 5, 32, 9, 53, 23, 65, 20, 77, 23, 98, 9, 105, 5, 105, 13, 103, 46, 110, 69, 90, 82, 65, 82, 20, 69, 27, 46];
  var FLAT = [27, 48, 15, 19, 12, 10, 22, 12, 51, 24, 65, 21, 79, 24, 108, 12, 118, 10, 115, 19, 103, 48, 110, 69, 90, 84, 65, 84, 20, 69, 27, 48];

  function line(points) { return 'M' + points.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L') + 'z'; }

  /* ---- 按当前的各项数值画一帧 ----
     pose 0 坐着 1 弓背；fur 毛炸开多少；ears 耳朵压平；wide 眼睛瞪大；lid 眼睛闭上；sway 尾巴左右；nod/tilt 头 */
  function draw(s) {
    var body = sitting.map(function (p, n) { return [mix(p[0], arched[n][0], s.pose), mix(p[1], arched[n][1], s.pose)]; });
    if (s.fur > .01) {
      var flat = body.slice();
      for (var n = 3; n < BACK - 5; n += 2) {     // 隔一个点往外、往后拔出一撮毛
        var dx = flat[n + 1][0] - flat[n - 1][0], dy = flat[n + 1][1] - flat[n - 1][1], len = Math.hypot(dx, dy) || 1;
        body[n] = [flat[n][0] + (dy / len * 12 - dx / len * 4) * s.fur, flat[n][1] - (dx / len * 12 + dy / len * 4) * s.fur];
      }
    }
    trunk.setAttribute('d', line(body));

    var mid = curled.map(function (p, n) {
      var along = n / LINKS;
      return [mix(p[0], raised[n][0], s.pose) + s.sway * along * along * 13, mix(p[1], raised[n][1], s.pose) + Math.abs(s.sway) * along * along * 2];
    });
    var left = [], right = [], tip;
    for (var m = 0; m <= LINKS; m++) {
      var p0 = mid[Math.max(0, m - 1)], p1 = mid[Math.min(LINKS, m + 1)];
      var ux = p1[0] - p0[0], uy = p1[1] - p0[1], ul = Math.hypot(ux, uy) || 1;
      ux /= ul; uy /= ul;
      var thick = 5 + s.fur * 7 * Math.sin(Math.PI * Math.min(1, .2 + m / LINKS * .72));
      var out = thick + (m % 2 && m < LINKS - 1 ? s.fur * 7 : 0);
      var fall = m % 2 ? s.fur * 4 : 0;           // 毛尖朝尾巴梢的方向
      left.push([mid[m][0] + uy * out + ux * fall, mid[m][1] - ux * out + uy * fall]);
      right.unshift([mid[m][0] - uy * out + ux * fall, mid[m][1] + ux * out + uy * fall]);
      if (m === LINKS) tip = [25, 60, 90, 120, 155].map(function (deg) {   // 尾巴梢：平时是圆头，炸毛时拔尖
        var c = Math.cos(deg / 180 * Math.PI) * thick, q = Math.sin(deg / 180 * Math.PI) * thick * (1 + (deg === 90 ? s.fur * .9 : 0));
        return [mid[m][0] + uy * c + ux * q, mid[m][1] - ux * c + uy * q];
      });
    }
    tail.setAttribute('d', line(left.concat(tip, right)));

    var e = CALM.map(function (v, n) { return mix(v, FLAT[n], s.ears).toFixed(1); });
    skull.setAttribute('d', 'M' + e.slice(0, 4).join(' ') + 'Q' + e.slice(4, 8).join(' ') + 'L' + e.slice(8, 10).join(' ') + 'Q' + e.slice(10, 14).join(' ') + 'L' + e.slice(14, 16).join(' ') + 'Q' + e.slice(16, 20).join(' ') + 'L' + e.slice(20, 22).join(' ') + 'C' + e.slice(22, 28).join(' ') + 'S' + e.slice(28, 32).join(' ') + 'z');
    var size = mix(1, .78, s.pose);
    var hx = mix(65, 110, s.pose), hy = mix(76, 92, s.pose) + s.nod;   // 脖子的位置
    head.setAttribute('transform', 'translate(' + hx.toFixed(2) + ' ' + hy.toFixed(2) + ') rotate(' + s.tilt.toFixed(2) + ') scale(' + size.toFixed(3) + ') translate(-65 -76)');
    balls.forEach(function (b) { b.setAttribute('rx', mix(7.5, 12.5, s.wide).toFixed(2)); b.setAttribute('ry', (mix(8.5, 12.5, s.wide) * (1 - s.lid)).toFixed(2)); });
    slits.forEach(function (b) { b.setAttribute('rx', mix(2.8, 3.3, s.wide).toFixed(2)); b.setAttribute('ry', (mix(5.6, 3.3, s.wide) * (1 - s.lid)).toFixed(2)); });
    lids.setAttribute('opacity', Math.max(0, (s.lid - .75) * 4).toFixed(2));

    hop.setAttribute('transform', 'translate(' + (65 + s.x).toFixed(2) + ' ' + (150 + s.y).toFixed(2) + ') rotate(' + s.turn.toFixed(2) + ') scale(' + (1 + (1 - s.tall) * .6).toFixed(3) + ' ' + s.tall.toFixed(3) + ') translate(-65 -150)');
    mark.setAttribute('transform', 'translate(' + (hx + 3).toFixed(1) + ' ' + (hy - 66 * size - 13 * s.mark).toFixed(1) + ') rotate(8) scale(' + (s.mark * 1.35).toFixed(3) + ')');
  }

  /* ---- 受惊：每项数值一条时间线 [毫秒, 值]，两点之间平滑过渡；各部位错开一点起落，才不像换挡 ---- */
  var FRIGHT = {
    wide: [[0, 0], [130, 1], [1500, 1], [2300, 0]],                        // 眼睛最先反应
    ears: [[30, 0], [190, 1], [1700, 1], [2700, 0]],
    tall: [[0, 1], [130, .74], [270, 1.16], [430, 1], [585, 1], [655, .8], [790, 1.05], [900, 1], [2000, 1], [2500, .93], [2800, 1.02], [3050, 1]],
    y: [[130, 0], [370, -66, 'out'], [600, 0, 'in'], [700, -7, 'out'], [800, 0, 'in']],
    turn: [[130, 0], [340, -8], [600, 0]],
    pose: [[90, 0], [400, 1], [1750, 1], [2650, 0]],                       // 起身弓背；最后慢慢坐回去
    fur: [[120, 0], [420, 1.15], [560, 1], [1500, 1], [2200, .45], [3200, 0]],   // 毛最后才顺下来
    mark: [[110, 0], [250, 1.25], [340, 1], [1250, 1], [1330, 1.12], [1470, 0]]
  };
  var LENGTH = 3250;
  function at(keys, now) {
    if (now <= keys[0][0]) return keys[0][1];
    for (var n = 1; n < keys.length; n++) {
      if (now > keys[n][0]) continue;
      var k = (now - keys[n - 1][0]) / (keys[n][0] - keys[n - 1][0]);
      k = keys[n][2] === 'out' ? 1 - (1 - k) * (1 - k) : keys[n][2] === 'in' ? k * k : k * k * (3 - 2 * k);
      return mix(keys[n - 1][1], keys[n][1], k);
    }
    return keys[keys.length - 1][1];
  }

  /* ---- 摸头：头被轻轻按下去，左右蹭，耳朵放松，眼睛舒服地闭上 ---- */
  function enjoy(s, much, phase) {
    s.lid = Math.max(s.lid, much);
    s.ears = Math.max(s.ears, much * .55);
    s.nod += much * (4 + Math.sin(phase * 1.6) * 1.5);
    s.tilt += much * Math.sin(phase * 1.15) * 7;
    s.tall -= much * .035;
  }

  var scared = -1;                                // 受惊开始的时刻，-1 表示没有
  var petted = 0;                                 // 摸头持续到什么时候
  var wagged = 0;                                 // 甩尾巴持续到什么时候
  var bliss = 0, wag = 0, phase = 0;              // 舒服、甩尾的程度，渐入渐出
  var running = false, before = 0;

  function frame(now) {
    var dt = Math.min(50, Math.max(0, now - before));
    before = now;
    var s = { pose: 0, fur: 0, ears: 0, wide: 0, lid: 0, sway: 0, nod: 0, tilt: 0, x: 0, y: 0, turn: 0, tall: 1, mark: 0 };
    if (scared >= 0) {
      var t = now - scared;
      for (var key in FRIGHT) s[key] = at(FRIGHT[key], t);
      if (t > 780 && t < 1750) s.x = Math.sin(t * .075) * 2.2 * Math.min(1, (1750 - t) / 500);   // 发抖，越抖越轻
      if (t > LENGTH) scared = -1;
    }
    bliss += ((now < petted ? 1 : 0) - bliss) * (1 - Math.exp(-dt / (now < petted ? 110 : 260)));
    wag += ((now < wagged || now < petted ? 1 : 0) - wag) * (1 - Math.exp(-dt / 200));
    phase += dt * (now < petted ? .0045 : .0095);
    s.sway = Math.sin(phase) * wag;
    enjoy(s, bliss, phase);
    running = scared >= 0 || now < petted || now < wagged || bliss > .004 || wag > .004;
    if (!running) { bliss = wag = 0; s = { pose: 0, fur: 0, ears: 0, wide: 0, lid: 0, sway: 0, nod: 0, tilt: 0, x: 0, y: 0, turn: 0, tall: 1, mark: 0 }; }
    draw(s);
    if (running) requestAnimationFrame(frame);
  }
  function start() {
    if (running) return;
    running = true;
    phase = 0;
    before = performance.now();
    requestAnimationFrame(frame);
  }

  return {
    length: LENGTH,
    get scared() { return scared >= 0; },
    fright: function () { if (scared < 0) { scared = performance.now(); petted = wagged = 0; start(); } },
    pet: function () { if (scared < 0) { petted = performance.now() + 1700; start(); } },   // 接着点就一直舒服着
    wag: function () { if (!running) { wagged = performance.now() + 1500; start(); } },
    still: function (t, much, phase) { var s = { x: 0, sway: 0, lid: 0, nod: 0, tilt: 0 }; for (var k in FRIGHT) s[k] = at(FRIGHT[k], t); if (much) { s.sway = Math.sin(phase); enjoy(s, much, phase); } draw(s); }   // 定格一帧，检查画面用
  };
})();
