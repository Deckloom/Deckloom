const outlineHistory=[];
let hideNoticeTimer;
function dismissHideNotice(){
  clearTimeout(hideNoticeTimer);$('hide-notice').hidden=true;
}
function showHideNotice(group){
  $('hide-message').textContent=group.length===1?group[0].name+' hidden':group.length+' chapters hidden';
  $('hide-notice').hidden=false;
  hideNoticeTimer=setTimeout(dismissHideNotice,7000);
}
$('undo-hide').onclick=()=>$('undo-outline').click();
function resetOutlineHistory(){
  dismissHideNotice();
  outlineHistory.length=0;$('undo-outline').disabled=true;
}
function rememberOutline(){
  dismissHideNotice();
  outlineHistory.push({order:chapters.map(c=>c.file),parents:parentPairs(),hidden:[...hiddenFiles]});
  if(outlineHistory.length>50)outlineHistory.shift();
  $('undo-outline').disabled=false;
}
$('undo-outline').onclick=()=>{
  dismissHideNotice();
  const state=outlineHistory.pop();
  if(!state)return;
  readParents(state.parents);hiddenFiles=new Set(state.hidden);
  applyOrder(state.order,true);saveOutline();saveHidden();renderBookmarks();setMode(reading);
  $('undo-outline').disabled=!outlineHistory.length;
};

function installPrivateLookup(doc){
  const area=doc.createElement('section');
  area.id='private-lookup';
  area.innerHTML='<h2>Private slide lookup</h2><label>Search slides <input type="search"></label><p role="status"></p><select size="4" aria-label="Matching slides" style="max-width:100%"></select><img alt="Slide preview" hidden style="max-width:100%;max-height:14rem;object-fit:contain"><pre style="white-space:pre-wrap"></pre><button id="lookup-show">Show to audience</button> <button id="lookup-return">Return to talk</button>';
  doc.querySelector('#practice').before(area);
  const input=area.querySelector('input'),results=area.querySelector('select'),show=area.querySelector('#lookup-show');
  function preview(){
    const p=results.selectedIndex<0?null:pages[Number(results.value)];
    area.querySelector('pre').textContent=p?presenterPreview(p,false):'';
    const image=area.querySelector('img'),media=p?.body.querySelector('img,video[poster]');
    const path=media?.getAttribute('poster') || media?.getAttribute('src') || (p && backgroundPath(p));
    image.hidden=!path;if(path)image.src=path;else image.removeAttribute('src');
    show.disabled=!p;
  }
  doc.refreshLookup=()=>{
    doc.lookupPages=pages;
    const q=input.value.trim().toLocaleLowerCase();
    results.replaceChildren();
    if(q)pages.forEach((p,i)=>{
      if((p.chapter.name+' '+p.title+' '+p.body.textContent).toLocaleLowerCase().includes(q))
        results.add(new Option((i+1)+' · '+p.chapter.name+' · '+p.title,String(i)));
    });
    if(results.length)results.selectedIndex=0;
    results.hidden=!results.length;area.querySelector('p').textContent=q?results.length+' matching slides':'';
    preview();
  };
  input.oninput=doc.refreshLookup;results.onchange=preview;
  show.onclick=()=>{
    if(results.selectedIndex<0)return;
    const i=Number(results.value),q=input.value.trim().toLocaleLowerCase();
    const step=pages[i].groups.findIndex(group=>group.some(el=>el.textContent.toLocaleLowerCase().includes(q)))+1;
    if(i===index && !returnPoint && step!==pages[i].step){
      returnPoint={page:pages[i],step:pages[i].step};$('resume').hidden=false;
    }
    jump(i,true,step);presenter.focus();
  };
  area.querySelector('#lookup-return').onclick=()=>{$('resume').click();presenter.focus()};
  doc.refreshLookup();
}

