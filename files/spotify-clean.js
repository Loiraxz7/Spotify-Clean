/* Spotify Clean 1.0.0 — gerado a partir de src/js; não editar diretamente. */
(function () {
  'use strict';
  if (window.__SPOTIFY_CLEAN__) return;
  window.__SPOTIFY_CLEAN__ = true;

/* ===== 01-core.js ===== */
/* ==========================================================================
   Spotify Clean — parte 1: núcleo, tema, fundo, wallpaper e API local
   ========================================================================== */

var VERSION = '1.2.1';
var STORE_KEY = 'spotifyClean.settings.v1';
var LYRICS_PREFIX = 'spotifyClean.lyrics.v1.';
var MAX_LYRICS_CACHE = 70;
var LOGO_URL = '/spotify-clean-logo.png';
var IS_TOP = (window.top === window.self);

var DEFAULTS = {
  wallpaper: null,
  wallpaperBlur: 0,
  wallpaperBrightness: 100,
  wallpaperDim: 38,
  bgColor: '#2563eb',
  bgColorEnabled: false,
  albumBlurEnabled: true,
  albumBlurAmount: 72,
  albumBlurOpacity: 55,
  panelOpacity: 70,
  textColor: '#ffffff',
  karaokeColor: '#ff2b2b',
  autoTrim: true,
  autoPauseBackground: true,
  reduceMotion: false,
  karaokeFontSize: 38,
  karaokeAutoScroll: true,
  karaokeOffset: 0,
  karaokeAutoFetch: true,
  settingsTab: 'native'
};

var TEXT_SWATCHES = ['#ffffff', '#e9e9e9', '#ffe3e8', '#ffd9ad', '#fff0a6', '#c9f7dc', '#bfe5ff', '#d9c9ff'];
var KARAOKE_SWATCHES = ['#ff0a0a', '#ff2b2b', '#ff4d4d', '#ff7a7a', '#d90429', '#ff9e9e'];
var BG_SWATCHES = ['#2563eb', '#7c3aed', '#db2777', '#dc2626', '#ea580c', '#eab308', '#059669', '#0891b2'];
var API_PORTS = [47654, 47655, 47656, 47657, 47658, 47659, 47660];

// ------------------------------------------------------------------ utils
function qs(sel, root) { try { return (root || document).querySelector(sel); } catch (e) { return null; } }
function qsa(sel, root) { try { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); } catch (e) { return []; } }
function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
  });
}
function normHex(v, fallback) {
  if (typeof v !== 'string') return fallback;
  v = v.trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(v)) return v;
  if (/^#[0-9a-f]{3}$/.test(v)) return '#' + v[1] + v[1] + v[2] + v[2] + v[3] + v[3];
  return fallback;
}
function hexToRgb(hex) {
  hex = normHex(hex, '#ffffff').slice(1);
  return { r: parseInt(hex.slice(0, 2), 16), g: parseInt(hex.slice(2, 4), 16), b: parseInt(hex.slice(4, 6), 16) };
}
// Versao viva da cor do karaoke para as letras: preserva o matiz escolhido
// (ex.: vermelho escuro #800000 vira um vermelho forte) para ler bem sobre
// qualquer fundo e dar contraste ao preenchimento.
function rgbToHsl(r, g, b) {
  var mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  var h = 0, s = 0, l = (mx + mn) / 2;
  if (mx !== mn) {
    var d = mx - mn;
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    if (mx === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (mx === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
  }
  return { h: h, s: s, l: l };
}
function hslToRgb(h, s, l) {
  var hue2 = function (p, q, t) {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  var r, g, b;
  if (s === 0) { r = g = b = l; }
  else {
    var q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    var p = 2 * l - q;
    r = hue2(p, q, h + 1 / 3); g = hue2(p, q, h); b = hue2(p, q, h - 1 / 3);
  }
  return { r: Math.round(r * 255), g: Math.round(g * 255), b: Math.round(b * 255) };
}
function srgbChannelToLinear(v) {
  v /= 255;
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}
function rgbLuminance(rgb) {
  return 0.2126 * srgbChannelToLinear(rgb.r) + 0.7152 * srgbChannelToLinear(rgb.g) + 0.0722 * srgbChannelToLinear(rgb.b);
}
function rgbHex(rgb) {
  function hx(n) { n = clamp(Math.round(n), 0, 255).toString(16); return n.length < 2 ? '0' + n : n; }
  return '#' + hx(rgb.r) + hx(rgb.g) + hx(rgb.b);
}
function mixRgb(a, b, t) {
  return {
    r: Math.round(a.r + (b.r - a.r) * t),
    g: Math.round(a.g + (b.g - a.g) * t),
    b: Math.round(a.b + (b.b - a.b) * t)
  };
}
// Clareia uma cor escura sem lavar o matiz para rosa/pastel: primeiro leva o
// canal mais forte ao maximo mantendo a proporcao RGB (vermelho puro continua
// vermelho puro); so mistura branco o minimo necessario se ainda faltar brilho.
function liftColorForDark(rgb, targetLum) {
  if (rgbLuminance(rgb) >= targetLum) return rgb;
  var hsl = rgbToHsl(rgb.r / 255, rgb.g / 255, rgb.b / 255);
  var cand = rgb;
  if (hsl.s >= 0.2) {
    var mx = Math.max(rgb.r, rgb.g, rgb.b);
    if (mx > 0) {
      var f = 255 / mx;
      var scaled = {
        r: clamp(Math.round(rgb.r * f), 0, 255),
        g: clamp(Math.round(rgb.g * f), 0, 255),
        b: clamp(Math.round(rgb.b * f), 0, 255)
      };
      if (rgbLuminance(scaled) >= targetLum) return scaled;
      cand = scaled;
    }
  }
  var lo = 0, hi = 1, white = { r: 255, g: 255, b: 255 };
  for (var i = 0; i < 24; i++) {
    var mid = (lo + hi) / 2;
    if (rgbLuminance(mixRgb(cand, white, mid)) >= targetLum) hi = mid;
    else lo = mid;
  }
  return mixRgb(cand, white, hi);
}
function karaokePalette(hex) {
  var rgb = hexToRgb(normHex(hex, '#ffffff'));
  // Texto grande/negrito do karaoke: contraste confortavel sem distorcer a cor.
  var c = liftColorForDark(rgb, 0.14);
  return { brightHex: rgbHex(c), brightRgb: c.r + ',' + c.g + ',' + c.b };
}
// A cor escolhida pelo usuario vale como esta sempre que ja da para ler bem
// sobre o fundo escuro (ex.: #ff0000 continua vermelho puro). Tons escuros
// sobem mantendo o matiz, sem virar salmao/pastel.
function readableTextColor(hex) {
  var rgb = hexToRgb(normHex(hex, '#ffffff'));
  return rgbHex(liftColorForDark(rgb, 0.175));
}
function hslaCss(h, s, l, a) {
  var c = hslToRgb(((h % 1) + 1) % 1, clamp(s, 0, 1), clamp(l, 0, 1));
  if (a == null || a >= 1) return 'rgb(' + c.r + ',' + c.g + ',' + c.b + ')';
  return 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',' + clamp(a, 0, 1).toFixed(3) + ')';
}
// Fundo de cor: um "aurora" escuro e suave, como uma foto desfocada: base
// profunda da familia da cor escolhida, grandes focos de luz da propria cor
// (com tons vizinhos de matiz, sem laranja/marrom no vermelho) e vinheta.
// Tudo em gradientes estaticos (sem filtro em tela cheia), entao fica bonito
// e leve em qualquer cor, sem custo por quadro.
function buildColorBackdropCss(hex) {
  hex = normHex(hex, DEFAULTS.bgColor);
  var rgb = hexToRgb(hex);
  var hsl = rgbToHsl(rgb.r / 255, rgb.g / 255, rgb.b / 255);
  var h = hsl.h;
  var mx = Math.max(rgb.r, rgb.g, rgb.b), mn = Math.min(rgb.r, rgb.g, rgb.b);
  var chroma = (mx - mn) / 255;
  var achromatic = chroma < 0.06;
  // Usa a vivez real da cor (croma): pastéis ficam suaves e cores fortes
  // continuam fortes, sem estourar em neon.
  var sat = achromatic ? 0 : clamp(chroma * 1.03, 0.36, 0.88);
  var glowL, baseL;
  if (achromatic) {
    glowL = clamp(0.26 + hsl.l * 0.38, 0.26, 0.64);
    baseL = clamp(0.032 + hsl.l * 0.085, 0.032, 0.115);
  } else {
    glowL = clamp(hsl.l + 0.10, 0.47, 0.64);
    baseL = clamp(0.032 + hsl.l * 0.08, 0.035, 0.105);
  }
  var lightL = Math.min(glowL + 0.09, 0.73);
  var midL = Math.max(glowL - 0.065, 0.40);
  var hiL = Math.min(glowL + 0.22, 0.80);
  // Tons vizinhos: no vermelho puro ficam bem proximos (rubi/vinho) para nao
  // puxar para laranja/marrom; nas demais cores criam um degrade rico.
  var isRed = !achromatic && (h >= 0.965 || h <= 0.035);
  var posShift, negShift;
  if (isRed) { posShift = 0.018; negShift = -0.04; }
  else if (!achromatic && h <= 0.19) { posShift = 0.028; negShift = -0.055; }
  else { posShift = 0.04; negShift = -0.055; }
  var baseSat = sat * 0.95;
  function lobe(sx, sy, px, py, hShift, sat0, cl, cm, ca, cma, end) {
    var hue = h + hShift;
    return 'radial-gradient(' + sx + '% ' + sy + '% at ' + px + '% ' + py + '%, ' +
      hslaCss(hue, sat0, cl, ca) + ' 0%, ' +
      hslaCss(hue, sat0, cm, cma) + ' 34%, ' +
      hslaCss(hue, sat0, cm, 0) + ' ' + end + '%)';
  }
  return [
    lobe(78, 72, 20, 14, 0, sat, lightL, midL, 0.94, 0.50, 72),
    lobe(64, 62, 84, 18, posShift, sat, glowL + 0.02, midL, 0.82, 0.36, 72),
    lobe(72, 68, 80, 94, negShift, sat, glowL - 0.02, Math.max(glowL - 0.11, 0.36), 0.68, 0.30, 74),
    lobe(56, 56, 6, 88, posShift * 0.5, sat, glowL - 0.08, midL, 0.38, 0.16, 72),
    lobe(46, 42, 48, 38, 0, sat * 0.9, hiL, hiL, 0.20, 0.06, 72),
    'radial-gradient(120% 112% at 50% 42%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.22) 76%, rgba(0,0,0,0.48) 100%)',
    'linear-gradient(155deg, ' + hslaCss(h + 0.015, baseSat, baseL + 0.015, 1) + ' 0%, ' +
      hslaCss(h, baseSat, baseL, 1) + ' 48%, ' +
      hslaCss(h - 0.01, baseSat, Math.max(baseL - 0.025, 0.028), 1) + ' 100%)'
  ].join(', ');
}
function fmtBytes(n) {
  n = Number(n) || 0;
  if (n >= 1073741824) return (n / 1073741824).toFixed(2).replace('.', ',') + ' GB';
  if (n >= 1048576) return (n / 1048576).toFixed(1).replace('.', ',') + ' MB';
  if (n >= 1024) return Math.round(n / 1024) + ' KB';
  return n + ' B';
}
function fmtTime(sec) {
  sec = Math.max(0, Math.floor(Number(sec) || 0));
  var m = Math.floor(sec / 60), s = sec % 60;
  return m + ':' + (s < 10 ? '0' : '') + s;
}
function parseTime(text) {
  if (!text) return 0;
  var parts = String(text).trim().split(':').map(Number);
  if (parts.some(isNaN)) return 0;
  var s = 0;
  for (var i = 0; i < parts.length; i++) s = s * 60 + parts[i];
  return s;
}
function parseOffsetTime(text) {
  var neg = false;
  if (text.charAt(0) === '-') { neg = true; text = text.slice(1); }
  var p = text.split(':').map(Number);
  var s = 0;
  for (var i = 0; i < p.length; i++) s = s * 60 + p[i];
  return neg ? -s : s;
}
function debounce(fn, ms) {
  var t = null;
  return function () {
    var args = arguments, self = this;
    clearTimeout(t);
    t = setTimeout(function () { fn.apply(self, args); }, ms);
  };
}
function once(fn) {
  var done = false;
  return function () { if (done) return; done = true; return fn.apply(this, arguments); };
}

// ------------------------------------------------------------------ settings
function loadSettings() {
  var out = Object.assign({}, DEFAULTS);
  try {
    var raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      var parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        Object.keys(DEFAULTS).forEach(function (k) {
          if (Object.prototype.hasOwnProperty.call(parsed, k)) out[k] = parsed[k];
        });
      }
    }
  } catch (e) {}
  out.textColor = normHex(out.textColor, DEFAULTS.textColor);
  out.karaokeColor = normHex(out.karaokeColor, DEFAULTS.karaokeColor);
  out.bgColor = normHex(out.bgColor, DEFAULTS.bgColor);
  out.bgColorEnabled = out.bgColorEnabled === true;
  out.wallpaperBlur = clamp(Number(out.wallpaperBlur) || 0, 0, 40);
  out.wallpaperBrightness = clamp(Number(out.wallpaperBrightness) || 100, 40, 170);
  out.wallpaperDim = clamp(Number(out.wallpaperDim) || 0, 0, 85);
  out.albumBlurAmount = clamp(Number(out.albumBlurAmount) || 80, 10, 160);
  out.albumBlurOpacity = clamp(Number(out.albumBlurOpacity) || 0, 10, 100);
  out.panelOpacity = clamp(Number(out.panelOpacity) || 0, 25, 95);
  out.karaokeFontSize = clamp(Number(out.karaokeFontSize) || 38, 22, 72);
  out.karaokeOffset = clamp(Number(out.karaokeOffset) || 0, -5, 5);
  out.autoTrim = out.autoTrim !== false;
  out.albumBlurEnabled = out.albumBlurEnabled !== false;
  out.autoPauseBackground = out.autoPauseBackground !== false;
  out.karaokeAutoScroll = out.karaokeAutoScroll !== false;
  out.karaokeAutoFetch = out.karaokeAutoFetch !== false;
  // Migração 1.1: o ajuste de sincronia tinha ficado em +1,0 s (atrasando a letra).
  try {
    if (!localStorage.getItem('spotifyClean.migr.offset0')) {
      localStorage.setItem('spotifyClean.migr.offset0', '1');
      if (Number(out.karaokeOffset) > 0) {
        out.karaokeOffset = 0;
        try { localStorage.setItem(STORE_KEY, JSON.stringify(out)); } catch (e2) {}
      }
    }
  } catch (e) {}
  // Força o primeiro carregamento a manter a cor de destaque vermelha padrão
  // quando o usuário nunca escolheu uma cor (o padrão antigo era branco).
  if (out.karaokeColor === '#ffffff' && !out.__keepWhite) {
    try {
      if (!localStorage.getItem('spotifyClean.migr.red1')) {
        localStorage.setItem('spotifyClean.migr.red1', '1');
        out.karaokeColor = DEFAULTS.karaokeColor;
        try { localStorage.setItem(STORE_KEY, JSON.stringify(out)); } catch (e3) {}
      }
    } catch (e) {}
  }
  return out;
}
var S = loadSettings();

function saveSettings() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch (e) {}
}

// ------------------------------------------------------------------ DOM / tema
var bgRoot = null, bgAlbumImg = null, bgColorLayer = null, bgWallLayer = null, bgScrim = null;
var albumSrc = '';
var wallUrl = '', wallIsVideo = false, wallVideo = null, wallImg = null, wallPoster = '';
var karaokeOpen = false;
var apiBase = null;
var statusCache = null;
var toastWrap = null;

function ensureShell() {
  if (!IS_TOP || !document.body) return;
  if (!bgRoot) {
    bgRoot = document.createElement('div');
    bgRoot.id = 'sc-bg-root';
    bgRoot.setAttribute('aria-hidden', 'true');
    bgRoot.innerHTML =
      '<div class="sc-bg-layer sc-bg-album"><img alt="" decoding="async"></div>' +
      '<div class="sc-bg-layer sc-bg-color"></div>' +
      '<div class="sc-bg-layer sc-bg-wallpaper"></div>' +
      '<div class="sc-bg-layer sc-bg-scrim"></div>';
    document.body.insertBefore(bgRoot, document.body.firstChild);
    bgAlbumImg = qs('.sc-bg-album img', bgRoot);
    bgColorLayer = qs('.sc-bg-color', bgRoot);
    bgWallLayer = qs('.sc-bg-wallpaper', bgRoot);
    bgScrim = qs('.sc-bg-scrim', bgRoot);
  }
  if (!toastWrap) {
    toastWrap = document.createElement('div');
    toastWrap.id = 'sc-toast-wrap';
    document.body.appendChild(toastWrap);
  }
  if (!qs('link[data-sc-favicon]')) {
    var l = document.createElement('link');
    l.rel = 'icon';
    l.type = 'image/png';
    l.href = LOGO_URL;
    l.setAttribute('data-sc-favicon', '1');
    document.head.appendChild(l);
  }
}

