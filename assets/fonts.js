/* 按页面上实际写的字去取字体，每种只下载用到的字（几十 KB）。
   改文案不用动这里：打开页面时会自己看一遍，之后内容有变化也会把新字补上 */
window.Fonts = (function () {
  'use strict';
  var HOSTS = ['https://fonts.googleapis.cn', 'https://fonts.googleapis.com'];   // 前一个打不开时换后一个
  var LATIN = /[\u0000-ɏ]/;
  var FONTS = [   // 样式里用到 name 的文字，就取 query 这款字体；only 限定字符，skip 是交给简体版切片的几个字（见 style.css 开头）
    { name: 'LXGW WenKai TC', query: 'LXGW+WenKai+TC:wght@400;700', skip: /[内！、。，：]/ },
    { name: 'Noto Serif SC', query: 'Noto+Serif+SC:wght@200;300;400;600' },
    { name: 'Cormorant Garamond', query: 'Cormorant+Garamond:wght@300;400', only: LATIN },
    { name: 'Chiron GoRound TC', query: 'Chiron+GoRound+TC:wght@900' }
  ];
  FONTS.forEach(function (f) { f.had = new Set(); });

  function css(path, n) {
    return fetch(HOSTS[n] + path).then(function (r) {
      if (!r.ok) throw r.status;
      return r.text();
    }).catch(function (e) {
      if (n + 1 < HOSTS.length) return css(path, n + 1);
      throw e;
    });
  }

  // 取一批字。每批都标明自己管哪些字，所以分几次取也不会互相盖住
  function need(font, text) {
    var fresh = Array.from(new Set(text)).filter(function (c) {
      return c >= ' ' && !font.had.has(c) && !(font.skip && font.skip.test(c)) && !(font.only && !font.only.test(c));
    });
    if (!fresh.length) return;
    fresh.forEach(function (c) { font.had.add(c); });
    var range = fresh.map(function (c) { return 'U+' + c.codePointAt(0).toString(16); }).join(',');
    css('/css2?family=' + font.query + '&text=' + encodeURIComponent(fresh.join('')), 0).then(function (sheet) {
      sheet.split('@font-face').slice(1).forEach(function (one) {
        document.fonts.add(new FontFace(font.name, /url\([^)]+\)/.exec(one)[0], {
          weight: /font-weight:\s*(\d+)/.exec(one)[1], unicodeRange: range, display: 'swap'
        }));
      });
    }).catch(function () {
      fresh.forEach(function (c) { font.had.delete(c); });   // 没取到，下次遇到再试
    });
  }

  // 看一遍 root 里的文字各自用什么字体，把字凑齐再一起取
  function scan(root) {
    var wanted = FONTS.map(function () { return ''; });
    var walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (var node = walk.nextNode(); node; node = walk.nextNode()) {
      if (!node.data.trim() || !node.parentElement || /^(SCRIPT|STYLE)$/.test(node.parentElement.tagName)) continue;
      var family = getComputedStyle(node.parentElement).fontFamily;
      FONTS.forEach(function (f, n) { if (family.indexOf(f.name) >= 0) wanted[n] += node.data; });
    }
    FONTS.forEach(function (f, n) { need(f, wanted[n]); });
  }

  if (!window.FontFace || !document.fonts) return { ready: function () {} };
  scan(document.body);
  new MutationObserver(function (list) {
    new Set(list.map(function (m) { return m.target.nodeType === 1 ? m.target : m.target.parentElement; })).forEach(function (el) { if (el) scan(el); });
  }).observe(document.body, { childList: true, characterData: true, subtree: true });

  return {
    // 文字还没上屏，先按 el 的字体把字备好
    ready: function (el, text) {
      var family = getComputedStyle(el).fontFamily;
      FONTS.forEach(function (f) { if (family.indexOf(f.name) >= 0) need(f, text); });
    }
  };
})();