function timingLibraryKey(){
  return 'deckloom-slide-times:'+JSON.stringify([!collection || !!collection.embedded,collection?.root || $('book').textContent]);
}
function saveChapterTimings(run){
  const times=new Map(readSetting(run.libraryKey) || []);
  for(const [page,row] of run.rows)times.set(page.markId,row.ms);
  writeSetting(run.libraryKey,[...times]);
}
function backgroundPath(page){
  const bg=page.settings['data-background-image'] || page.settings['data-background'];
  return bg && !CSS.supports('color',bg)?page.resolve(bg):'';
}
// Check the browser's ability to decode local content without starting playback.
function probeResource(kind,url,signal){
  return new Promise(resolve=>{
    const image=kind==='image',captions=kind==='track';
    const node=image?new Image():document.createElement(captions?'video':kind);
    let timer,finished=false;
    function finish(error){
      if(finished)return;
      finished=true;clearTimeout(timer);signal.removeEventListener('abort',cancel);
      const width=node.naturalWidth || node.videoWidth,height=node.naturalHeight || node.videoHeight;
      node.onerror=node.onloadeddata=null;
      node.removeAttribute('src');node.replaceChildren();
      if(!image)node.load();
      resolve({error,width,height});
    }
    const cancel=()=>finish('Check canceled');
    if(signal.aborted){cancel();return}
    signal.addEventListener('abort',cancel,{once:true});
    timer=setTimeout(()=>finish('Timed out while loading'),8000);
    if(image){
      node.src=url;
      node.decode().then(()=>finish(),()=>finish('Cannot decode image'));
    }else if(captions){
      const track=document.createElement('track');
      track.onload=()=>finish();track.onerror=()=>finish('Cannot read captions');
      track.src=url;node.append(track);track.track.mode='hidden';
    }else{
      node.muted=true;node.preload='auto';node.playsInline=true;
      node.onerror=()=>finish('Cannot play '+kind+' in this browser (damaged file or unsupported format)');
      node.onloadeddata=()=>finish(kind==='video'&&!node.videoWidth?'No video picture detected':null);
      node.src=url;node.load();
    }
  });
}
async function inspectSlideMedia(page,cache,signal){
  const issues=new Set(),warnings=new Set(),sizes=new Map();
  async function inspect(kind,url,raw,role,node){
    if(signal.aborted)return;
    const label=raw&&!isBundled(raw)?raw:role;
    if(isRemote(url)){warnings.add('Requires internet · '+label);return}
    if(!isBundled(url)){issues.add('Local media unavailable · '+(raw||role));return}
    if(!['image','audio','video','track'].includes(kind)){warnings.add('Embedded page needs a manual check · '+label);return}
    const key=kind+':'+url;
    if(!cache.has(key))cache.set(key,probeResource(kind,url,signal));
    const result=await cache.get(key);
    if(result.error)issues.add(result.error+' · '+label);
    if(result.width && node)sizes.set(node,result);
  }
  for(const node of page.body.querySelectorAll('img,video,audio,source,track,iframe')){
    const name=node.localName,kind=name==='source'?node.parentElement.localName:name;
    const nested=!node.hasAttribute('src') && (node.querySelector('source') || node.hasAttribute('srcdoc'));
    const raw=originalPaths.get(node)||{};
    if(!nested)await inspect(['img','picture'].includes(kind)?'image':kind,
      node.getAttribute('src') || '',raw.src,name,name==='source'?node.parentElement:node);
    if(node.hasAttribute('poster'))await inspect('image',node.getAttribute('poster'),raw.poster,'video poster');
  }
  const bg=backgroundPath(page);
  if(bg)await inspect('image',bg,page.settings['data-background-image']||page.settings['data-background'],'slide background');
  else if(!page.card.style.backgroundColor){
    const image=typography[$('theme').value]?.image;
    if(image)await inspect('image',image,null,'theme background');
  }
  return {issues:[...issues],warnings:[...warnings],sizes};
}
function checkStage(width,height,label){
  const frame=document.createElement('iframe');
  frame.setAttribute('sandbox','allow-same-origin');frame.setAttribute('aria-hidden','true');frame.tabIndex=-1;
  frame.style.cssText='position:fixed;left:-20000px;top:0;visibility:hidden;border:0;pointer-events:none';
  frame.style.width=width+'px';frame.style.height=height+'px';
  document.body.append(frame);
  const doc=frame.contentDocument;
  for(const attr of document.documentElement.attributes){
    if(attr.name.startsWith('data-'))doc.documentElement.setAttribute(attr.name,attr.value);
  }
  doc.documentElement.style.cssText=document.documentElement.style.cssText;
  for(const sheet of document.querySelectorAll('head style'))doc.head.append(sheet.cloneNode(true));
  doc.body.className='presenting';
  const stage=doc.createElement('div');stage.style.cssText='width:100vw;height:100vh';doc.body.append(stage);
  return {frame,stage,label};
}
function checkFit(page,sizes,stages){
  // Strip resource URLs before mounting. Layout checks never need to reload a video or iframe.
  const template=document.createElement('template');
  const copy=template.content.ownerDocument.importNode(page.card,true);
  copy.hidden=false;copy.removeAttribute('id');copy.style.removeProperty('--photo');
  const originals=page.card.querySelectorAll('img,video');
  copy.querySelectorAll('img,video').forEach((node,i)=>{
    const original=originals[i],result=sizes.get(original);
    const w=result?.width||original.naturalWidth||original.videoWidth;
    const h=result?.height||original.naturalHeight||original.videoHeight;
    if(w&&h){
      if(!node.hasAttribute('width')&&!node.hasAttribute('height'))node.width=w;
      if(!node.style.aspectRatio)node.style.aspectRatio=w+' / '+h;
    }
  });
  copy.querySelectorAll('script,style,object,embed,source,track').forEach(el=>el.remove());
  for(const el of copy.querySelectorAll('*')){
    for(const a of [...el.attributes])if(/^on/i.test(a.name)||['src','srcset','srcdoc','poster','autoplay'].includes(a.name))el.removeAttribute(a.name);
    if(el.classList.contains('fragment'))el.classList.add('visible');
  }
  const overflows=[];
  for(const {stage,label} of stages){
    const card=copy.cloneNode(true);stage.replaceChildren(card);
    if([card,...card.querySelectorAll('pre,table')].some(el=>el.scrollHeight>el.clientHeight+2||el.scrollWidth>el.clientWidth+2))overflows.push(label);
  }
  return overflows;
}

