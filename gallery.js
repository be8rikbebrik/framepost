(function () {
  'use strict';

  const defaultTitle = 'Untitled story';
  const markupCharacters = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const embeddedImage = /^data:image\/(?:png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;

  function escapeHtml(text) {
    return text.replace(/[&<>"']/g, (character) => markupCharacters[character]);
  }

  function galleryFilename(title) {
    const basename = title.trim().toLowerCase()
      .replace(/[^\p{L}\p{N}\p{M}]+/gu, '-')
      .replace(/^-|-$/g, '');
    const shortened = Array.from(basename).slice(0, 60).join('').replace(/-$/, '');
    return shortened ? shortened + '-gallery.html' : 'framepost-gallery.html';
  }

  function renderGallery({ title, description, frames }) {
    const name = escapeHtml(title.trim() || defaultTitle);
    const intro = description.trim();
    const figures = frames.map(({ image, caption, width, height }, index) => {
      if (!embeddedImage.test(image) || !Number.isSafeInteger(width) || !Number.isSafeInteger(height)
          || width <= 0 || height <= 0) {
        throw new TypeError('Expected an embedded image with positive integer dimensions.');
      }
      const text = escapeHtml(caption.trim());
      const alt = text ? '' : 'Screenshot ' + (index + 1);
      return `<figure>
      <img src="${image}" alt="${alt}" width="${width}" height="${height}" loading="lazy">
      ${text ? '<figcaption>' + text + '</figcaption>' : ''}
    </figure>`;
    }).join('\n    ');

    return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
  <title>${name}</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; background: #11121a; color: #f5f4fb; font: 16px/1.6 system-ui, sans-serif; }
    main { width: min(100% - 2rem, 62rem); margin: clamp(2rem, 6vw, 5rem) auto; }
    header { margin-bottom: clamp(1.7rem, 4vw, 3rem); overflow-wrap: anywhere; }
    h1 { margin: 0; font-size: clamp(2rem, 7vw, 4.5rem); line-height: 1.05; letter-spacing: -.055em; }
    header p { color: #c4c0d8; margin: .85rem 0 0; max-width: 62ch; white-space: pre-wrap; }
    figure { margin: 0 0 1.5rem; border: 1px solid #323549; border-radius: .85rem; overflow: hidden; background: #191b27; }
    img { display: block; width: auto; height: auto; max-width: 100%; margin-inline: auto; }
    figcaption { padding: .8rem 1rem; border-top: 1px solid #323549; white-space: pre-wrap; overflow-wrap: anywhere; }
    @media print {
      body, figure { background: white; color: black; }
      header p { color: #333; }
      figure { break-inside: avoid; }
    }
  </style>
</head>
<body>
  <main>
    <header>
      <h1>${name}</h1>
      ${intro ? '<p>' + escapeHtml(intro) + '</p>' : ''}
    </header>
    ${figures}
  </main>
</body>
</html>
`;
  }

  const gallery = { galleryFilename, renderGallery };
  if (typeof module === 'object' && module.exports) {
    module.exports = gallery;
  } else {
    window.FramePost = gallery;
  }
})();
