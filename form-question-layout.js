(() => {
  if (!window.URC_FEATURES?.minimalFormLayout) return;
  const form = document.querySelector('#publication-form, #conference-form');
  if (!form) return;
  document.body.classList.add('minimal-form-layout');
  form.querySelectorAll('.choice-list').forEach(list => {
    const labels = [...list.querySelectorAll('label')];
    // Short responses can sit together; long consent statements stay on their own lines.
    if (labels.length <= 3 && labels.every(label => label.textContent.trim().length < 32)) {
      list.classList.add('compact-choices');
    } else if (labels.every(label => label.textContent.trim().length < 32)) {
      list.classList.add('short-choices');
    }
  });
})();