const isRemote=path=>/^(https?:)?\/\//i.test(path);
const isBundled=path=>/^(blob:|data:)/i.test(path);
let checkedMedia=new Map();
$('check-map').onclick=()=>{$('check-dialog').close();openChapterMap(checkedMedia)};
const checkIcons={
  Chapters:'<path d="M12 5C9 3 6 3 2 4v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-4-1-7-1-10 1Zm0 0v15"/>',
  Slides:'<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M12 17v4m-4 0h8"/>',
  Images:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1.5"/><path d="m3 17 5-5 4 4 4-6 5 7"/>',
  Videos:'<rect x="2" y="5" width="14" height="14" rx="3"/><path d="m16 10 6-4v12l-6-4"/>',
  Audio:'<path d="M9 17V6l11-3v11M9 10l11-3"/><ellipse cx="6" cy="18" rx="3" ry="2.5"/><ellipse cx="17" cy="15" rx="3" ry="2.5"/>',
  Embeds:'<path d="m7 7-5 5 5 5m10-10 5 5-5 5m-4-13-3 16"/>',
  Fragments:'<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5m-18 5 9 5 9-5"/>'
};
$('check-talk').onclick=()=>{
  $('check-map').hidden=true;
  const dialog=$('check-dialog');
  $('check-stats').replaceChildren(...Object.entries(presentationCounts()).map(([label,count])=>{
    const tile=document.createElement('div'),term=document.createElement('dt'),value=document.createElement('dd'),icon=document.createElement('span');
    icon.setAttribute('aria-hidden','true');icon.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+checkIcons[label]+'</svg>';
    term.append(icon,label);value.textContent=count;tile.append(term,value);return tile;
  }));
  dialog.showModal();runPresentationCheck();
};
$('close-check').onclick=()=>$('check-dialog').close();
let scanController;
$('check-dialog').onclose=()=>{if(!$('check-dialog').open)scanController?.abort()};
$('check-again').onclick=runPresentationCheck;
async function runPresentationCheck(){
  scanController?.abort();
  const controller=scanController=new AbortController(),signal=controller.signal;
  const report=$('check-results'),status=$('check-status'),progress=$('check-progress');
  const mediaFindings=new Map(),cache=new Map(),stages=[];
  let affected=0;
  $('check-map').hidden=true;$('broken-slides').replaceChildren();$('check-empty').hidden=true;
  $('check-other').hidden=true;$('check-other').open=false;
  report.replaceChildren();status.textContent='Checking visible slides…';
  progress.max=Math.max(1,pages.length);progress.value=0;progress.hidden=false;
  try{
    stages.push(checkStage(innerWidth,innerHeight,'this screen'));
    for(const [w,h,label] of [[1280,720,'16∶9 projector'],[1024,768,'4∶3 projector']]){
      if(innerWidth!==w||innerHeight!==h)stages.push(checkStage(w,h,label));
    }
    for(const [i,page] of pages.entries()){
      if(signal.aborted)return;
      status.textContent='Checking slide '+(i+1)+' of '+pages.length+' · '+page.chapter.name;
      const {issues,warnings,sizes}=await inspectSlideMedia(page,cache,signal);
      if(signal.aborted)return;
      for(const warning of page.directiveWarnings)warnings.push(page.chapter.file+' · '+warning);
      const overflow=checkFit(page,sizes,stages);
      if(overflow.length)warnings.push('Content overflows · '+overflow.join(', '));
      const openSlide=()=>{
        $('check-dialog').close();if($('map').open)$('map').close();
        jump(pages.indexOf(page),true);
      };
      if(issues.length){
        mediaFindings.set(page,issues);
        const tile=document.createElement('button');tile.className='broken-slide';
        const info=document.createElement('span'),location=document.createElement('small'),title=document.createElement('strong');
        location.textContent='Slide '+(i+1)+' · '+page.chapter.name;title.textContent=page.title;
        info.append(location,title);
        for(const issue of issues){const reason=document.createElement('span');reason.textContent=issue;info.append(reason)}
        const preview=mapPreview(page);
        if(preview.classList.contains('photo'))preview.classList.remove('photo');
        const image=preview.querySelector('img');
        if(image){
          image.remove();
          if(!preview.textContent)preview.textContent='Missing preview';
        }
        tile.append(preview,info);tile.onclick=openSlide;
        const edit=document.createElement('button');edit.textContent='Edit slide '+(i+1);
        edit.onclick=()=>{openSlide();if($('source-pane').hidden)$('edit-source').click();$('source-text').focus()};
        const row=document.createElement('div');row.className='broken-row';row.append(tile,edit);$('broken-slides').append(row);
      }
      if(issues.length || warnings.length)affected++;
      if(warnings.length){
        $('check-other').hidden=false;$('check-other').open=true;
        const button=document.createElement('button');button.textContent=(i+1)+' · '+page.chapter.name+' · '+page.title;
        button.onclick=openSlide;
        const row=document.createElement('section'),list=document.createElement('ul');
        for(const warning of warnings){const li=document.createElement('li');li.textContent=warning;list.append(li)}
        row.append(button,list);report.append(row);
      }
      progress.value=i+1;
      if(i%8===0)await new Promise(resolve=>setTimeout(resolve,0));
    }
    if(signal.aborted)return;
    checkedMedia=mediaFindings;$('check-map').hidden=!checkedMedia.size;
    $('check-empty').hidden=!!checkedMedia.size;
    $('check-empty').lastChild.textContent=cache.size?'Local media passed the startup check.':'No local media to check.';
    $('check-empty').querySelector('svg').style.display=cache.size?'':'none';
    status.textContent=pages.length+' slides checked · '+(affected?affected+' with findings':'No issues found');
  }catch(err){
    if(!signal.aborted)status.textContent='Check interrupted. '+err.message;
  }finally{
    for(const {frame} of stages)frame.remove();
    if(scanController===controller)progress.hidden=true;
  }
}

