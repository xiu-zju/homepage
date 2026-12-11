(function () {
  var BLOG = 'https://blog.showxiu.top';
  var BOOK = 'https://book.showxiu.top';
  var panels = Array.prototype.slice.call(document.querySelectorAll('.panel'));
  var phone = matchMedia('(max-width: 899px) and (min-height: 500px)');  // 与样式里的手机布局一致
  var calm = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- 展开 / 收起 ---------- */
  var body = document.body;
  var timer = 0;
  var current = null;                             // 已经展开的画面，null 是首屏

  // panel 为 null 时回到首屏
  function open(panel) {
    clearTimeout(timer);
    current = panel;
    body.classList.remove('greet');
    body.classList.toggle('home', !panel);
    panels.forEach(function (p) { p.classList.toggle('open', p === panel); });
    hover = null;
    aim();
  }

  /* 宽度由弹簧逐帧推动：随时可以换目标，速度是连续的，所以鼠标怎么划都不会顿。
     bars[0] 是左侧头像栏的宽度（vw），后面四个是每幅画面的伸展倍数 */
  var me = document.querySelector('.me');
  var css = getComputedStyle(document.documentElement);
  var ME = parseFloat(css.getPropertyValue('--me'));
  var ME_HOME = parseFloat(css.getPropertyValue('--me-home'));
  var GROW = parseFloat(css.getPropertyValue('--grow'));
  var SWELL = 0.9;                                // 鼠标飞快扫过时，画面鼓起来的幅度
  var STIFF = 17;                                 // 弹簧的快慢，越大越快
  var hover = null;                               // 正被飞快扫过的画面
  var bars = [{ at: ME_HOME, to: ME_HOME, v: 0 }].concat(panels.map(function () { return { at: 1, to: 1, v: 0 }; }));
  var running = false;
  var then = 0;

  function aim() {
    bars[0].to = current ? ME : ME_HOME;
    panels.forEach(function (p, i) {
      var to = p === current ? GROW : 1;
      if (hover) {
        if (p === hover) to += SWELL;
        else if (current) to -= p === current ? SWELL : 0;
        else to -= SWELL / (panels.length - 1);
      }
      bars[i + 1].to = to;
    });
    if (calm.matches) bars.forEach(function (b) { b.at = b.to; b.v = 0; });
    if (running) return;
    running = true;
    then = performance.now();
    requestAnimationFrame(step);
  }
  function step(now) {
    var dt = Math.min(Math.max(now - then, 8), 34) / 1000;
    then = now;
    var moving = false;
    bars.forEach(function (b) {                   // 临界阻尼弹簧的精确解，不回弹
      var off = b.at - b.to;
      var k = (b.v + STIFF * off) * dt;
      var decay = Math.exp(-STIFF * dt);
      b.at = b.to + (off + k) * decay;
      b.v = (b.v - STIFF * k) * decay;
      if (Math.abs(b.at - b.to) < .002 && Math.abs(b.v) < .02) { b.at = b.to; b.v = 0; } else moving = true;
    });
    me.style.flexBasis = bars[0].at + 'vw';
    hang(bars[0].at, bars[0].v);
    panels.forEach(function (p, i) { p.style.flexGrow = bars[i + 1].at; });
    running = moving;
    if (moving) requestAnimationFrame(step);
  }

  /* 工牌：跟着左栏移动和缩放，同时像钟摆一样带着惯性摆动 */
  var badge = document.querySelector('.badge');
  var angle = 0;
  var spin = 0;                                   // 角速度（度/秒）
  var pull = 0;                                   // 上一帧挂点的速度
  var swinging = false;
  var before = 0;
  function hang(width, v) {
    if (phone.matches) return;
    badge.style.left = width / 2 + 'vw';
    badge.style.scale = .78 + .22 * (width - ME) / (ME_HOME - ME);
    push((v - pull) * .45);                       // 挂点突然移动，牌子会落在后面
    pull = v;
  }
  function push(by) {
    if (calm.matches || !by) return;
    spin = Math.max(-80, Math.min(80, spin + by));
    if (swinging) return;
    swinging = true;
    before = performance.now();
    requestAnimationFrame(swing);
  }
  function swing(now) {
    var dt = Math.min(Math.max(now - before, 8), 34) / 2000;
    before = now;
    for (var i = 0; i < 2; i++) {
      spin += (-38 * angle - 2 * spin) * dt;
      angle += spin * dt;
    }
    swinging = Math.abs(angle) > .02 || Math.abs(spin) > .1;
    if (!swinging) angle = spin = 0;
    badge.style.rotate = angle + 'deg';
    if (swinging) requestAnimationFrame(swing);
  }
  // 鼠标划过、手指横着拨，都会让它摆起来
  var grip = null;
  badge.addEventListener('pointermove', function (e) {
    if (grip !== null) push((e.clientX - grip) * -.2);
    grip = e.clientX;
  });
  badge.addEventListener('pointerdown', function (e) {
    grip = e.clientX;
    if (e.pointerType !== 'mouse') push(e.clientX < innerWidth / 2 ? -14 : 14);   // 轻点一下也会晃
  });
  ['pointerleave', 'pointercancel'].forEach(function (type) {
    badge.addEventListener(type, function () { grip = null; });
  });

  /* 桌上的猫 */
  var desk = document.querySelector('.desk');
  var eyes = document.querySelector('.eyes');
  var pupils = document.querySelector('.pupils');
  var busy = 0;                                   // 盯着工牌、受惊的时候不理鼠标
  function look(x, y) {                           // 看向屏幕上的一点
    var box = eyes.getBoundingClientRect();
    var dx = x - box.left - box.width / 2;
    var dy = y - box.top - box.height / 2;
    var far = Math.max(1, Math.hypot(dx, dy));
    var much = Math.min(1, far / 120);
    pupils.style.setProperty('--lx', dx / far * much * 4 + 'px');
    pupils.style.setProperty('--ly', dy / far * much * 3 + 'px');
  }
  function watch() {                              // 看工牌
    var box = badge.querySelector('.card').getBoundingClientRect();
    look(box.left + box.width / 2, box.top + box.height / 2);
  }
  function spook() {
    if (calm.matches) return;
    Cat.fright();
    setTimeout(function () { dunk(45); }, 130);   // 起跳一蹬，落下一砸，书都会往水里沉一下
    setTimeout(function () { dunk(130); }, 610);
    desk.classList.add('spook');                  // 书和杯子跟着震一下
    clearTimeout(busy);
    setTimeout(watch, 1900);                      // 缓过来以后，斜眼看着那块牌子
    busy = setTimeout(function () { desk.classList.remove('spook'); busy = 0; }, Cat.length + 900);
  }
  document.querySelector('.pile').addEventListener('click', function (e) {   // 点它是摸头，不是收起画面
    e.stopPropagation();
    if (!Cat.scared) dunk(18);
    Cat.pet();
  });
  if (!calm.matches) setInterval(function () { if (!document.hidden && (!phone.matches || body.classList.contains('home'))) Cat.wag(); }, 6500);
  document.addEventListener('pointermove', function (e) { if (!busy && (!phone.matches || body.classList.contains('home'))) look(e.clientX, e.clientY); }, { passive: true });

  /* 手机上书和杯子漂在第一道波浪上：水面多高就浮多高，顺着坡度歪，带一点弹性 */
  var strip = document.querySelector('.strips .music');
  var floats = [['.pile', .06], ['.mug', .14]].map(function (f) {   // 后一个数是没在水里的部分
    return { el: desk.querySelector(f[0]), sunk: f[1], y: 0, vy: 0, a: 0, va: 0 };
  });
  var swells = null;                              // 两道浪的尺寸和它们正在播放的动画
  var floating = false;
  var tide = 0;
  function dunk(v) { if (floating) floats[0].vy += v; }
  function survey() {                             // 只在开始和改变窗口时量一次，漂的时候不再读排版
    var playing = strip.getAnimations ? strip.getAnimations({ subtree: true }) : [];
    var top = strip.getBoundingClientRect().top - desk.getBoundingClientRect().bottom;
    swells = ['::before', '::after'].map(function (name) {
      var style = getComputedStyle(strip, name);
      return {
        move: playing.filter(function (a) { return a.effect.pseudoElement === name; })[0],
        wide: parseFloat(style.width) - strip.clientWidth,
        high: parseFloat(style.height),
        top: top + parseFloat(style.top)
      };
    });
    floats.forEach(function (f) {
      var box = getComputedStyle(f.el);
      f.wide = parseFloat(box.width);
      f.tall = parseFloat(box.height);
      f.left = f.el === floats[0].el ? parseFloat(box.left) : strip.clientWidth - parseFloat(box.right) - f.wide;
    });
    return swells[0].move && swells[1].move;
  }
  function level(x) {                             // 横坐标 x 处的水面（两道浪里高的那道），浪形和样式里的 --wave 一致
    return Math.min.apply(null, swells.map(function (w) {
      var at = x / w.wide - w.move.effect.getComputedTiming().progress;
      return w.top + w.high * (11 - 9 * Math.sin(at * 2 * Math.PI)) / 42;
    }));
  }
  function drift(now) {
    floating = phone.matches && body.classList.contains('home') && !calm.matches;
    if (!floating) return;
    var dt = Math.min(Math.max(now - tide, 0), 40) / 2000;
    tide = now;
    floats.forEach(function (f) {
      var l = level(f.left + f.wide * .1), m = level(f.left + f.wide * .5), r = level(f.left + f.wide * .9);
      var y = (l + m * 2 + r) / 4 + f.tall * f.sunk;
      var a = Math.atan2(r - l, f.wide * .8) * 180 / Math.PI;
      if (f.fresh) { f.y = y; f.a = a; f.vy = f.va = 0; f.fresh = false; }
      for (var i = 0; i < 2; i++) {
        f.vy += ((y - f.y) * 70 - f.vy * 5) * dt; f.y += f.vy * dt;
        f.va += ((a - f.a) * 45 - f.va * 5) * dt; f.a += f.va * dt;
      }
      f.el.style.transform = 'translateY(' + f.y.toFixed(2) + 'px) rotate(' + f.a.toFixed(2) + 'deg)';
    });
    requestAnimationFrame(drift);
  }
  function launch() {
    if (floating || !phone.matches || calm.matches || !body.classList.contains('home') || !survey()) return;
    floats.forEach(function (f) { f.fresh = true; });
    desk.classList.add('afloat');
    tide = performance.now();
    floating = true;
    requestAnimationFrame(drift);
  }
  launch();
  addEventListener('resize', function () {
    if (phone.matches) { if (floating) survey(); else launch(); return; }
    desk.classList.remove('afloat');
    floats.forEach(function (f) { f.el.style.transform = ''; });
  });
  new MutationObserver(launch).observe(body, { attributes: true, attributeFilter: ['class'] });   // 翻回首页时接着漂

  // 开场：牌子掉下来、绳子绷直的那一刻，晃两下
  var fall = badge.getAnimations ? badge.getAnimations().filter(function (a) { return a.animationName === 'fall'; })[0] : null;
  if (fall) { busy = setTimeout(function () {}, 0); setTimeout(watch, 420 - (fall.currentTime || 0)); }   // 先抬眼看着它掉
  if (fall) setTimeout(function () { spook(); push(62); }, Math.max(0, 780 - (fall.currentTime || 0)));   // 0.3 秒等待 + 1.2 秒的 40%

  /* 鼠标指着谁：移动途中按出发时的排版来认，停一下再换成眼前的排版。
     不然路过的画面一鼓起来就把后面的挤走，瞄着笔记会停在耳机上 */
  var base = null;                                // 出发时展开着的画面
  var rest = 0;
  function under(x) {
    var vw = x / innerWidth * 100;
    var edge = base ? ME : ME_HOME;
    if (vw < edge) return null;
    var unit = (100 - edge) / (panels.length + (base ? GROW - 1 : 0));
    for (var i = 0; i < panels.length; i++) {
      edge += unit * (panels[i] === base ? GROW : 1);
      if (vw < edge) return panels[i];
    }
    return panels[panels.length - 1];
  }

  var speed = 0;                                  // 横向速度（像素/毫秒），取最近几次移动的平均
  var last = null;
  document.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse' || phone.matches) return;
    var dt = last ? e.timeStamp - last.t : 0;
    if (last && dt < 1) return;
    speed = !last || dt > 120 ? 0 : speed * .5 + Math.abs(e.clientX - last.x) / dt * .5;
    last = { x: e.clientX, t: e.timeStamp };
    clearTimeout(rest);
    rest = setTimeout(function () { base = current; }, 120);
    openSoon(under(e.clientX));
    if (!current) base = null;
  });

  // 移到哪幅，哪幅下一帧就动：正常移动直接展开；飞快扫过时先鼓起来，慢下来或停住再完全展开
  function openSoon(panel) {
    clearTimeout(timer);
    if (panel !== current && speed < 1) { open(panel); return; }
    var next = panel === current ? null : panel;
    if (next !== hover) { hover = next; aim(); }
    if (panel !== current) timer = setTimeout(function () { open(panel); }, 35);
  }
  document.documentElement.addEventListener('pointerleave', function () {
    clearTimeout(timer);
    if (hover) { hover = null; aim(); }
  });

  me.addEventListener('click', function () { if (!phone.matches) { open(null); base = null; } });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !phone.matches) open(null); });

  if (!calm.matches && !phone.matches) {
    setTimeout(function () { if (!current) body.classList.add('greet'); }, 2300);   // 等工牌掉完再来
    setTimeout(function () { body.classList.remove('greet'); }, 4000);
  }

  panels.forEach(function (panel) {
    var blockTap = false;
    // 还没展开时，第一下只展开，第二下才进入
    panel.addEventListener('pointerdown', function () {
      blockTap = !panel.classList.contains('open');
    });
    panel.addEventListener('click', function (e) {
      if (blockTap) {
        e.preventDefault();
        if (phone.matches) jump(panel); else { open(panel); base = panel; }
      }
      blockTap = false;
    });
    panel.addEventListener('focusin', function (e) {
      if (!phone.matches && e.target.matches(':focus-visible')) open(panel);
    });
    // 画面随鼠标轻微移动
    panel.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' || calm.matches) return;
      var r = panel.getBoundingClientRect();
      panel.style.setProperty('--px', ((e.clientX - r.left) / r.width * 2 - 1).toFixed(3));
      panel.style.setProperty('--py', ((e.clientY - r.top) / r.height * 2 - 1).toFixed(3));
    });
  });

  /* ---------- 手机：整屏翻页 ---------- */
  var dots = document.querySelector('.dots');

  // 翻到哪一页，就展开哪一页的画面，并点亮对应的圆点
  function arrive(page) {
    open(page === me ? null : page);
    dots.dataset.at = page.id;
    dots.querySelectorAll('.dot').forEach(function (d) {
      var on = d.getAttribute('href') === '#' + page.id;
      d.classList.toggle('on', on);
      if (on) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
    });
  }
  // 点击跳转：途中先关掉吸附、也不展开路过的页，到站后再恢复，否则长距离跳转会被半路吸回去
  var jumping = null;
  var jumpTimer = 0;
  function land() {
    if (!jumping) return;
    var page = jumping;
    jumping = null;
    clearTimeout(jumpTimer);
    body.style.scrollSnapType = '';
    body.scrollTo({ top: page.offsetTop, behavior: 'instant' });   // 恢复吸附时浏览器可能吸到别的页，这里钉住
    arrive(page);
    jumpTimer = setTimeout(function settle() {    // 很卡的手机上，残留的滚动会再推偏几个像素，停稳后校正
      var off = Math.abs(body.scrollTop - page.offsetTop);
      if (off < 1 || off > 40) return;
      body.scrollTo({ top: page.offsetTop, behavior: 'instant' });
      jumpTimer = setTimeout(settle, 600);
    }, 600);
  }
  function jump(page) {
    clearTimeout(jumpTimer);
    jumping = page;
    body.style.scrollSnapType = 'none';
    body.scrollTo({ top: page.offsetTop, behavior: calm.matches ? 'auto' : 'smooth' });
    jumpTimer = setTimeout(land, 1800);           // 兜底：迟迟没到就直接到位
    if (Math.abs(body.scrollTop - page.offsetTop) < 2) land();
  }
  body.addEventListener('scroll', function () {
    if (jumping && Math.abs(body.scrollTop - jumping.offsetTop) < 2) land();
  });
  // 途中用手划，就交还给手
  body.addEventListener('touchstart', function () {
    clearTimeout(jumpTimer);
    if (!jumping) return;
    jumping = null;
    body.style.scrollSnapType = '';
  }, { passive: true });

  var watcher = new IntersectionObserver(function (entries) {
    if (!phone.matches || jumping) return;
    entries.forEach(function (e) { if (e.isIntersecting) arrive(e.target); });
  }, { threshold: 0.55 });
  [me].concat(panels).forEach(function (page) { watcher.observe(page); });

  // 波浪、箭头、圆点：跳到对应的页
  document.querySelectorAll('.strips a, .down, .dots a').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      jump(document.querySelector(a.getAttribute('href')));
    });
  });
  // 横竖屏切换时回到首页状态
  phone.addEventListener('change', function () {
    jumping = null;
    clearTimeout(jumpTimer);
    body.style.scrollSnapType = '';
    body.scrollTop = 0;
    open(null);
  });

  /* ---------- 博客：三扇亮灯的窗是最新三篇，指着哪扇，下面就写哪篇 ---------- */
  var lamps = Array.prototype.slice.call(document.querySelectorAll('.panel .lit'));
  var lead = document.getElementById('lead');
  var post = document.getElementById('post');
  function light(n) {
    var lamp = lamps[n] || lamps[0];
    lamps.forEach(function (w, i) { w.classList.toggle('off', n > -1 && i !== n); });
    lead.textContent = n > 0 ? '还写了' : '最近写了';
    post.textContent = lamp.getAttribute('aria-label');
    post.setAttribute('href', lamp.getAttribute('href'));
  }
  lamps.forEach(function (w, i) {
    w.addEventListener('pointerenter', function () { light(i); });
    w.addEventListener('pointerleave', function () { light(-1); });
    w.addEventListener('focus', function () { light(i); });
    w.addEventListener('blur', function () { light(-1); });
  });

  // 读不到订阅时，保留页面里写好的三篇
  fetch(BLOG + '/rss/feed.xml')
    .then(function (r) { if (!r.ok) throw r.status; return r.text(); })
    .then(function (xml) {
      var doc = new DOMParser().parseFromString(xml, 'text/xml');
      Array.prototype.map.call(doc.querySelectorAll('item'), function (it) {
        return {
          title: it.querySelector('title').textContent,
          path: new URL(it.querySelector('link').textContent).pathname,
          date: new Date(it.querySelector('pubDate').textContent)
        };
      }).sort(function (a, b) { return b.date - a.date; }).slice(0, 3).forEach(function (p, i) {
        lamps[i].setAttribute('href', BLOG + p.path);
        lamps[i].setAttribute('aria-label', p.title);
      });
      light(-1);
      Fonts.ready(document.getElementById('post'), lamps.map(function (w) { return w.getAttribute('aria-label'); }).join(''));
    })
    .catch(function () {});

  /* ---------- 读书：书站里的名言和最新一本书 ---------- */
  function quotes(list) {
    if (!list || list.length < 2 || calm.matches) return;
    var box = document.getElementById('quote');
    var text = box.querySelector('blockquote');
    var from = box.querySelector('figcaption');
    var n = list.findIndex(function (q) { return q.text === text.textContent; });
    setInterval(function () {
      if (document.hidden) return;
      box.classList.add('swap');
      setTimeout(function () {
        n = (n + 1) % list.length;
        text.textContent = list[n].text;
        from.textContent = list[n].from;
        box.classList.remove('swap');
      }, 600);
    }, 9000);
  }

  var s = document.createElement('script');
  s.src = BOOK + '/config.js';
  s.onload = function () {
    var site = window.SITE || {};
    quotes(site.quotes);
    Fonts.ready(document.getElementById('quote'), (site.quotes || []).map(function (q) { return q.text + q.from; }).join(''));
    if (!site.books || !site.books.length) return;
    fetch(BOOK + '/books/' + encodeURIComponent(site.books[0]) + '.md')
      .then(function (r) { if (!r.ok) throw r.status; return r.text(); })
      .then(function (md) {
        var title = /^title:\s*(.+)$/m.exec(md);
        var author = /^author:\s*(.+)$/m.exec(md);
        if (title) {
          document.getElementById('reading').textContent =
            '最近在读《' + title[1].trim() + '》' + (author ? '，' + author[1].trim() : '');
        }
      })
      .catch(function () {});
  };
  document.body.appendChild(s);
})();