var albumBlurCache = {}, albumBlurSeq = 0, albumBlurTimer = 0;
var wallBlurSeq = 0, wallPreblurFailed = false;

function isGifWallpaper() {
  var m = S.wallpaper;
  if (!m) return false;
  return /gif/i.test(m.type || '') || /\.gif$/i.test(m.name || '');
}

// Maior lado util para o wallpaper: nunca maior que a tela (economiza RAM/VRAM).
function wallMaxSide() {
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var longSide = Math.max((window.screen && window.screen.width) || 1920, (window.screen && window.screen.height) || 1080) * dpr;
  if (longSide <= 1366) return 1366;
  if (longSide <= 1920) return 1920;
  if (longSide <= 2560) return 2560;
  return 3840;
}

// Reduz imagens gigantes (ex.: 4K em tela 1080p) antes de guardar no IndexedDB.
function optimizeWallpaperFile(file, meta) {
  if (meta.isVideo || /gif/i.test(meta.type || '') || /\.gif$/i.test(meta.name || '')) return Promise.resolve({ blob: file, meta: meta });
  var longSide = Math.max(Number(meta.width) || 0, Number(meta.height) || 0);
  var maxSide = wallMaxSide();
  if (!longSide || longSide <= maxSide + 64) return Promise.resolve({ blob: file, meta: meta });
  var scale = maxSide / longSide;
  var w = Math.max(1, Math.round(meta.width * scale));
  var h = Math.max(1, Math.round(meta.height * scale));
  return new Promise(function (resolve) {
    var done = false;
    function finish(r) { if (done) return; done = true; resolve(r); }
    function fallback() { finish({ blob: file, meta: meta }); }
    try {
      createImageBitmap(file, { resizeWidth: w, resizeHeight: h, resizeQuality: 'high' }).then(function (bmp) {
        try {
          var c = document.createElement('canvas');
          c.width = w; c.height = h;
          c.getContext('2d').drawImage(bmp, 0, 0, w, h);
          try { bmp.close(); } catch (e) {}
          c.toBlob(function (blob) {
            if (!blob) { fallback(); return; }
            var m2 = Object.assign({}, meta, { width: w, height: h, size: blob.size, optimized: true, originalWidth: meta.width, originalHeight: meta.height });
            finish({ blob: blob, meta: m2 });
          }, 'image/webp', 0.96);
        } catch (e) { fallback(); }
      }, fallback);
    } catch (e) { fallback(); }
  });
}

// Fundo da capa do album: miniatura 128x128 ja desfocada, esticada pelo CSS.
// Custo por quadro zero (sem filter: blur em tela cheia) e ~1 MB a menos de heap.
function buildAlbumBackdrop(src, amount, cb) {
  var sigma = clamp(Number(amount) || 72, 10, 160) * 0.085;
  var key = src + '|' + Math.round(sigma * 100);
  var seq = ++albumBlurSeq;
  if (albumBlurCache[key]) { cb(albumBlurCache[key], seq); return; }
  var img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = function () {
    try {
      var sw = img.naturalWidth || 1, sh = img.naturalHeight || 1;
      var side = Math.min(sw, sh), sx = (sw - side) / 2, sy = (sh - side) / 2;
      var base = document.createElement('canvas'); base.width = 96; base.height = 96;
      base.getContext('2d').drawImage(img, sx, sy, side, side, 0, 0, 96, 96);
      var c = document.createElement('canvas'); c.width = 128; c.height = 128;
      var ctx = c.getContext('2d');
      if (!ctx || !('filter' in ctx)) { cb('', seq); return; }
      ctx.filter = 'blur(' + sigma.toFixed(2) + 'px) saturate(1.22) brightness(0.8)';
      ctx.drawImage(base, -18, -18, 164, 164);
      var url = c.toDataURL('image/jpeg', 0.82);
      if (!url || url.length < 32) { cb('', seq); return; }
      var keys = Object.keys(albumBlurCache);
      if (keys.length >= 12) albumBlurCache = {};
      albumBlurCache[key] = url;
      cb(url, seq);
    } catch (e) { cb('', seq); }
  };
  img.onerror = function () { cb('', seq); };
  img.src = src;
}

// Pre-desfoque do wallpaper fora da tela (custo zero por quadro). A imagem e
// gerada na resolucao da tela (nao em miniatura 480px), entao continua nitida
// e sem blocos ao maximizar ou entrar em tela cheia. O overscan acompanha o
// raio do desfoque para as bordas nao escurecerem.
function makeBlurredWallUrl(src, blurPx, cb) {
  var img = new Image();
  var finished = false;
  function done(v) { if (finished) return; finished = true; cb(v || ''); }
  img.onload = function () {
    try {
      var sw = img.naturalWidth || 1, sh = img.naturalHeight || 1;
      var vw = Math.max(1, window.innerWidth || 1920), vh = Math.max(1, window.innerHeight || 1080);
      var screenW = (window.screen && window.screen.width) || vw;
      var targetW = Math.max(vw, Math.min(screenW, 2560));
      var outW = clamp(Math.round(targetW * 0.75), 720, 1920);
      var outH = clamp(Math.round(outW * vh / vw), 400, 1100);
      var ar = outW / outH, iar = sw / sh, cw = sw, ch = sh, cx = 0, cy = 0;
      if (iar > ar) { cw = sh * ar; cx = (sw - cw) / 2; } else { ch = sw / ar; cy = (sh - ch) / 2; }
      var c = document.createElement('canvas'); c.width = outW; c.height = outH;
      var ctx = c.getContext('2d');
      if (!ctx || !('filter' in ctx)) { done(''); return; }
      var sigma = Math.max(0.4, blurPx * (outW / vw));
      var ov = Math.ceil(sigma * 3 + 2);
      ctx.filter = 'blur(' + sigma.toFixed(2) + 'px)';
      ctx.drawImage(img, cx, cy, cw, ch, -ov, -ov, outW + ov * 2, outH + ov * 2);
      done(c.toDataURL('image/jpeg', 0.92));
    } catch (e) { done(''); }
  };
  img.onerror = function () { done(''); };
  img.src = src;
}

function syncWallpaperBlur() {
  if (!IS_TOP) return;
  var hasWall = !!wallUrl && !!S.wallpaper;
  if (!hasWall) { wallPreblurFailed = false; return; }
  if (wallIsVideo || !wallImg) { updateBgClasses(); return; }
  var blurPx = clamp(Number(S.wallpaperBlur) || 0, 0, 40);
  if (blurPx <= 0 || isGifWallpaper()) {
    wallPreblurFailed = false;
    ++wallBlurSeq;
    if (wallImg.getAttribute('src') !== wallUrl) wallImg.src = wallUrl;
    wallImg._scBlurKey = '0';
    updateBgClasses();
    return;
  }
  var scr = window.screen || {};
  var key = wallUrl + '|' + blurPx + '|' + Math.round(scr.width || 0) + 'x' + Math.round(scr.height || 0) + '|' + Math.round(window.innerWidth || 0) + 'x' + Math.round(window.innerHeight || 0);
  if (wallImg._scBlurKey === key) { updateBgClasses(); return; }
  var seq = ++wallBlurSeq;
  makeBlurredWallUrl(wallUrl, blurPx, function (dataUrl) {
    if (seq !== wallBlurSeq || !wallImg || wallImg !== bgWallLayer.querySelector('img')) return;
    if (!dataUrl) {
      wallPreblurFailed = true;
      wallImg.src = wallUrl;
      wallImg._scBlurKey = '0';
      updateBgClasses();
      return;
    }
    wallPreblurFailed = false;
    wallImg.src = dataUrl;
    wallImg._scBlurKey = key;
    updateBgClasses();
  });
  updateBgClasses();
}

function syncColorBackdrop() {
  if (!IS_TOP || !bgColorLayer) return;
  if (bgColorLayer._scColorHex !== S.bgColor) {
    var first = !bgColorLayer._scColorHex;
    var prevCss = bgColorLayer._scColorCss;
    var nextCss = buildColorBackdropCss(S.bgColor);
    bgColorLayer._scColorHex = S.bgColor;
    bgColorLayer._scColorCss = nextCss;
    // Ao trocar de cor, a anterior fica por cima (::before) e some em fade
    // enquanto a nova ja esta por baixo: a mudanca fica suave, sem estalo.
    if (!first && prevCss && prevCss !== nextCss) {
      bgColorLayer.style.setProperty('--sc-bg-prev', prevCss);
      bgColorLayer.classList.remove('sc-bg-fade');
      void bgColorLayer.offsetWidth;
      bgColorLayer.classList.add('sc-bg-fade');
    }
    bgColorLayer.style.backgroundImage = nextCss;
  }
}

function updateBgClasses() {
  if (!IS_TOP) return;
  var h = document.documentElement.classList;
  var hasWall = !!wallUrl && !!S.wallpaper;
  // Cor de fundo e capa do album so aparecem sem wallpaper; a cor tem prioridade
  // sobre a capa para o usuario controlar o fundo sem camadas concorrendo.
  var hasColor = !hasWall && !!S.bgColorEnabled;
  var hasAlbum = !hasWall && !hasColor && !!(S.albumBlurEnabled && albumSrc);
  var blurPx = Number(S.wallpaperBlur) || 0;
  var liveBlur = hasWall && blurPx > 0 && (wallIsVideo || isGifWallpaper() || wallPreblurFailed);
  h.toggle('sc-wallpaper', hasWall);
  h.toggle('sc-color-bg', hasColor);
  h.toggle('sc-wall-blurred', liveBlur);
  h.toggle('sc-album-bg', hasAlbum);
  h.toggle('sc-has-bg', hasWall || hasColor || hasAlbum);
}

function syncAlbumLayer() {
  if (!bgAlbumImg) return;
  var hasWall = !!wallUrl && !!S.wallpaper;
  var colorBg = !!S.bgColorEnabled && !hasWall;
  if (hasWall || colorBg || !albumSrc) {
    if (bgAlbumImg.hasAttribute('src')) bgAlbumImg.removeAttribute('src');
    bgAlbumImg._scAlbumKey = '';
    document.documentElement.classList.remove('sc-album-raw');
    return;
  }
  var key = albumSrc + '|' + S.albumBlurAmount + '|' + (S.albumBlurEnabled ? '1' : '0');
  if (bgAlbumImg._scAlbumKey === key && bgAlbumImg.getAttribute('src')) return;
  bgAlbumImg._scAlbumKey = key;
  if (albumBlurTimer) { clearTimeout(albumBlurTimer); albumBlurTimer = 0; }
  var src = albumSrc, amount = S.albumBlurAmount;
  albumBlurTimer = setTimeout(function () {
    albumBlurTimer = 0;
    if (albumSrc !== src || (wallUrl && S.wallpaper) || (S.bgColorEnabled && !(wallUrl && S.wallpaper))) return;
    buildAlbumBackdrop(src, amount, function (url, seq) {
      if (seq !== albumBlurSeq) return;
      if (albumSrc !== src || (wallUrl && S.wallpaper) || (S.bgColorEnabled && !(wallUrl && S.wallpaper))) return;
      if (!url) {
        document.documentElement.classList.add('sc-album-raw');
        if (bgAlbumImg.getAttribute('src') !== src) bgAlbumImg.src = src;
        return;
      }
      document.documentElement.classList.remove('sc-album-raw');
      if (bgAlbumImg.getAttribute('src') !== url) bgAlbumImg.src = url;
    });
  }, 60);
}

var cachedTrack = null, cachedTrackAt = 0;
function getTrack(force) {
  var now = performance.now();
  if (!force && cachedTrack && now - cachedTrackAt < 250) return cachedTrack;
  var t = qs('[data-testid="context-item-info-title"]');
  var a = qs('[data-testid="context-item-info-artist"]');
  var title = t ? (t.textContent || '').trim() : '';
  var artist = a ? (a.textContent || '').trim() : '';
  if (!title) { cachedTrack = null; cachedTrackAt = now; return null; }
  var coverImg = qs('[data-testid="now-playing-widget"] [data-testid="cover-art-image"]') || qs('[data-testid="cover-art-image"]');
  var cover = normalizeCover(coverImg ? coverImg.getAttribute('src') : '');
  cachedTrack = { title: title, artist: artist, cover: cover, duration: readDuration() };
  cachedTrackAt = now;
  return cachedTrack;
}

function normalizeCover(src) {
  if (!src) return '';
  src = String(src).trim();
  if (src.indexOf('spotify:image:') === 0) {
    var id = src.slice('spotify:image:'.length).replace(/^\/+/, '');
    if (id) return 'https://i.scdn.co/image/' + id;
  }
  if (src.indexOf('spotify:image://') === 0) {
    var id2 = src.slice('spotify:image://'.length).replace(/^\/+/, '');
    if (id2) return 'https://i.scdn.co/image/' + id2;
  }
  return src;
}

function updateAlbumCover(src) {
  if (!IS_TOP) return;
  src = normalizeCover(src || '');
  if (src === albumSrc) return;
  albumSrc = src;
  ensureShell();
  syncAlbumLayer();
  updateKaraokeArtwork();
  updateBgClasses();
}

// Janela com borda (controles nativos no canto superior direito) x tela cheia F11.
function updateWindowModeClass() {
  if (!IS_TOP) return;
  try {
    var sw = (window.screen && window.screen.width) || 0;
    var sh = (window.screen && window.screen.height) || 0;
    var full = sw > 0 && sh > 0 && window.outerWidth >= sw - 1 && window.outerHeight >= sh - 1;
    document.documentElement.classList.toggle('sc-windowed', !full);
  } catch (e) {}
}

var _scResizeTimer = 0;
function onWindowResize() {
  updateWindowModeClass();
  if (_scResizeTimer) clearTimeout(_scResizeTimer);
  _scResizeTimer = setTimeout(function () {
    _scResizeTimer = 0;
    try {
      if (wallUrl && S.wallpaper && !wallIsVideo && !isGifWallpaper() && Number(S.wallpaperBlur) > 0) syncWallpaperBlur();
    } catch (e) {}
    try { if (typeof karaokeOnResize === 'function') karaokeOnResize(); } catch (e) {}
  }, 380);
}

function applyTheme() {
  if (!IS_TOP) return;
  ensureShell();
  var r = document.documentElement.style;
  var textHex = readableTextColor(S.textColor);
  var textRgb = hexToRgb(textHex);
  r.setProperty('--sc-text', textHex);
  r.setProperty('--sc-text-dim', 'rgba(' + textRgb.r + ',' + textRgb.g + ',' + textRgb.b + ',0.82)');
  r.setProperty('--sc-text-faint', 'rgba(' + textRgb.r + ',' + textRgb.g + ',' + textRgb.b + ',0.58)');
  r.setProperty('--sc-text-soft', 'rgba(' + textRgb.r + ',' + textRgb.g + ',' + textRgb.b + ',0.70)');
  r.setProperty('--sc-karaoke', S.karaokeColor);
  var kPal = karaokePalette(S.karaokeColor);
  r.setProperty('--sc-k-bright', kPal.brightHex);
  r.setProperty('--sc-k-bright-rgb', kPal.brightRgb);
  r.setProperty('--sc-wall-blur', S.wallpaperBlur + 'px');
  r.setProperty('--sc-wall-bright', String((Number(S.wallpaperBrightness) || 100) / 100));
  r.setProperty('--sc-dim', String((Number(S.wallpaperDim) || 0) / 100));
  r.setProperty('--sc-album-blur', S.albumBlurAmount + 'px');
  r.setProperty('--sc-album-opacity', String((Number(S.albumBlurOpacity) || 0) / 100));
  r.setProperty('--sc-glass', String((Number(S.panelOpacity) || 0) / 100));
  r.setProperty('--sc-k-font', S.karaokeFontSize + 'px');
  r.setProperty('--sc-k-fs', String(S.karaokeFontSize));
  var h = document.documentElement.classList;
  h.toggle('sc-light-motion', !!S.reduceMotion);
  updateWindowModeClass();
  syncColorBackdrop();
  updateBgClasses();
  if (bgAlbumImg) syncAlbumLayer();
  syncWallpaperBlur();
  syncWallpaperPlayback();
}

function applyThemeClasses() {
  if (!IS_TOP) return;
  document.documentElement.classList.toggle('sc-light-motion', !!S.reduceMotion);
  updateBgClasses();
}

// ------------------------------------------------------------------ toasts
function toast(msg, type, duration) {
  if (!IS_TOP) return;
  ensureShell();
  if (!toastWrap) return;
  var el = document.createElement('div');
  el.className = 'sc-toast' + (type === 'error' ? ' is-error' : '');
  el.textContent = msg;
  toastWrap.appendChild(el);
  while (toastWrap.children.length > 3) toastWrap.removeChild(toastWrap.firstChild);
  setTimeout(function () {
    el.classList.add('is-leaving');
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 230);
  }, duration || 2600);
}

