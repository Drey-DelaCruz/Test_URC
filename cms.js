(() => {
  const isAdminPreview = new URLSearchParams(location.search).has('adminPreview');
  const textSelector = [
    'main h1', 'main h2', 'main h3', 'main p',
    'footer h3', 'footer p', '.brand-copy strong', '.brand-copy small',
    '.quick-links strong', '.quick-links small',
    '.resource-list strong', '.resource-list small',
    '.contact-label', '.panel-label', '.card-kicker'
  ].join(',');

  const editableTexts = [...document.querySelectorAll(textSelector)];
  editableTexts.forEach((element, index) => {
    element.dataset.cmsKey = `text-${index}`;
    element.dataset.cmsOriginal = element.innerHTML;
  });

  const imageTargets = {
    hero: document.querySelector('.hero-media'),
    story: document.querySelector('.story-image')
  };

  const read = key => {
    try { return JSON.parse(localStorage.getItem(key) || '{}'); }
    catch { return {}; }
  };
  const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));
  let content = isAdminPreview
    ? { ...read('urcCmsPublished'), ...read('urcCmsDraft') }
    : read('urcCmsPublished');

  const applyAll = () => {
    editableTexts.forEach(element => {
      const value = content[element.dataset.cmsKey];
      if (typeof value === 'string') element.innerHTML = value;
    });
    Object.entries(imageTargets).forEach(([key, element]) => {
      if (element && content[`image-${key}`]) {
        const position = key === 'story' ? '68% center / cover' : 'center / cover';
        element.style.background = `linear-gradient(90deg, rgba(3,40,29,.08), rgba(3,40,29,.08)), url("${content[`image-${key}`]}") ${position} no-repeat`;
      }
    });
  };
  applyAll();

  if (!isAdminPreview) return;
  document.documentElement.classList.add('cms-preview');

  const announceState = () => {
    parent.postMessage({ type: 'cms:state', content, textCount: editableTexts.length }, '*');
  };

  const setImage = (key, value) => {
    content[`image-${key}`] = value;
    write('urcCmsDraft', content);
    applyAll();
    parent.postMessage({ type: 'cms:imageChanged', key }, '*');
  };

  editableTexts.forEach(element => {
    element.contentEditable = 'true';
    element.spellcheck = true;
    element.setAttribute('aria-label', `Editable content: ${element.innerText.slice(0, 60)}`);
    element.addEventListener('focus', () => {
      document.querySelectorAll('.cms-selected').forEach(item => item.classList.remove('cms-selected'));
      element.classList.add('cms-selected');
      parent.postMessage({
        type: 'cms:selected',
        key: element.dataset.cmsKey,
        label: element.tagName.toLowerCase(),
        value: element.innerHTML
      }, '*');
    });
    element.addEventListener('input', () => {
      content[element.dataset.cmsKey] = element.innerHTML;
      write('urcCmsDraft', content);
      parent.postMessage({ type: 'cms:changed', key: element.dataset.cmsKey }, '*');
    });
  });

  Object.entries(imageTargets).forEach(([key, element]) => {
    if (!element) return;
    element.dataset.cmsImage = key;
    element.addEventListener('dragover', event => {
      event.preventDefault();
      element.classList.add('cms-drop-active');
    });
    element.addEventListener('dragleave', () => element.classList.remove('cms-drop-active'));
    element.addEventListener('drop', event => {
      event.preventDefault();
      element.classList.remove('cms-drop-active');
      const file = event.dataTransfer.files[0];
      if (!file?.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = () => setImage(key, reader.result);
      reader.readAsDataURL(file);
    });
  });

  window.addEventListener('message', event => {
    const message = event.data || {};
    if (message.type === 'cms:getState') announceState();
    if (message.type === 'cms:applyText') {
      const element = document.querySelector(`[data-cms-key="${message.key}"]`);
      if (!element) return;
      element.innerHTML = message.value;
      content[message.key] = message.value;
      write('urcCmsDraft', content);
    }
    if (message.type === 'cms:applyImage') setImage(message.key, message.value);
    if (message.type === 'cms:publish') {
      write('urcCmsPublished', content);
      localStorage.removeItem('urcCmsDraft');
      parent.postMessage({ type: 'cms:published' }, '*');
    }
    if (message.type === 'cms:reset') {
      localStorage.removeItem('urcCmsDraft');
      localStorage.removeItem('urcCmsPublished');
      location.reload();
    }
    if (message.type === 'cms:export') {
      parent.postMessage({ type: 'cms:exportData', content }, '*');
    }
    if (message.type === 'cms:scroll') {
      document.querySelector(message.target)?.scrollIntoView({ behavior: 'smooth' });
    }
  });

  announceState();
})();
