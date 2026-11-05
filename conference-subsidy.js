(() => {
  const formData = window.URCConferenceForm;
  const form = document.getElementById('conference-form');
  const message = document.getElementById('form-message');
  const successDialog = document.getElementById('success-dialog');
  if (!formData || !form) return;

  const sectionRoots = {
    'Before you begin':document.getElementById('before-fields'),
    'Applicant information':document.getElementById('applicant-fields'),
    'Previous subsidy':document.getElementById('previous-fields'),
    'Institutional affiliation':document.getElementById('affiliation-fields'),
    'Conference information':document.getElementById('conference-fields'),
    'Supporting documents':document.getElementById('document-fields')
  };
  const escapeHtml = value => String(value ?? '').replace(/[&<>'"]/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[character]));
  const isWide = question => question.type === 'textarea' || ['agreement','privacyConsent','department','publicationProof'].includes(question.id);

  const fieldMarkup = question => {
    const required = question.required ? '<span class="required">*</span>' : '';
    const help = question.help ? `<small class="question-help">${escapeHtml(question.help)}</small>` : '';
    let control = '';
    if (question.type === 'choice') {
      if (question.options.length > 7) control = `<select name="${question.id}" ${question.required ? 'required' : ''}><option value="">Choose an answer</option>${question.options.map(option => `<option>${escapeHtml(option)}</option>`).join('')}</select>`;
      else control = `<div class="choice-list">${question.options.map((option,index) => `<label><input type="radio" name="${question.id}" value="${escapeHtml(option)}" ${question.required ? 'required' : ''}><span>${escapeHtml(option)}</span></label>`).join('')}</div>`;
    } else if (question.type === 'textarea') control = `<textarea name="${question.id}" ${question.required ? 'required' : ''} placeholder="Enter your answer"></textarea>`;
    else if (question.type === 'file') control = `<label class="file-drop"><input type="file" name="${question.id}" data-max-size="${question.maxSize}" ${question.required ? 'required' : ''} accept=".doc,.docx,.xls,.xlsx,.ppt,.pptx,.pdf,image/*,video/*,audio/*"><b>↑</b><strong>Choose or drop a file</strong><small>One file · Maximum ${question.sizeLabel}</small></label>`;
    else control = `<input type="text" name="${question.id}" ${question.required ? 'required' : ''} placeholder="Enter your answer">`;
    const otherControl = question.other ? `<label class="other-field" hidden>${escapeHtml(question.other.label)} <span class="required">*</span><input type="text" name="${question.other.id}" placeholder="${escapeHtml(question.other.placeholder)}" disabled></label>` : '';
    return `<article class="question-card ${isWide(question) ? 'wide' : ''}" data-question="${question.id}" data-type="${question.type}"><div class="question-title"><span class="question-number">${String(question.number).padStart(2,'0')}</span><label>${escapeHtml(question.label)} ${required}</label></div>${help}${control}${otherControl}<span class="field-error" hidden></span></article>`;
  };

  formData.questions.forEach(question => sectionRoots[question.section]?.insertAdjacentHTML('beforeend', fieldMarkup(question)));

  const sessionName = window.urcSession?.name || '';
  const nameField = form.elements.namedItem('fullName');
  if (nameField && sessionName) nameField.value = sessionName;

  const syncOtherField = question => {
    if (!question.other) return;
    const selected = String(form.elements.namedItem(question.id)?.value || '');
    const input = form.elements.namedItem(question.other.id);
    const wrapper = input?.closest('.other-field');
    const visible = selected === 'Others' || selected === 'Other';
    if (wrapper) wrapper.hidden = !visible;
    if (input) {
      input.disabled = !visible;
      input.required = visible;
      if (!visible) input.value = '';
    }
  };

  const updateProgress = () => {
    if(window.URCFormConsent?.showPendingProgress(form))return;
    const required = formData.questions.filter(question => question.required);
    const complete = required.filter(question => {
      const field = form.elements.namedItem(question.id);
      if (question.type === 'file') return Boolean(field?.files?.[0]);
      return Boolean(String(field?.value || '').trim());
    }).length;
    const activeOtherFields = formData.questions.filter(question => question.other && !form.elements.namedItem(question.other.id)?.disabled);
    const otherComplete = activeOtherFields.filter(question => String(form.elements.namedItem(question.other.id)?.value || '').trim()).length;
    const totalRequired = required.length + activeOtherFields.length;
    const totalComplete = complete + otherComplete;
    const percent = Math.round(totalComplete / totalRequired * 100);
    document.getElementById('progress-label').textContent = `${percent}%`;
    document.getElementById('progress-bar').style.width = `${percent}%`;
    const remaining = totalRequired - totalComplete;
    document.getElementById('progress-copy').textContent = percent === 100 ? 'Ready to submit.' : `${remaining} required field${remaining === 1 ? '' : 's'} remaining.`;
  };

  formData.questions.filter(question => question.other).forEach(question => {
    form.querySelectorAll(`[name="${CSS.escape(question.id)}"]`).forEach(field => field.addEventListener('change', () => { syncOtherField(question); updateProgress(); }));
    syncOtherField(question);
  });

  form.querySelectorAll('.file-drop').forEach(drop => {
    const input = drop.querySelector('input');
    const renderFile = () => {
      const file = input.files?.[0];
      drop.classList.toggle('has-file', Boolean(file));
      drop.querySelector('strong').textContent = file ? file.name : 'Choose or drop a file';
      drop.querySelector('small').textContent = file ? `${(file.size / 1024 / 1024).toFixed(file.size > 1024 * 1024 ? 1 : 2)} MB selected` : `One file · Maximum ${formData.questions.find(item => item.id === input.name).sizeLabel}`;
      updateProgress();
    };
    input.addEventListener('change', renderFile);
    drop.addEventListener('dragover', event => { event.preventDefault(); drop.classList.add('dragging'); });
    drop.addEventListener('dragleave', () => drop.classList.remove('dragging'));
    drop.addEventListener('drop', event => {
      event.preventDefault();
      drop.classList.remove('dragging');
      if (!event.dataTransfer.files.length) return;
      const transfer = new DataTransfer();
      transfer.items.add(event.dataTransfer.files[0]);
      input.files = transfer.files;
      renderFile();
    });
  });

  form.addEventListener('input', event => {
    event.target.closest('.question-card')?.classList.remove('invalid');
    updateProgress();
  });
  form.addEventListener('change', updateProgress);
  updateProgress();

  const validate = () => {
    let firstInvalid = null;
    form.querySelectorAll('.question-card').forEach(card => { card.classList.remove('invalid'); const error = card.querySelector('.field-error'); error.hidden = true; error.textContent = ''; });
    for (const question of formData.questions) {
      const field = form.elements.namedItem(question.id);
      const file = question.type === 'file' ? field?.files?.[0] : null;
      const missing = question.required && (question.type === 'file' ? !file : !String(field?.value || '').trim());
      const tooLarge = file && file.size > question.maxSize;
      if (!missing && !tooLarge) continue;
      const card = form.querySelector(`[data-question="${question.id}"]`);
      card.classList.add('invalid');
      const error = card.querySelector('.field-error');
      error.hidden = false;
      error.textContent = tooLarge ? `This file exceeds the ${question.sizeLabel} limit.` : 'Please answer this required question.';
      firstInvalid ||= card;
    }
    for (const question of formData.questions.filter(item => item.other)) {
      const input = form.elements.namedItem(question.other.id);
      if (input?.disabled || String(input.value || '').trim()) continue;
      const card = form.querySelector(`[data-question="${question.id}"]`);
      card.classList.add('invalid');
      const error = card.querySelector('.field-error');
      error.hidden = false;
      error.textContent = question.other.error || `${question.other.label}.`;
      firstInvalid ||= card;
    }
    firstInvalid?.scrollIntoView({ behavior:'smooth', block:'center' });
    return !firstInvalid;
  };

  const syncApprovalQueue = submission => {
    const key = 'urcAdminSubmissions';
    let rows = [];
    try { rows = JSON.parse(localStorage.getItem(key) || '[]'); } catch {}
    if (!Array.isArray(rows)) rows = [];
    rows = rows.filter(item => item.id !== submission.id);
    const department = submission.answers.department === 'Others' ? submission.answers.departmentOther : submission.answers.department;
    rows.unshift({ id:submission.id, applicant:submission.applicant, email:submission.email, department, category:'Conference Subsidy', title:submission.answers.workTitle, submittedAt:submission.submittedAt, status:'Pending' });
    localStorage.setItem(key, JSON.stringify(rows));
  };

  form.addEventListener('submit', async event => {
    event.preventDefault();
    message.textContent = '';
    if(!window.URCFormConsent?.canProceed(form))return;
    if (!validate()) { message.textContent = 'Please complete the highlighted fields.'; return; }
    const submitButton = form.querySelector('.submit-button');
    submitButton.disabled = true;
    submitButton.querySelector('span').textContent = 'Saving application…';
    const id = `CONF-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;
    const answers = {}, files = {};
    try {
      for (const question of formData.questions) {
        const field = form.elements.namedItem(question.id);
        if (question.type !== 'file') {
          answers[question.id] = String(field?.value || '').trim();
          if (question.other) answers[question.other.id] = String(form.elements.namedItem(question.other.id)?.value || '').trim();
          continue;
        }
        const file = field?.files?.[0];
        if (!file) continue;
        const fileId = `${id}-${question.id}-${Date.now()}`;
        await formData.putFile({ id:fileId, blob:file, name:file.name, type:file.type || 'application/octet-stream', size:file.size, uploadedAt:new Date().toISOString() });
        files[question.id] = { id:fileId, name:file.name, type:file.type || 'application/octet-stream', size:file.size };
      }
      const submission = { id, formId:formData.FORM_ID, formTitle:'Application for Conference Subsidy 2026', applicant:answers.fullName, email:window.urcSession?.email || '', submittedAt:new Date().toISOString(), answers, files };
      if(!window.URCFormConsent.canProceed(form))throw new Error('Consent is required before submitting.');
      formData.saveSubmission(submission);
      syncApprovalQueue(submission);
      document.getElementById('submission-reference').textContent = id;
      document.dispatchEvent(new CustomEvent('urc:submission-saved', { detail:{ submission } }));
      successDialog.showModal();
    } catch (error) {
      console.error(error);
      message.textContent = 'The browser could not store the files. Try smaller files or free browser storage, then submit again.';
    } finally {
      submitButton.disabled = false;
      submitButton.querySelector('span').textContent = 'Submit application';
    }
  });

  document.getElementById('new-application').addEventListener('click', () => {
    successDialog.close();
    form.reset();
    formData.questions.filter(question => question.other).forEach(syncOtherField);
    form.querySelectorAll('.file-drop').forEach(drop => { drop.classList.remove('has-file'); drop.querySelector('strong').textContent = 'Choose or drop a file'; });
    if (nameField && sessionName) nameField.value = sessionName;
    updateProgress();
    scrollTo({ top:0, behavior:'smooth' });
  });
})();