// ------------------------------------------------------------------ IndexedDB (wallpaper)
var dbPromise = null;
function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise(function (resolve, reject) {
    var req;
    try { req = indexedDB.open('spotify-clean', 1); } catch (e) { reject(e); return; }
    req.onupgradeneeded = function () {
      try { if (!req.result.objectStoreNames.contains('kv')) req.result.createObjectStore('kv'); } catch (e) {}
    };
    req.onsuccess = function () { resolve(req.result); };
    req.onerror = function () { reject(req.error || new Error('IndexedDB indisponível')); };
  });
  return dbPromise;
}
function idbGet(key) {
  return openDB().then(function (db) {
    return new Promise(function (resolve, reject) {
      var tx = db.transaction('kv', 'readonly');
      var req = tx.objectStore('kv').get(key);
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  });
}
function idbSet(key, val) {
  return openDB().then(function (db) {
    return new Promise(function (resolve, reject) {
      var tx = db.transaction('kv', 'readwrite');
      tx.objectStore('kv').put(val, key);
      tx.oncomplete = function () { resolve(); };
      tx.onerror = function () { reject(tx.error); };
      tx.onabort = function () { reject(tx.error || new Error('Armazenamento cheio')); };
    });
  });
}
function idbDel(key) {
  return openDB().then(function (db) {
    return new Promise(function (resolve, reject) {
      var tx = db.transaction('kv', 'readwrite');
      tx.objectStore('kv').delete(key);
      tx.oncomplete = function () { resolve(); };
      tx.onerror = function () { reject(tx.error); };
    });
  });
}

// ------------------------------------------------------------------ wallpaper
function inspectMedia(url, isVideo) {
  return new Promise(function (resolve) {
    var done = false;
    function finish(o) { if (done) return; done = true; resolve(o); }
    var timer = setTimeout(function () { finish({ width: 0, height: 0, duration: 0 }); }, 7000);
    if (isVideo) {
      var v = document.createElement('video');
      v.preload = 'metadata';
      v.muted = true;
      v.onloadedmetadata = function () {
        clearTimeout(timer);
        finish({ width: v.videoWidth || 0, height: v.videoHeight || 0, duration: v.duration || 0 });
        v.removeAttribute('src'); try { v.load(); } catch (e) {}
      };
      v.onerror = function () { clearTimeout(timer); finish({ width: 0, height: 0, duration: 0 }); };
      v.src = url;
    } else {
      var im = new Image();
      im.onload = function () { clearTimeout(timer); finish({ width: im.naturalWidth || 0, height: im.naturalHeight || 0, duration: 0 }); };
      im.onerror = function () { clearTimeout(timer); finish({ width: 0, height: 0, duration: 0 }); };
      im.src = url;
    }
  });
}

function isVideoFile(file) {
  var type = (file.type || '').toLowerCase();
  if (type.indexOf('video/') === 0) return true;
  if (type.indexOf('image/') === 0) return false;
  return /\.(mp4|webm|mov|m4v|ogv|mkv)$/i.test(file.name || '');
}

function tryPlayVideo(v) {
  if (!v) return;
  try {
    var p = v.play();
    if (p && p.catch) p.catch(function () {});
  } catch (e) {}
}

function shouldPlayWallVideo() {
  if (!wallVideo || !wallIsVideo) return false;
  // O wallpaper escolhido pelo usuario e o fundo tambem da tela de letras.
  // Pausa somente quando a janela esta oculta ou fora de foco: protege FPS em jogos.
  if (document.hidden || !document.hasFocus()) return false;
  return true;
}

function syncWallpaperPlayback() {
  if (!wallVideo) return;
  if (shouldPlayWallVideo()) tryPlayVideo(wallVideo);
  else { try { wallVideo.pause(); } catch (e) {} }
}

function captureVideoPoster(v) {
  if (!v || wallPoster) return;
  try {
    if (!v.videoWidth || !v.videoHeight) return;
    var c = document.createElement('canvas');
    var w = 356;
    var h = Math.round(w * v.videoHeight / v.videoWidth);
    if (h > 230) { h = 230; w = Math.round(h * v.videoWidth / v.videoHeight); }
    c.width = w; c.height = h;
    c.getContext('2d').drawImage(v, 0, 0, w, h);
    wallPoster = c.toDataURL('image/jpeg', 0.82);
    refreshWallpaperUI();
  } catch (e) {}
}

function renderWallpaperLayer() {
  if (!IS_TOP) return;
  ensureShell();
  if (!bgWallLayer) return;
  bgWallLayer.innerHTML = '';
  wallVideo = null;
  wallImg = null;
  if (!wallUrl || !S.wallpaper) { updateBgClasses(); return; }
  wallPreblurFailed = false;
  ++wallBlurSeq;
  if (wallIsVideo) {
    var v = document.createElement('video');
    v.muted = true;
    v.defaultMuted = true;
    v.loop = true;
    v.playsInline = true;
    v.autoplay = true;
    v.preload = 'auto';
    v.disablePictureInPicture = true;
    v.setAttribute('muted', '');
    v.setAttribute('playsinline', '');
    v.setAttribute('aria-hidden', 'true');
    v.addEventListener('loadeddata', function () { captureVideoPoster(v); syncWallpaperPlayback(); });
    v.addEventListener('canplay', function () { syncWallpaperPlayback(); });
    v.src = wallUrl;
    bgWallLayer.appendChild(v);
    wallVideo = v;
    tryPlayVideo(v);
  } else {
    var im = document.createElement('img');
    im.alt = '';
    im.decoding = 'async';
    im.setAttribute('aria-hidden', 'true');
    im.src = wallUrl;
    bgWallLayer.appendChild(im);
    wallImg = im;
  }
  updateBgClasses();
  syncAlbumLayer();
  syncWallpaperBlur();
  syncWallpaperPlayback();
}

function applyNewWallpaper(blob, meta) {
  if (wallUrl) { try { URL.revokeObjectURL(wallUrl); } catch (e) {} }
  wallUrl = URL.createObjectURL(blob);
  wallIsVideo = !!meta.isVideo;
  wallPoster = '';
  S.wallpaper = meta;
  saveSettings();
  applyTheme();
  renderWallpaperLayer();
  refreshWallpaperUI();
}

function setWallpaperFromFile(file) {
  if (!file) return;
  var type = (file.type || '').toLowerCase();
  var extOk = /\.(png|jpe?g|webp|avif|bmp|gif|svg|mp4|webm|mov|m4v|ogv|mkv)$/i.test(file.name || '');
  if (!(type.indexOf('image/') === 0 || type.indexOf('video/') === 0 || extOk)) {
    toast('Escolha um arquivo de imagem ou vídeo (MP4, WebM, GIF…)', 'error', 3400);
    return Promise.resolve(false);
  }
  if (file.size > 1500 * 1024 * 1024) {
    toast('Arquivo muito grande (limite de 1,5 GB).', 'error', 3400);
    return Promise.resolve(false);
  }
  var isVid = isVideoFile(file);
  var tmpUrl = URL.createObjectURL(file);
  setWallpaperBusy(true);
  return inspectMedia(tmpUrl, isVid).then(function (info) {
    URL.revokeObjectURL(tmpUrl);
    var meta = {
      name: file.name || (isVid ? 'wallpaper-video' : 'wallpaper'),
      type: file.type || (isVid ? 'video' : 'image'),
      size: file.size,
      width: info.width || 0,
      height: info.height || 0,
      duration: info.duration || 0,
      isVideo: isVid,
      addedAt: Date.now()
    };
    return optimizeWallpaperFile(file, meta).then(function (opt) {
      meta = opt.meta;
      return idbSet('current', { blob: opt.blob, meta: meta }).then(function () {
        applyNewWallpaper(opt.blob, meta);
        setWallpaperBusy(false);
        var dims = meta.width && meta.height ? ' • ' + meta.width + '×' + meta.height : '';
        toast(meta.optimized ? 'Wallpaper otimizado' + dims + ' — mais leve e fluido.' : 'Wallpaper aplicado' + dims + '.');
        try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
        return true;
      });
    }).catch(function (err) {
      setWallpaperBusy(false);
      toast('Não foi possível salvar o wallpaper (armazenamento cheio ou bloqueado).', 'error', 4200);
      return false;
    });
  });
}

function removeWallpaper() {
  idbDel('current').catch(function () {});
  if (wallUrl) { try { URL.revokeObjectURL(wallUrl); } catch (e) {} }
  wallUrl = ''; wallIsVideo = false; wallPoster = '';
  S.wallpaper = null;
  saveSettings();
  applyTheme();
  renderWallpaperLayer();
  refreshWallpaperUI();
  toast('Wallpaper removido.');
}

function restoreWallpaperFromDB() {
  return idbGet('current').then(function (rec) {
    if (rec && rec.blob && rec.meta) {
      var meta = Object.assign({}, rec.meta);
      return optimizeWallpaperFile(rec.blob, meta).then(function (opt) {
        if (opt.meta.optimized && !meta.optimized) {
          meta = opt.meta;
          idbSet('current', { blob: opt.blob, meta: meta }).catch(function () {});
        }
        applyNewWallpaper(opt.blob, opt.meta);
        refreshWallpaperUI();
      });
    } else if (S.wallpaper) {
      S.wallpaper = null; saveSettings(); applyTheme();
    }
  }).catch(function () {
    if (S.wallpaper) { S.wallpaper = null; saveSettings(); applyTheme(); }
  });
}

function setWallpaperBusy(b) {
  window.__scWallBusy = !!b;
  refreshWallpaperUI();
}

// ------------------------------------------------------------------ reprodução / progresso
// O Spotify Web atualiza a posição na barra em passos de 1 s. Para a letra ficar
// cravada na música, sincronizamos no instante exato em que o DOM muda
// (MutationObserver) e interpolamos com performance.now() entre um passo e outro.
var timeState = { base: 0, at: 0, playing: false, duration: 0, lastPos: -1, lastSampleAt: 0, lockPollUntil: 0, lastAttrMs: -1, attrOk: false };
var trackChangeListeners = [];
var LYRIC_LEAD_SEC = 0.03;

// O player expoe a posicao em milissegundos no atributo data-test-position
// (atualizado ~2x/s). Usar esse valor evita o erro de ate 1 s da barra, que
// so mostra segundos inteiros, e deixa a letra cravada no audio.
function readPositionMsAttr() {
  var d = qs('[data-testid="playback-duration"]');
  if (!d) return null;
  var raw = d.getAttribute('data-test-position');
  if (raw == null || raw === '') return null;
  var ms = Number(raw);
  return isFinite(ms) && ms >= 0 ? ms : null;
}

function readDuration() {
  var d = qs('[data-testid="playback-duration"]');
  if (d) {
    var t = parseTime(d.textContent);
    if (t > 0) return t;
  }
  var inp = qs('[data-testid="progress-bar"] input[type="range"], [data-testid="playback-progressbar"] input[type="range"]');
  if (inp) {
    var m = Number(inp.getAttribute('max')) || 0;
    if (m > 0) return m;
  }
  return timeState.duration || 0;
}

function readPosition() {
  var p = qs('[data-testid="playback-position"]');
  if (p) {
    var txt = (p.textContent || '').trim();
    if (/\d/.test(txt)) return parseTime(txt);
  }
  var inp = qs('[data-testid="progress-bar"] input[type="range"], [data-testid="playback-progressbar"] input[type="range"]');
  if (inp) return Number(inp.value) || 0;
  return 0;
}

// Posição com a melhor precisão disponível no DOM (a barra usa % do tempo total).
function readPositionPrecise() {
  var dur = readDuration();
  var bar = qs('[data-testid="progress-bar"]');
  if (bar && dur > 0) {
    var tr = bar.style.getPropertyValue('--progress-bar-transform');
    if (tr) {
      var pct = parseFloat(tr);
      if (isFinite(pct) && pct >= 0) {
        var v = pct / 100 * dur;
        if (v >= 0 && v <= dur + 0.5) return clamp(v, 0, dur);
      }
    }
  }
  return readPosition();
}

function isPlaying() {
  var b = qs('[data-testid="control-button-playpause"]');
  if (!b) return false;
  var label = (b.getAttribute('aria-label') || '').toLowerCase();
  if (/pause|pausar/.test(label)) return true;
  if (/play|tocar|reproduzir/.test(label)) return false;
  // fallback: botão de pausa tem dois "barras" no path
  var path = b.querySelector('path');
  var d = path ? (path.getAttribute('d') || '') : '';
  return d.indexOf('M2.7 1') === 0;
}

function samplePlayback(force) {
  var now = performance.now();
  if (!force && now - timeState.lastSampleAt < 120) return timeState;
  timeState.lastSampleAt = now;
  var playing = isPlaying();
  var dur = readDuration() || timeState.duration || 0;
  var ms = readPositionMsAttr();
  var pred = timeState.base + (timeState.playing ? (now - timeState.at) / 1000 : 0);
  var locked = now < timeState.lockPollUntil;

  if (ms != null) {
    var pos = ms / 1000;
    var stateChanged = playing !== timeState.playing;
    var durChanged = Math.abs(dur - timeState.duration) > 0.5;
    var attrChanged = ms !== timeState.lastAttrMs;
    if (!timeState.attrOk || durChanged) {
      // primeira leitura, troca de faixa ou duracao diferente
      timeState.base = pos;
      timeState.at = now;
      timeState.playing = playing;
      timeState.duration = dur;
      timeState.lastAttrMs = ms;
      timeState.lastPos = pos;
      timeState.attrOk = true;
      timeState.lockPollUntil = 0;
    } else if (stateChanged) {
      if (!playing) {
        // pausou: congela no tempo previsto (preserva a fracao de segundo)
        timeState.base = clamp(pred, 0, dur || 1e9);
        timeState.at = now;
        timeState.playing = false;
        timeState.duration = dur;
        timeState.lastAttrMs = ms;
      } else {
        // voltou a tocar: parte da posicao exata informada pelo player
        timeState.base = pos;
        timeState.at = now;
        timeState.playing = true;
        timeState.duration = dur;
        timeState.lastAttrMs = ms;
        timeState.lockPollUntil = 0;
      }
      timeState.lastPos = pos;
    } else if (attrChanged) {
      // A posicao em ms chegou: ancora o relogio nela. Durante um seek
      // manual, ignora valores antigos que estejam longe do alvo.
      if (!locked || Math.abs(pos - pred) < 1.25) {
        timeState.base = pos;
        timeState.at = now;
        timeState.playing = playing;
        timeState.duration = dur;
        timeState.lastAttrMs = ms;
        timeState.lastPos = pos;
        if (locked) timeState.lockPollUntil = 0;
      }
    } else if (!locked && timeState.playing && Math.abs(pos - pred) > 1.0) {
      // rede de seguranca para saltos que nao mudaram o atributo
      timeState.base = pos;
      timeState.at = now;
      timeState.duration = dur;
      timeState.lastPos = pos;
    }
    return timeState;
  }

  // Fallback para interfaces sem data-test-position: usa os segundos inteiros
  // da barra (mais grosseiro, mas ainda interpolado entre os passos).
  timeState.attrOk = false;
  var posInt = readPositionPrecise();
  var drift = Math.abs(posInt - pred);
  if (timeState.lastPos < 0) {
    timeState.base = posInt;
    timeState.at = now;
    timeState.playing = playing;
    timeState.duration = dur;
  } else if (Math.abs(dur - timeState.duration) > 0.5) {
    // troca de faixa / duracao diferente
    timeState.base = posInt;
    timeState.at = now;
    timeState.playing = playing;
    timeState.duration = dur;
  } else if (playing !== timeState.playing) {
    timeState.duration = dur;
    if (!playing) {
      // pausou: congela no tempo previsto (preserva a fracao de segundo)
      timeState.base = clamp(pred, 0, dur || 1e9);
      timeState.at = now;
      timeState.playing = false;
    } else {
      // voltou a tocar: continua do ponto previsto; se houve seek enquanto
      // pausado, o observador da barra ja ancorou a nova posicao.
      timeState.at = now;
      timeState.playing = true;
      if (!locked && drift > 1.35) timeState.base = posInt;
    }
  } else if (!locked && drift > 1.35) {
    // A barra nativa avanca em degraus de 1 s (valores inteiros). So corrige
    // em saltos grandes (seek/troca de faixa), nunca no avanco normal.
    timeState.base = posInt;
    timeState.at = now;
    timeState.duration = dur;
  }
  timeState.lastPos = posInt;
  return timeState;
}

function getCurrentTime() {
  var ts = samplePlayback(false);
  var now = performance.now();
  var cur = ts.base + (ts.playing ? (now - ts.at) / 1000 + LYRIC_LEAD_SEC : 0);
  return clamp(cur, 0, ts.duration || 1e9);
}

// Disparado no mesmo instante em que o Spotify atualiza a barra/posicao:
// reancora o relogio da letra na posicao exata em milissegundos.
function onPlaybackTick() {
  samplePlayback(true);
}

var pbObs = null, pbObsBar = null, pbObsPos = null, pbObsDur = null;
function ensurePlaybackObserver() {
  if (!IS_TOP) return;
  var bar = qs('[data-testid="progress-bar"]');
  var pos = qs('[data-testid="playback-position"]');
  var durEl = qs('[data-testid="playback-duration"]');
  if (!bar || !pos) return;
  if (pbObs && pbObsBar === bar && pbObsPos === pos && pbObsDur === durEl) return;
  if (pbObs) { try { pbObs.disconnect(); } catch (e) {} }
  pbObsBar = bar;
  pbObsPos = pos;
  pbObsDur = durEl;
  try {
    pbObs = new MutationObserver(onPlaybackTick);
    pbObs.observe(bar, { attributes: true, attributeFilter: ['style'] });
    pbObs.observe(pos, { childList: true, characterData: true, subtree: true });
    if (durEl) pbObs.observe(durEl, { attributes: true, attributeFilter: ['data-test-position'] });
  } catch (e) { pbObs = null; }
}

// Encontra, dentro da barra nativa, o elemento que receberia o clique naquele
// ponto (sem usar elementFromPoint, que poderia atingir o próprio overlay).
function progressElementAt(bar, x, y) {
  var els = bar.querySelectorAll('*');
  var best = bar;
  for (var i = 0; i < els.length; i++) {
    var e = els[i];
    var r = e.getBoundingClientRect();
    if (r.width > 0 && r.height > 0 && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) {
      var pe = '';
      try { pe = getComputedStyle(e).pointerEvents; } catch (err) {}
      if (pe !== 'none') best = e;
    }
  }
  return best;
}

function seekTo(sec) {
  var dur = readDuration() || timeState.duration || 0;
  sec = clamp(Number(sec) || 0, 0, dur || 0);
  var bar = qs('[data-testid="progress-bar"]');
  if (!bar) return false;
  var r = bar.getBoundingClientRect();
  if (!r.width) return false;
  var x = r.left + clamp(dur ? sec / dur : 0, 0, 1) * r.width;
  var y = r.top + r.height / 2;
  var el = progressElementAt(bar, x, y);
  var base = { bubbles: true, cancelable: true, view: window, clientX: x, clientY: y, screenX: x, screenY: y, button: 0 };
  try {
    el.dispatchEvent(new MouseEvent('mousemove', Object.assign({}, base, { buttons: 0 })));
    el.dispatchEvent(new MouseEvent('mousedown', Object.assign({}, base, { buttons: 1, detail: 1 })));
    el.dispatchEvent(new MouseEvent('mouseup', Object.assign({}, base, { buttons: 0, detail: 1 })));
    el.dispatchEvent(new MouseEvent('click', Object.assign({}, base, { buttons: 0, detail: 1 })));
  } catch (e) {}
  var now = performance.now();
  timeState.base = sec;
  timeState.at = now;
  timeState.lastPos = sec;
  timeState.duration = dur;
  timeState.lastSampleAt = now;
  timeState.lockPollUntil = now + 1100;
  timeState.lastAttrMs = -2;
  timeState.attrOk = true;
  return true;
}

function getPlaybackSnapshot() {
  var now = performance.now();
  var track = getTrack(true);
  var dur = readDuration();
  var pos = getCurrentTime();
  if (track) track.duration = dur || track.duration;
  return { track: track, duration: dur, position: pos, playing: isPlaying(), at: now };
}

// Observa mudanças de faixa/capa sem polling pesado
var lastSignature = '';
function checkTrackSignature() {
  if (!IS_TOP) return;
  var t = getTrack(true);
  var sig = t ? [t.title, t.artist, t.cover, t.duration].join('\u0001') : '';
  updateAlbumCover(t ? t.cover : '');
  if (sig !== lastSignature) {
    lastSignature = sig;
    cachedTrack = t;
    cachedTrackAt = performance.now();
    for (var i = 0; i < trackChangeListeners.length; i++) {
      try { trackChangeListeners[i](t); } catch (e) {}
    }
  }
}
function onTrackChange(fn) { trackChangeListeners.push(fn); }

// ------------------------------------------------------------------ API local do launcher
function fetchWithTimeout(url, opts, ms) {
  var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  var timer = setTimeout(function () { if (ctl) ctl.abort(); }, ms || 1800);
  var o = Object.assign({ cache: 'no-store' }, opts || {});
  if (ctl) o.signal = ctl.signal;
  return fetch(url, o).then(function (r) {
    clearTimeout(timer);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }, function (e) { clearTimeout(timer); throw e; });
}

function discoverApi() {
  if (apiBase) return Promise.resolve(apiBase);
  var idx = 0;
  function next() {
    if (idx >= API_PORTS.length) return Promise.resolve(null);
    var url = 'http://127.0.0.1:' + API_PORTS[idx++] + '/status';
    return fetchWithTimeout(url, {}, 900).then(function (data) {
      if (data && data.app === 'Spotify Clean') {
        apiBase = url.slice(0, -'/status'.length);
        statusCache = data;
        if (typeof data.autoTrim === 'boolean' && data.autoTrim !== S.autoTrim) {
          S.autoTrim = data.autoTrim; saveSettings();
        }
        refreshPerfUI();
        return apiBase;
      }
      return next();
    }, function () { return next(); });
  }
  return next();
}

function apiCall(method, path, body) {
  var go = apiBase ? Promise.resolve(apiBase) : discoverApi();
  return go.then(function (base) {
    if (!base) throw new Error('launcher offline');
    return fetchWithTimeout(base + path, {
      method: method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined
    }, 4500);
  });
}

function fetchStatus() {
  return apiCall('GET', '/status').then(function (data) {
    statusCache = data;
    if (data && typeof data.autoTrim === 'boolean' && data.autoTrim !== S.autoTrim) {
      S.autoTrim = data.autoTrim; saveSettings(); refreshPerfUI();
    }
    refreshPerfUI();
    return data;
  }).catch(function () {
    statusCache = null;
    refreshPerfUI();
    return null;
  });
}

function requestTrim(manual) {
  return apiCall('POST', '/trim', { manual: !!manual }).then(function (data) {
    statusCache = data;
    refreshPerfUI();
    if (karaokeOpen) { /* nada */ }
    try { if (typeof window.gc === 'function') setTimeout(function () { try { window.gc(); } catch (e) {} }, 350); } catch (e) {}
    return data;
  });
}

function setAutoTrim(on) {
  S.autoTrim = !!on;
  saveSettings();
  apiCall('POST', '/settings', { autoTrim: !!on }).then(function (data) {
    statusCache = data; refreshPerfUI();
  }).catch(function () {
    refreshPerfUI();
    toast('A limpeza automática é controlada pelo Spotify Clean.exe.', 'error', 3200);
  });
}

// Stub — definido de verdade na parte 2
function refreshWallpaperUI() {}
function refreshPerfUI() {}
function refreshSettingsUI() {}
function updateKaraokeArtwork() {}

/* ===== 02-settings.js ===== */
/* ==========================================================================
   Spotify Clean — parte 2: aba "Personalizar Spotify" (layout compacto)
   ========================================================================== */

var settingsPage = null;

var ICONS = {
  sliders: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h9v2H4V6zm13 0h3v2h-3V6zm-2-2h2v6h-2V4zM4 16h3v2H4v-2zm7 0h9v2h-9v-2zm4-2h2v6h-2v-6z"/></svg>',
  sparkle: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l1.9 5.6L19.5 9.5l-5.6 1.9L12 17l-1.9-5.6L4.5 9.5l5.6-1.9L12 2zm6.5 11l1 2.9 2.9 1-2.9 1-1 2.9-1-2.9-2.9-1 2.9-1 1-2.9zM5 14l.8 2.2L8 17l-2.2.8L5 20l-.8-2.2L2 17l2.2-.8L5 14z"/></svg>',
  image: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm0 2v9.6l4.4-4.4 4 4 3.1-3.1L20 16.6V6H4zm11.5 2a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z"/></svg>',
  palette: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0 0 20c1.7 0 2.4-1.1 2.4-2.1 0-1.2-.9-1.7-.9-2.8 0-1.1.9-1.9 2.1-1.9H18c2.2 0 4-1.8 4-4C22 6.5 17.5 2 12 2zM6.5 11A1.5 1.5 0 1 1 8 9.5 1.5 1.5 0 0 1 6.5 11zm3-4A1.5 1.5 0 1 1 11 5.5 1.5 1.5 0 0 1 9.5 7zm5 0A1.5 1.5 0 1 1 16 5.5 1.5 1.5 0 0 1 14.5 7zm3 4A1.5 1.5 0 1 1 19 9.5 1.5 1.5 0 0 1 17.5 11z"/></svg>',
  lyrics: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13.426 2.574a2.831 2.831 0 0 0-4.797 1.55l3.247 3.247a2.831 2.831 0 0 0 1.55-4.797zM10.5 8.118l-2.619-2.62A63303.13 63303.13 0 0 0 4.74 9.075L2.065 12.12a1.287 1.287 0 0 0 1.816 1.816l3.06-2.688 3.56-3.129zM7.12 4.094a4.331 4.331 0 1 1 4.786 4.786l-3.974 3.493-3.06 2.689a2.787 2.787 0 0 1-3.933-3.933l2.676-3.045 3.505-3.99z"/></svg>',
  shield: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l8 3v6c0 5.2-3.4 9.6-8 11-4.6-1.4-8-5.8-8-11V5l8-3zm-1.2 13.6l5.7-5.7-1.4-1.4-4.3 4.3-2-2-1.4 1.4 3.4 3.4z"/></svg>',
  refresh: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.65 6.35A8 8 0 1 0 19.9 13h-2.1a6 6 0 1 1-1.45-4.25L13 12h8V4l-3.35 2.35z"/></svg>',
  trash: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6l1 2h4v2H4V5h4l1-2zm-3 6h12l-1 12H7L6 9zm4 2v8h2v-8h-2zm4 0v8h2v-8h-2z"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5L7 4.5z"/></svg>'
};

function fmtSecOffset(v) {
  v = Number(v) || 0;
  var s = (Math.abs(v) < 0.05 ? 0 : v).toFixed(1).replace('.', ',');
  return (v > 0.049 ? '+' : '') + s + ' s';
}
function fmtPct(v) { return Math.round(Number(v) || 0) + '%'; }
function fmtPx(v) { return Math.round(Number(v) || 0) + ' px'; }
function fmtAgo(ts) {
  if (!ts) return 'nenhuma ainda';
  var s = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (s < 8) return 'agora há pouco';
  if (s < 60) return 'há ' + s + ' s';
  if (s < 3600) return 'há ' + Math.floor(s / 60) + ' min';
  return 'há ' + Math.floor(s / 3600) + ' h';
}

function buildCustomPanelHTML() {
  return '' +
    '<div class="sc-hero sc-hero-compact">' +
      '<div class="sc-hero-logo"><img src="' + LOGO_URL + '" alt="Spotify Clean"></div>' +
      '<div class="sc-hero-text">' +
        '<h2>Personalizar Spotify</h2>' +
        '<p>Fundo, cores e letras do seu jeito.</p>' +
      '</div>' +
    '</div>' +

    '<div class="sc-two-col">' +
      '<div class="sc-col">' +
        '<div class="sc-card">' +
          '<div class="sc-card-head"><span class="sc-card-icon">' + ICONS.image + '</span><h3>Aparência</h3><span class="sc-pill">LEVE</span></div>' +
          '<div class="sc-row sc-wall-row">' +
            '<div class="sc-wall-preview sc-wall-preview-compact" id="sc-wall-preview"></div>' +
            '<div class="sc-wall-actions">' +
              '<div class="sc-btn-row">' +
                '<button class="sc-btn sc-btn-primary sc-btn-sm" id="sc-wall-pick" type="button">' + ICONS.image + '<span>Escolher</span></button>' +
                '<button class="sc-btn sc-btn-sm sc-btn-danger" id="sc-wall-remove" type="button" title="Remover wallpaper">' + ICONS.trash + '<span>Remover</span></button>' +
              '</div>' +
              '<p class="sc-wall-meta" id="sc-wall-meta">Wallpaper animado ou vídeo — imagem, GIF ou clipe.</p>' +
              '<input type="file" id="sc-wall-input" accept="image/*,video/*,.gif,.webm,.mp4,.mov,.m4v" hidden>' +
            '</div>' +
          '</div>' +
          '<div class="sc-field sc-wall-blur-field" id="sc-wall-blur-field" hidden>' +
            '<div class="sc-field-head"><label for="sc-r-wall-blur">Desfoque do wallpaper</label><span class="sc-field-value" id="sc-v-wall-blur">0 px</span></div>' +
            '<input class="sc-range" id="sc-r-wall-blur" type="range" min="0" max="40" step="1">' +
          '</div>' +
          '<div class="sc-bgcolor-block" id="sc-bgcolor-block">' +
            '<div class="sc-switch-row sc-switch-row-compact sc-bgcolor-head">' +
              '<div class="sc-switch-text"><strong>Cor de fundo</strong><small id="sc-bgcolor-hint">Ative para usar um fundo suave só com a cor.</small></div>' +
              '<label class="sc-switch" id="sc-bgcolor-switch-label"><input type="checkbox" id="sc-sw-bgcolor" aria-label="Usar cor de fundo"><span class="sc-switch-track"></span></label>' +
            '</div>' +
            '<div class="sc-bgcolor-body" id="sc-bgcolor-body">' +
              '<div class="sc-bgcolor-preview" id="sc-bgcolor-preview" aria-hidden="true"></div>' +
              '<div class="sc-bgcolor-controls">' +
                '<span class="sc-color-input-wrap"><input type="color" id="sc-color-bg" aria-label="Escolher cor de fundo"></span>' +
                '<input class="sc-hex-input" id="sc-hex-bg" type="text" maxlength="7" spellcheck="false" autocomplete="off" aria-label="Código hexadecimal da cor de fundo">' +
                '<div class="sc-swatches" data-sc-swatches="bgColor"></div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="sc-switch-row sc-switch-row-compact">' +
            '<div class="sc-switch-text"><strong>Capa do álbum desfocada</strong><small id="sc-album-hint">Usada quando não há wallpaper.</small></div>' +
            '<label class="sc-switch" id="sc-album-switch-label"><input type="checkbox" id="sc-sw-album" aria-label="Fundo com a capa do álbum desfocada"><span class="sc-switch-track"></span></label>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="sc-col">' +
        '<div class="sc-card">' +
          '<div class="sc-card-head"><span class="sc-card-icon">' + ICONS.palette + '</span><h3>Cores</h3></div>' +
          '<div class="sc-color-block">' +
            '<div class="sc-color-line">' +
              '<strong>Textos e títulos</strong>' +
              '<div class="sc-color-controls"><span class="sc-color-input-wrap"><input type="color" id="sc-color-text" aria-label="Cor dos textos e títulos"></span><input class="sc-hex-input" id="sc-hex-text" type="text" maxlength="7" spellcheck="false" autocomplete="off" aria-label="Código hexadecimal da cor dos textos e títulos"></div>' +
            '</div>' +
            '<div class="sc-swatches" data-sc-swatches="textColor"></div>' +
          '</div>' +
          '<div class="sc-color-block">' +
            '<div class="sc-color-line">' +
              '<strong>Letra ativa</strong>' +
              '<div class="sc-color-controls"><span class="sc-color-input-wrap"><input type="color" id="sc-color-karaoke" aria-label="Cor da letra ativa"></span><input class="sc-hex-input" id="sc-hex-karaoke" type="text" maxlength="7" spellcheck="false" autocomplete="off" aria-label="Código hexadecimal da cor da letra ativa"></div>' +
            '</div>' +
            '<div class="sc-swatches" data-sc-swatches="karaokeColor"></div>' +
          '</div>' +
          '<div class="sc-color-preview">' +
            '<div class="sc-color-preview-text"><strong>Título da música</strong><span>Artista • prévia das cores</span></div>' +
            '<div class="sc-color-preview-karaoke"><span class="sc-kp-idle">Letra</span> <span class="sc-kp-active">sincronizada</span></div>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
}

function isSettingsPageVisible(page) {
  if (!page || !page.isConnected) return false;
  try {
    if (page.closest('[aria-hidden="true"]')) return false;
    var cs = getComputedStyle(page);
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    var r = page.getBoundingClientRect();
    return r.width > 8 && r.height > 8;
  } catch (e) { return false; }
}

function ensureSettingsEnhancements() {
  if (!IS_TOP) return;
  var page = qs('[data-testid="settings-page"]');
  if (!isSettingsPageVisible(page)) {
    // A pagina de configuracoes pode continuar montada (oculta) ao voltar para
    // Inicio/Buscar; sem isso o layout de "Personalizar" continuava aplicado e
    // espremia/cortava o conteudo central. So mantem o modo personalizar se a
    // pagina estiver realmente visivel.
    if (settingsPage || document.documentElement.classList.contains('sc-settings-custom')) {
      settingsPage = null;
      document.documentElement.classList.remove('sc-settings-custom');
    }
    return;
  }
  if (page === settingsPage && qs('#sc-settings-tabs', page)) {
    if (settingsPage.classList.contains('sc-tab-custom') !== document.documentElement.classList.contains('sc-settings-custom')) {
      document.documentElement.classList.toggle('sc-settings-custom', settingsPage.classList.contains('sc-tab-custom'));
    }
    return;
  }
  settingsPage = page;
  if (!qs('#sc-settings-tabs', page)) {
    var header = page.children[0];
    var tabs = document.createElement('div');
    tabs.id = 'sc-settings-tabs';
    tabs.className = 'sc-settings-tabs';
    tabs.setAttribute('role', 'tablist');
    tabs.setAttribute('aria-label', 'Seções das configurações');
    tabs.innerHTML =
      '<button class="sc-settings-tab" type="button" role="tab" data-sc-tab="native">' + ICONS.sliders + '<span>Configurações</span></button>' +
      '<button class="sc-settings-tab" type="button" role="tab" data-sc-tab="custom">' + ICONS.sparkle + '<span>Personalizar Spotify</span></button>';
    var panel = document.createElement('div');
    panel.id = 'sc-custom-panel';
    panel.setAttribute('role', 'tabpanel');
    panel.innerHTML = buildCustomPanelHTML();
    if (header && header.parentNode === page) {
      header.insertAdjacentElement('afterend', tabs);
      tabs.insertAdjacentElement('afterend', panel);
    } else {
      page.insertBefore(panel, page.firstChild);
      page.insertBefore(tabs, panel);
    }
    tabs.addEventListener('click', function (ev) {
      var btn = ev.target.closest ? ev.target.closest('[data-sc-tab]') : null;
      if (!btn) return;
      applySettingsTab(btn.getAttribute('data-sc-tab'));
    });
    bindCustomPanel(panel);
  }
  applySettingsTab(S.settingsTab === 'custom' ? 'custom' : 'native', true);
}

function applySettingsTab(tab, initial) {
  if (!isSettingsPageVisible(settingsPage)) return;
  tab = tab === 'custom' ? 'custom' : 'native';
  if (S.settingsTab !== tab) { S.settingsTab = tab; saveSettings(); }
  settingsPage.classList.toggle('sc-tab-custom', tab === 'custom');
  document.documentElement.classList.toggle('sc-settings-custom', tab === 'custom');
  qsa('.sc-settings-tab', settingsPage).forEach(function (b) {
    var on = b.getAttribute('data-sc-tab') === tab;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-selected', on ? 'true' : 'false');
  });
  if (tab === 'custom') refreshSettingsUI();
}

function setRangeFill(el) {
  if (!el) return;
  var min = Number(el.min) || 0, max = Number(el.max) || 100, v = Number(el.value) || 0;
  var pct = max > min ? ((v - min) / (max - min)) * 100 : 0;
  el.style.setProperty('--sc-fill', pct.toFixed(1) + '%');
}

function bindRange(id, valId, key, fmt, after) {
  var el = qs('#' + id);
  if (!el) return;
  el.addEventListener('input', function () {
    S[key] = Number(el.value);
    saveSettings();
    var out = qs('#' + valId);
    if (out) out.textContent = fmt(S[key]);
    setRangeFill(el);
    applyTheme();
    if (after) after();
  });
}

function bindSwitch(id, key, after) {
  var el = qs('#' + id);
  if (!el) return;
  el.addEventListener('change', function () {
    S[key] = !!el.checked;
    saveSettings();
    applyTheme();
    if (after) after();
  });
}

function bindCustomPanel(panel) {
  // wallpaper
  var input = qs('#sc-wall-input', panel);
  var pick = qs('#sc-wall-pick', panel);
  if (pick && input) pick.addEventListener('click', function () { input.click(); });
  if (input) input.addEventListener('change', function () {
    var f = input.files && input.files[0];
    input.value = '';
    if (f) setWallpaperFromFile(f);
  });
  var rm = qs('#sc-wall-remove', panel);
  if (rm) rm.addEventListener('click', function () { if (S.wallpaper) removeWallpaper(); });

  // arrastar e soltar na prévia
  var prev = qs('#sc-wall-preview', panel);
  if (prev) {
    ['dragenter', 'dragover'].forEach(function (evName) {
      prev.addEventListener(evName, function (ev) { ev.preventDefault(); prev.classList.add('is-drag'); });
    });
    ['dragleave', 'dragend', 'drop'].forEach(function (evName) {
      prev.addEventListener(evName, function (ev) { ev.preventDefault(); prev.classList.remove('is-drag'); });
    });
    prev.addEventListener('drop', function (ev) {
      var f = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0];
      if (f) setWallpaperFromFile(f);
    });
  }

  // único slider de aparência
  bindRange('sc-r-wall-blur', 'sc-v-wall-blur', 'wallpaperBlur', fmtPx);
  bindSwitch('sc-sw-album', 'albumBlurEnabled', function () { refreshSettingsUI(); });
  var bgSwitch = qs('#sc-sw-bgcolor', panel);
  if (bgSwitch) bgSwitch.addEventListener('change', function () {
    if (isBgColorLocked()) { bgSwitch.checked = !!S.bgColorEnabled; return; }
    S.bgColorEnabled = !!bgSwitch.checked;
    saveSettings();
    applyTheme();
    syncColorControls();
  });

  // cores
  bindColor('textColor', 'sc-color-text', 'sc-hex-text');
  bindColor('karaokeColor', 'sc-color-karaoke', 'sc-hex-karaoke');
  bindColor('bgColor', 'sc-color-bg', 'sc-hex-bg');
  var SWATCH_LISTS = { textColor: TEXT_SWATCHES, karaokeColor: KARAOKE_SWATCHES, bgColor: BG_SWATCHES };
  qsa('.sc-swatches', panel).forEach(function (wrap) {
    var key = wrap.getAttribute('data-sc-swatches');
    var list = (SWATCH_LISTS[key] || TEXT_SWATCHES).slice(0, key === 'bgColor' ? BG_SWATCHES.length : 6);
    wrap.innerHTML = list.map(function (c) {
      return '<button type="button" class="sc-swatch" data-color="' + c + '" style="background:' + c + '" aria-label="Usar cor ' + c + '"></button>';
    }).join('');
    wrap.addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('[data-color]') : null;
      if (!b || b.disabled) return;
      setColor(key, b.getAttribute('data-color'));
    });
  });

}

