(() => {
  const schemaFor=form=>form.id==='publication-form'?window.URCPublicationForm:window.URCConferenceForm;
  const enabled=()=>window.URC_FEATURES?.formConsentGate===true;
  const consentQuestions=form=>(schemaFor(form)?.questions||[]).filter(q=>['agreement','privacyConsent'].includes(q.id));
  const selected=(form,id)=>form.querySelector(`input[name="${id}"]:checked`)?.value||'';
  function canProceed(form){return !enabled()||consentQuestions(form).length===2&&consentQuestions(form).every(q=>selected(form,q.id)===q.options[0]);}
  function showPendingProgress(form){
    if(canProceed(form))return false;
    document.getElementById('progress-label').textContent='0%';
    document.getElementById('progress-bar').style.width='0%';
    document.getElementById('progress-copy').textContent='Agree to the guidelines and privacy notice to begin.';
    return true;
  }
  window.URCFormConsent={canProceed,showPendingProgress};
  addEventListener('DOMContentLoaded',()=>{
    const form=document.querySelector('#conference-form, #publication-form');if(!form)return;
    const questionnaire=form.querySelector('[data-consent-questionnaire]');if(!questionnaire)return;
    const notice=form.querySelector('.notice-section'),status=document.createElement('p');
    status.className='consent-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');notice.append(status);
    function sync(){
      const accepted=canProceed(form);questionnaire.hidden=!accepted;questionnaire.disabled=!accepted;
      const declined=consentQuestions(form).some(q=>{const value=selected(form,q.id);return value&&value!==q.options[0];});
      status.hidden=!enabled()||accepted;status.classList.toggle('declined',declined);
      status.textContent=declined?'You chose not to agree. The questionnaire is hidden and cannot be submitted. Choose the agreement and consent options above if you wish to continue.':'Please agree to the application guidelines and privacy notice above to display the questionnaire.';
      showPendingProgress(form);
    }
    form.addEventListener('change',event=>{if(['agreement','privacyConsent'].includes(event.target.name))sync();});
    form.addEventListener('reset',()=>queueMicrotask(sync));
    form.addEventListener('submit',event=>{if(!canProceed(form)){event.preventDefault();event.stopImmediatePropagation();sync();status.scrollIntoView({block:'center',behavior:'smooth'});}},true);
    sync();
  });
})();