async function exportHandout(reveals){
  if(!pages.length || sourceDrafts.size){setupMessage('Open a visible slide and finish any paused edit before exporting.');return}
  const button=$('handout');button.disabled=true;
  const doc=document.implementation.createHTMLDocument($('book').textContent);
  doc.documentElement.lang='en';
  const meta=doc.createElement('meta');meta.name='viewport';meta.content='width=device-width, initial-scale=1';doc.head.append(meta);
  const css=doc.createElement('style');css.textContent='body{font:18px/1.5 system-ui;color:#182321;margin:auto;padding:1rem;max-width:60rem}article{padding:1.5rem 0;border-bottom:1px solid #aaa;overflow-wrap:anywhere}img,video{display:block;max-width:100%;max-height:70vh;margin:auto}pre{white-space:pre-wrap}table{border-collapse:collapse}td,th{border:1px solid;padding:.4em}@media print{article{break-after:page}}';doc.head.append(css);
  const encoded=new Map(),keep=new Set('a p br hr h1 h2 h3 h4 h5 h6 strong b em i u s del code pre blockquote ol ul li table thead tbody tr th td img video audio source track figure figcaption sub sup'.split(' '));
  async function url(path){
    if(!path)return '';
    if(isRemote(path) || /^#/.test(path))return path;
    if(/^data:(image|video|audio)\//i.test(path))return path;
    if(!path.startsWith('blob:'))return '';
    if(!encoded.has(path))encoded.set(path,fetch(path).then(r=>r.blob()).then(dataUrl));
    return encoded.get(path);
  }
  async function append(node,parent){
    if(node.nodeType===3){parent.append(node.textContent);return}
    if(!reveals && node.classList?.contains('fragment'))return;
    if(node.nodeType!==1 || node.matches('script,style,template,object,embed,input,button,textarea,[hidden]'))return;
    if(node.matches('iframe')){
      const path=node.getAttribute('src');
      if(path && isRemote(path)){const a=doc.createElement('a');a.href=path;a.textContent=node.title || 'Open embedded media';parent.append(a)}
      return;
    }
    let dest=parent;
    if(keep.has(node.localName)){
      dest=doc.createElement(node.localName);parent.append(dest);
      for(const key of ['alt','colspan','rowspan','kind','srclang','label'])if(node.hasAttribute(key))dest.setAttribute(key,node.getAttribute(key));
      for(const key of ['src','poster','href']){
        if(!node.hasAttribute(key))continue;
        const path=await url(node.getAttribute(key));if(path)dest.setAttribute(key,path);
      }
      if(node.matches('video,audio'))dest.controls=true;
    }
    for(const child of node.childNodes)await append(child,dest);
  }
  try{
    let last;
    for(const page of [...pages]){
      if(last!==page.chapter){const h=doc.createElement('h2');h.textContent=page.chapter.name;doc.body.append(h);last=page.chapter}
      const article=doc.createElement('article');
      const bg=await url(backgroundPath(page));
      if(bg){const image=doc.createElement('img');image.alt='Slide background';image.src=bg;article.append(image)}
      await append(page.body,article);doc.body.append(article);
    }
    const a=document.createElement('a'),objectURL=URL.createObjectURL(new Blob(['<!doctype html>\n',doc.documentElement.outerHTML],{type:'text/html;charset=utf-8'}));
    a.href=objectURL;a.download='Deckloom-handout.html';a.click();setTimeout(()=>URL.revokeObjectURL(objectURL),30000);
    setupMessage('Audience handout exported.');
  }catch(err){setupMessage('Handout export failed. '+err.message)}finally{button.disabled=false}
};

async function staticSlides(reveals=true,worksheet=false){
  const output=document.implementation.createHTMLDocument($('book').textContent);
  output.documentElement.lang=document.documentElement.lang;
  for(const a of document.documentElement.attributes){
    if(a.name==='style' || a.name.startsWith('data-'))output.documentElement.setAttribute(a.name,a.value);
  }
  const policy=output.createElement('meta');
  policy.httpEquiv='Content-Security-Policy';policy.content="script-src 'none'; object-src 'none'; frame-src 'none'; base-uri 'none'";
  output.head.prepend(policy);
  const viewport=output.createElement('meta');viewport.name='viewport';viewport.content='width=device-width,initial-scale=1';output.head.append(viewport);
  for(const style of document.querySelectorAll('head style')){
    const copy=style.cloneNode(true);
    if(style.id==='author-style')copy.textContent=chapters.filter(c=>!c.excluded).map(c=>c.css).join('\n');
    output.head.append(copy);
  }
  const style=output.createElement('style');
  style.textContent='body{display:block;height:auto;margin:0}.card{width:100%;height:auto;min-height:100vh;margin:0;border-radius:0}.card .fragment{opacity:1!important;visibility:visible!important}*,*::before,*::after{animation:none!important;transition:none!important}@page{size:320mm 180mm;margin:0}@media print{html,body{width:320mm}*{print-color-adjust:exact;-webkit-print-color-adjust:exact}.card{height:180mm;min-height:0;break-inside:avoid;break-after:page;overflow:hidden}.card:last-child{break-after:auto}}';
  if(worksheet)style.textContent+='.worksheet-space{flex:none;height:20%;margin-top:4%;background:repeating-linear-gradient(transparent 0 calc(1.7em - 1px),currentColor calc(1.7em - 1px) 1.7em);opacity:.5}';
  output.head.append(style);
  const encoded=new Map();
  function portable(path){
    if(!path?.startsWith('blob:'))return path;
    if(!encoded.has(path))encoded.set(path,fetch(path).then(r=>r.blob()).then(dataUrl));
    return encoded.get(path);
  }
  for(const page of [...pages]){
    const card=page.card.cloneNode(true);card.hidden=false;card.removeAttribute('tabindex');
    // Remove private nodes before embedding any local media, even after a live reveal.
    card.querySelectorAll('script,object,embed,template,[hidden]').forEach(el=>el.remove());
    if(!reveals)card.querySelectorAll('.fragment').forEach(el=>el.remove());
    const comments=document.createTreeWalker(card,NodeFilter.SHOW_COMMENT),remove=[];
    while(comments.nextNode())remove.push(comments.currentNode);
    for(const n of remove)n.remove();
    if(worksheet){
      const space=output.createElement('div');space.className='worksheet-space';card.append(space);
    }
    for(const node of card.querySelectorAll('iframe')){
      const url=node.getAttribute('src'),link=output.createElement('a');
      link.textContent=node.title || 'Open embedded media';
      if(url && /^https?:/i.test(url))link.href=url;
      node.replaceWith(link);
    }
    for(const node of [card,...card.querySelectorAll('*')]){
      node.removeAttribute('data-source-path');
      for(const attr of [...node.attributes])if(/^on/i.test(attr.name))node.removeAttribute(attr.name);
      for(const attr of ['src','poster','href'])if(node.hasAttribute(attr)){
        const url=node.getAttribute(attr);if(/^javascript:/i.test(url.trim()))node.removeAttribute(attr);
        else if(url.startsWith('blob:'))node.setAttribute(attr,await portable(url));
      }
      if(node.matches('video,audio')){node.removeAttribute('autoplay');node.controls=true}
      if(node.classList.contains('fragment')){node.classList.add('visible');node.removeAttribute('aria-hidden')}
    }
    const bg=backgroundPath(page);
    if(bg?.startsWith('blob:'))card.style.setProperty('--photo','url('+JSON.stringify(await portable(bg))+')');
    output.body.append(card);
  }
  return '<!doctype html>\n'+output.documentElement.outerHTML;
}
async function exportStaticSlides(format,reveals){
  const button=$(format),pdf=format!=='static-html';
  if(!pages.length || sourceDrafts.size){setupMessage('Open a visible slide and finish any paused edit before exporting.');return}
  button.disabled=true;setupMessage('Preparing slides…');
  let frame;
  try{
    const html=await staticSlides(reveals,format==='worksheet');
    if(pdf){
      frame=document.createElement('iframe');frame.title='Printable slides';
      frame.style.cssText='position:fixed;left:-20000px;top:0;width:1280px;height:720px;border:0';
      const ready=new Promise(resolve=>frame.onload=resolve);
      frame.srcdoc=html;document.body.append(frame);await ready;
      await Promise.all([...frame.contentDocument.images].map(img=>img.decode().catch(()=>{})));
      await frame.contentDocument.fonts.ready;
      frame.contentWindow.addEventListener('afterprint',()=>frame.remove(),{once:true});
      setupMessage('Choose Save as PDF in the print dialog.');frame.contentWindow.print();
    }else{
      const url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'})),a=document.createElement('a');
      a.download=($('book').textContent || 'Presentation')+'.html';a.href=url;a.click();
      setTimeout(()=>URL.revokeObjectURL(url),30000);setupMessage('Static HTML exported.');
    }
  }catch(err){frame?.remove();setupMessage('Export failed. '+err.message)}finally{button.disabled=false}
}
const exportFormats={
  'static-html':{description:'A single HTML page with the designed slides, without Deckloom controls.',action:'Download HTML'},
  'static-pdf':{description:'One slide per page. Choose Save as PDF in the print dialog.',action:'Print or save PDF'},
  handout:{description:'Readable HTML grouped by chapter, with images and links.',action:'Download handout'},
  worksheet:{description:'Printable slides with space to write answers. Choose Save as PDF in the print dialog.',action:'Print or save PDF'},
  'export-talk':{private:true,run:exportEditable,description:'An editable HTML file with Markdown, local media and presentation settings.',action:'Download private copy'},
  'export-index':{index:true,run:exportIndex,description:'deckloom-index.md stores presentation lists and settings for the folder.',action:'Download index'},
  'export-setup':{index:true,run:exportSetup,description:'A Markdown backup of this presentation’s settings and arrangement.',action:'Download setup'}
};
const saveDialog=$('save-dialog'),revealChoice=$('include-reveals');
function reviewExport(id){
  const spec=id==='export-index' && collection?.playlists?.has(collection.current)?
    {...exportFormats[id],description:'Markdown playlist with presentation-only slides, notes, chapter references and settings.',action:'Download playlist'}:exportFormats[id];
  const audience=!spec.private && !spec.index;
  $('export-name').textContent=$(id).textContent.trim();
  $('export-description').textContent=spec.description;
  $('export-confirm').textContent=spec.action;
  $('export-confirm').disabled=$(id).disabled || audience && (!pages.length || !!sourceDrafts.size);
  $('reveal-choice').hidden=!audience;
  const rows=[
    ['Visible slides ('+pages.length+')',!spec.index],
    ['Reveal content',!!spec.private || (audience && revealChoice.checked)],
    ['Private speaker notes',!!spec.private || id==='export-index' && collection?.playlists?.has(collection.current)],
    ['Hidden chapters ('+chapters.filter(c=>c.excluded).length+')',!!spec.private],
    ['Chapter file list & bookmarks',!audience]
  ];
  $('privacy-list').replaceChildren(...rows.map(([label,include])=>{
    const row=document.createElement('div'),state=document.createElement('strong');
    state.textContent=include?'✓ Included':'Excluded';
    row.append(label,state);return row;
  }));
  $('privacy-note').textContent=spec.private?'Keep this copy private. Anyone with the file can read notes and hidden material.':
    spec.index?'Keep this with your Markdown. File names, order, saved positions, bookmarks and theme settings can identify content.':
    !pages.length?'Restore a chapter to export visible slides.':sourceDrafts.size?'Finish the paused edit before exporting.':
    revealChoice.checked?'All reveals are visible, including answers. Review links and media before sharing.':
    'Only fragments are removed. Check for answers in ordinary text, other slides, links and media before sharing.';
}
function selectExport(id){
  saveDialog.dataset.format=id;
  for(const button of $('export-choices').children){
    if(exportFormats[button.id])button.setAttribute('aria-pressed',String(button.id===id));
  }
  revealChoice.checked=id!=='worksheet';
  reviewExport(id);
}
$('save-menu').onclick=()=>{selectExport('static-html');saveDialog.showModal()};
$('export-choices').addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(!button)return;
  if(!Object.hasOwn(exportFormats,button.id)){saveDialog.close();return}
  selectExport(button.id);
  if(innerWidth<=750)$('export-review').scrollIntoView({block:'nearest'});
},true);
revealChoice.onchange=()=>reviewExport(saveDialog.dataset.format);
$('export-confirm').onclick=()=>{
  const id=saveDialog.dataset.format,include=revealChoice.checked;
  saveDialog.close();
  if(id==='handout')exportHandout(include);
  else if(exportFormats[id].run)exportFormats[id].run();
  else exportStaticSlides(id,include);
};