function isBgColorLocked() {
  return !!(wallUrl && S.wallpaper);
}

function syncBgColorUI() {
  var panel = qs('#sc-custom-panel');
  if (!panel) return;
  var block = qs('#sc-bgcolor-block', panel);
  if (!block) return;
  var locked = isBgColorLocked();
  var active = !!S.bgColorEnabled && !locked;
  block.classList.toggle('is-locked', locked);
  block.classList.toggle('is-off', !S.bgColorEnabled);
  block.classList.toggle('is-active', active);
  var sw = qs('#sc-sw-bgcolor', panel);
  if (sw) {
    sw.checked = !!S.bgColorEnabled;
    sw.disabled = locked;
    var swLabel = qs('#sc-bgcolor-switch-label', panel);
    if (swLabel) swLabel.classList.toggle('is-disabled', locked);
  }
  var cb = qs('#sc-color-bg', panel), hb = qs('#sc-hex-bg', panel);
  if (cb) cb.disabled = locked;
  if (hb) hb.disabled = locked;
  qsa('.sc-swatches[data-sc-swatches="bgColor"] .sc-swatch', panel).forEach(function (b) { b.disabled = locked; });
  var prev = qs('#sc-bgcolor-preview', panel);
  if (prev && prev._scBgHex !== S.bgColor) {
    prev._scBgHex = S.bgColor;
    prev.style.backgroundImage = buildColorBackdropCss(S.bgColor);
  }
  var hint = qs('#sc-bgcolor-hint', panel);
  if (hint) {
    hint.textContent = locked
      ? 'Remova o wallpaper para usar a cor de fundo.'
      : (S.bgColorEnabled ? 'Fundo suave desfocado só com a sua cor.' : 'Ative para usar um fundo suave só com a cor.');
  }
  var swA = qs('#sc-sw-album', panel);
  if (swA) {
    swA.disabled = active;
    var aLabel = qs('#sc-album-switch-label', panel);
    if (aLabel) aLabel.classList.toggle('is-disabled', active);
  }
  var albumHint = qs('#sc-album-hint', panel);
  if (albumHint) {
    albumHint.textContent = active
      ? 'Disponível quando a cor de fundo está desligada.'
      : 'Usada quando não há wallpaper.';
  }
}

