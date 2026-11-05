(() => {
  const api=window.URCPublicationForm;
  if(!api)return;
  const date=value=>new Intl.DateTimeFormat('en-PH',{dateStyle:'medium',timeStyle:'short'}).format(new Date(value));

  // Draw the summary at print resolution using browser fonts, including Unicode author names.
  // The uploaded PDF pages below are copied as PDF pages, preserving their original page size.
  async function makeSummary(record,submission,options,attachments){
    const width=794,height=1123,margin=54,bottom=1058,scale=3,canvases=[];
    const formal=window.URC_FEATURES?.publicationFormalPrintTheme!==false;
    let canvas,ctx,y;
    function page(){
      canvas=document.createElement('canvas');canvas.width=width*scale;canvas.height=height*scale;ctx=canvas.getContext('2d');ctx.scale(scale,scale);ctx.fillStyle='#fff';ctx.fillRect(0,0,width,height);ctx.fillStyle='#075438';ctx.font='bold 11px Arial';ctx.fillText('FEU UNIVERSITY RESEARCH CENTER',margin,37);ctx.strokeStyle='#dce5df';ctx.beginPath();ctx.moveTo(margin,48);ctx.lineTo(width-margin,48);ctx.stroke();y=80;canvases.push(canvas);
    }
    const simplePage=page;
    page=function(){
      simplePage();if(!formal)return;
      ctx.fillStyle='#fff';ctx.fillRect(0,0,width,79);
      ctx.fillStyle='#075438';ctx.fillRect(margin,24,54,54);
      ctx.fillStyle='#f1ce58';ctx.font='bold 19px Georgia';ctx.fillText('FEU',margin+7,58);
      ctx.fillStyle='#075438';ctx.font='bold 19px Georgia';ctx.fillText('FAR EASTERN UNIVERSITY',margin+70,43);
      ctx.font='11px Arial';ctx.fillText('UNIVERSITY RESEARCH CENTER',margin+70,63);
      ctx.fillStyle='#bf982f';ctx.fillRect(margin,89,width-margin*2,2);
      ctx.font='9px Arial';ctx.fillStyle='#607466';ctx.textAlign='right';ctx.fillText('PUBLICATION AWARD  |  APPLICATION RECORD',width-margin,108);ctx.textAlign='left';y=142;
    };
    function lines(text,maxWidth,font){
      ctx.font=font;const result=[];
      for(const paragraph of String(text??'').replace(/\r/g,'').split('\n')){
        let current='';for(const word of paragraph.split(/\s+/)){
          if(ctx.measureText((current?current+' ':'')+word).width<=maxWidth){current+=(current?' ':'')+word;continue;}
          if(current){result.push(current);current='';}
          for(const char of word){if(ctx.measureText(current+char).width>maxWidth){result.push(current);current='';}current+=char;}
        }result.push(current);
      }return result;
    }
    function text(value,{size=12,bold=false,color='#263b30',after=9,indent=0}={}){
      const font=`${bold?'bold ':''}${size}px Arial`,leading=size*1.5;
      for(const line of lines(value,width-2*margin-indent,font)){if(y+leading>bottom)page();ctx.font=font;ctx.fillStyle=color;ctx.fillText(line,margin+indent,y);y+=leading;}y+=after;
    }
    function heading(value){if(y+72>bottom)page();y+=12;if(formal){ctx.fillStyle='#edf3ef';ctx.fillRect(margin,y-17,width-margin*2,33);ctx.fillStyle='#bf982f';ctx.fillRect(margin,y-17,3,33);}text(value,{size:14,bold:true,color:'#075438',after:16,indent:formal?12:0});}
    function keepTogether(estimatedHeight){if(estimatedHeight<bottom-80&&y+estimatedHeight>bottom)page();}
    page();text('Publication Award',{size:25,bold:true,color:'#075438',after:0});text('Application and supporting documents',{size:16,after:15});
    text(`Reference: ${record.id}`,{bold:true});text(`Applicant: ${submission.applicant}`);text(`Email: ${submission.email}`);text(`Submitted: ${date(submission.submittedAt)}`);text(`Current stage: ${options.stageLabel}`);text(`Institute: ${record.institute}`);text(`Department: ${record.department}`);
    heading('Packet contents');text('Application answers, review information, and processing history appear first. All pages from the uploaded PDFs follow in the order shown below.',{color:'#607466'});
    for(const item of attachments)text(`${item.name} - ${item.kind==='pdf'?`${item.pages} PDF page(s), included in full`:item.kind==='image'?'Image included as one page':'Original embedded in packet; download and print separately'}`,{size:11});
    if(!attachments.length)text('No uploaded documents are recorded for this application.');
    if(options.directorNotes?.length){heading('Private director notes');for(const note of options.directorNotes){keepTogether(45+lines(note.text||'',width-2*margin-12,'11px Arial').length*16.5);text(note.text||'',{size:11,after:2});text(`${note.actor||'URC Director'} - ${date(note.at)}`,{size:9,color:'#607466',after:10});}}
    heading('Application answers');
    for(const question of api.questions){
      if(question.type==='file')continue;
      const answer=api.formatAnswer(question,submission.answers);
      if(question.condition&&!submission.visibleQuestionIds?.includes(question.id)&&!answer.trim())continue;
      const label=`${question.number}. ${question.label}`,value=answer||'No answer provided';keepTogether((lines(label,width-2*margin,'bold 12px Arial').length+lines(value,width-2*margin-12,'12px Arial').length)*18+12);text(label,{bold:true,after:2});text(value,{after:10,indent:12});
    }
    heading('Reviewer decisions');
    if(options.hideDecisions)text('Reviewer decisions are hidden until you submit your evaluation.');
    else for(const reviewer of record.reviewers||[]){keepTogether(34+lines(reviewer.note||'No comment yet.',width-2*margin-12,'12px Arial').length*18);text(`${reviewer.name}: ${reviewer.vote}`,{bold:true,after:2});text(reviewer.note||'No comment yet.',{indent:12,after:12});}
    heading('Processing history');
    for(const event of options.history||[]){keepTogether(40+lines(event.note||'',width-2*margin-12,'11px Arial').length*16.5);text(`${event.action} - ${event.actor}`,{bold:true,after:2});text(date(event.at),{size:10,color:'#607466',after:2});if(event.note)text(event.note,{size:11,indent:12,after:10});}
    return canvases.map((item,index)=>{const context=item.getContext('2d');context.save();context.setTransform(scale,0,0,scale,0,0);context.font='10px Arial';context.fillStyle='#738378';if(formal){context.fillStyle='#bf982f';context.fillRect(margin,height-53,width-2*margin,1);context.fillStyle='#075438';context.font='9px Arial';context.fillText('URC • Publication Award • For authorized processing',margin,height-34);context.textAlign='right';context.fillText(`Application summary ${index+1} of ${canvases.length}`,width-margin,height-34);}else context.fillText(`Application summary ${index+1} of ${canvases.length}`,margin,height-30);context.restore();return item;});
  }

  async function build(record,submission,options={}){
    if(!window.PDFLib)throw Error('The PDF tools did not load. Refresh the page and try again.');
    const {PDFDocument}=window.PDFLib,attachments=[];
    // Load and validate all uploads before producing any downloadable packet.
    for(const question of api.questions.filter(q=>q.type==='file')){
      const raw=submission.files?.[question.id],files=Array.isArray(raw)?raw:raw?[raw]:[];
      for(const descriptor of files){
        const stored=await api.getFile(descriptor.id);
        if(!stored?.blob)throw Error(`The uploaded file "${descriptor.name}" is unavailable. Restore or upload it again before making a complete packet.`);
        const bytes=new Uint8Array(await stored.blob.arrayBuffer()),name=stored.name||descriptor.name,type=stored.type||descriptor.type||stored.blob.type||'application/octet-stream';
        const item={name,type,bytes,kind:'other',pages:0};
        if(/\.pdf$/i.test(name)||type==='application/pdf'){
          try{item.document=await PDFDocument.load(bytes);item.pages=item.document.getPageCount();if(!item.pages)throw Error();item.kind='pdf';}
          catch{throw Error(`The PDF "${name}" could not be included. It may be password-protected or damaged. Upload an unlocked, readable copy and try again.`);}
        }else if(/image\/(png|jpeg)/i.test(type)||/\.(png|jpe?g)$/i.test(name)){item.kind='image';item.pages=1;}
        attachments.push(item);
      }
    }
    const packet=await PDFDocument.create();packet.setTitle(`${record.id} - Publication Award complete packet`);packet.setAuthor('FEU University Research Center');
    const summary=await makeSummary(record,submission,options,attachments);
    for(const canvas of summary){const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw Error('The application summary could not be rendered.');const image=await packet.embedPng(await blob.arrayBuffer());packet.addPage([595.28,841.89]).drawImage(image,{x:0,y:0,width:595.28,height:841.89});canvas.width=canvas.height=0;}
    const manifest=[],embeddedNames=new Map();
    for(const item of attachments){
      const firstPage=packet.getPageCount()+1;
      if(item.kind==='pdf'){const pages=await packet.copyPages(item.document,item.document.getPageIndices());for(const page of pages)packet.addPage(page);}
      else if(item.kind==='image'){
        let image;try{image=/\.png$/i.test(item.name)||item.type==='image/png'?await packet.embedPng(item.bytes):await packet.embedJpg(item.bytes);}catch{throw Error(`The image "${item.name}" could not be read. Upload a valid PNG or JPEG and try again.`);}
        const page=packet.addPage([595.28,841.89]),fit=image.scaleToFit(523,770);page.drawImage(image,{x:(595.28-fit.width)/2,y:(841.89-fit.height)/2,width:fit.width,height:fit.height});
      }
      // Keep the original bytes embedded as well, including non-printable Office uploads.
      const duplicate=(embeddedNames.get(item.name)||0)+1;embeddedNames.set(item.name,duplicate);
      await packet.attach(item.bytes,duplicate===1?item.name:`${duplicate}-${item.name}`,{mimeType:item.type,description:'Original applicant upload'});
      manifest.push({name:item.name,kind:item.kind,pages:item.pages,firstPage:item.pages?firstPage:null});
    }
    const bytes=await packet.save();return{bytes,summaryPages:summary.length,totalPages:packet.getPageCount(),attachments:manifest};
  }

  async function open(record,submission,options){
    const popup=window.open('','_blank');if(!popup){alert('Allow the packet preview window to open, then try again.');return;}
    const doc=popup.document;doc.title='Preparing complete Publication Award packet';
    const style=doc.createElement('style');style.textContent='body{margin:0;font-family:Arial,sans-serif;color:#17392a;background:#f2f5f3}header{padding:20px 24px;background:white;border-bottom:1px solid #d6e1da}h1{margin:0 0 10px;font-size:20px}p{font-size:13px;line-height:1.6}nav{display:flex;gap:10px;flex-wrap:wrap}a{display:inline-block;padding:10px 14px;border-radius:8px;color:white;background:#075438;text-decoration:none;font-size:13px}iframe{display:block;width:100%;height:calc(100vh - 180px);border:0}.error{color:#9e4339}';doc.head.append(style);
    const header=doc.createElement('header'),title=doc.createElement('h1'),status=doc.createElement('p'),nav=doc.createElement('nav');title.textContent='Complete Publication Award packet';status.textContent='Preparing application details and all uploaded PDF pages…';status.setAttribute('role','status');status.id='packet-status';header.append(title,status,nav);doc.body.replaceChildren(header);
    try{
      const result=await build(record,submission,options);if(popup.closed)return;
      const url=URL.createObjectURL(new Blob([result.bytes],{type:'application/pdf'}));
      const extras=result.attachments.filter(item=>item.kind==='other');
      status.textContent=`${result.totalPages} pages total: ${result.summaryPages} application-summary pages and ${result.totalPages-result.summaryPages} supporting-document pages.`+(extras.length?` ${extras.length} non-PDF/image file(s) are embedded as originals and must be downloaded and printed separately: ${extras.map(item=>item.name).join(', ')}.`:' All uploaded PDF pages are included.');
      const download=doc.createElement('a');download.href=url;download.download=`${record.id}-complete-packet.pdf`;download.textContent='Download complete PDF';download.id='packet-download';
      const print=doc.createElement('a');print.href=url;print.target='_blank';print.rel='noopener';print.textContent='Open PDF to print';
      nav.append(download,print);const preview=doc.createElement('iframe');preview.src=url;preview.title='Complete application PDF packet';doc.body.append(preview);popup.addEventListener('pagehide',()=>URL.revokeObjectURL(url),{once:true});
    }catch(error){if(!popup.closed){status.className='error';status.textContent=error.message||'The complete packet could not be prepared. Please try again.';}}
  }
  window.URCPublicationPacket={build,open};
})();
