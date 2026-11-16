(() => {
  const enabled = window.URC_FEATURES?.adminAnalyticsDirectory !== false;
  const tab = document.querySelector('[data-directory-tab]');
  const panel = document.querySelector('[data-admin-panel="directory"]');
  if (!enabled) {
    tab?.remove(); panel?.remove(); document.getElementById('submission-directory-dialog')?.remove();
    const overviewTab = document.querySelector('[data-admin-view="overview"]');
    if (overviewTab) overviewTab.textContent = 'Overview';
    return;
  }

  document.body.classList.add('analytics-directory-mode');
  const heading = document.querySelector('.overview-view .dashboard-head>div');
  if (heading) heading.innerHTML = '<span>ANALYTICS DASHBOARD</span><h1>Submission insights</h1><p>Monitor application volume, decisions, and questionnaire trends at a glance.</p>';
  const liveLabel = document.querySelector('.overview-view .demo-pill');
  if (liveLabel) liveLabel.textContent = 'Live data';
  const statisticsPanel = document.getElementById('choice-statistics-panel');
  const statisticsToggle = document.getElementById('statistics-toggle');
  if (statisticsPanel && statisticsToggle) {
    statisticsPanel.hidden = false; statisticsToggle.setAttribute('aria-expanded','true');
    statisticsToggle.querySelector('span').textContent = 'Hide statistics'; statisticsToggle.querySelector('b').textContent = '−';
  }

  const formFolders = ['Research Assistance','Publication Award','Conference Subsidy','Ethics Review'];
  const stageLabels = {chair_review:'Under Review',dean_review:'Under Review',urc_review:'Under Review',reviewer_review:'Under Review',returned:'Returned',approved:'Approved',rejected:'Rejected'};
  const statusOptions = ['All','Pending','Under Review','Approved','Returned','Rejected','Completed'];
  const WORKFLOW_KEY = 'urcPublicationWorkflowV1';
  const ARCHIVE_KEY = 'urcDirectoryArchiveV1';
  const state = { form:'',institute:'',query:'',sort:'newest',status:'All',year:'all',date:'all',completeness:'all',mode:'directory',submissions:[],previewId:null,activeId:null };
  const tableBody = document.getElementById('directory-file-list');
  const empty = document.getElementById('directory-empty');
  const preview = document.getElementById('directory-preview-panel');
  const recordDialog = document.getElementById('submission-directory-dialog');
  const safe = value => String(value ?? '').replace(/[&<>'"]/g,character => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[character]));
  const cleanName = value => String(value || '').normalize('NFKD').replace(/[^a-z0-9]+/gi,'_').replace(/^_+|_+$/g,'') || 'Document';
  const readJSON = (key,fallback=[]) => { try { const value=JSON.parse(localStorage.getItem(key)||'null'); return value ?? fallback; } catch { return fallback; } };
  const readableDate = value => new Intl.DateTimeFormat('en-PH',{month:'short',day:'numeric',year:'numeric'}).format(new Date(value));
  const readableDateTime = value => new Intl.DateTimeFormat('en-PH',{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'}).format(new Date(value));
  const readableSize = bytes => { if (!Number(bytes)) return '0 B'; const units=['B','KB','MB','GB']; const unit=Math.min(Math.floor(Math.log(bytes)/Math.log(1024)),units.length-1); return `${(bytes/(1024**unit)).toFixed(unit?1:0)} ${units[unit]}`; };
  const normalizedAnswer = (value,answers,question) => { const base=Array.isArray(value)?value.join(', '):String(value??'').trim(); if ((base==='Others'||base==='Other')&&question.other){const detail=String(answers?.[question.other.id]||'').trim();return detail?`${base} — ${detail}`:base;} return base; };
  const workflowRows = () => readJSON(WORKFLOW_KEY,[]);
  const archiveIds = () => readJSON(ARCHIVE_KEY,[]);
  const saveArchive = ids => localStorage.setItem(ARCHIVE_KEY,JSON.stringify(ids));
  const adminQueue = () => readJSON('urcAdminSubmissions',[]);

  const filesFor = (response,api) => {
    const questions=new Map((api.questions||[]).filter(question=>question.type==='file').map(question=>[question.id,question]));
    return Object.entries(response.files||{}).flatMap(([questionId,raw]) => (Array.isArray(raw)?raw:raw?[raw]:[]).map(file=>({...file,questionId,label:questions.get(questionId)?.label||'Supporting document',required:Boolean(questions.get(questionId)?.required),api})));
  };
  const instituteFor = (response,api,form) => { if(form==='Publication Award')return api.instituteFor?.(response.answers)||'Not specified'; const answer=response.answers?.institute; return answer==='Others'||answer==='Other'?response.answers?.instituteOther||'Others':answer||'Not specified'; };
  const makeSubmission = (form,api,response) => ({id:response.id,applicant:response.applicant||response.answers?.fullName||response.answers?.feuAuthor||'Applicant',email:response.email||'',submittedAt:response.submittedAt||new Date(0).toISOString(),form,institute:instituteFor(response,api,form),year:String(response.answers?.applicationYear||new Date(response.submittedAt).getFullYear()),title:response.answers?.workTitle||response.answers?.fullCitation||`${form} application`,answers:response.answers||{},visibleQuestionIds:Array.isArray(response.visibleQuestionIds)?response.visibleQuestionIds:[],files:filesFor(response,api),api,demoStage:response.demoStage||''});
  const workflowFor = record => workflowRows().find(item=>item.id===record.id);
  const isArchived = record => archiveIds().includes(record.id)||Boolean(workflowFor(record)?.archivedAt);
  const statusFor = record => {
    if (isArchived(record)) return 'Completed';
    const workflow=workflowFor(record);
    if (workflow?.stage) return stageLabels[workflow.stage]||'Pending';
    if (record.demoStage) return stageLabels[record.demoStage]||'Pending';
    const queued=adminQueue().find(item=>item.id===record.id)?.status;
    return queued==='Approved'?'Approved':queued==='Rejected'?'Rejected':'Pending';
  };
  const documentState = record => {
    const required=(record.api.questions||[]).filter(question=>question.type==='file'&&question.required);
    const uploaded=new Set(record.files.map(file=>file.questionId));
    const checks=workflowFor(record)?.documentChecks||{};
    const missing=required.filter(question=>!uploaded.has(question.id)||['missing','replace'].includes(checks[question.id])).length;
    return {required:required.length,received:Math.max(0,required.length-missing),missing,complete:missing===0};
  };
  const attentionReasons = record => {
    const reasons=[]; const status=statusFor(record); const documents=documentState(record); const workflow=workflowFor(record);
    if (status==='Pending') reasons.push('Pending review');
    if (status==='Returned') reasons.push('Returned for correction');
    if (!documents.complete) reasons.push(`${documents.missing} missing document${documents.missing===1?'':'s'}`);
    if (workflow?.dueAt&&new Date(workflow.dueAt)<Date.now()&&!['Approved','Rejected','Completed'].includes(status)) reasons.push('Overdue');
    return reasons;
  };
  const historyFor = record => {
    const workflow=workflowFor(record); const history=[{at:record.submittedAt,actor:record.applicant,action:'Application submitted',note:`Submitted under ${record.form}.`}];
    (workflow?.history||[]).forEach(item=>{if(!history.some(existing=>existing.at===item.at&&existing.action===item.action))history.push(item);});
    if(isArchived(record)){const archived=readJSON('urcDirectoryArchiveMeta',{})[record.id];history.push({at:archived||workflow?.archivedAt||new Date().toISOString(),actor:'URC Director',action:'Archived completed record',note:'Moved from the active directory to the archive.'});}
    return history.sort((a,b)=>new Date(b.at)-new Date(a.at));
  };

  const instituteNames = () => [...new Set(state.submissions.filter(item=>item.form===state.form&&!isArchived(item)).map(item=>item.institute))].sort((a,b)=>a.localeCompare(b));
  const baseRecords = () => {
    if(state.mode==='attention') return state.submissions.filter(item=>!isArchived(item)&&attentionReasons(item).length);
    if(state.mode==='archive') return state.submissions.filter(isArchived);
    if(!state.form||!state.institute) return [];
    return state.submissions.filter(item=>item.form===state.form&&item.institute===state.institute&&!isArchived(item));
  };
  const visibleSubmissions = () => {
    const query=state.query.toLowerCase(); const now=Date.now();
    const rows=baseRecords().filter(item=>{
      const date=new Date(item.submittedAt); const days=(now-date)/86400000;
      return (!query||[item.applicant,item.email,item.id,item.year,item.title,item.form,item.institute].some(value=>String(value).toLowerCase().includes(query)))
        &&(state.status==='All'||statusFor(item)===state.status)
        &&(state.year==='all'||item.year===state.year)
        &&(state.date==='all'||(state.date==='year'?date.getFullYear()===new Date().getFullYear():days<=Number(state.date)))
        &&(state.completeness==='all'||(state.completeness==='complete')===documentState(item).complete);
    });
    const compare={newest:(a,b)=>new Date(b.submittedAt)-new Date(a.submittedAt),oldest:(a,b)=>new Date(a.submittedAt)-new Date(b.submittedAt),'applicant-az':(a,b)=>a.applicant.localeCompare(b.applicant),'year-newest':(a,b)=>b.year.localeCompare(a.year,undefined,{numeric:true}),'program-az':(a,b)=>a.form.localeCompare(b.form)}[state.sort];
    return rows.sort(compare);
  };

  const renderFormFolders = () => { document.getElementById('directory-folders').innerHTML=formFolders.map(form=>{const records=state.submissions.filter(item=>item.form===form&&!isArchived(item));const institutes=new Set(records.map(item=>item.institute)).size;const files=records.reduce((sum,item)=>sum+item.files.length,0);return `<button class="directory-folder ${state.form===form&&state.mode==='directory'?'active':''}" type="button" data-directory-form="${safe(form)}"><i class="directory-folder-icon">▰</i><strong>${safe(form)}</strong><small>${records.length} submission${records.length===1?'':'s'} · ${institutes} institute${institutes===1?'':'s'}</small><b>${files} file${files===1?'':'s'}</b></button>`;}).join(''); };
  const renderInstituteFolders = () => {
    const section=document.getElementById('directory-institute-section'); section.hidden=!state.form||state.mode!=='directory'; if(section.hidden)return;
    const institutes=instituteNames(); document.getElementById('directory-institutes').innerHTML=institutes.length?institutes.map(institute=>{const records=state.submissions.filter(item=>item.form===state.form&&item.institute===institute&&!isArchived(item));const years=[...new Set(records.map(item=>item.year))].sort((a,b)=>b.localeCompare(a,undefined,{numeric:true}));return `<button class="directory-institute ${state.institute===institute?'active':''}" type="button" data-directory-institute="${safe(institute)}"><i>▰</i><div><strong>${safe(institute)}</strong><small>${records.length} submission${records.length===1?'':'s'} · ${safe(years.join(', '))}</small></div></button>`;}).join(''):'<div class="directory-no-institutes"><strong>No submissions yet</strong><span>This application form has no institute folders to display.</span></div>';
  };
  const renderPath = () => {
    const form=document.getElementById('directory-current-form'),institute=document.getElementById('directory-current-institute');
    if(state.mode==='attention'){form.innerHTML='<b>›</b><strong>Needs Attention</strong>';institute.innerHTML='';return;}
    if(state.mode==='archive'){form.innerHTML='<b>›</b><strong>Archive</strong>';institute.innerHTML='';return;}
    form.innerHTML=state.form?`<b>›</b><strong>${safe(state.form)}</strong>`:''; institute.innerHTML=state.institute?`<b>›</b><strong>${safe(state.institute)}</strong>`:'';
  };
  const setEmptyMessage = () => {
    const title=empty.querySelector('h2'),copy=empty.querySelector('p');
    if(state.mode==='attention'){title.textContent='Attention list is clear';copy.textContent='No active records currently require attention.';return;}
    if(state.mode==='archive'){title.textContent='Archive is empty';copy.textContent='Completed records can be archived from their full submission view.';return;}
    if(!state.form){title.textContent='Choose an application folder';copy.textContent='Select a form to open its institute folders.';}else if(!instituteNames().length){title.textContent='No submissions in this form';copy.textContent='Institute folders will appear after applicants submit this form.';}else if(!state.institute){title.textContent='Choose an institute folder';copy.textContent='Select an institute to view its complete applicant submissions.';}else{title.textContent='No submissions found';copy.textContent='Try changing the filters or search term.';}
  };
  const statusClass = value => value.toLowerCase().replace(/\s+/g,'-');
  const renderRecords = () => {
    const records=visibleSubmissions();
    tableBody.innerHTML=records.map(item=>{const status=statusFor(item),documents=documentState(item);return `<tr data-directory-row="${safe(item.id)}"><td><div class="directory-applicant-card"><span>${safe(item.applicant.split(/\s+/).slice(0,2).map(part=>part[0]).join('').toUpperCase())}</span><div><strong>${safe(item.applicant)} — ${safe(item.year)}</strong><small>${safe(item.id)} · ${safe(item.email)}</small></div></div></td><td><span class="directory-record-status ${statusClass(status)}">${safe(status)}</span></td><td><strong>${safe(item.year)}</strong></td><td>${safe(readableDate(item.submittedAt))}</td><td><span class="directory-completeness ${documents.complete?'complete':'incomplete'}">${documents.complete?'Complete':'Incomplete'} · ${documents.received}/${documents.required}</span></td><td><div class="directory-row-actions"><button type="button" data-directory-preview="${safe(item.id)}">Preview</button><button type="button" data-directory-record="${safe(item.id)}">Full record</button></div></td></tr>`;}).join('');
    document.querySelector('.directory-table-wrap').hidden=!records.length; empty.hidden=records.length>0; if(!records.length)setEmptyMessage(); renderPath();
  };
  const renderStatusFilters = () => { const base=baseRecords(); document.getElementById('directory-status-chips').innerHTML=statusOptions.map(status=>{const count=status==='All'?base.length:base.filter(item=>statusFor(item)===status).length;return `<button class="${state.status===status?'active':''}" type="button" data-directory-status="${safe(status)}">${safe(status)} <b>${count}</b></button>`;}).join(''); };
  const renderYearFilter = () => { const select=document.getElementById('directory-year-filter');const years=[...new Set(baseRecords().map(item=>item.year))].sort((a,b)=>b.localeCompare(a,undefined,{numeric:true}));select.innerHTML='<option value="all">All years</option>'+years.map(year=>`<option value="${safe(year)}" ${state.year===year?'selected':''}>${safe(year)}</option>`).join(''); };
  const renderPreview = () => {
    const record=state.submissions.find(item=>item.id===state.previewId); preview.hidden=!record; document.querySelector('.directory-content-layout').classList.toggle('preview-open',Boolean(record)); if(!record)return;
    const status=statusFor(record),documents=documentState(record),reasons=attentionReasons(record);
    document.getElementById('directory-preview-name').textContent=record.applicant; document.getElementById('directory-preview-ref').textContent=`${record.id} · ${record.form}`;
    document.getElementById('directory-preview-content').innerHTML=`<div class="directory-preview-badges"><span class="directory-record-status ${statusClass(status)}">${safe(status)}</span><span class="directory-completeness ${documents.complete?'complete':'incomplete'}">${documents.complete?'Complete':'Incomplete'} · ${documents.received}/${documents.required}</span></div><dl><div><dt>Institute</dt><dd>${safe(record.institute)}</dd></div><div><dt>Application year</dt><dd>${safe(record.year)}</dd></div><div><dt>Submitted</dt><dd>${safe(readableDate(record.submittedAt))}</dd></div><div><dt>Uploaded files</dt><dd>${record.files.length}</dd></div></dl><h3>Submission title</h3><p>${safe(record.title)}</p>${reasons.length?`<div class="directory-preview-attention"><strong>Needs attention</strong>${reasons.map(reason=>`<span>${safe(reason)}</span>`).join('')}</div>`:''}`;
  };
  const renderCommandCenter = () => {
    const active=state.submissions.filter(item=>!isArchived(item)),attention=active.filter(item=>attentionReasons(item).length);document.getElementById('directory-attention-count').textContent=attention.length;
    const groups=[['Pending',attention.filter(item=>statusFor(item)==='Pending').length],['Returned',attention.filter(item=>statusFor(item)==='Returned').length],['Incomplete',attention.filter(item=>!documentState(item).complete).length],['Overdue',attention.filter(item=>attentionReasons(item).includes('Overdue')).length]];
    document.getElementById('directory-attention-breakdown').innerHTML=groups.map(([label,count])=>`<span><b>${count}</b>${label}</span>`).join('');
    const activities=state.submissions.flatMap(record=>historyFor(record).map(item=>({...item,record}))).sort((a,b)=>new Date(b.at)-new Date(a.at)).slice(0,4);
    document.getElementById('directory-recent-activity').innerHTML=activities.map(item=>`<button type="button" data-directory-activity="${safe(item.record.id)}"><i></i><span><strong>${safe(item.action)}</strong><small>${safe(item.record.applicant)} · ${safe(readableDateTime(item.at))}</small></span></button>`).join('')||'<p>No recent activity yet.</p>';
    const archiveButton=document.getElementById('directory-show-archive');archiveButton.textContent=state.mode==='archive'?'Close archive':`Open archive (${state.submissions.filter(isArchived).length})`;archiveButton.classList.toggle('active',state.mode==='archive');
  };
  const render = () => { renderFormFolders();renderInstituteFolders();renderStatusFilters();renderYearFilter();renderRecords();renderPreview();renderCommandCenter(); };

  const visibleQuestions = record => (record.api.questions||[]).filter(question=>question.type!=='file'&&(!question.condition||record.answers?.[question.condition.id]===question.condition.value||record.visibleQuestionIds.includes(question.id)||String(record.answers?.[question.id]??'').trim()));
  const openRecord = id => {
    const record=state.submissions.find(item=>item.id===id);if(!record||!recordDialog)return;state.activeId=id;
    document.getElementById('directory-record-title').textContent=record.applicant;document.getElementById('directory-record-meta').textContent=`${record.id} · ${record.form} · Submitted ${readableDate(record.submittedAt)}`;
    const status=statusFor(record),documents=documentState(record);document.getElementById('directory-record-summary').innerHTML=`<article><span>Institute</span><strong>${safe(record.institute)}</strong></article><article><span>Application year</span><strong>${safe(record.year)}</strong></article><article><span>Status</span><strong>${safe(status)}</strong></article><article><span>Documents</span><strong>${documents.complete?'Complete':'Incomplete'} · ${documents.received}/${documents.required}</strong></article>`;
    let section='';document.getElementById('directory-answer-list').innerHTML=visibleQuestions(record).map(question=>{const heading=question.section!==section?`<h4>${safe(question.section||'Application details')}</h4>`:'';section=question.section;const answer=record.api.formatAnswer?record.api.formatAnswer(question,record.answers):normalizedAnswer(record.answers?.[question.id],record.answers,question);return `${heading}<article><span>Question ${safe(question.number)}</span><h5>${safe(question.label)}</h5><p>${safe(answer||'No answer provided')}</p></article>`;}).join('');
    document.getElementById('directory-document-list').innerHTML=record.files.length?record.files.map(file=>`<article><span>${safe((file.name?.split('.').pop()||'DOC').slice(0,4).toUpperCase())}</span><div><strong>${safe(file.name||'Uploaded document')}</strong><small>${safe(file.label)} · ${safe(readableSize(file.size))}</small></div><button type="button" data-directory-download="${safe(file.id)}" data-directory-submission="${safe(record.id)}">Download</button></article>`).join(''):'<div class="directory-no-documents"><span>—</span><strong>No documents uploaded</strong><p>This submission contains questionnaire answers only.</p></div>';
    document.getElementById('directory-history-list').innerHTML=historyFor(record).map(item=>`<article><i></i><div><strong>${safe(item.action)}</strong><p>${safe(item.note||'No additional note.')}</p><small>${safe(item.actor||'URC')} · ${safe(readableDateTime(item.at))}</small></div></article>`).join('');
    const archiveButton=document.getElementById('directory-archive-record'),archived=isArchived(record),canArchive=['Approved','Rejected','Completed'].includes(status);archiveButton.textContent=archived?'Restore from archive':'Archive completed record';archiveButton.disabled=!archived&&!canArchive;archiveButton.title=!canArchive?'Only completed decisions can be archived.':'';recordDialog.showModal();
  };
  const resetFilters = () => {state.query='';state.status='All';state.year='all';state.date='all';state.completeness='all';document.getElementById('directory-search').value='';document.getElementById('directory-date-filter').value='all';document.getElementById('directory-completeness-filter').value='all';};
  const loadSubmissions = async () => {
    const apis=[window.URCConferenceForm,window.URCPublicationForm].filter(Boolean);await Promise.allSettled(apis.map(api=>api.ensureDemoSubmissions?.()));
    state.submissions=[...(window.URCConferenceForm?.readSubmissions?.()||[]).map(response=>makeSubmission('Conference Subsidy',window.URCConferenceForm,response)),...(window.URCPublicationForm?.readSubmissions?.()||[]).map(response=>makeSubmission('Publication Award',window.URCPublicationForm,response))];
    document.getElementById('directory-file-count').textContent=state.submissions.length;document.getElementById('directory-total-applications').textContent=state.submissions.length;document.getElementById('directory-total-files').textContent=state.submissions.reduce((sum,item)=>sum+item.files.length,0);render();document.getElementById('insights-form-select')?.dispatchEvent(new Event('change'));
  };

  document.getElementById('directory-folders')?.addEventListener('click',event=>{const button=event.target.closest('[data-directory-form]');if(!button)return;state.mode='directory';state.form=button.dataset.directoryForm;state.institute='';state.previewId=null;resetFilters();render();});
  document.getElementById('directory-institutes')?.addEventListener('click',event=>{const button=event.target.closest('[data-directory-institute]');if(!button)return;state.institute=button.dataset.directoryInstitute;state.previewId=null;resetFilters();render();});
  const showRoot=()=>{state.mode='directory';state.form='';state.institute='';state.previewId=null;resetFilters();render();};document.getElementById('directory-show-all')?.addEventListener('click',showRoot);document.getElementById('directory-path-root')?.addEventListener('click',showRoot);
  document.getElementById('directory-open-attention')?.addEventListener('click',()=>{state.mode='attention';state.form='';state.institute='';state.previewId=null;resetFilters();render();document.querySelector('.directory-browser').scrollIntoView({behavior:'smooth'});});
  document.getElementById('directory-show-archive')?.addEventListener('click',()=>{if(state.mode==='archive')showRoot();else{state.mode='archive';state.form='';state.institute='';state.previewId=null;resetFilters();render();}});
  document.getElementById('directory-status-chips')?.addEventListener('click',event=>{const button=event.target.closest('[data-directory-status]');if(!button)return;state.status=button.dataset.directoryStatus;renderStatusFilters();renderRecords();renderPreview();});
  document.getElementById('directory-year-filter')?.addEventListener('change',event=>{state.year=event.target.value;renderRecords();renderPreview();});document.getElementById('directory-date-filter')?.addEventListener('change',event=>{state.date=event.target.value;renderRecords();renderPreview();});document.getElementById('directory-completeness-filter')?.addEventListener('change',event=>{state.completeness=event.target.value;renderRecords();renderPreview();});document.getElementById('directory-clear-filters')?.addEventListener('click',()=>{resetFilters();render();});
  document.getElementById('directory-search')?.addEventListener('input',event=>{state.query=event.target.value.trim();renderRecords();renderPreview();});document.getElementById('directory-sort')?.addEventListener('change',event=>{state.sort=event.target.value;renderRecords();});
  tableBody?.addEventListener('click',event=>{const previewButton=event.target.closest('[data-directory-preview]'),recordButton=event.target.closest('[data-directory-record]');if(previewButton){state.previewId=previewButton.dataset.directoryPreview;renderPreview();}if(recordButton)openRecord(recordButton.dataset.directoryRecord);});
  document.getElementById('directory-close-preview')?.addEventListener('click',()=>{state.previewId=null;renderPreview();});document.getElementById('directory-preview-full')?.addEventListener('click',()=>{if(state.previewId)openRecord(state.previewId);});document.getElementById('directory-recent-activity')?.addEventListener('click',event=>{const button=event.target.closest('[data-directory-activity]');if(button)openRecord(button.dataset.directoryActivity);});
  recordDialog?.querySelectorAll('[data-close-directory-record]').forEach(button=>button.addEventListener('click',()=>recordDialog.close()));
  document.getElementById('directory-archive-record')?.addEventListener('click',()=>{const record=state.submissions.find(item=>item.id===state.activeId);if(!record)return;const ids=archiveIds(),index=ids.indexOf(record.id),meta=readJSON('urcDirectoryArchiveMeta',{});if(index>=0){ids.splice(index,1);delete meta[record.id];}else{ids.push(record.id);meta[record.id]=new Date().toISOString();}saveArchive(ids);localStorage.setItem('urcDirectoryArchiveMeta',JSON.stringify(meta));recordDialog.close();state.previewId=null;render();});
  recordDialog?.addEventListener('click',async event=>{const button=event.target.closest('[data-directory-download]');if(!button)return;const record=state.submissions.find(item=>item.id===button.dataset.directorySubmission),entry=record?.files.find(file=>file.id===button.dataset.directoryDownload);if(!entry)return;button.disabled=true;button.textContent='Preparing…';try{const stored=await entry.api.getFile(entry.id);if(!stored?.blob)throw new Error();const extension=(stored.name||entry.name||'document').split('.').pop();const filename=`${cleanName(record.id)}_${cleanName(record.applicant)}_${cleanName(entry.label)}.${cleanName(extension)}`;const url=URL.createObjectURL(stored.blob),link=document.createElement('a');link.href=url;link.download=filename;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch{alert('This uploaded file is no longer available in this browser.');}finally{button.disabled=false;button.textContent='Download';}});
  tab?.addEventListener('click',loadSubmissions);loadSubmissions();
})();