function setColor(key, value) {
  var hex = normHex(value, null);
  if (!hex) return false;
  if (key === 'bgColor' && isBgColorLocked()) return false;
  S[key] = hex;
  // Escolher uma cor de fundo ja liga o fundo colorido (fica obvio na hora).
  if (key === 'bgColor') S.bgColorEnabled = true;
  saveSettings();
  applyTheme();
  syncColorControls();
  if (typeof onKaraokeSettingsChanged === 'function') onKaraokeSettingsChanged();
  return true;
}

function bindColor(key, colorId, hexId) {
  var c = qs('#' + colorId), h = qs('#' + hexId);
  if (c) c.addEventListener('input', function () { setColor(key, c.value); });
  if (h) {
    h.addEventListener('change', function () {
      if (!setColor(key, h.value)) h.value = S[key].toUpperCase();
      else h.value = S[key].toUpperCase();
    });
    h.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') { ev.preventDefault(); h.blur(); }
      if (ev.key === 'Escape') { h.value = S[key].toUpperCase(); h.blur(); }
    });
    h.addEventListener('focus', function () { setTimeout(function () { try { h.select(); } catch (e) {} }, 20); });
  }
}

function syncColorControls() {
  var panel = qs('#sc-custom-panel');
  if (!panel) return;
  var ct = qs('#sc-color-text', panel), ht = qs('#sc-hex-text', panel);
  var ck = qs('#sc-color-karaoke', panel), hk = qs('#sc-hex-karaoke', panel);
  var cb = qs('#sc-color-bg', panel), hb = qs('#sc-hex-bg', panel);
  if (ct && ct.value !== S.textColor) ct.value = S.textColor;
  if (ht && document.activeElement !== ht) ht.value = S.textColor.toUpperCase();
  if (ck && ck.value !== S.karaokeColor) ck.value = S.karaokeColor;
  if (hk && document.activeElement !== hk) hk.value = S.karaokeColor.toUpperCase();
  if (cb && cb.value !== S.bgColor) cb.value = S.bgColor;
  if (hb && document.activeElement !== hb) hb.value = S.bgColor.toUpperCase();
  qsa('.sc-swatches', panel).forEach(function (wrap) {
    var key = wrap.getAttribute('data-sc-swatches');
    qsa('.sc-swatch', wrap).forEach(function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-color') === S[key]);
    });
  });
  syncBgColorUI();
}

function refreshWallpaperUI() {
  var panel = qs('#sc-custom-panel');
  if (!panel) return;
  var prev = qs('#sc-wall-preview', panel);
  var meta = qs('#sc-wall-meta', panel);
  var pick = qs('#sc-wall-pick', panel);
  var rm = qs('#sc-wall-remove', panel);
  var blurField = qs('#sc-wall-blur-field', panel);
  var busy = !!window.__scWallBusy;
  var has = !!(wallUrl && S.wallpaper);
  if (blurField) blurField.hidden = !has;
  if (prev) {
    prev.innerHTML = '';
    prev.classList.toggle('has-file', has);
    if (has) {
      var tagText = 'IMAGEM';
      if (wallIsVideo) {
        tagText = 'VÍDEO';
        if (wallPoster) {
          var pim = document.createElement('img');
          pim.alt = 'Prévia do vídeo de fundo';
          pim.src = wallPoster;
          prev.appendChild(pim);
        } else {
          prev.appendChild(document.createTextNode('Vídeo de fundo'));
        }
      } else {
        if (/gif/i.test((S.wallpaper && S.wallpaper.type) || '') || /\.gif$/i.test((S.wallpaper && S.wallpaper.name) || '')) tagText = 'GIF';
        else if ((S.wallpaper && S.wallpaper.width) >= 3840) tagText = '4K';
        var im = document.createElement('img');
        im.alt = 'Prévia do wallpaper';
        im.src = wallUrl;
        prev.appendChild(im);
      }
      var tag = document.createElement('span');
      tag.className = 'sc-wall-tag';
      tag.textContent = tagText;
      prev.appendChild(tag);
    } else {
      prev.textContent = 'Wallpaper animado ou vídeo';
    }
  }
  if (meta) {
    if (has) {
      var m = S.wallpaper;
      var parts = [m.name || 'wallpaper'];
      if (m.width && m.height) parts.push(m.width + '×' + m.height + (m.optimized ? ' (otimizado)' : ''));
      if (m.isVideo && m.duration) parts.push(fmtTime(m.duration));
      if (m.size) parts.push(fmtBytes(m.size));
      meta.textContent = parts.join(' • ');
    } else {
      meta.textContent = 'Wallpaper animado ou vídeo — imagem, GIF ou clipe.';
    }
  }
  if (pick) {
    pick.disabled = busy;
    var sp = qs('span', pick);
    if (sp) sp.textContent = busy ? 'Salvando…' : (has ? 'Trocar' : 'Escolher');
  }
  if (rm) rm.disabled = busy || !has;
  syncBgColorUI();
}

function refreshSettingsUI() {
  var panel = qs('#sc-custom-panel');
  if (!panel) return;
  var el = qs('#sc-r-wall-blur', panel), out = qs('#sc-v-wall-blur', panel);
  if (el) { el.value = S.wallpaperBlur; setRangeFill(el); }
  if (out) out.textContent = fmtPx(S.wallpaperBlur);
  var sw = qs('#sc-sw-album', panel);
  if (sw) sw.checked = !!S.albumBlurEnabled;
  syncColorControls();
  refreshWallpaperUI();
}

// O painel de desempenho foi removido de "Personalizar Spotify"; a limpeza
// automatica de memoria continua rodando sozinha no launcher (acima de 100 MB).
// refreshPerfUI permanece como stub no nucleo (01-core.js).

/* ===== 03-karaoke.js ===== */
/* ==========================================================================
   Spotify Clean — parte 3: letras sincronizadas (estilo Spotify) e overlay
   ========================================================================== */

var karaokeEl = null;
var kLineEls = [];
var kLeadEl = null;
var kDom = null;
var kState = {
  key: '', domKey: '', track: null,
  status: 'idle', // idle | loading | ready | none | error | instrumental
  synced: false, lines: [], activeIdx: -2, visibleIdx: -1,
  current: 0, duration: 0, playing: false,
  abort: null, raf: 0, timer: 0, lastFrameCheck: 0, lastDomUpdate: 0,
  lastCurText: '', lastDurText: '', lastTimeCheck: 0, forceScroll: false,
  lastPct: -1, lastPctInt: -1, snapNext: false
};

// Referências fixas do overlay: evitam querySelector a cada quadro.
function cacheKaraokeDom() {
  if (!karaokeEl) { kDom = null; return; }
  kDom = {
    body: qs('#sc-k-body', karaokeEl),
    lines: qs('#sc-k-lines', karaokeEl),
    cur: qs('#sc-k-cur', karaokeEl),
    dur: qs('#sc-k-dur', karaokeEl),
    fill: qs('#sc-k-progress-fill', karaokeEl),
    prog: qs('#sc-k-progress', karaokeEl),
    play: qs('#sc-k-play', karaokeEl),
    cover: qs('#sc-k-cover', karaokeEl),
    title: qs('#sc-k-now-title', karaokeEl),
    artist: qs('#sc-k-now-artist', karaokeEl),
    autoscroll: qs('#sc-k-autoscroll', karaokeEl),
    offVal: qs('#sc-k-off-val', karaokeEl)
  };
  kState.lastPct = -1;
  kState.lastPctInt = -1;
}

// Ícone oficial de "Letras" do Spotify (16 px), o mesmo da barra inferior.
var LYRICS_ICON_PATH = "M13.426 2.574a2.831 2.831 0 0 0-4.797 1.55l3.247 3.247a2.831 2.831 0 0 0 1.55-4.797zM10.5 8.118l-2.619-2.62A63303.13 63303.13 0 0 0 4.74 9.075L2.065 12.12a1.287 1.287 0 0 0 1.816 1.816l3.06-2.688 3.56-3.129zM7.12 4.094a4.331 4.331 0 1 1 4.786 4.786l-3.974 3.493-3.06 2.689a2.787 2.787 0 0 1-3.933-3.933l2.676-3.045 3.505-3.99z";

