/** Enhanced botanical definition: Bamboo (बाँस) */
(function (root) {
  function r1(n) {
    return Math.round(n * 10) / 10;
  }

  function createBambooDefinition() {
    var DEFS =
      '<defs>' +
      '<linearGradient id="culm"><stop stop-color="#27401d"/><stop offset=".26" stop-color="#50762d"/><stop offset=".45" stop-color="#95ac60"/><stop offset=".68" stop-color="#50762d"/><stop offset="1" stop-color="#27401d"/></linearGradient>' +
      '<linearGradient id="dryCulm"><stop stop-color="#6b5b3e"/><stop offset=".4" stop-color="#bead7f"/><stop offset="1" stop-color="#6b5b3e"/></linearGradient>' +
      '<linearGradient id="shoot"><stop stop-color="#544622"/><stop offset=".5" stop-color="#95ac60"/><stop offset="1" stop-color="#27401d"/></linearGradient>' +
      '<linearGradient id="leaf0" x2=".3" y2="1"><stop stop-color="#1f5129"/><stop offset="1" stop-color="#133c20"/></linearGradient>' +
      '<linearGradient id="leaf1" x2=".3" y2="1"><stop stop-color="#477432"/><stop offset="1" stop-color="#133c20"/></linearGradient>' +
      '<linearGradient id="leaf2" x2=".3" y2="1"><stop stop-color="#6e903c"/><stop offset="1" stop-color="#133c20"/></linearGradient>' +
      '<linearGradient id="leaf3" x2=".3" y2="1"><stop stop-color="#bead7f"/><stop offset="1" stop-color="#6b5b3e"/></linearGradient>' +
      '<radialGradient id="ground"><stop stop-color="#3b3c2d" stop-opacity=".18"/><stop offset="1" stop-color="#3b3c2d" stop-opacity="0"/></radialGradient>' +
      '<g id="bl0"><path d="M0 0C10.8-6.8 28.8-5.6 40 0C26 2.6 9.2 4.8 0 0Z" fill="url(#leaf0)"/><path d="M0 0Q22-1 37.6 0" fill="none" stroke="#9fb886" stroke-width=".55" opacity=".5"/></g>' +
      '<g id="bl1"><path d="M0 0C10.8-6.8 28.8-5.6 40 0C26 2.6 9.2 4.8 0 0Z" fill="url(#leaf1)"/><path d="M0 0Q22-1 37.6 0" fill="none" stroke="#9fb886" stroke-width=".55" opacity=".5"/></g>' +
      '<g id="bl2"><path d="M0 0C10.8-6.8 28.8-5.6 40 0C26 2.6 9.2 4.8 0 0Z" fill="url(#leaf2)"/><path d="M0 0Q22-1 37.6 0" fill="none" stroke="#9fb886" stroke-width=".55" opacity=".5"/></g>' +
      '<g id="bl3"><path d="M0 0C10.8-6.8 28.8-5.6 40 0C26 2.6 9.2 4.8 0 0Z" fill="url(#leaf3)"/><path d="M0 0Q22-1 37.6 0" fill="none" stroke="#9fb886" stroke-width=".55" opacity=".5"/></g>' +
      '</defs>' +
      '<ellipse cx="404" cy="702" rx="143" ry="20" fill="url(#ground)"/>';

    function leafUse(x, y, ang, scale, id, op) {
      var tf = 'translate(' + r1(x) + ' ' + r1(y) + ') rotate(' + r1(ang) + ')';
      if (scale !== 1) tf += ' scale(' + r1(scale) + ')';
      return '<use href="#bl' + id + '" transform="' + tf + '"' + (op ? ' opacity="' + op + '"' : '') + '/>';
    }

    function shootMarkup(x, y, s) {
      var out = '<g transform="translate(' + x + ' ' + y + ')' + (s !== 1 ? ' scale(' + s + ')' : '') + '">';
      out += '<path d="M-15 0Q-19-45 0-91Q20-45 15 0Z" fill="url(#shoot)"/>';
      for (var i = 0; i < 5; i++) {
        var b = -5 - i * 15;
        var lx = r1(-16 + i * 2.4);
        var rx = r1(16 - i * 2.4);
        out += '<path d="M' + lx + ' ' + b + 'Q-3 ' + (b - 5) + ' ' + r1(rx - 2) + ' ' + (b - 17) + 'L' + rx + ' ' + (b + 1) + 'Q0 ' + (b + 5) + ' ' + lx + ' ' + b + 'Z" fill="#544622" opacity="' + r1(0.75 - i * 0.06) + '"/>';
        out += '<path d="M' + lx + ' ' + b + 'Q0 ' + (b + 4) + ' ' + rx + ' ' + (b + 1) + '" stroke="#c5c590" stroke-width=".7" fill="none"/>';
      }
      return out + '</g>';
    }

    function culmMarkup(x, y, rot, w, h, dry) {
      var wMid = r1(w * 1.1);
      var wTop = r1(w * 0.72);
      var out = '<g transform="translate(' + x + ' ' + y + ') rotate(' + rot + ')">';
      out += '<path d="M-' + w + ' 0Q-' + wMid + ' ' + r1(-0.45 * h) + ' -' + wTop + ' -' + h + 'Q0 -' + (h + 4) + ' ' + wTop + ' -' + h + 'Q' + wMid + ' ' + r1(-0.45 * h) + ' ' + w + ' 0Z" fill="url(#' + (dry ? 'dryCulm' : 'culm') + ')"/>';
      out += '<path d="M' + r1(-0.4 * w) + ' -8L' + r1(-0.3 * w) + ' -' + (h - 5) + '" stroke="#ced7a3" stroke-width=".8" opacity=".45"/>';
      for (var ny = 43; ny < h - 18; ny += 65) {
        var rw = r1(w * (1.12 - (ny / h) * 0.34));
        out += '<path d="M-' + rw + ' -' + ny + 'Q0 -' + (ny - 3) + ' ' + rw + ' -' + ny + '" stroke="#273618" stroke-width="4" fill="none"/>';
        out += '<path d="M-' + r1(rw * 1.03) + ' -' + (ny + 2) + 'Q0 -' + (ny - 0.5) + ' ' + r1(rw * 1.03) + ' -' + (ny + 2) + '" stroke="#c5c590" stroke-width="2.1" fill="none"/>';
        out += '<path d="M-' + r1(rw * 0.88) + ' -' + (ny - 3) + 'Q0 -' + (ny - 5) + ' ' + r1(rw * 0.88) + ' -' + (ny - 3) + '" stroke="#ced7a3" stroke-width=".6" fill="none" opacity=".6"/>';
      }
      return out + '</g>';
    }

    function sprayMarkup(x0, y0, cx, cy, x1, y1, dry, seed) {
      var stroke = dry ? '#6b5b3e' : '#394f29';
      var out = '<g class="bamboo-spray"><path d="M' + x0 + ' ' + y0 + 'Q' + cx + ' ' + cy + ' ' + x1 + ' ' + y1 + '" fill="none" stroke="' + stroke + '" stroke-width="1.5"/>';
      var steps = 8;
      for (var i = 1; i <= steps; i++) {
        var t = i / (steps + 1);
        var u = 1 - t;
        var px = u * u * x0 + 2 * u * t * cx + t * t * x1;
        var py = u * u * y0 + 2 * u * t * cy + t * t * y1;
        var dx = 2 * u * (cx - x0) + 2 * t * (x1 - cx);
        var dy = 2 * u * (cy - y0) + 2 * t * (y1 - cy);
        var ang = Math.atan2(dy, dx) * 180 / Math.PI;
        var h = Math.sin(i * 1.9 + seed * 3.1);
        var baseLen = (0.62 + 0.42 * Math.sin(t * Math.PI) + 0.14 * Math.abs(h)) * (dry ? 0.8 : 0.95);
        var jitter = h * 18;
        if (dry) {
          out += leafUse(px, py, ang - 42 + jitter, baseLen * 0.82, 3, '0.85');
          out += leafUse(px, py, ang - 18 + jitter, baseLen, 3);
          if (i % 2 === 1) {
            out += leafUse(px, py, ang + 48 + jitter * 0.7, baseLen * 0.82, 3, '0.85');
            out += leafUse(px, py, ang + 24 + jitter * 0.7, baseLen, 3);
          }
        } else {
          var a1 = ang - 46 + jitter;
          var a2 = ang + 46 + jitter * 0.8;
          out += leafUse(px, py, a1 - 24, baseLen * 0.86, 0, '0.9');
          out += leafUse(px, py, a1 + 21, baseLen * 0.8, 1);
          out += leafUse(px, py, a1, baseLen, (i + seed) % 2 ? 2 : 0);
          out += leafUse(px, py, a1 + 9, baseLen * 0.62, 2);
          out += leafUse(px, py, a2 - 24, baseLen * 0.86, 0, '0.9');
          out += leafUse(px, py, a2 + 21, baseLen * 0.8, 1);
          out += leafUse(px, py, a2, baseLen, (i + seed) % 2 ? 0 : 1);
          out += leafUse(px, py, a2 - 9, baseLen * 0.62, 2);
        }
      }
      return out + '</g>';
    }

    function wrap(body) {
      return '<g transform="scale(.125)">' + DEFS + body + '</g>';
    }

    var sproutBody =
      shootMarkup(396, 692, 1.7) +
      leafUse(397, 550, -89, 0.99, 0, '0.9') +
      leafUse(397, 550, -44, 0.92, 1) +
      leafUse(397, 550, -65, 1.15, 1) +
      leafUse(397, 550, -56, 0.71, 2) +
      leafUse(397, 555, 184, 0.69, 0, '0.9') +
      leafUse(397, 555, 229, 0.64, 1) +
      leafUse(397, 555, 208, 0.8, 0) +
      leafUse(397, 555, 199, 0.5, 2);

    var growingBody =
      culmMarkup(379, 692, 3, 5.5, 412, false) +
      culmMarkup(428, 692, -2, 7, 472, false) +
      shootMarkup(335, 695, 0.65) +
      sprayMarkup(365, 339, 299, 303, 245, 361.8, false, 1) +
      sprayMarkup(443, 278, 518.9, 236.6, 581, 304.2, false, 2) +
      sprayMarkup(439, 245, 384.5, 215.3, 340, 263.8, false, 3) +
      sprayMarkup(369, 406, 421.2, 377.5, 464, 424.1, false, 4);

    var matureCulms = [
      [354, 692, 9, 5, 432],
      [452, 692, -8, 5, 456],
      [372, 692, 4, 7, 538],
      [416, 692, -1, 8.5, 582],
      [439, 692, -12, 4, 359]
    ];

    var matureSprays = [
      [322, 325, 239, 279.7, 171, 353.7],
      [328, 303, 383, 273, 428, 322],
      [337, 212, 275.4, 178.4, 225, 233.3],
      [342, 170, 395.9, 140.6, 440, 188.6],
      [423, 167, 520.9, 113.6, 601, 200.8],
      [421, 135, 347.9, 95.1, 288, 160.3],
      [428, 292, 511.1, 246.7, 579, 320.7],
      [423, 277, 346, 235, 283, 303.6],
      [489, 356, 551.2, 322.1, 602, 377.5],
      [475, 275, 542.7, 238.1, 598, 298.4],
      [354, 432, 279.2, 391.2, 218, 457.8],
      [422, 414, 480.9, 381.9, 529, 434.3],
      [315, 377, 266.6, 350.6, 227, 393.7]
    ];

    var matureBody = matureCulms.map(function (c) {
      return culmMarkup(c[0], c[1], c[2], c[3], c[4], false);
    }).join('') + shootMarkup(335, 695, 0.9) + matureSprays.map(function (s, idx) {
      return sprayMarkup(s[0], s[1], s[2], s[3], s[4], s[5], false, idx + 1);
    }).join('');

    var witheredSprays = [0, 2, 4, 6, 8, 10, 12];
    var witheredBody = matureCulms.map(function (c) {
      return culmMarkup(c[0], c[1], c[2], c[3], c[4], true);
    }).join('') + shootMarkup(335, 695, 0.9) + witheredSprays.map(function (si, idx) {
      var s = matureSprays[si];
      return sprayMarkup(s[0], s[1], s[2], s[3], s[4], s[5], true, idx + 1);
    }).join('');

    return {
      id: 20,
      slug: 'bamboo',
      english: 'Bamboo',
      nepali: 'बाँस',
      scientific: 'Bambusa spp.',
      category: 'Grass',
      icon: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 2v20M12 2v20M16 2v20M8 8h8M8 16h8"/></svg>',
      desc: 'Fast-growing giant mountain grass with segmented nodal culms, cream rings, and graceful fluttering sprays of leaves.',
      stages: {
        sprout: wrap(sproutBody),
        growing: wrap(growingBody),
        mature: wrap(matureBody),
        withered: wrap(witheredBody)
      }
    };
  }

  root.NEPAL_PLANTS_REGISTRY = root.NEPAL_PLANTS_REGISTRY || {};
  root.NEPAL_PLANTS_REGISTRY.bamboo = createBambooDefinition();
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));