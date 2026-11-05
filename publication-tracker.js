(() => {
  if(!window.URC_FEATURES?.publicationAwardWorkflow)return;
  const api=window.URCPublicationForm;
  const safe=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const email=String(window.urcSession?.email||'').toLowerCase();
  const labels={chair_review:'Department Chair review',dean_review:'Dean endorsement',urc_review:'URC document check',reviewer_review:'Reviewer evaluation',returned:'Needs correction',approved:'Approved',rejected:'Rejected'};
  const stages=[['submitted','Submitted'],['chair_review','Chair'],['dean_review','Dean'],['urc_review','URC'],['reviewer_review','Reviewers'],['final','Final decision']];
  const date=value=>new Intl.DateTimeFormat('en-PH',{dateStyle:'medium',timeStyle:'short'}).format(new Date(value));
  const workflows=()=>{try{const rows=JSON.parse(localStorage.getItem('urcPublicationWorkflowV1')||'[]');return Array.isArray(rows)?rows:[];}catch{return[];}};
  const mine=()=>api.readSubmissions().filter(s=>email&&String(s.email||'').toLowerCase()===email);
  document.getElementById('tracker-disabled').hidden=true;document.getElementById('tracker-content').hidden=false;document.getElementById('tracker-new').hidden=false;
  const sampleButton=document.getElementById('tracker-create-sample');
  const researchButton=document.getElementById('tracker-create-research-sample');
  document.getElementById('tracker-research-sample').hidden=!(window.URC_FEATURES?.publicationResearchSample&&window.URCSampleResearch16);
  // A small, self-contained PDF fixture; no applicant documents are used.
  function sampleDocument(){
    const stream='BT /F1 18 Tf 50 750 Td (SAMPLE - Publication Award) Tj /F1 11 Tf 0 -30 Td (Fictional applicant: Alex Reyes) Tj 0 -22 Td (Supporting document for workflow testing only.) Tj 0 -22 Td (This is not a published article or an award application.) Tj ET';
    const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`];
    let pdf='%PDF-1.4\n';const offsets=[0];objects.forEach((obj,i)=>{offsets.push(pdf.length);pdf+=`${i+1} 0 obj\n${obj}\nendobj\n`;});const xref=pdf.length;pdf+='xref\n0 6\n0000000000 65535 f \n';for(const offset of offsets.slice(1))pdf+=`${String(offset).padStart(10,'0')} 00000 n \n`;pdf+=`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;return new Blob([pdf],{type:'application/pdf'});
  }
  async function createSample(research16=false){
    if(!email)return;
    if(research16&&(!window.URC_FEATURES?.publicationResearchSample||!window.URCSampleResearch16))return;
    const button=research16?researchButton:sampleButton;
    button.disabled=true;const message=document.getElementById('tracker-message');message.textContent='';
    try{
      const existing=mine().find(s=>s.isSampleApplicant&&(research16?s.sampleKind==='research16':s.sampleKind!=='research16'));
      if(existing){document.getElementById('tracker-filter').value='all';render();message.textContent='Your sample application is already available. Its current progress has been kept.';return;}
      const id=`${research16?'PUB-SAMPLE16':'PUB-SAMPLE'}-${crypto.randomUUID().slice(0,8).toUpperCase()}`,now=new Date().toISOString();
      const submittedAt=new Date(Date.now()-2*86400000).toISOString(),chairAt=new Date(Date.now()-86400000).toISOString();
      const answers={agreement:'I understand and agree.',privacyConsent:'Yes, I understood and would like to proceed with the application.',feuAuthor:'Reyes, Alex M. (Sample Applicant)',feuAuthorSex:'Prefer not to say',feuAuthorInstitute:'IAS',feuAuthorStatus:'Regular Full Time (RFT)',feuAuthorDepartment:'Psychology (Undergraduate Studies)',addCoauthor:'No',academicTerm:'1 - First Semester',applicationYear:'2026',fullCitation:'[SAMPLE] Reyes, A. M. (2026). Student engagement in digital learning.',publicationType:'Research Article',indexCategory:'International Refereed',publicationYear:'2026-09-01',publisherJournal:'Sample Journal of Learning (fictional)',isbnIssn:'N/A - fictional sample',sdg:'4. Quality Education',doiLink:'https://example.com/sample-publication',feuFunded:'No',externallyFunded:'No',externalCollaborators:'No'};
      if(research16){answers.feuAuthor='Reyes, Alex M. (16-page Research Sample)';answers.fullCitation=`[SAMPLE] Reyes, A. M. (2026). ${window.URCSampleResearch16.title}: ${window.URCSampleResearch16.subtitle} [Fictional demonstration manuscript].`;answers.publisherJournal='Unpublished demonstration manuscript (fictional)';answers.doiLink='N/A - fictional demonstration; no DOI';}
      const blob=research16?new Blob([Uint8Array.from(atob(window.URCSampleResearch16.base64),c=>c.charCodeAt(0))],{type:'application/pdf'}):sampleDocument(),fileId=`${id}-publishedResearch`,file={id:fileId,name:research16?window.URCSampleResearch16.filename:'sample-publication.pdf',type:'application/pdf',size:blob.size};
      await api.putFile({...file,blob,uploadedAt:now});
      const submission={id,isSampleApplicant:true,sampleKind:research16?'research16':'correction',formId:api.FORM_ID,formTitle:api.FORM_TITLE,applicant:answers.feuAuthor,email,submittedAt,answers,files:{publishedResearch:[file]},visibleQuestionIds:api.questions.filter(q=>!q.condition).map(q=>q.id)};
      const record={id,isSampleApplicant:true,applicant:submission.applicant,email,institute:answers.feuAuthorInstitute,department:answers.feuAuthorDepartment,title:answers.fullCitation,submittedAt,stage:'returned',returnedFrom:'dean_review',dueAt:new Date(Date.now()+5*86400000).toISOString(),chair:{status:'Endorsed',note:'Sample endorsement for testing.',at:chairAt},dean:{status:'Pending',note:'',at:null},reviewers:[1,2,3].map(slot=>({slot,name:`Reviewer ${slot}`,vote:'Pending',note:'',at:null})),history:[{at:submittedAt,actor:submission.applicant,action:'Application submitted',note:'Fictional sample application created for testing.'},{at:chairAt,actor:'IAS Department Chair (Sample)',action:'Endorsed to Dean',note:'Sample application endorsed.'},{at:now,actor:'IAS Dean (Sample)',action:'Returned for correction',note:'Please complete the APA citation with the journal name, volume, issue, and page range. For this sample, use: [SAMPLE] Reyes, A. M. (2026). Student engagement in digital learning. Sample Journal of Learning, 1(1), 1-10. You may keep the sample PDF or replace it with a test document.'}]};
      if(research16){record.sampleKind='research16';record.stage='urc_review';record.returnedFrom=null;record.dean={status:'Endorsed',note:'Fictional endorsement for the 16-page print demonstration.',at:now};record.history.pop();record.history.push({at:now,actor:'IAS Dean (Sample)',action:'Endorsed to URC',note:'Fictional application with a 16-page study, ready for document and print-packet testing.'});}
      const keys=[api.SUBMISSIONS_KEY,'urcPublicationWorkflowV1','urcAdminSubmissions'],backup=keys.map(key=>[key,localStorage.getItem(key)]);
      try{api.saveSubmission(submission);const rows=workflows();rows.push(record);localStorage.setItem('urcPublicationWorkflowV1',JSON.stringify(rows));let queue=[];try{const stored=JSON.parse(localStorage.getItem('urcAdminSubmissions')||'[]');if(Array.isArray(stored))queue=stored;}catch{}queue.unshift({id,applicant:submission.applicant,email,department:answers.feuAuthorDepartment,category:'Publication Award',title:answers.fullCitation,submittedAt,status:'Pending',isSampleApplicant:true});localStorage.setItem('urcAdminSubmissions',JSON.stringify(queue));}catch(error){for(const[key,value]of backup){try{if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value);}catch{}}throw error;}
      document.getElementById('tracker-filter').value='all';render();message.textContent=research16?'16-page sample applicant created. Open Award workflow in admin, review this applicant, and choose Print complete PDF packet.':'Sample applicant created for your signed-in account. Choose Correct and resubmit to try the applicant process.';
    }catch(error){message.textContent='The sample could not be saved. Check browser storage and try again.';console.error(error);}finally{button.disabled=false;}
  }
  sampleButton.addEventListener('click',()=>createSample());
  researchButton.addEventListener('click',()=>createSample(true));
  function render(){
    const workflow=workflows(),filter=document.getElementById('tracker-filter').value;
    const rows=mine().map(submission=>({submission,record:workflow.find(r=>r.id===submission.id)})).filter(({record})=>filter==='all'||filter==='returned'&&record?.stage==='returned'||filter==='complete'&&['approved','rejected'].includes(record?.stage)||filter==='active'&&!['returned','approved','rejected'].includes(record?.stage));
    document.getElementById('tracker-count').textContent=`${rows.length} application${rows.length===1?'':'s'}`;
    sampleButton.textContent=mine().some(s=>s.isSampleApplicant&&s.sampleKind!=='research16')?'Show my sample application':'Create sample application';
    researchButton.textContent=mine().some(s=>s.sampleKind==='research16')?'Show my 16-page sample':'Create 16-page sample applicant';
    document.getElementById('tracker-list').innerHTML=rows.length?rows.map(({submission:s,record:r})=>{
      const stage=r?.stage||'chair_review',history=r?.history||[];
      const lastReturn=[...history].reverse().find(h=>h.action==='Returned for correction');
      const current=stage==='returned'?r.returnedFrom:stage;
      const active=['approved','rejected'].includes(stage)?5:stages.findIndex(([id])=>id===current);
      const files=Object.values(s.files||{}).flatMap(f=>Array.isArray(f)?f:f?[f]:[]);
      const publicHistory=history.filter(h=>!/^Voted /.test(h.action)&&h.action!=='Reviewer 3 required');
      return `<article class="tracker-card"><header><div><small>${safe(s.id)} · Submitted ${date(s.submittedAt)}</small><h2>${safe(s.answers?.fullCitation||'Publication Award application')}</h2><small>${safe(s.answers?.feuAuthorInstitute||'')} · ${safe(s.answers?.feuAuthorDepartment||'')}</small></div><span class="tracker-status ${stage}">${labels[stage]||'In progress'}</span></header><ol class="tracker-steps">${stages.map(([,label],i)=>`<li class="${i<active?'done':i===active?'current':''}">${i+1}. ${label}</li>`).join('')}</ol>${stage==='returned'?`<section class="tracker-correction"><h3>Correction requested</h3><p>${safe(lastReturn?.note||'Please review your application and supporting documents.')}</p><small>${safe(lastReturn?.actor||'Staff')}${lastReturn?.at?' · '+date(lastReturn.at):''}</small><p><a class="tracker-button" href="publication-award.html?edit=${encodeURIComponent(s.id)}">Correct and resubmit →</a></p></section>`:''}<details><summary>Submitted files (${files.length})</summary><div class="tracker-files">${files.map(f=>`<button type="button" data-file="${safe(f.id)}">Download ${safe(f.name)}</button>`).join('')||'<p>No files submitted.</p>'}</div></details><details><summary>Application history</summary><ol class="tracker-history">${publicHistory.map(h=>`<li><strong>${safe(h.action)}</strong><br><small>${safe(h.actor)} · ${date(h.at)}</small>${h.action==='Returned for correction'?`<p>${safe(h.note)}</p>`:''}</li>`).join('')||'<li>Application received. Awaiting Department Chair review.</li>'}</ol></details></article>`;
    }).join(''):'<div class="tracker-empty"><h2>No applications to show</h2><p>Applications submitted using your signed-in email will appear here.</p></div>';
    document.querySelectorAll('.tracker-card').forEach((card,index)=>{const submission=rows[index].submission;card.querySelector('h2').nextElementSibling.textContent=`${api.instituteFor(submission.answers)} · ${submission.answers?.feuAuthorDepartment||''}`;if(submission.isSampleApplicant){const badge=document.createElement('span');badge.className='tracker-sample-badge';badge.textContent='FICTIONAL SAMPLE APPLICANT';card.querySelector('header>div').prepend(badge);}});
  }
  document.getElementById('tracker-filter').addEventListener('change',render);
  addEventListener('storage',render);addEventListener('focus',render);
  document.getElementById('tracker-list').addEventListener('click',async event=>{const button=event.target.closest('[data-file]');if(!button)return;
    const allowed=mine().some(s=>Object.values(s.files||{}).flatMap(f=>Array.isArray(f)?f:f?[f]:[]).some(f=>f.id===button.dataset.file));if(!allowed)return;
    button.disabled=true;try{const file=await api.getFile(button.dataset.file);if(!file)throw Error();const url=URL.createObjectURL(file.blob),link=document.createElement('a');link.href=url;link.download=file.name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch{document.getElementById('tracker-message').textContent='This file is no longer available in this browser.';}finally{button.disabled=false;}
  });render();
})();
