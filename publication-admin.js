(() => {
  const api = window.URCPublicationForm;
  const formsView = document.querySelector('[data-admin-panel="forms"]');
  const conferenceWorkspace = formsView?.querySelector('.forms-shell');
  if (!api || !formsView || !conferenceWorkspace) return;
  const safeText = value => String(value ?? '').replace(/[&<>'"]/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[character]));
  const formatDate = value => new Intl.DateTimeFormat('en-PH',{month:'short',day:'numeric',year:'numeric'}).format(new Date(value));
  const formatSize = bytes => { if(!Number(bytes)) return '0 B'; const units=['B','KB','MB','GB']; const unit=Math.min(Math.floor(Math.log(bytes)/Math.log(1024)),units.length-1); return `${(bytes/(1024**unit)).toFixed(unit?1:0)} ${units[unit]}`; };
  conferenceWorkspace.dataset.formWorkspace='conference';

  const switcher=document.createElement('nav');
  switcher.className='internal-form-switcher';
  switcher.setAttribute('aria-label','Internal form responses');
  switcher.innerHTML='<button class="active" type="button" data-form-workspace-button="conference">Conference Subsidy</button><button type="button" data-form-workspace-button="publication">Publication Award</button>';
  formsView.insertBefore(switcher,conferenceWorkspace);

  const workspace=document.createElement('div');
  workspace.className='forms-shell publication-response-workspace';
  workspace.dataset.formWorkspace='publication';
  workspace.hidden=true;
  workspace.innerHTML=`
    <header class="forms-heading">
      <div><span>FORM ANALYTICS</span><h1>Application for Publication Award 2026</h1><p>Review every answer and download submitted publication documents.</p></div>
      <label>Questionnaire item <small>File uploads are excluded</small><select id="publication-question-select" aria-label="Publication Award question to chart"></select></label>
    </header>
    <article class="response-analytics-card"><div class="card-heading"><div><h2 id="publication-chart-title">Answer distribution</h2><p id="publication-chart-note">Response totals for the selected question</p></div><span class="live-pill">Live responses</span></div><div class="answer-chart" id="publication-answer-chart"></div></article>
    <div class="form-response-table-wrap publication-table-wrap"><table class="form-response-table"><thead><tr><th>Applicant</th><th>Published work</th><th>Submitted</th><th>Files</th><th>Status</th><th>Response</th></tr></thead><tbody id="publication-response-body"></tbody></table></div>
    <div class="approval-empty" id="publication-response-empty" hidden><span>□</span><h2>No responses yet</h2><p>Completed Publication Award forms will appear here.</p></div>`;
  formsView.appendChild(workspace);

  const dialog=document.createElement('dialog');
  dialog.className='response-dialog';
  dialog.id='publication-response-dialog';
  dialog.innerHTML=`<header class="response-dialog-head"><div><span>PUBLICATION AWARD RESPONSE</span><h2 id="publication-response-title"></h2><p id="publication-response-meta"></p></div><button type="button" data-close-publication-response aria-label="Close">×</button></header><div class="response-dialog-body"><section><h3>Application answers</h3><div class="response-answer-list" id="publication-answer-list"></div></section><aside><h3>Submitted documents</h3><p class="response-file-hint">Download files to review their original contents.</p><div class="response-file-list" id="publication-file-list"></div></aside></div><footer><button type="button" data-close-publication-response>Close response</button></footer>`;
  document.body.appendChild(dialog);

  const questionSelect=document.getElementById('publication-question-select');
  const questions=api.questions.filter(question=>question.type!=='file');
  const sections=[...new Set(questions.map(question=>question.section))];
  questionSelect.innerHTML=sections.map(section=>`<optgroup label="${safeText(section)}">${questions.filter(question=>question.section===section).map(question=>`<option value="${safeText(question.id)}">${question.number}. ${safeText(question.label)}</option>`).join('')}</optgroup>`).join('');

  const distributionFor=(question,responses)=>{
    if(question.type==='choice') return question.options.map(option=>[option,responses.filter(response=>response.answers?.[question.id]===option).length]);
    const answers=new Map();responses.forEach(response=>{const answer=String(response.answers?.[question.id]||'').trim()||'No answer provided';answers.set(answer,(answers.get(answer)||0)+1);});return [...answers.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
  };
  function renderChart(){
    const question=questions.find(item=>item.id===questionSelect.value)||questions[0];
    const responses=api.readSubmissions();const distribution=distributionFor(question,responses);const max=Math.max(...distribution.map(([,count])=>count),1);
    document.getElementById('publication-chart-title').textContent=`${question.number}. ${question.label}`;
    document.getElementById('publication-chart-note').textContent=`${responses.length} total response${responses.length===1?'':'s'} · ${question.type==='choice'?'selected answers':'submitted written answers'}`;
    document.getElementById('publication-answer-chart').innerHTML=distribution.length?distribution.map(([label,count])=>`<div class="answer-bar-row ${question.type==='choice'?'':'written-answer'}"><span title="${safeText(label)}">${safeText(label)}</span><div><i style="width:${count/max*100}%"></i></div><strong>${count}</strong></div>`).join(''):'<p class="answer-chart-empty">No responses have been submitted for this question.</p>';
  }
  const fileCount=response=>Object.values(response.files||{}).reduce((sum,value)=>sum+(Array.isArray(value)?value.length:value?1:0),0);
  function renderResponses(){
    const responses=api.readSubmissions();const queue=(()=>{try{return JSON.parse(localStorage.getItem('urcAdminSubmissions')||'[]')}catch{return[]}})();
    document.getElementById('form-response-count').textContent=(window.URCConferenceForm?.readSubmissions().length||0)+responses.length;
    document.getElementById('publication-response-body').innerHTML=responses.map(response=>{const status=queue.find(item=>item.id===response.id)?.status||'Pending';return `<tr><td><strong>${safeText(response.applicant)}</strong><small>${safeText(response.email)}</small></td><td><strong>${safeText(response.answers?.fullCitation||'Citation not provided')}</strong><small>${safeText(response.answers?.indexCategory||'—')} · ${safeText(response.answers?.publisherJournal||'—')}</small></td><td>${formatDate(response.submittedAt)}</td><td><span class="file-count">${fileCount(response)} file${fileCount(response)===1?'':'s'}</span></td><td><span class="status-pill ${safeText(status)}">${safeText(status)}</span></td><td><button class="view-response-button" type="button" data-view-publication-response="${safeText(response.id)}">View all answers <b>→</b></button></td></tr>`;}).join('');
    document.querySelector('.publication-table-wrap').hidden=!responses.length;document.getElementById('publication-response-empty').hidden=responses.length>0;renderChart();
  }
  function openResponse(id){
    const response=api.readSubmissions().find(item=>item.id===id);if(!response)return;
    document.getElementById('publication-response-title').textContent=response.applicant;document.getElementById('publication-response-meta').textContent=`${response.id} · ${response.email} · Submitted ${formatDate(response.submittedAt)}`;
    const visible=api.questions.filter(question=>question.type!=='file'&&(!question.condition||response.visibleQuestionIds?.includes(question.id)||String(response.answers?.[question.id]||'').trim()));let current='';
    document.getElementById('publication-answer-list').innerHTML=visible.map(question=>{const section=question.section!==current?`<h4>${safeText(question.section)}</h4>`:'';current=question.section;return `${section}<article><span>Question ${question.number}</span><h5>${safeText(question.label)}</h5><p>${safeText(api.formatAnswer(question,response.answers)||'No answer provided')}</p></article>`;}).join('');
    document.getElementById('publication-file-list').innerHTML=api.questions.filter(question=>question.type==='file').flatMap(question=>{const value=response.files?.[question.id];const files=Array.isArray(value)?value:value?[value]:[];return files.length?files.map(file=>`<article class="response-file-card"><span>DOC</span><div><strong>${safeText(file.name)}</strong><small>${safeText(question.label)} · ${formatSize(file.size)}</small></div><button type="button" data-download-publication-file="${safeText(file.id)}">Download</button></article>`):[`<article class="response-file-card missing"><span>—</span><div><strong>No file submitted</strong><small>${safeText(question.label)}</small></div></article>`];}).join('');
    dialog.showModal();
  }

  switcher.addEventListener('click',event=>{const button=event.target.closest('[data-form-workspace-button]');if(!button)return;switcher.querySelectorAll('button').forEach(item=>item.classList.toggle('active',item===button));formsView.querySelectorAll('[data-form-workspace]').forEach(item=>item.hidden=item.dataset.formWorkspace!==button.dataset.formWorkspaceButton);if(button.dataset.formWorkspaceButton==='publication')renderResponses();});
  questionSelect.addEventListener('change',renderChart);
  document.getElementById('publication-response-body').addEventListener('click',event=>{const button=event.target.closest('[data-view-publication-response]');if(button)openResponse(button.dataset.viewPublicationResponse);});
  dialog.querySelectorAll('[data-close-publication-response]').forEach(button=>button.addEventListener('click',()=>dialog.close()));
  dialog.addEventListener('click',async event=>{const button=event.target.closest('[data-download-publication-file]');if(!button)return;button.disabled=true;button.textContent='Preparing…';try{const file=await api.getFile(button.dataset.downloadPublicationFile);if(!file)throw new Error();const url=URL.createObjectURL(file.blob);const link=document.createElement('a');link.href=url;link.download=file.name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch{alert('This uploaded file is no longer available in this browser.');}finally{button.disabled=false;button.textContent='Download';}});
  api.ensureDemoSubmissions().then(renderResponses).catch(console.error);
})();