var K_ICONS = {
  prev: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.3 2a1 1 0 0 1 1 1v10a1 1 0 0 1-2 0V3a1 1 0 0 1 1-1zm3.8 6.3 6.8 4.28a.75.75 0 0 0 1.15-.64V4.06a.75.75 0 0 0-1.15-.64L7.1 7.7a.75.75 0 0 0 0 1.28z"/></svg>',
  next: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M12.7 2a1 1 0 0 0-1 1v10a1 1 0 0 0 2 0V3a1 1 0 0 0-1-1zM8.9 8.3 2.1 12.58A.75.75 0 0 1 .95 11.94V4.06a.75.75 0 0 1 1.15-.64L8.9 7.7a.75.75 0 0 1 0 1.28z"/></svg>',
  play: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 1.713a.7.7 0 0 1 1.05-.607l10.89 6.288a.7.7 0 0 1 0 1.212L4.05 14.894A.7.7 0 0 1 3 14.288V1.713z"/></svg>',
  pause: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.7 1a.7.7 0 0 0-.7.7v12.6a.7.7 0 0 0 .7.7h2.6a.7.7 0 0 0 .7-.7V1.7a.7.7 0 0 0-.7-.7H2.7zm8 0a.7.7 0 0 0-.7.7v12.6a.7.7 0 0 0 .7.7h2.6a.7.7 0 0 0 .7-.7V1.7a.7.7 0 0 0-.7-.7h-2.6z"/></svg>',
  lyrics: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="' + LYRICS_ICON_PATH + '"/></svg>',
  scroll: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.5a.75.75 0 0 1 .75.75v3.19l1.72-1.72a.75.75 0 1 1 1.06 1.06L8.53 7.78a.75.75 0 0 1-1.06 0L4.47 4.78a.75.75 0 0 1 1.06-1.06L7.25 5.44V2.25A.75.75 0 0 1 8 1.5zM3.5 9.25a.75.75 0 0 1 .75.75v1.25a1.25 1.25 0 0 0 1.25 1.25h5a1.25 1.25 0 0 0 1.25-1.25V10a.75.75 0 0 1 1.5 0v1.25A2.75 2.75 0 0 1 10.5 14h-5a2.75 2.75 0 0 1-2.75-2.75V10a.75.75 0 0 1 .75-.75z"/></svg>',
  close: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.47 2.47a.75.75 0 0 1 1.06 0L8 6.94l4.47-4.47a.75.75 0 1 1 1.06 1.06L9.06 8l4.47 4.47a.75.75 0 1 1-1.06 1.06L8 9.06l-4.47 4.47a.75.75 0 0 1-1.06-1.06L6.94 8 2.47 3.53a.75.75 0 0 1 0-1.06z"/></svg>'
};

function ensureKaraoke() {
  if (karaokeEl || !IS_TOP) return karaokeEl;
  karaokeEl = document.createElement('div');
  karaokeEl.id = 'sc-karaoke';
  karaokeEl.setAttribute('role', 'dialog');
  karaokeEl.setAttribute('aria-modal', 'true');
  karaokeEl.setAttribute('aria-label', 'Letras');
  karaokeEl.setAttribute('aria-hidden', 'true');
  karaokeEl.tabIndex = -1;
  karaokeEl.innerHTML = '' +
    '<div class="sc-k-shade"></div>' +
    '<header class="sc-k-top">' +
      '<div class="sc-k-tools">' +
        '<button class="sc-k-tool" id="sc-k-autoscroll" type="button" aria-pressed="true" title="Rolagem automática" aria-label="Rolagem automática">' + K_ICONS.scroll + '</button>' +
        '<button class="sc-k-tool sc-k-font" id="sc-k-font-down" type="button" title="Diminuir letra" aria-label="Diminuir tamanho da letra">A−</button>' +
        '<button class="sc-k-tool sc-k-font" id="sc-k-font-up" type="button" title="Aumentar letra" aria-label="Aumentar tamanho da letra">A+</button>' +
        '<span class="sc-k-offset" title="Ajuste de sincronia: positivo atrasa a letra, negativo adianta">' +
          '<button id="sc-k-off-down" type="button" title="Adiantar letra (−0,5 s)" aria-label="Adiantar letra (menos 0,5 segundo)">−</button>' +
          '<span id="sc-k-off-val">0,0 s</span>' +
          '<button id="sc-k-off-up" type="button" title="Atrasar letra (+0,5 s)" aria-label="Atrasar letra (mais 0,5 segundo)">+</button>' +
        '</span>' +
        '<button class="sc-k-tool" id="sc-k-close" type="button" aria-label="Fechar letras" title="Fechar (Esc)">' + K_ICONS.close + '</button>' +
      '</div>' +
    '</header>' +
    '<div class="sc-k-body" id="sc-k-body">' +
      '<div class="sc-k-lines" id="sc-k-lines"></div>' +
    '</div>' +
    '<footer class="sc-k-bottom">' +
      '<div class="sc-k-now">' +
        '<div class="sc-k-cover"><img id="sc-k-cover" alt="" hidden></div>' +
        '<div class="sc-k-now-text">' +
          '<strong id="sc-k-now-title">Spotify Clean</strong>' +
          '<span id="sc-k-now-artist">Escolha uma música para começar</span>' +
        '</div>' +
      '</div>' +
      '<div class="sc-k-progress">' +
        '<span id="sc-k-cur">0:00</span>' +
        '<div class="sc-k-progress-bar" id="sc-k-progress" role="slider" aria-label="Progresso da música" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" tabindex="0"><i id="sc-k-progress-fill"></i></div>' +
        '<span id="sc-k-dur">0:00</span>' +
      '</div>' +
      '<div class="sc-k-controls">' +
        '<button class="sc-k-ctrl" id="sc-k-prev" type="button" aria-label="Música anterior" title="Anterior">' + K_ICONS.prev + '</button>' +
        '<button class="sc-k-ctrl sc-k-play" id="sc-k-play" type="button" aria-label="Tocar ou pausar" title="Tocar / pausar">' + K_ICONS.play + '</button>' +
        '<button class="sc-k-ctrl" id="sc-k-next" type="button" aria-label="Próxima música" title="Próxima">' + K_ICONS.next + '</button>' +
      '</div>' +
    '</footer>';
  document.body.appendChild(karaokeEl);
  cacheKaraokeDom();
  bindKaraokeEvents();
  updateKaraokeControls();
  return karaokeEl;
}

function bindKaraokeEvents() {
  var on = function (id, ev, fn) { var el = qs('#' + id, karaokeEl); if (el) el.addEventListener(ev, fn); };
  on('sc-k-close', 'click', function () { closeKaraoke(); });
  window.addEventListener('focus', function () {
    if (karaokeOpen) { kState.lastFrameCheck = 0; kState.lastDomUpdate = 0; startKaraokeLoop(); }
  });
  document.addEventListener('visibilitychange', function () {
    if (karaokeOpen && !document.hidden) { kState.lastFrameCheck = 0; startKaraokeLoop(); }
  });

  var linesEl = qs('#sc-k-lines', karaokeEl);
  if (linesEl) linesEl.addEventListener('click', function (ev) {
    var act = ev.target.closest ? ev.target.closest('[data-sc-action]') : null;
    if (act) {
      var a = act.getAttribute('data-sc-action');
      if (a === 'retry' || a === 'load') loadLyricsForCurrent(true);
      return;
    }
    var line = ev.target.closest ? ev.target.closest('.sc-k-line') : null;
    if (!line || !kState.synced) return;
    var idx = Number(line.getAttribute('data-idx'));
    if (!isFinite(idx) || !kState.lines[idx]) return;
    var target = kState.lines[idx].t + (Number(S.karaokeOffset) || 0);
    var dur = kState.duration || kState.track && kState.track.duration || 0;
    target = clamp(target, 0, dur || target);
    seekTo(target);
    kState.activeIdx = -2;
    kState.visibleIdx = -1;
    kState.snapNext = true;
    updateKaraokeFrame(performance.now());
    kickKaraokeLoop();
  });

  on('sc-k-autoscroll', 'click', function () {
    S.karaokeAutoScroll = !S.karaokeAutoScroll;
    saveSettings();
    refreshSettingsUI();
    updateKaraokeControls();
    applyKaraokeScrollMode();
    toast(S.karaokeAutoScroll ? 'Rolagem automática ativada.' : 'Rolagem automática desativada.', null, 1600);
  });
  on('sc-k-font-down', 'click', function () { changeKaraokeFont(-2); });
  on('sc-k-font-up', 'click', function () { changeKaraokeFont(2); });
  on('sc-k-off-down', 'click', function () { changeKaraokeOffset(-0.5); });
  on('sc-k-off-up', 'click', function () { changeKaraokeOffset(0.5); });

  on('sc-k-prev', 'click', function () {
    var b = qs('[data-testid="control-button-skip-back"]');
    if (b) b.click();
  });
  on('sc-k-next', 'click', function () {
    var b = qs('[data-testid="control-button-skip-forward"]');
    if (b) b.click();
  });
  on('sc-k-play', 'click', function () {
    var b = qs('[data-testid="control-button-playpause"]');
    if (b) b.click();
    setTimeout(function () { kState.lastFrameCheck = 0; samplePlayback(true); kickKaraokeLoop(); }, 60);
    setTimeout(function () { kState.lastFrameCheck = 0; samplePlayback(true); kickKaraokeLoop(); }, 260);
    setTimeout(function () { kState.lastFrameCheck = 0; samplePlayback(true); kickKaraokeLoop(); }, 620);
  });

  var prog = qs('#sc-k-progress', karaokeEl);
  if (prog) {
    prog.addEventListener('click', function (ev) {
      var dur = kState.duration || readDuration();
      if (!dur) return;
      var r = prog.getBoundingClientRect();
      var pct = clamp((ev.clientX - r.left) / r.width, 0, 1);
      seekTo(pct * dur);
      kState.activeIdx = -2;
      kState.visibleIdx = -1;
      kState.snapNext = true;
      updateKaraokeFrame(performance.now());
      kickKaraokeLoop();
    });
    prog.addEventListener('keydown', function (ev) {
      if (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight') return;
      ev.preventDefault();
      var d = (kState.duration || readDuration()) || 0;
      var step = ev.key === 'ArrowRight' ? 5 : -5;
      seekTo(clamp(getCurrentTime() + step, 0, d));
      kState.activeIdx = -2;
      kState.visibleIdx = -1;
      kState.snapNext = true;
      updateKaraokeFrame(performance.now());
    });
  }
}

function changeKaraokeFont(delta) {
  S.karaokeFontSize = clamp((Number(S.karaokeFontSize) || 38) + delta, 22, 72);
  saveSettings();
  applyTheme();
  refreshSettingsUI();
  if (karaokeEl && karaokeOpen) {
    // o tamanho mudou: recalcula as classes e a rolagem para manter a linha atual no lugar
    kState.visibleIdx = -1;
    kState.activeIdx = -2;
    kState.snapNext = true;
    updateKaraokeFrame(performance.now());
  }
}

function changeKaraokeOffset(delta) {
  var v = Math.round(((Number(S.karaokeOffset) || 0) + delta) * 10) / 10;
  S.karaokeOffset = clamp(v, -5, 5);
  saveSettings();
  applyTheme();
  refreshSettingsUI();
  updateKaraokeControls();
  kState.activeIdx = -2;
  kState.visibleIdx = -1;
  kState.snapNext = true;
  if (karaokeOpen) updateKaraokeFrame(performance.now());
}

function onKaraokeSettingsChanged() {
  if (!karaokeEl) return;
  updateKaraokeControls();
  if (karaokeOpen) {
    kState.activeIdx = -2;
    kState.visibleIdx = -1;
    updateKaraokeFrame(performance.now());
  }
}

function updateKaraokeControls() {
  if (!karaokeEl) return;
  if (!kDom) cacheKaraokeDom();
  var btn = kDom && kDom.autoscroll;
  if (btn) {
    btn.classList.toggle('is-on', !!S.karaokeAutoScroll);
    btn.setAttribute('aria-pressed', S.karaokeAutoScroll ? 'true' : 'false');
  }
  var off = kDom && kDom.offVal;
  if (off) off.textContent = fmtSecOffset(S.karaokeOffset);
  var body = kDom && kDom.body;
  if (body) body.classList.toggle('is-manual', !S.karaokeAutoScroll);
}

// Com a rolagem automática desligada, a coluna vira uma lista rolável normal.
function applyKaraokeScrollMode() {
  if (!karaokeEl) return;
  if (!kDom) cacheKaraokeDom();
  var body = kDom && kDom.body;
  var linesEl = kDom && kDom.lines;
  if (!body || !linesEl) return;
  var manual = !S.karaokeAutoScroll;
  body.classList.toggle('is-manual', manual);
  kState.visibleIdx = -1;
  kState.activeIdx = -2;
  if (manual) {
    linesEl.style.paddingBottom = '';
    linesEl._scTail = 0;
    linesEl._scGeoSig = '';
    body.scrollTop = 0;
  } else if (karaokeOpen) {
    kState.snapNext = true;
    linesEl._scGeoSig = '';
    updateKaraokeFrame(performance.now());
  }
}

function updateKaraokeHeader(track) {
  if (!karaokeEl) return;
  var title = track ? track.title : 'Spotify Clean';
  var artist = track ? (track.artist || 'Artista desconhecido') : 'Escolha uma música para começar';
  if (!kDom) cacheKaraokeDom();
  if (kDom && kDom.title) kDom.title.textContent = title;
  if (kDom && kDom.artist) kDom.artist.textContent = artist;
  updateKaraokeArtwork();
}

function setImgSrc(img, src) {
  if (!img) return;
  if (src) {
    if (img.getAttribute('src') !== src) img.src = src;
    img.hidden = false;
  } else {
    img.removeAttribute('src');
    img.hidden = true;
  }
}

function updateKaraokeArtwork() {
  if (!karaokeEl) return;
  // O fundo da tela de letras e o mesmo que o usuario escolheu no Spotify Clean
  // (wallpaper, capa desfocada ou preto). Aqui atualizamos apenas a capa do topo.
  if (!kDom) cacheKaraokeDom();
  var cover = albumSrc || (cachedTrack && cachedTrack.cover) || '';
  setImgSrc(kDom && kDom.cover, cover);
}

// ------------------------------------------------------------------ LRCLIB
function makeTrackKey(track, dur) {
  if (!track) return '';
  var title = String(track.title || '').toLowerCase().replace(/\s+/g, ' ').trim();
  var artist = String(track.artist || '').toLowerCase().replace(/\s+/g, ' ').trim();
  var bucket = dur ? Math.round(dur / 5) * 5 : 0;
  return title + '\u0001' + artist + '\u0001' + bucket;
}
function cacheStorageKey(key) { return LYRICS_PREFIX + encodeURIComponent(key); }

function readLyricsCache(key) {
  try {
    var raw = localStorage.getItem(cacheStorageKey(key));
    if (!raw) return null;
    var obj = JSON.parse(raw);
    if (obj && obj.result && (obj.result.kind === 'synced' || obj.result.kind === 'plain' || obj.result.kind === 'instrumental' || obj.result.kind === 'none')) return obj.result;
  } catch (e) {}
  return null;
}
function saveLyricsCache(key, result) {
  if (!result) return;
  if (result.kind === 'error') return;
  try {
    localStorage.setItem(cacheStorageKey(key), JSON.stringify({ at: Date.now(), result: result }));
    var keys = [];
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (k && k.indexOf(LYRICS_PREFIX) === 0) keys.push(k);
    }
    if (keys.length > MAX_LYRICS_CACHE) {
      var arr = keys.map(function (k) {
        var at = 0;
        try { at = JSON.parse(localStorage.getItem(k)).at || 0; } catch (e) {}
        return { k: k, at: at };
      }).sort(function (a, b) { return a.at - b.at; });
      var remove = arr.slice(0, arr.length - MAX_LYRICS_CACHE);
      remove.forEach(function (o) { try { localStorage.removeItem(o.k); } catch (e) {} });
    }
  } catch (e) {}
}

function fetchJson(url, signal) {
  return fetch(url, { method: 'GET', signal: signal, cache: 'default', headers: { 'Accept': 'application/json' } }).then(function (r) {
    if (!r.ok) {
      var err = new Error('HTTP ' + r.status);
      err.status = r.status;
      throw err;
    }
    return r.json();
  });
}

