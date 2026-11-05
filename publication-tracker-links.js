(() => {
  if (!window.URC_FEATURES?.publicationAwardWorkflow) return;
  const target=document.querySelector('.publication-intro') || document.querySelector('#researcher-dashboard .portal-hero .portal-container');
  if(target){const link=document.createElement('a');link.href='publication-tracker.html';link.textContent='Track my Publication Award applications →';link.style.cssText='display:inline-block;margin-top:18px;padding:12px 16px;border-radius:9px;background:#075438;color:white;text-decoration:none;font-weight:700;font-size:.8rem';target.appendChild(link);}
  const success=document.querySelector('#success-dialog>div');
  if(success){const link=document.createElement('a');link.href='publication-tracker.html';link.textContent='Track my application';success.prepend(link);}
})();
