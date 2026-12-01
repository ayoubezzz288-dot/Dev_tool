(() => {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const canvas = $('#canvas');
  const ctx = canvas.getContext('2d');
  const fileInput = $('#fileInput');
  const dropZone = $('#dropZone');
  const previewWrap = $('#previewWrap');
  const emptyState = $('#emptyState');
  const controls = [...document.querySelectorAll('.slider-control input, .preset, .tool-button, #resetButton, #downloadTop')];
  const state = { image: null, name: '', brightness: 100, contrast: 100, saturation: 100, preset: 'original', rotation: 0, flipX: false, flipY: false };
  let toastTimer;

  $('#year').textContent = new Date().getFullYear();
  const setEnabled = (enabled) => controls.forEach((control) => { control.disabled = !enabled; });
  function notify(message) {
    const toast = $('#toast');
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2300);
  }
  function resetValues() {
    state.brightness = 100; state.contrast = 100; state.saturation = 100;
    state.preset = 'original'; state.rotation = 0; state.flipX = false; state.flipY = false;
    ['brightness', 'contrast', 'saturation'].forEach((key) => {
      $(`#${key}`).value = 100;
      $(`#${key}Value`).value = '100%';
      $(`#${key}Value`).textContent = '100%';
    });
    document.querySelectorAll('.preset').forEach((button) => button.classList.toggle('active', button.dataset.preset === 'original'));
  }
  function loadFile(file) {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      notify('يرجى اختيار صورة بصيغة JPG أو PNG أو WebP.'); return;
    }
    if (file.size > 20 * 1024 * 1024) { notify('حجم الصورة يتجاوز الحد المسموح (20 ميغابايت).'); return; }
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      if (state.image) URL.revokeObjectURL(state.image.src);
      state.image = image; state.name = file.name;
      resetValues(); setEnabled(true);
      emptyState.hidden = true; canvas.hidden = false;
      $('#fileName').textContent = file.name;
      $('#imageDimensions').textContent = `${image.naturalWidth} × ${image.naturalHeight} بكسل`;
      render(); URL.revokeObjectURL(url);
    };
    image.onerror = () => { URL.revokeObjectURL(url); notify('تعذّر فتح هذه الصورة. جرّب ملفاً آخر.'); };
    image.src = url;
  }
  function render() {
    if (!state.image) return;
    const image = state.image;
    const quarterTurns = ((state.rotation % 360) + 360) % 360;
    const sideways = quarterTurns === 90 || quarterTurns === 270;
    canvas.width = sideways ? image.naturalHeight : image.naturalWidth;
    canvas.height = sideways ? image.naturalWidth : image.naturalHeight;
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate(quarterTurns * Math.PI / 180);
    ctx.scale(state.flipX ? -1 : 1, state.flipY ? -1 : 1);
    const filters = {
      original: `brightness(${state.brightness}%) contrast(${state.contrast}%) saturate(${state.saturation}%)`,
      mono: `brightness(${state.brightness}%) contrast(${state.contrast}%) saturate(0%)`,
      warm: `brightness(${state.brightness}%) contrast(${state.contrast}%) saturate(${Math.min(200, state.saturation * 1.18)}%) sepia(32%)`,
      cool: `brightness(${state.brightness}%) contrast(${state.contrast}%) saturate(${Math.min(200, state.saturation * 1.12)}%) hue-rotate(15deg)`
    };
    ctx.filter = filters[state.preset] || filters.original;
    ctx.drawImage(image, -image.naturalWidth / 2, -image.naturalHeight / 2);
    ctx.restore();
  }
  function chooseFile() { fileInput.click(); }
  $('#chooseButton').addEventListener('click', chooseFile);
  $('#downloadTop').addEventListener('click', () => {
    if (!state.image) return;
    canvas.toBlob((blob) => {
      if (!blob) { notify('تعذّر تجهيز الصورة للتنزيل.'); return; }
      const link = document.createElement('a');
      link.download = `lamsa-${state.name.replace(/\.[^.]+$/, '') || 'image'}.png`;
      link.href = URL.createObjectURL(blob); link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      notify('تم تنزيل الصورة المعدّلة بنجاح.');
    }, 'image/png');
  });
  fileInput.addEventListener('change', (event) => { loadFile(event.target.files[0]); event.target.value = ''; });
  ['brightness', 'contrast', 'saturation'].forEach((key) => {
    $(`#${key}`).addEventListener('input', (event) => {
      state[key] = Number(event.target.value);
      $(`#${key}Value`).value = `${state[key]}%`;
      $(`#${key}Value`).textContent = `${state[key]}%`;
      state.preset = 'original';
      document.querySelectorAll('.preset').forEach((button) => button.classList.toggle('active', button.dataset.preset === 'original'));
      render();
    });
  });
  document.querySelectorAll('.preset').forEach((button) => button.addEventListener('click', () => {
    state.preset = button.dataset.preset;
    document.querySelectorAll('.preset').forEach((item) => item.classList.toggle('active', item === button));
    render();
  }));
  $('#rotateLeft').addEventListener('click', () => { state.rotation = (state.rotation - 90 + 360) % 360; render(); });
  $('#rotateRight').addEventListener('click', () => { state.rotation = (state.rotation + 90) % 360; render(); });
  $('#flipHorizontal').addEventListener('click', () => { state.flipX = !state.flipX; render(); });
  $('#flipVertical').addEventListener('click', () => { state.flipY = !state.flipY; render(); });
  $('#resetButton').addEventListener('click', () => { resetValues(); render(); notify('أُعيدت جميع التعديلات إلى الوضع الأصلي.'); });
  ['dragenter', 'dragover'].forEach((name) => dropZone.addEventListener(name, (event) => { event.preventDefault(); previewWrap.classList.add('dragging'); }));
  ['dragleave', 'drop'].forEach((name) => dropZone.addEventListener(name, (event) => { event.preventDefault(); previewWrap.classList.remove('dragging'); }));
  dropZone.addEventListener('drop', (event) => loadFile(event.dataTransfer.files[0]));
  document.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'o') { event.preventDefault(); chooseFile(); }
  });
})();