function parseLRC(text) {
  if (!text || typeof text !== 'string') return { lines: [], synced: false };
  var metaOffset = 0;
  var raw = [];
  var tagRe = /\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
  text.split(/\r?\n/).forEach(function (line) {
    line = line.trim();
    if (!line) return;
    var mo = /^\[offset:\s*([+-]?\d+)\s*\]$/i.exec(line);
    if (mo) { metaOffset = Number(mo[1]) / 1000; return; }
    var tags = [], m;
    tagRe.lastIndex = 0;
    while ((m = tagRe.exec(line))) {
      var frac = (m[3] || '0');
      if (frac.length === 1) frac = frac + '00';
      else if (frac.length === 2) frac = frac + '0';
      var ms = parseInt(frac.slice(0, 3), 10) || 0;
      tags.push(parseInt(m[1], 10) * 60 + parseInt(m[2], 10) + ms / 1000);
    }
    if (!tags.length) return;
    var txt = line.replace(tagRe, '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
    if (!txt) return;
    for (var i = 0; i < tags.length; i++) raw.push({ t: Math.max(0, tags[i] - metaOffset), text: txt });
  });
  raw.sort(function (a, b) { return a.t - b.t; });
  var out = [];
  for (var j = 0; j < raw.length; j++) {
    var r = raw[j];
    var prev = out[out.length - 1];
    if (prev && Math.abs(prev.t - r.t) < 0.03 && prev.text === r.text) continue;
    out.push(r);
  }
  return { lines: out, synced: out.length > 0 };
}

function extractLyrics(data) {
  if (!data || typeof data !== 'object') return null;
  var synced = parseLRC(data.syncedLyrics || '');
  if (synced.lines.length) return { kind: 'synced', synced: true, lines: synced.lines };
  var plain = String(data.plainLyrics || '').trim();
  if (plain) {
    var lines = plain.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean).map(function (t) { return { t: 0, text: t }; });
    if (lines.length) return { kind: 'plain', synced: false, lines: lines };
  }
  if (data.instrumental) return { kind: 'instrumental', synced: false, lines: [] };
  return null;
}

function normComparable(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
}

function scoreSearchResult(r, track, dur) {
  var score = 0;
  var ex = extractLyrics(r);
  if (!ex) return -999;
  if (ex.kind === 'synced') score += 100;
  else if (ex.kind === 'plain') score += 15;
  else score += 5;
  var rt = normComparable(r.trackName), tt = normComparable(track.title);
  if (rt === tt) score += 28;
  else if (rt.indexOf(tt) >= 0 || tt.indexOf(rt) >= 0) score += 12;
  var ra = normComparable(r.artistName), ta = normComparable(track.artist);
  if (ra === ta) score += 26;
  else if (ra.indexOf(ta) >= 0 || ta.indexOf(ra) >= 0) score += 10;
  if (dur && r.duration) {
    var diff = Math.abs(Number(r.duration) - dur);
    if (diff <= 1.5) score += 34;
    else if (diff <= 4) score += 18;
    else score -= Math.min(40, diff * 1.6);
  }
  return score;
}

function loadLyricsForCurrent(force) {
  if (!IS_TOP) return;
  var track = getTrack(true);
  var dur = readDuration() || (track ? track.duration : 0) || 0;
  if (!track) {
    if (kState.abort) { try { kState.abort.abort(); } catch (e) {} kState.abort = null; }
    kState.key = ''; kState.domKey = ''; kState.track = null; kState.status = 'idle';
    kState.lines = []; kState.synced = false; kState.activeIdx = -2; kState.visibleIdx = -1;
    updateKaraokeHeader(null);
    renderKaraokeLines();
    return;
  }
  var key = makeTrackKey(track, dur);
  if (!force && kState.key === key && kState.status !== 'idle') return;
  startLyricsFetch(track, dur, key);
}

function startLyricsFetch(track, dur, key) {
  if (kState.abort) { try { kState.abort.abort(); } catch (e) {} }
  var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  kState.abort = ctl;
  kState.key = key;
  kState.track = { title: track.title, artist: track.artist, cover: track.cover, duration: dur };
  kState.status = 'loading';
  kState.synced = false;
  kState.lines = [];
  kState.activeIdx = -2;
  kState.visibleIdx = -1;
  updateKaraokeHeader(track);
  renderKaraokeLines();

  var cached = readLyricsCache(key);
  if (cached && cached.kind !== 'error') {
    finishLyricsFetch(cached, key, ctl);
    return;
  }

  var signal = ctl ? ctl.signal : undefined;
  var durRounded = Math.round(dur || 0);
  var params = new URLSearchParams();
  params.set('track_name', track.title);
  params.set('artist_name', track.artist);
  if (durRounded > 0) params.set('duration', String(durRounded));

  var getUrl = 'https://lrclib.net/api/get?' + params.toString();
  var searchParams = new URLSearchParams();
  searchParams.set('track_name', track.title);
  searchParams.set('artist_name', track.artist);
  var searchUrl = 'https://lrclib.net/api/search?' + searchParams.toString();

  var searchStep = function (getFailedNetwork) {
    if (ctl && ctl.signal.aborted) return;
    return fetchJson(searchUrl, signal).then(function (results) {
      if (ctl && ctl.signal.aborted) return;
      if (!Array.isArray(results) || !results.length) {
        finishLyricsFetch(getFailedNetwork ? { kind: 'error' } : { kind: 'none' }, key, ctl);
        return;
      }
      var best = null, bestScore = -Infinity;
      for (var i = 0; i < results.length; i++) {
        var sc = scoreSearchResult(results[i], track, dur);
        if (sc > bestScore) { bestScore = sc; best = results[i]; }
      }
      var parsed = best ? extractLyrics(best) : null;
      finishLyricsFetch(parsed || { kind: 'none' }, key, ctl);
    }).catch(function (err) {
      if (ctl && ctl.signal.aborted) return;
      if (err && err.name === 'AbortError') return;
      finishLyricsFetch({ kind: 'error' }, key, ctl);
    });
  };

  fetchJson(getUrl, signal).then(function (data) {
    if (ctl && ctl.signal.aborted) return;
    var parsed = extractLyrics(data);
    if (parsed) finishLyricsFetch(parsed, key, ctl);
    else searchStep(false);
  }).catch(function (err) {
    if (ctl && ctl.signal.aborted) return;
    if (err && err.name === 'AbortError') return;
    // 404 = não existe entrada exata; tenta a busca. Falha de rede também tenta a busca.
    searchStep(!(err && err.status === 404));
  });
}

function finishLyricsFetch(result, key, ctl) {
  if (kState.abort !== ctl) return;
  if (kState.key !== key) return;
  kState.abort = null;
  if (!result) result = { kind: 'none' };
  saveLyricsCache(key, result);
  kState.lines = result.lines || [];
  kState.synced = result.kind === 'synced';
  kState.activeIdx = -2;
  kState.visibleIdx = -1;
  if (result.kind === 'synced' || result.kind === 'plain') kState.status = 'ready';
  else if (result.kind === 'instrumental') kState.status = 'instrumental';
  else if (result.kind === 'error') kState.status = 'error';
  else kState.status = 'none';
  renderKaraokeLines();
  if (karaokeOpen) updateKaraokeFrame(performance.now());
}

function clearKaraokeLines() {
  var host = karaokeEl ? qs('#sc-k-lines', karaokeEl) : null;
  if (host) host.innerHTML = '';
  kLineEls = [];
  kLeadEl = null;
}

function renderKaraokeLines() {
  if (!IS_TOP) return;
  ensureKaraoke();
  if (!kDom) cacheKaraokeDom();
  var host = kDom && kDom.lines;
  var body = kDom && kDom.body;
  if (!host) return;
  // Ao montar a lista a posicao inicial entra direto no lugar certo (sem
  // deslizar a lista inteira); as trocas de frase seguintes usam a rolagem
  // nativa suave, igual a do Spotify original.
  host.innerHTML = '';
  host.style.paddingBottom = '';
  host._scTail = 0;
  host._scGeoSig = '';
  if (body) {
    body.scrollTop = 0;
    body.classList.toggle('is-manual', !S.karaokeAutoScroll);
  }
  kLineEls = [];
  kLeadEl = null;
  kState.visibleIdx = -1;
  kState.snapNext = true;
  var track = kState.track;
  var title = track ? esc(track.title) : 'esta música';
  var artist = track ? esc(track.artist || '') : '';
  var stateHTML = function (icon, strong, p, btnLabel, action) {
    return '<div class="sc-k-state">' +
      (icon === 'spinner' ? '<div class="sc-k-spinner"></div>' : '<span class="sc-k-state-icon">' + K_ICONS.lyrics + '</span>') +
      '<strong>' + strong + '</strong><p>' + p + '</p>' +
      (btnLabel ? '<button class="sc-btn sc-btn-primary" type="button" data-sc-action="' + action + '">' + btnLabel + '</button>' : '') +
      '</div>';
  };
  var isPlain = kState.status === 'ready' && !kState.synced;
  if (body) body.classList.toggle('is-plain', isPlain);

  if (kState.status === 'loading') {
    host.innerHTML = stateHTML('spinner', 'Buscando letra…', 'Procurando “' + title + '”' + (artist ? ' — ' + artist : '') + '.', '', '');
    return;
  }
  if (kState.status === 'error') {
    host.innerHTML = stateHTML('lyrics', 'Não foi possível buscar a letra', 'Confira sua conexão com a internet e tente novamente.', 'Tentar novamente', 'retry');
    return;
  }
  if (kState.status === 'none') {
    host.innerHTML = stateHTML('lyrics', 'Letra não encontrada', 'Não encontrei a letra de “' + title + '”' + (artist ? ' — ' + artist : '') + '.', 'Tentar novamente', 'retry');
    return;
  }
  if (kState.status === 'instrumental') {
    host.innerHTML = stateHTML('lyrics', 'Faixa instrumental', 'Esta música não tem letra.', '', '');
    return;
  }
  if (kState.status === 'idle' || !kState.lines.length) {
    if (!track) {
      host.innerHTML = stateHTML('lyrics', 'Escolha uma música', 'Dê play em qualquer música para ver a letra aqui.', '', '');
    } else {
      host.innerHTML = stateHTML('lyrics', 'Letra sob demanda', 'Toque abaixo para buscar a letra de “' + title + '”.', 'Buscar letra', 'load');
    }
    return;
  }

  // letras prontas
  var frag = document.createDocumentFragment();
  if (kState.synced) {
    // Espaco inicial do tamanho de um verso: a linha ativa fica sempre na
    // segunda posicao, entao ate a troca da primeira para a segunda frase
    // desliza suavemente em vez de o destaque pular de lugar.
    kLeadEl = document.createElement('div');
    kLeadEl.className = 'sc-k-lead';
    kLeadEl.setAttribute('aria-hidden', 'true');
    frag.appendChild(kLeadEl);
  }
  for (var i = 0; i < kState.lines.length; i++) {
    var item = kState.lines[i];
    var el = document.createElement(kState.synced ? 'button' : 'div');
    if (kState.synced) {
      el.type = 'button';
      el.setAttribute('data-idx', String(i));
      el.title = 'Ir para ' + fmtTime(item.t);
      el.setAttribute('aria-label', 'Ir para ' + fmtTime(item.t) + ': ' + item.text);
      el.className = 'sc-k-line';
    } else {
      el.className = 'sc-k-line is-unsynced';
    }
    el.textContent = item.text;
    frag.appendChild(el);
    kLineEls.push(el);
  }
  host.appendChild(frag);
  kState.activeIdx = -2;
  kState.visibleIdx = -1;
}

function findActiveLineIdx(eff) {
  var a = kState.lines, lo = 0, hi = a.length - 1, ans = -1;
  while (lo <= hi) {
    var mid = (lo + hi) >> 1;
    if (a[mid].t <= eff + 0.001) { ans = mid; lo = mid + 1; }
    else hi = mid - 1;
  }
  return ans;
}

// Mantém a linha atual como a segunda visível (a anterior aparece acima), como no Spotify.
function updateVisibleLyrics(curIdx, skipScroll) {
  if (!kLineEls.length || !kState.synced) return;
  var snap = !!kState.snapNext;
  kState.snapNext = false;
  curIdx = Math.max(-1, Math.min(kLineEls.length - 1, Number(curIdx) | 0));
  var first = Math.max(curIdx - 1, 0);
  var changed = kState.visibleIdx !== first || kState.activeIdx !== curIdx;
  if (!changed) return;
  var activeChanged = kState.activeIdx !== curIdx;
  var prevIdx = kState.activeIdx;
  kState.visibleIdx = first;
  kState.activeIdx = curIdx;
  for (var i = 0; i < kLineEls.length; i++) {
    var el = kLineEls[i];
    if (!el) continue;
    var c = el.classList;
    c.toggle('is-hidden', i < first);
    c.toggle('is-current', i === curIdx);
    c.toggle('is-next', i > curIdx);
    c.toggle('is-past', i < curIdx && i >= first);
  }
  if (!skipScroll) realignLyrics(snap, Math.abs(curIdx - prevIdx) <= 4);
}

// Altura de um verso (linha + margem). So le o layout; nao anima nada.
function lyricLineStep() {
  if (!kLineEls.length) return 0;
  if (kLineEls.length > 1) {
    return Math.max(0, (kLineEls[1].offsetTop || 0) - (kLineEls[0].offsetTop || 0));
  }
  var l0 = kLineEls[0];
  var mb = 0;
  try { mb = parseFloat(getComputedStyle(l0).marginBottom) || 0; } catch (e) {}
  return Math.max(0, (l0.offsetHeight || 0) + mb);
}

// Espaco inicial para a linha ativa ficar na 2a posicao + folga no fim para
// que as ultimas linhas tambem alcancem esse lugar com a rolagem nativa.
// So recalcula quando fonte, largura, altura ou lista mudam de verdade.
function syncLeadHeight() {
  if (!kLeadEl || !kLineEls.length) return;
  var body = kDom && kDom.body;
  var host = kDom && kDom.lines;
  if (!body || !host) return;
  var auto = !!S.karaokeAutoScroll && kState.synced && kState.status === 'ready';
  if (!auto) {
    if (kLeadEl._scH !== 0) { kLeadEl.style.height = '0px'; kLeadEl._scH = 0; }
    if (host._scTail) { host.style.paddingBottom = ''; host._scTail = 0; }
    host._scGeoSig = '';
    return;
  }
  var sig = [kLineEls.length, host.clientWidth, body.clientHeight, S.karaokeFontSize, kState.key || ''].join('|');
  if (host._scGeoSig === sig) return;
  host._scGeoSig = sig;
  var h = Math.max(0, Math.round(lyricLineStep()));
  if (kLeadEl._scH !== h) {
    kLeadEl.style.height = h + 'px';
    kLeadEl._scH = h;
  }
  host.style.paddingBottom = '0px';
  var baseScrollH = host.scrollHeight || 0;
  var maxTarget = kLineEls.length > 1 ? (kLineEls[kLineEls.length - 2].offsetTop || 0) : 0;
  var tail = Math.max(0, Math.ceil(maxTarget + (body.clientHeight || 0) - baseScrollH));
  host.style.paddingBottom = tail > 0 ? tail + 'px' : '';
  host._scTail = tail;
}

function realignLyrics(snap, animate) {
  if (!karaokeEl || !kLineEls.length || !kState.synced) return;
  var cur = Math.max(kState.activeIdx, 0);
  var body = kDom && kDom.body;
  if (!body) return;
  if (!S.karaokeAutoScroll) return;
  syncLeadHeight();
  // cur = 0 ou -1: o topo e o espaco inicial; a linha ativa fica na 2a posicao.
  var firstEl = cur > 0 ? kLineEls[cur - 1] : (kLeadEl || kLineEls[0]);
  if (!firstEl) return;
  var y = Math.max(0, firstEl.offsetTop || 0);
  if (!animate || snap || S.reduceMotion) {
    body.scrollTop = y;
    return;
  }
  // Rolagem nativa suave do Chromium: mesmo motor e easing do
  // scrollIntoView({behavior:"smooth"}) usado nas letras do Spotify original.
  try {
    body.scrollTo({ top: y, behavior: 'smooth' });
  } catch (e) {
    body.scrollTop = y;
  }
}

function updatePlayButton(playing) {
  var btn = kDom && kDom.play;
  if (!btn || btn._scPlaying === playing) return;
  btn._scPlaying = playing;
  btn.innerHTML = playing ? K_ICONS.pause : K_ICONS.play;
  btn.setAttribute('aria-label', playing ? 'Pausar' : 'Tocar');
}

