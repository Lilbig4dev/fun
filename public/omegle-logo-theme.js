(function () {
  'use strict';
  var logos = {
    '#30ff00': '/images/kiwi-logo.png',
    '#ff0000': '/images/themes/kiwi-red.png',
    '#ff5500': '/images/themes/kiwi-orange.png',
    '#ffea00': '/images/themes/kiwi-yellow.png',
    '#00fffb': '/images/themes/kiwi-cyan.png',
    '#001aff': '/images/themes/kiwi-blue.png',
    '#6f00ff': '/images/themes/kiwi-purple.png',
    '#ff00f2': '/images/themes/kiwi-pink.png',
    '#ffffff': '/images/themes/kiwi-white-upload.png'
  };
  var tagLogos = {
    '#30ff00': 'green', '#ff0000': 'red', '#ff5500': 'orange', '#ffea00': 'yellow',
    '#00fffb': 'cyan', '#001aff': 'blue', '#6f00ff': 'purple', '#ff00f2': 'pink', '#ffffff': 'white'
  };
  function apply(color) {
    color = String(color || '').toLowerCase();
    if (!Object.prototype.hasOwnProperty.call(logos, color)) return;
    // Owner tag uses the viewer's theme color and matching Kiwi logo.
    document.documentElement.style.setProperty('--kiwi-tag', color);
    // The tag always uses the plain (non-holiday) Kiwi artwork.
    var tagLogo = '/images/omegle-owner/tag/' + tagLogos[color] + '.png?v=3';
    document.querySelectorAll('img.kiwi-tag-logo').forEach(function (img) { img.src = tagLogo; });
    var image = document.querySelector('#kiwi-corner img');
    if (!image) return;
    image.src = logos[color];
    image.style.scale = '1.28';
    image.style.translate = '8% -13%';
    image.style.filter = 'drop-shadow(0 0 4px ' + color + '80)';
  }
  function localTheme() {
    try { apply(localStorage.getItem('kiwi-homepage-theme') || '#30ff00'); } catch (_) {}
  }
  localTheme();
  window.addEventListener('storage', function (event) {
    if (event.key === 'kiwi-homepage-theme' || event.key === null) localTheme();
  });
  window.addEventListener('message', function (event) {
    if (event.source === window.parent && event.data && event.data.type === 'kiwi-omegle-theme') {
      apply(event.data.color);
    }
  });
  if (window.parent !== window) {
    window.parent.postMessage({ type: 'kiwi-omegle-theme-request' }, '*');
  }
}());
