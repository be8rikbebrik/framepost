const assert = require('node:assert/strict');
const test = require('node:test');
const { galleryFilename, renderGallery } = require('../gallery.js');

const png = 'data:image/png;base64,AAAA';
const webp = 'data:image/webp;base64,BBBB';
const frame = { image: png, caption: '', width: 640, height: 480 };

test('exports a single HTML document with embedded frames in gallery order', () => {
  const page = renderGallery({
    title: 'Weekend session',
    description: 'First run',
    frames: [{ ...frame, caption: 'Arrival' }, { ...frame, image: webp }],
  });
  assert.match(page, /^<!doctype html>/);
  assert.match(page, /<title>Weekend session<\/title>/);
  assert.match(page, /<p>First run<\/p>/);
  assert.match(page, /<img src="data:image\/png;base64,AAAA" alt="" width="640" height="480"/);
  assert.match(page, /<figcaption>Arrival<\/figcaption>/);
  assert.match(page, /alt="Screenshot 2"/);
  assert.ok(page.indexOf(png) < page.indexOf(webp));
  assert.doesNotMatch(page, /<script|<link|https?:\/\//i);
});

test('escapes the title, description and caption even when they contain markup', () => {
  const markup = `</title><script>&'"</script>`;
  const page = renderGallery({ title: markup, description: markup, frames: [{ ...frame, caption: markup }] });
  const escaped = '&lt;/title&gt;&lt;script&gt;&amp;&#39;&quot;&lt;/script&gt;';
  assert.match(page, new RegExp('<title>' + escaped + '</title>'));
  assert.ok(page.includes('<p>' + escaped + '</p>'));
  assert.ok(page.includes('<figcaption>' + escaped + '</figcaption>'));
  assert.doesNotMatch(page, /<script>/);
});

test('rejects external URLs, active formats and invalid dimensions', () => {
  for (const invalid of [
    { ...frame, image: 'https://example.com/image.png' },
    { ...frame, image: 'data:image/svg+xml;base64,AAAA' },
    { ...frame, image: png + '" width="1' },
    { ...frame, width: 0 },
    { ...frame, height: '480' },
  ]) {
    assert.throws(() => renderGallery({ title: '', description: '', frames: [invalid] }), TypeError);
  }
});

test('uses a default title and makes a filesystem-friendly Unicode filename', () => {
  const page = renderGallery({ title: ' ', description: ' ', frames: [frame] });
  assert.match(page, /<title>Untitled story<\/title>/);
  assert.doesNotMatch(page, /<figcaption>/);
  assert.equal(galleryFilename('  Сессия #42 / 夜  '), 'сессия-42-夜-gallery.html');
  assert.equal(galleryFilename('???'), 'framepost-gallery.html');
  assert.equal(galleryFilename('a'.repeat(100)), 'a'.repeat(60) + '-gallery.html');
});