function updateKaraokeFrame(now) {
  if (!karaokeEl || !IS_TOP) return;
  if (!kDom) cacheKaraokeDom();
  now = now || performance.now();

  // Estado nativo (faixa, duração, tocando) renovado só ~3x/s, não a cada quadro.
  if (!kState.lastFrameCheck || now - kState.lastFrameCheck > 350) {
    kState.lastFrameCheck = now;
    var tr = getTrack(true);
    var du = readDuration() || kState.duration || (tr ? tr.duration : 0) || 0;
    var key = tr ? makeTrackKey(tr, du) : '';
    kState.duration = du;
    kState.playing = isPlaying();
    if (key !== kState.domKey) {
      kState.domKey = key;
      updateKaraokeHeader(tr);
      if (karaokeOpen) {
        if (!tr) loadLyricsForCurrent(false);
        else if (S.karaokeAutoFetch) loadLyricsForCurrent(false);
        else if (kState.key !== key) {
          if (kState.abort) { try { kState.abort.abort(); } catch (e) {} kState.abort = null; }
          kState.key = key; kState.track = { title: tr.title, artist: tr.artist, cover: tr.cover, duration: du };
          kState.status = 'idle'; kState.lines = []; kState.synced = false; kState.activeIdx = -2; kState.visibleIdx = -1;
          renderKaraokeLines();
        }
      }
    }
  }

  samplePlayback(false);
  var cur = getCurrentTime();
  var dur = kState.duration || 0;
  kState.current = cur;
  kState.playing = timeState.playing;

  // Textos e botão de tocar ~4x/s.
  if (!kState.lastDomUpdate || now - kState.lastDomUpdate > 240) {
    kState.lastDomUpdate = now;
    var curTxt = fmtTime(cur), durTxt = fmtTime(dur);
    if (kDom && kDom.cur && curTxt !== kState.lastCurText) { kDom.cur.textContent = curTxt; kState.lastCurText = curTxt; }
    if (kDom && kDom.dur && durTxt !== kState.lastDurText) { kDom.dur.textContent = durTxt; kState.lastDurText = durTxt; }
    updatePlayButton(kState.playing);
  }

  // Barrinha de progresso: só toca no DOM quando o valor muda de verdade.
  if (kDom && kDom.fill && dur > 0) {
    var pct = clamp(cur / dur, 0, 1);
    if (Math.abs(pct - kState.lastPct) > 0.0003) {
      kState.lastPct = pct;
      kDom.fill.style.transform = 'scaleX(' + pct.toFixed(4) + ')';
    }
    var pctInt = Math.round(pct * 100);
    if (pctInt !== kState.lastPctInt) {
      kState.lastPctInt = pctInt;
      if (kDom.prog) kDom.prog.setAttribute('aria-valuenow', String(pctInt));
    }
  }

  // Linha atual: a classe muda no instante do timestamp e o CSS anima a troca
  // (rolagem suave para a frase de baixo + destaque da nova linha).
  if (kState.status === 'ready' && kState.synced && kState.lines.length) {
    var eff = cur - (Number(S.karaokeOffset) || 0);
    var idx = findActiveLineIdx(eff);
    updateVisibleLyrics(idx);
  }
}

// Redimensionou a janela: larguras de verso mudam, entao reancora o espaco
// inicial e a rolagem sem animar (a posicao entra direto no lugar certo).
function karaokeOnResize() {
  if (!karaokeOpen || !kState.synced || !kState.lines.length) return;
  kState.visibleIdx = -1;
  kState.activeIdx = -2;
  kState.snapNext = true;
  try { updateKaraokeFrame(performance.now()); } catch (e) {}
}

// Loop da letra: requestAnimationFrame enquanto toca e a janela esta ativa
// (troca de linha no mesmo quadro do audio, sem preenchimento). Pausado,
// oculto ou sem foco, cai para um timer leve para nao gastar CPU/GPU.
function karaokeTickBody() {
  kState.timer = 0;
  kState.raf = 0;
  if (!karaokeOpen) return;
  if (document.hidden || !document.hasFocus()) {
    kState.timer = setTimeout(karaokeTickBody, 650);
    return;
  }
  try { updateKaraokeFrame(performance.now()); } catch (e) {}
  if (!karaokeOpen) return;
  if (kState.playing) kState.raf = requestAnimationFrame(karaokeRafFrame);
  else kState.timer = setTimeout(karaokeTickBody, 240);
}

function karaokeRafFrame() {
  kState.raf = 0;
  karaokeTickBody();
}

function startKaraokeLoop() {
  if (kState.raf) { cancelAnimationFrame(kState.raf); kState.raf = 0; }
  if (kState.timer) { clearTimeout(kState.timer); kState.timer = 0; }
  if (!karaokeOpen) return;
  karaokeTickBody();
}

function kickKaraokeLoop() {
  if (karaokeOpen) startKaraokeLoop();
}

function openKaraoke() {
  if (!IS_TOP) return;
  ensureKaraoke();
  if (karaokeOpen) return;
  karaokeOpen = true;
  karaokeEl._prevFocus = document.activeElement;
  karaokeEl.classList.add('is-open');
  karaokeEl.setAttribute('aria-hidden', 'false');
  document.documentElement.classList.add('sc-karaoke-open');
  syncWallpaperPlayback();
  updateKaraokeControls();
  kState.activeIdx = -2;
  kState.visibleIdx = -1;
  kState.snapNext = true;
  var tr = getTrack(true);
  var du = readDuration() || (tr ? tr.duration : 0) || 0;
  kState.domKey = tr ? makeTrackKey(tr, du) : '';
  updateKaraokeHeader(tr);
  if (!tr) {
    loadLyricsForCurrent(false);
  } else if (S.karaokeAutoFetch) {
    loadLyricsForCurrent(false);
  } else if (kState.key !== kState.domKey) {
    kState.key = kState.domKey;
    kState.track = { title: tr.title, artist: tr.artist, cover: tr.cover, duration: du };
    kState.status = 'idle'; kState.lines = []; kState.synced = false; kState.activeIdx = -2; kState.visibleIdx = -1;
    renderKaraokeLines();
  } else {
    updateKaraokeFrame(performance.now());
  }
  kState.lastFrameCheck = 0;
  kState.lastDomUpdate = 0;
  kState.lastPct = -1;
  kState.lastPctInt = -1;
  kState.lastCurText = '';
  kState.lastDurText = '';
  startKaraokeLoop();
  setTimeout(function () {
    if (karaokeOpen && karaokeEl) { try { karaokeEl.focus({ preventScroll: true }); } catch (e) { karaokeEl.focus(); } }
  }, 60);
}

function closeKaraoke() {
  if (!karaokeEl || !karaokeOpen) return;
  karaokeOpen = false;
  karaokeEl.classList.remove('is-open');
  karaokeEl.setAttribute('aria-hidden', 'true');
  document.documentElement.classList.remove('sc-karaoke-open');
  if (kState.raf) { cancelAnimationFrame(kState.raf); kState.raf = 0; }
  if (kState.timer) { clearTimeout(kState.timer); kState.timer = 0; }
  syncWallpaperPlayback();
  try {
    if (karaokeEl._prevFocus && karaokeEl._prevFocus.focus) karaokeEl._prevFocus.focus({ preventScroll: true });
  } catch (e) {}
}

function toggleKaraoke() { if (karaokeOpen) closeKaraoke(); else openKaraoke(); }

function maybeLoadLyrics(force) {
  if (!karaokeOpen) return;
  if (force) loadLyricsForCurrent(true);
  else if (S.karaokeAutoFetch) loadLyricsForCurrent(false);
}

/* ===== 04-init.js ===== */
/* ==========================================================================
   Spotify Clean — parte 4: inicialização, botões próprios e observadores
   ========================================================================== */

var brandChipEl = null, karaokeTriggerEl = null;
var obsScheduled = false;

function ensureBrandChip() {
  if (!IS_TOP) return;
  // A marca aparece na aba Personalizar, no título da janela e no ícone.
  // A barra superior fica exatamente como a original (evita deslocar a busca em qualquer resolução).
  var old = document.querySelectorAll('.sc-brand-chip');
  for (var i = 0; i < old.length; i++) {
    try { old[i].parentNode.removeChild(old[i]); } catch (e) {}
  }
  brandChipEl = null;
}

function ensureKaraokeTrigger() {
  if (!IS_TOP) return;
  var npv = qs('[data-testid="control-button-npv"]');
  if (!npv) return;
  var parent = npv.parentElement;
  if (!parent) return;
  var all = parent.querySelectorAll('.sc-lyrics-trigger, .sc-karaoke-trigger');
  if (all.length) {
    karaokeTriggerEl = all[0];
    // remove duplicatas que possam ter sobrado de versões antigas
    for (var i = 1; i < all.length; i++) {
      try { all[i].parentNode.removeChild(all[i]); } catch (e) {}
    }
    karaokeTriggerEl.classList.add('sc-lyrics-trigger');
    return;
  }
  karaokeTriggerEl = document.createElement('button');
  karaokeTriggerEl.type = 'button';
  // mesmas classes do botão "Now Playing View" para herdar tamanho, foco e alinhamento originais
  karaokeTriggerEl.className = 'Button-sc-1dqy6lx-0 feKImU KAZD28usA1vPz5GVpm63 sc-lyrics-trigger';
  karaokeTriggerEl.setAttribute('data-testid', 'lyrics-button');
  karaokeTriggerEl.setAttribute('aria-label', 'Letras');
  karaokeTriggerEl.title = 'Letras (Ctrl+Shift+K)';
  karaokeTriggerEl.innerHTML = K_ICONS.lyrics;
  karaokeTriggerEl.addEventListener('click', function (ev) {
    ev.preventDefault();
    ev.stopPropagation();
    toggleKaraoke();
  });
  // posição original do botão de letras: entre "Now Playing View" e "Queue"
  if (npv.parentElement === parent) npv.insertAdjacentElement('afterend', karaokeTriggerEl);
  else parent.appendChild(karaokeTriggerEl);
}

function ensureShellIntegrity() {
  if (!IS_TOP || !document.body) return;
  if (!qs('#sc-bg-root')) {
    bgRoot = null; bgAlbumImg = null; bgWallLayer = null; bgScrim = null;
    ensureShell();
    if (albumSrc && bgAlbumImg) bgAlbumImg.src = albumSrc;
    renderWallpaperLayer();
  }
  if (!qs('#sc-toast-wrap')) { toastWrap = null; ensureShell(); }
  if (bgAlbumImg) syncAlbumLayer();
}

function ensureChrome() {
  if (!IS_TOP) return;
  ensureShellIntegrity();
  ensureBrandChip();
  ensureKaraokeTrigger();
  ensurePlaybackObserver();
  ensureSettingsEnhancements();
}

var playbackClickBound = false;
function initPlaybackSync() {
  if (playbackClickBound) return;
  playbackClickBound = true;
  // Reancora o relógio da letra logo após play/pause, troca de faixa ou seek na barra nativa.
  document.addEventListener('click', function (ev) {
    if (!ev.target || !ev.target.closest) return;
    if (!ev.target.closest('[data-testid="control-button-playpause"], [data-testid="control-button-skip-back"], [data-testid="control-button-skip-forward"], [data-testid="progress-bar"], [data-testid="lyrics-button"]')) return;
    [70, 280, 720].forEach(function (ms) {
      setTimeout(function () {
        try { samplePlayback(true); if (karaokeOpen) { kState.lastFrameCheck = 0; kickKaraokeLoop(); } } catch (e) {}
      }, ms);
    });
  }, true);
}

function runEnsureChrome() {
  obsScheduled = false;
  try { ensureChrome(); checkTrackSignature(); } catch (e) {}
}

function onDomMutated() {
  if (obsScheduled) return;
  // Fora de foco (jogo em primeiro plano) ou na bandeja: nao roda nada.
  if (document.hidden || !document.hasFocus()) return;
  obsScheduled = true;
  // trabalho de baixa prioridade: nunca disputa com a reprodução ou com a interface
  if (window.requestIdleCallback) {
    window.requestIdleCallback(runEnsureChrome, { timeout: 400 });
  } else {
    setTimeout(runEnsureChrome, 150);
  }
}

function initObservers() {
  try {
    var mo = new MutationObserver(onDomMutated);
    mo.observe(document.body, { childList: true, subtree: true });
  } catch (e) {}
  setInterval(function () {
    if (document.hidden || !document.hasFocus()) return;
    try {
      checkTrackSignature();
      if (document.title !== 'Spotify Clean') document.title = 'Spotify Clean';
    } catch (e) {}
  }, 1000);
  // Rede de seguranca: o MutationObserver ja cobre mudancas do React; este
  // intervalo so reforca o que escapes e fica mais espacado para nao pesar.
  setInterval(function () {
    if (document.hidden || !document.hasFocus()) return;
    try { ensureChrome(); } catch (e) {}
  }, 3500);
}

function onGlobalKeyDown(ev) {
  if (!IS_TOP) return;
  if (ev.key === 'Escape' && karaokeOpen) {
    ev.preventDefault();
    ev.stopPropagation();
    closeKaraoke();
    return;
  }
  if ((ev.ctrlKey || ev.metaKey) && ev.shiftKey && (ev.key === 'K' || ev.key === 'k' || ev.code === 'KeyK')) {
    ev.preventDefault();
    ev.stopPropagation();
    toggleKaraoke();
  }
}

function initVisibilityHandling() {
  var sync = function () {
    syncWallpaperPlayback();
    if (document.hidden) {
      try { if (window.gc) setTimeout(function () { try { window.gc(); } catch (e) {} }, 1200); } catch (e) {}
    } else if (document.hasFocus()) {
      // Ao voltar o foco, atualiza faixa/letra uma vez e retoma o ritmo normal.
      setTimeout(function () { try { runEnsureChrome(); } catch (e) {} }, 50);
      if (karaokeOpen) { kState.lastFrameCheck = 0; kickKaraokeLoop(); }
    }
  };
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('focus', sync);
  window.addEventListener('blur', sync);
  document.addEventListener('pointerdown', function () { syncWallpaperPlayback(); }, true);
  document.addEventListener('keydown', function () { syncWallpaperPlayback(); }, true);
  // GC oportunista apenas com a janela oculta, para não causar pausas perceptíveis
  setInterval(function () {
    if (document.hidden && typeof window.gc === 'function') {
      try { window.gc(); } catch (e) {}
    }
  }, 90000);
}

function initSpotifyClean() {
  if (!IS_TOP || window.__SPOTIFY_CLEAN_READY__) return;
  window.__SPOTIFY_CLEAN_READY__ = true;
  ensureShell();
  applyTheme();
  updateBgClasses();
  restoreWallpaperFromDB();
  checkTrackSignature();
  ensureChrome();
  initObservers();
  document.addEventListener('keydown', onGlobalKeyDown, true);
  window.addEventListener('resize', onWindowResize);
  initVisibilityHandling();
  initPlaybackSync();
  discoverApi();
  // pequenos reforços após o React montar a interface
  setTimeout(ensureChrome, 500);
  setTimeout(ensureChrome, 1500);
  setTimeout(ensureChrome, 3500);
  initSessionHeartbeat();
  document.documentElement.classList.add('sc-ready');
  try { document.title = 'Spotify Clean'; } catch (e) {}
}

// Diagnóstico leve (usado só para conferir sincronia; não interfere em nada)
window.__scDebug = {
  time: function () {
    return { now: performance.now(), cur: getCurrentTime(), base: timeState.base, at: timeState.at, playing: timeState.playing, dom: readPositionPrecise(), lock: timeState.lockPollUntil };
  },
  lyrics: function () {
    var ln = kState.lines[kState.activeIdx];
    return { idx: kState.activeIdx, visible: kState.visibleIdx, synced: kState.synced, count: kState.lines.length, status: kState.status, key: kState.key, cur: kState.current, offset: Number(S.karaokeOffset) || 0, lineT: ln ? ln.t : null, open: karaokeOpen };
  }
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initSpotifyClean);
} else {
  initSpotifyClean();
}


/* ===== heartbeat de sessao (gate Discord) ===== */
var hbAckVal = null;
var hbAckAt = 0;
var hbLastTry = 0;
var hbFails = 0;
var hbBusy = false;
var hbStarted = false;

function detectSpotifyLoggedIn() {
  try {
    if (document.querySelector('[data-testid="login-button"]')) return false;
    if (document.querySelector('[data-testid="user-widget-avatar"], [data-testid="user-widget-link"]')) return true;
  } catch (e) {}
  return null;
}

function sendGateSession(loggedIn) {
  if (hbBusy) return;
  hbBusy = true;
  hbLastTry = Date.now();
  var go = apiBase ? Promise.resolve(apiBase) : discoverApi();
  go.then(function (base) {
    if (!base) throw new Error('launcher offline');
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) { try { ctl.abort(); } catch (e) {} } }, 2200);
    var opts = {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ loggedIn: !!loggedIn }),
      cache: 'no-store'
    };
    if (ctl) opts.signal = ctl.signal;
    return fetch(base + '/gate/session', opts).then(function (r) {
      clearTimeout(timer);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r;
    }, function (e) {
      clearTimeout(timer);
      throw e;
    });
  }).then(function () {
    hbBusy = false;
    hbFails = 0;
    hbAckVal = !!loggedIn;
    hbAckAt = Date.now();
  }, function () {
    hbBusy = false;
    hbFails = Math.min(hbFails + 1, 8);
    apiBase = null;
  });
}

function heartbeatTick(force) {
  if (!IS_TOP || hbBusy) return;
  var li = detectSpotifyLoggedIn();
  if (li === null) return;
  var now = Date.now();
  var need = (hbAckVal !== li);
  var interval = hbFails > 0 ? Math.min(20000, 3000 * hbFails) : 10000;
  if (!force) {
    if (!need && now - hbAckAt < interval) return;
    if (need && now - hbLastTry < 1500) return;
    if (!need && now - hbLastTry < interval) return;
  }
  sendGateSession(li);
}

function initSessionHeartbeat() {
  if (hbStarted) return;
  hbStarted = true;
  setTimeout(function () { heartbeatTick(false); }, 700);
  setInterval(function () { heartbeatTick(false); }, 2500);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) setTimeout(function () { heartbeatTick(true); }, 250);
  });
  window.addEventListener('focus', function () {
    setTimeout(function () { heartbeatTick(true); }, 500);
  });
}

})();
