(() => {
  const formData = window.URCPublicationForm;
  const form = document.getElementById('publication-form');
  const message = document.getElementById('form-message');
  const successDialog = document.getElementById('success-dialog');
  if (!formData || !form) return;
  const editId=new URLSearchParams(location.search).get('edit');
  const workflowKey='urcPublicationWorkflowV1';
  const readWorkflow=()=>{try{const rows=JSON.parse(localStorage.getItem(workflowKey)||'[]');return Array.isArray(rows)?rows:[];}catch{return[];}};
  const owns=submission=>Boolean(submission&&window.urcSession?.email&&String(submission.email).toLowerCase()===String(window.urcSession.email).toLowerCase());
  const original=editId?formData.readSubmissions().find(s=>s.id===editId):null;
  const canEdit=()=>Boolean(window.URC_FEATURES?.publicationAwardWorkflow&&owns(original)&&readWorkflow().some(r=>r.id===editId&&r.stage==='returned'&&['chair_review','dean_review','urc_review'].includes(r.returnedFrom)));
  if(editId&&!canEdit()){
    form.hidden=true;message.textContent='';
    const notice=document.createElement('p');notice.className='correction-banner';notice.textContent='This application is not available for correction. Only your own returned applications can be edited.';form.before(notice);return;
  }
  const retainedFiles={};
  if(original)for(const [id,value]of Object.entries(original.files||{}))retainedFiles[id]=Array.isArray(value)?[...value]:value?[value]:[];
  const filesFor=id=>retainedFiles[id]||[];
  const roots = {
    'Before you begin':document.getElementById('before-fields'),
    'Author information':document.getElementById('author-fields'),
    'Publication information':document.getElementById('publication-fields'),
    'Funding and collaboration':document.getElementById('funding-fields'),
    'Supporting documents':document.getElementById('document-fields')
  };
  const coauthorRoot = document.getElementById('coauthor-fields');
  const escapeHtml = value => String(value ?? '').replace(/[&<>'"]/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[character]));
  const isCoauthor = question => question.section.startsWith('Co-Author') || question.section === 'Additional co-authors';
  const isWide = question => question.type === 'textarea' || question.type === 'file' || question.options?.length > 10 || ['agreement','privacyConsent','feuAuthorDepartment','fullCitation','sdg','feuFunded','externallyFunded','externalCollaborators'].includes(question.id);
  const controlMarkup = question => {
    if (question.type === 'choice') {
      if (question.options.length > 10 || (question.options.length > 7 && !question.other)) return `<select name="${question.id}" ${question.required ? 'required' : ''}><option value="">Choose an answer</option>${question.options.map(option=>`<option>${escapeHtml(option)}</option>`).join('')}</select>`;
      return `<div class="choice-list">${question.options.map(option=>`<label><input type="radio" name="${question.id}" value="${escapeHtml(option)}" ${question.required ? 'required' : ''}><span>${escapeHtml(option)}</span></label>`).join('')}</div>`;
    }
    if (question.type === 'textarea') return `<textarea name="${question.id}" ${question.required ? 'required' : ''} placeholder="Enter your answer"></textarea>`;
    if (question.type === 'date') return `<input type="date" name="${question.id}" ${question.required ? 'required' : ''}>`;
    if (question.type === 'file') return `<label class="file-drop"><input type="file" name="${question.id}" data-max-size="${question.maxSize}" data-max-files="${question.maxFiles}" ${question.multiple ? 'multiple' : ''} ${question.required ? 'required' : ''} accept="${question.accept}"><b>↑</b><strong>Choose or drop ${question.multiple ? 'files' : 'a file'}</strong><small>Maximum ${question.maxFiles} file${question.maxFiles === 1 ? '' : 's'} · ${question.sizeLabel} each</small></label>`;
    return `<input type="text" name="${question.id}" ${question.required ? 'required' : ''} placeholder="Enter your answer">`;
  };
  const fieldMarkup = question => `<article class="question-card ${isWide(question)?'wide ':''}${question.condition?'conditional-card':''}" data-question="${question.id}" data-type="${question.type}" ${question.condition?'hidden':''}><div class="question-title"><span class="question-number">${String(question.number).padStart(2,'0')}</span><label>${escapeHtml(question.label)} ${question.required?'<span class="required">*</span>':''}</label></div>${question.help?`<small class="question-help">${escapeHtml(question.help)}</small>`:''}${controlMarkup(question)}<span class="field-error" hidden></span></article>`;

  let lastCoauthorSection='';
  formData.questions.forEach(question => {
    if (isCoauthor(question)) {
      if (question.section !== lastCoauthorSection) {
        coauthorRoot.insertAdjacentHTML('beforeend',`<div class="coauthor-divider" data-coauthor-heading="${escapeHtml(question.section)}" hidden>${escapeHtml(question.section)}</div>`);
        lastCoauthorSection=question.section;
      }
      coauthorRoot.insertAdjacentHTML('beforeend',fieldMarkup(question));
    } else roots[question.section]?.insertAdjacentHTML('beforeend',fieldMarkup(question));
    if(question.other){const card=form.querySelector(`[data-question="${question.id}"]`);card.querySelector('.field-error').insertAdjacentHTML('beforebegin',`<label class="other-field" hidden>${escapeHtml(question.other.label)} <span class="required">*</span><input type="text" name="${question.other.id}" placeholder="${escapeHtml(question.other.placeholder)}" disabled></label>`);}
  });

  const fieldValue = id => {
    const fields=[...form.querySelectorAll(`[name="${CSS.escape(id)}"]`)].filter(field=>!field.disabled);
    if(fields.some(field=>field.type==='radio')) return fields.find(field=>field.type==='radio'&&field.checked)?.value || '';
    return fields[0]?.value ?? '';
  };
  if(original){
    for(const question of formData.questions){
      if(question.type==='file')continue;
      form.querySelectorAll(`[name="${CSS.escape(question.id)}"]`).forEach(field=>{if(field.type==='radio')field.checked=field.value===original.answers?.[question.id];else field.value=original.answers?.[question.id]||'';});
      if(question.other)form.elements.namedItem(question.other.id).value=original.answers?.[question.other.id]||'';
    }
    document.querySelector('.publication-intro h1').textContent='Correct your Publication Award application';
    form.querySelector('.submit-button span').textContent='Resubmit corrections';
    const record=readWorkflow().find(r=>r.id===editId),feedback=[...record.history].reverse().find(h=>h.action==='Returned for correction');
    const banner=document.createElement('div');banner.className='correction-banner';banner.textContent=`Correction requested for ${editId}\n${feedback?.note||'Review the application details and supporting documents.'}\nExisting files are kept unless you replace or remove them.`;form.prepend(banner);
    formData.questions.filter(q=>q.type==='file').forEach(question=>{
      const card=form.querySelector(`[data-question="${question.id}"]`),box=document.createElement('div');box.className='retained-files';
      const renderRetained=()=>{box.replaceChildren();const p=document.createElement('p');p.textContent=filesFor(question.id).length?`Saved files: ${filesFor(question.id).map(f=>f.name).join(', ')}. Choosing new files replaces this group.`:'No saved files. Upload files above if required.';box.append(p);if(filesFor(question.id).length){const remove=document.createElement('button');remove.type='button';remove.textContent='Remove saved files from this application';remove.addEventListener('click',()=>{retainedFiles[question.id]=[];renderRetained();updateProgress();});box.append(remove);}};
      renderRetained();card.append(box);
    });
  }
  const questionVisible = question => !question.condition || fieldValue(question.condition.id) === question.condition.value;
  function syncConditionalFields() {
    formData.questions.forEach(question => {
      const card=form.querySelector(`[data-question="${question.id}"]`);
      if(!card) return;
      const visible=questionVisible(question);
      card.hidden=!visible;
      card.querySelectorAll('input,select,textarea').forEach(field=>{ field.disabled=!visible; if(visible&&question.required) field.required=true; else field.required=false; });
      if(question.other){const input=form.elements.namedItem(question.other.id),show=visible&&fieldValue(question.id)==='Others';input.closest('.other-field').hidden=!show;input.disabled=!show;input.required=show;}
    });
    document.querySelectorAll('[data-coauthor-heading]').forEach(heading=>{
      const section=heading.dataset.coauthorHeading;
      heading.hidden=!formData.questions.some(question=>question.section===section&&questionVisible(question));
    });
    document.getElementById('coauthor-section').classList.toggle('empty',![...coauthorRoot.querySelectorAll('.question-card')].some(card=>!card.hidden));
    updateProgress();
  }

  const visibleQuestions = () => formData.questions.filter(question=>questionVisible(question));
  function updateProgress() {
    if(window.URCFormConsent?.showPendingProgress(form))return;
    const required=visibleQuestions().filter(question=>question.required);
    const completed=required.filter(question=>{
      const field=form.elements.namedItem(question.id);
      if(question.type==='file') return Boolean(field?.files?.length||filesFor(question.id).length);
      return Boolean(String(fieldValue(question.id)).trim())&&(!question.other||fieldValue(question.id)!=='Others'||Boolean(String(fieldValue(question.other.id)).trim()));
    }).length;
    const percent=required.length?Math.round(completed/required.length*100):0;
    document.getElementById('progress-label').textContent=`${percent}%`;
    document.getElementById('progress-bar').style.width=`${percent}%`;
    document.getElementById('progress-copy').textContent=percent===100?'Ready to submit.':`${required.length-completed} required field${required.length-completed===1?'':'s'} remaining.`;
  }

  form.addEventListener('change',event=>{ event.target.closest('.question-card')?.classList.remove('invalid'); syncConditionalFields(); });
  form.addEventListener('input',event=>{ event.target.closest('.question-card')?.classList.remove('invalid'); updateProgress(); });
  form.querySelectorAll('.file-drop').forEach(drop=>{
    const input=drop.querySelector('input');
    const render=()=>{ const count=input.files?.length||0; drop.classList.toggle('has-file',count>0); drop.querySelector('strong').textContent=count?`${count} file${count===1?'':'s'} selected`:`Choose or drop ${input.multiple?'files':'a file'}`; };
    input.addEventListener('change',render);
    drop.addEventListener('dragover',event=>{event.preventDefault();drop.classList.add('dragging');});
    drop.addEventListener('dragleave',()=>drop.classList.remove('dragging'));
    drop.addEventListener('drop',event=>{event.preventDefault();drop.classList.remove('dragging');const transfer=new DataTransfer();[...event.dataTransfer.files].slice(0,Number(input.dataset.maxFiles)).forEach(file=>transfer.items.add(file));input.files=transfer.files;render();updateProgress();});
  });

  const validate = () => {
    let firstInvalid=null;
    form.querySelectorAll('.question-card').forEach(card=>{card.classList.remove('invalid');const error=card.querySelector('.field-error');error.hidden=true;error.textContent='';});
    visibleQuestions().forEach(question=>{
      const field=form.elements.namedItem(question.id);
      const files=question.type==='file'?[...(field?.files||[])]:[];
      const missing=question.required&&(question.type==='file'?!files.length&&!filesFor(question.id).length:!String(fieldValue(question.id)).trim());
      const tooMany=question.type==='file'&&files.length>question.maxFiles;
      const tooLarge=files.some(file=>file.size>question.maxSize);
      if(question.other&&fieldValue(question.id)==='Others'&&!String(fieldValue(question.other.id)).trim()){const card=form.querySelector(`[data-question="${question.id}"]`);card.classList.add('invalid');const error=card.querySelector('.field-error');error.hidden=false;error.textContent=question.other.error||'Please specify your institute.';firstInvalid||=card;return;}
      if(!missing&&!tooMany&&!tooLarge) return;
      const card=form.querySelector(`[data-question="${question.id}"]`);card.classList.add('invalid');const error=card.querySelector('.field-error');error.hidden=false;error.textContent=missing?'Please answer this required question.':tooMany?`Please upload no more than ${question.maxFiles} files.`:`Each file must be ${question.sizeLabel} or smaller.`;firstInvalid||=card;
    });
    firstInvalid?.scrollIntoView({behavior:'smooth',block:'center'});return !firstInvalid;
  };

  const syncAdminQueue=submission=>{const key='urcAdminSubmissions';let rows=[];try{rows=JSON.parse(localStorage.getItem(key)||'[]')}catch{}if(!Array.isArray(rows))rows=[];rows=rows.filter(item=>item.id!==submission.id);rows.unshift({id:submission.id,applicant:submission.applicant,email:submission.email,department:submission.answers.feuAuthorDepartment,category:'Publication Award',title:submission.answers.fullCitation||'Publication award application',submittedAt:submission.submittedAt,status:'Pending'});localStorage.setItem(key,JSON.stringify(rows));};
  form.addEventListener('submit',async event=>{
    event.preventDefault();message.textContent='';if(!window.URCFormConsent?.canProceed(form))return;if(!validate()){message.textContent='Please complete the highlighted fields.';return;}
    if(editId&&!canEdit()){message.textContent='This application is no longer available for correction. Return to your application tracker.';return;}
    const button=form.querySelector('.submit-button');button.disabled=true;button.querySelector('span').textContent='Saving application…';
    const id=editId||`PUB-${new Date().getFullYear()}-${crypto.randomUUID()}`;const answers={},files={};
    try{
      for(const question of visibleQuestions()){
        const field=form.elements.namedItem(question.id);
        if(question.type!=='file'){answers[question.id]=String(fieldValue(question.id)).trim();if(question.other&&answers[question.id]==='Others')answers[question.other.id]=String(fieldValue(question.other.id)).trim();continue;}
        const selected=[...(field?.files||[])];if(!selected.length){if(filesFor(question.id).length)files[question.id]=filesFor(question.id);continue;}files[question.id]=[];
        for(let index=0;index<selected.length;index+=1){const file=selected[index];const fileId=`${id}-${question.id}-${index}-${Date.now()}`;await formData.putFile({id:fileId,blob:file,name:file.name,type:file.type||'application/octet-stream',size:file.size,uploadedAt:new Date().toISOString()});files[question.id].push({id:fileId,name:file.name,type:file.type||'application/octet-stream',size:file.size});}
      }
      if(editId&&!canEdit())throw Error('The application is no longer returned for correction.');
      if(!window.URCFormConsent.canProceed(form))throw Error('Consent is required before submitting.');
      const now=new Date().toISOString();
      const submission={...original,id,formId:formData.FORM_ID,formTitle:formData.FORM_TITLE,applicant:answers.feuAuthor,email:window.urcSession?.email||'',submittedAt:original?.submittedAt||now,answers,files,visibleQuestionIds:visibleQuestions().map(question=>question.id)};
      if(original){submission.updatedAt=now;submission.revisions=[...(original.revisions||[]),{at:now,answers:original.answers,files:original.files,visibleQuestionIds:original.visibleQuestionIds}];}
      const keys=[formData.SUBMISSIONS_KEY,'urcAdminSubmissions',workflowKey],backup=keys.map(key=>[key,localStorage.getItem(key)]);
      try{
        formData.saveSubmission(submission);syncAdminQueue(submission);
        if(window.URC_FEATURES?.publicationAwardWorkflow){
          const rows=readWorkflow();let record=rows.find(r=>r.id===id);
          if(original){
            record.applicant=submission.applicant;record.email=submission.email;record.title=answers.fullCitation;record.institute=formData.instituteFor(answers);record.department=answers.feuAuthorDepartment;
            const routeChanged=formData.instituteFor(original.answers)!==formData.instituteFor(answers)||original.answers.feuAuthorDepartment!==answers.feuAuthorDepartment;
            record.stage=routeChanged?'chair_review':record.returnedFrom;record.returnedFrom=null;record.dueAt=new Date(Date.now()+3*86400000).toISOString();
            if(routeChanged){record.chair={status:'Pending',note:'',at:null};record.dean={status:'Pending',note:'',at:null};}
            record.history.push({at:now,actor:submission.applicant,action:'Resubmitted corrected application',note:routeChanged?'Institute or department changed; routed to Department Chair for fresh endorsement.':`Corrections submitted for ${record.stage==='chair_review'?'Department Chair':record.stage==='dean_review'?'Dean':'URC'} review.`});
          }else{
            record={id,applicant:submission.applicant,email:submission.email,institute:formData.instituteFor(answers),department:answers.feuAuthorDepartment,title:answers.fullCitation,submittedAt:now,stage:'chair_review',dueAt:new Date(Date.now()+3*86400000).toISOString(),returnedFrom:null,chair:{status:'Pending',note:'',at:null},dean:{status:'Pending',note:'',at:null},reviewers:[1,2,3].map(slot=>({slot,name:`Reviewer ${slot}`,vote:'Pending',note:'',at:null})),history:[{at:now,actor:submission.applicant,action:'Application submitted',note:`Submitted for ${formData.instituteFor(answers)} Department Chair review.`}]};rows.push(record);
          }
          localStorage.setItem(workflowKey,JSON.stringify(rows));
        }
      }catch(error){for(const [key,value]of backup){try{if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value);}catch{}}throw error;}
      document.dispatchEvent(new Event('urc:publication-submitted'));
      document.getElementById('submission-reference').textContent=id;
      if(original){successDialog.querySelector('h2').textContent='Your corrections have been submitted for review.';document.getElementById('new-application').hidden=true;form.querySelectorAll('input,select,textarea,button').forEach(field=>field.disabled=true);}
      successDialog.showModal();
    }catch(error){console.error(error);message.textContent='The application could not be saved. Check available browser storage and whether it is still returned for correction, then try again.';}finally{button.disabled=Boolean(editId&&!canEdit());button.querySelector('span').textContent=original?'Resubmit corrections':'Submit application';}
  });
  document.getElementById('new-application').addEventListener('click',()=>{successDialog.close();form.reset();form.querySelectorAll('.file-drop').forEach(drop=>{drop.classList.remove('has-file');drop.querySelector('strong').textContent=`Choose or drop ${drop.querySelector('input').multiple?'files':'a file'}`;});syncConditionalFields();scrollTo({top:0,behavior:'smooth'});});
  const nameField=form.elements.namedItem('feuAuthor');if(!original&&nameField&&window.urcSession?.name)nameField.value=window.urcSession.name;
  syncConditionalFields();
})();
