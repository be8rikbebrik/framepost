(function () {
  'use strict';

  const maxFrames = 40;
  const maxBytes = 20 * 1024 * 1024;
  const longestSide = 1920;
  const { galleryFilename, renderGallery } = window.FramePost;
  const frames = [];
  let importing = false;

  const titleField = document.querySelector('#story-title');
  const descriptionField = document.querySelector('#story-description');
  const list = document.querySelector('#frame-list');
  const count = document.querySelector('#frame-count');
  const template = document.querySelector('#frame-template');
  const picker = document.querySelector('#files');
  const addButton = document.querySelector('#add-files');
  const dropArea = document.querySelector('#drop-area');
  const status = document.querySelector('#status');
  const exportButton = document.querySelector('#export');
  const previewButton = document.querySelector('#preview');
  const previewDialog = document.querySelector('#gallery-preview');
  const previewFrame = document.querySelector('#preview-frame');

  function updateControls() {
    count.textContent = frames.length;
    addButton.disabled = importing || frames.length >= maxFrames;
    exportButton.disabled = importing || frames.length === 0;
    previewButton.disabled = exportButton.disabled;
  }

  function announce(message, hasErrors = false) {
    status.hidden = !message;
    status.classList.toggle('has-errors', hasErrors);
    status.textContent = message;
  }

  function renderFrames() {
    const rows = frames.map((frame, index) => {
      const row = template.content.firstElementChild.cloneNode(true);
      const label = row.querySelector('.frame-label');
      const thumbnail = row.querySelector('img');
      const input = row.querySelector('.caption');
      const up = row.querySelector('.move-up');
      const down = row.querySelector('.move-down');
      const remove = row.querySelector('.remove');
      const position = index + 1;

      label.textContent = position + '. ' + frame.name;
      label.title = frame.name;
      thumbnail.src = frame.image;
      input.value = frame.caption;
      input.setAttribute('aria-label', 'Caption for frame ' + position);
      input.addEventListener('input', () => { frame.caption = input.value; });

      up.disabled = index === 0;
      down.disabled = index === frames.length - 1;
      up.setAttribute('aria-label', 'Move frame ' + position + ' up');
      down.setAttribute('aria-label', 'Move frame ' + position + ' down');
      remove.setAttribute('aria-label', 'Remove frame ' + position);
      up.addEventListener('click', () => moveFrame(index, index - 1, '.move-up'));
      down.addEventListener('click', () => moveFrame(index, index + 1, '.move-down'));
      remove.addEventListener('click', () => {
        frames.splice(index, 1);
        renderFrames();
        const nextRow = list.children[Math.min(index, frames.length - 1)];
        if (nextRow) {
          nextRow.querySelector('.remove').focus();
        } else {
          addButton.focus();
        }
      });
      return row;
    });
    list.replaceChildren(...rows);
    updateControls();
  }

  function moveFrame(from, to, selector) {
    [frames[from], frames[to]] = [frames[to], frames[from]];
    renderFrames();
    const row = list.children[to];
    const movedButton = row.querySelector(selector);
    (movedButton.disabled ? row.querySelector('.caption') : movedButton).focus();
  }

  async function encodeImage(file) {
    if (file.size > maxBytes) {
      throw new Error('larger than 20 MiB');
    }

    const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    const pngSignature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    const isPng = pngSignature.every((byte, index) => header[index] === byte);
    const isJpeg = header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
    const isWebp = String.fromCharCode(...header.slice(0, 4)) === 'RIFF'
      && String.fromCharCode(...header.slice(8, 12)) === 'WEBP';
    if (!isPng && !isJpeg && !isWebp) {
      throw new Error('use PNG, JPEG or WebP');
    }

    const url = URL.createObjectURL(file);
    try {
      const original = new Image();
      original.src = url;
      try {
        await original.decode();
      } catch {
        throw new Error('could not read the image');
      }

      const scale = Math.min(1, longestSide / Math.max(original.naturalWidth, original.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(original.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(original.naturalHeight * scale));
      canvas.getContext('2d').drawImage(original, 0, 0, canvas.width, canvas.height);
      return {
        name: file.name,
        caption: '',
        image: canvas.toDataURL('image/webp', 0.88),
        width: canvas.width,
        height: canvas.height,
      };
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  async function addFiles(files) {
    if (!files.length || importing) return;
    if (frames.length >= maxFrames) {
      announce('This gallery already has ' + maxFrames + ' frames.', true);
      return;
    }

    importing = true;
    updateControls();
    announce('Reading images…');
    const errors = [];
    let added = 0;
    for (const file of files) {
      if (frames.length >= maxFrames) break;
      try {
        frames.push(await encodeImage(file));
        added += 1;
      } catch (error) {
        errors.push(file.name + ' (' + error.message + ')');
      }
    }
    importing = false;
    renderFrames();

    const addedMessage = 'Added ' + added + (added === 1 ? ' frame.' : ' frames.');
    const skipped = files.length - added - errors.length;
    const messages = [addedMessage];
    if (errors.length) {
      const remaining = errors.length > 3 ? ' and ' + (errors.length - 3) + ' more' : '';
      messages.push('Could not import ' + errors.slice(0, 3).join(', ') + remaining + '.');
    }
    if (skipped) messages.push('Reached the ' + maxFrames + '-frame limit.');
    announce(messages.join(' '), errors.length > 0 || skipped > 0);
  }

  function currentGallery() {
    return renderGallery({ title: titleField.value, description: descriptionField.value, frames });
  }

  addButton.addEventListener('click', () => picker.click());
  picker.addEventListener('change', () => {
    const files = Array.from(picker.files);
    picker.value = '';
    void addFiles(files);
  });

  // Prevent a dropped file from replacing the editor, even outside the drop area.
  for (const eventName of ['dragover', 'drop']) {
    document.addEventListener(eventName, (event) => {
      if (event.dataTransfer.types.includes('Files')) event.preventDefault();
    });
  }
  dropArea.addEventListener('dragover', (event) => {
    if (!event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = addButton.disabled ? 'none' : 'copy';
    dropArea.classList.toggle('is-over', !addButton.disabled);
  });
  dropArea.addEventListener('dragleave', (event) => {
    if (!dropArea.contains(event.relatedTarget)) dropArea.classList.remove('is-over');
  });
  dropArea.addEventListener('drop', (event) => {
    dropArea.classList.remove('is-over');
    void addFiles(Array.from(event.dataTransfer.files));
  });

  previewButton.addEventListener('click', () => {
    previewFrame.srcdoc = currentGallery();
    previewDialog.showModal();
  });
  previewDialog.addEventListener('close', () => previewFrame.removeAttribute('srcdoc'));

  exportButton.addEventListener('click', () => {
    const file = new Blob([currentGallery()], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = galleryFilename(titleField.value);
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  });
})();
