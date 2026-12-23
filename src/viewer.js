const $ = id => document.getElementById(id);
const shellTemplate=document.documentElement.cloneNode(true);
shellTemplate.querySelector('#embedded-deck').textContent='';
let presenter=null;
let activeFiles=demo;
let assetFiles=null;
const small = matchMedia('(max-width:750px)');
const themes = {
  Parchment:['#ece6d9','#342e25','#805123','#fffaf0','Georgia,serif','Sepia Parchment'],
  Midnight:['#101625','#e6e9ff','#a9b5ff','#1a2235','system-ui','Midnight Navy & Lavender'],
  Forest:['#dfebe1','#1c392c','#286449','#f6fbf3','Georgia,serif','Pale Sage & Pine'],
  Blueprint:['#143456','#edf7ff','#92e2ff','#1b456c','monospace','Blue Drafting Paper'],
  Editorial:['#e8e7e4','#201d1c','#a32f3d','#fffefd','Georgia,serif','Crimson & Ivory Editorial'],
  Ember:['#291e20','#fff3df','#ffc584','#382827','Georgia,serif','Charcoal & Amber'],
  Fjord:['#e2edf2','#243d52','#236183','#f8fcff','system-ui','Glacier Blue & Slate'],
  Orchid:['#f0e5f4','#462c4d','#864997','#fffaff','Georgia,serif','Lilac & Plum Serif'],
  Terminal:['#111a16','#e0ffdf','#8eeea3','#19251e','monospace','Green Phosphor Terminal'],
  Ink:['#eee','#111','#333','#fff','system-ui','Black Ink on White'],
  Museum:['#ded9ce','#292822','#74472f','#fffdf6','Georgia,serif','Framed Gallery Ivory'],
  Bauhaus:['#eadfc9','#202324','#a52e1f','#fff5dc','system-ui','Brick Red Bauhaus'],
  Observatory:['#101426','#f6f0dc','#ffcf75','#19243a','Georgia,serif','Gold on Night Sky'],
  Notebook:['#eee4c9','#27344b','#854132','#fffbed','Georgia,serif','Cream Ruled Notebook'],
  'Coral Reef':['#d6eeeb','#12383b','#a23438','#f5fffb','system-ui','Seafoam & Coral'],
  Marquee:['#1a101a','#fff2dd','#ffca78','#302033','Georgia,serif','Gold-Trimmed Theater'],
  Newsprint:['#d9d7cf','#22221e','#6b342f','#f4f2e9','Georgia,serif','Italic Newsprint'],
  Arcade:['#1a1031','#faf0ff','#73eadf','#2a1942','monospace','Violet Neon Arcade'],
  'Alpine Atlas':['#d8e4d7','#1b352d','#356148','#f5f8eb','system-ui','Sage Dot-Grid Atlas'],
  'Solar Flare':['#251819','#fff1d2','#ffb361','#3b2421','system-ui','Burnt Orange Sunset'],
  Abyss:['#041118','#d6f9fa','#60ddd7','#08232d','system-ui','Deep Ocean Teal'],
  Obsidian:['#101113','#f1f0eb','#c4cbd0','#191b1e','system-ui','Obsidian & Brushed Silver'],
  Blackthorn:['#150c17','#f8e2ee','#f397bb','#291524','Georgia,serif','Black Plum & Wild Rose'],
  Nocturne:['#060d20','#edf0ff','#82aaff','#101b35','Georgia,serif','Moonlit Cobalt'],
  Evergreen:['#09130f','#e3eedb','#afcd86','#14261d','Georgia,serif','Dark Spruce & Lichen']
};
const themeIcons={Parchment:'📜',Midnight:'🌙',Forest:'🌿',Blueprint:'📐',Editorial:'🖋️',Ember:'🔥',Fjord:'🧊',Orchid:'🌸',Terminal:'🟩',Ink:'⚫',Museum:'🏛️',Bauhaus:'🧱',Observatory:'🔭',Notebook:'📒','Coral Reef':'🪸',Marquee:'🎭',Newsprint:'📰',Arcade:'👾','Alpine Atlas':'🏔️','Solar Flare':'🌅',Abyss:'🌊',Obsidian:'🪨',Blackthorn:'🌹',Nocturne:'🌌',Evergreen:'🌲'};
const fontChoices={sans:'system-ui,sans-serif',serif:'Georgia,serif',mono:'monospace'};
const textAlignments=['left','center','right'];
let typography={};
const paddingLimit=unit=>unit==='px'?240:20;
function validPadding(value,unit){
  return ['%','px'].includes(unit) && Number.isFinite(value) && value>=0 && value<=paddingLimit(unit);
}
function validateTypography(styles){
  if(!styles || typeof styles!=='object' || Array.isArray(styles))throw Error('Invalid theme typography.');
  for(const [name,v] of Object.entries(styles)){
    if(!Object.hasOwn(themes,name) || !v || !['default',...Object.keys(fontChoices)].includes(v.font) ||
       !['default','600','700','900'].includes(v.weight) || !['default','underline','glow'].includes(v.effect) ||
       (v.image!=null && (typeof v.image!=='string' || !/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(v.image))) ||
       (v.padding!=null && !validPadding(v.padding,v.paddingUnit)) ||
       (v.align!=null && v.align!=='default' && !textAlignments.includes(v.align)) ||
       (v.background!=null && !/^#[0-9a-f]{6}$/i.test(v.background)) ||
       (v.color!==null && !/^#[0-9a-f]{6}$/i.test(v.color)))throw Error('Invalid theme typography.');
  }
}
function showAlignment(group,value){
  group.dataset.value=value;
  for(const button of group.children)button.setAttribute('aria-pressed',String(button.value===value));
}
function bindAlignment(group,choose){
  group.onclick=e=>{
    const button=e.target.closest('button');
    if(button){showAlignment(group,button.value);choose(button.value)}
  };
}
function editTypography(){
  const name=$('theme').value,style=typography[name];
  showAlignment($('theme-align'),style?.align ?? 'default');
  $('padding-unit').value=style?.paddingUnit==='px'?'px':'%';
  $('media-padding').max=paddingLimit($('padding-unit').value);
  $('media-padding').value=style?.padding ?? 3.5;
  $('slide-font').value=style?.font ?? 'default';$('bold-weight').value=style?.weight ?? 'default';
  $('bold-effect').value=style?.effect ?? 'default';
  const accent=themes[name][2];
  $('bold-color').value=style?.color ?? (accent.length===4?accent.replace(/[0-9a-f]/gi,c=>c+c):accent);
  const panel=themes[name][3];
  $('slide-background').value=style?.background ?? (panel.length===4?panel.replace(/[0-9a-f]/gi,c=>c+c):panel);
  $('reset-background').disabled=!style?.background;
  $('clear-theme-image').disabled=!style?.image;
  paintTheme(name);
}
function updatePadding(){
  const name=$('theme').value,unit=$('padding-unit').value,amount=$('media-padding').valueAsNumber;
  if(!validPadding(amount,unit))return;
  const style=typography[name] ??= {font:'default',weight:'default',effect:'default',color:null};
  style.padding=amount;style.paddingUnit=unit;
  paintTheme(name);
}
$('media-padding').oninput=updatePadding;
$('media-padding').onchange=()=>{
  const field=$('media-padding');
  if(!field.value || !field.validity.valid)editTypography();
};
$('padding-unit').oninput=()=>{
  const field=$('media-padding'),unit=$('padding-unit').value;
  const scale=Math.min(innerWidth,innerHeight)/100;
  field.max=paddingLimit(unit);
  field.value=Math.min(Number(field.max),Math.round(Number(field.value)*(unit==='px'?scale:10/scale))/(unit==='px'?1:10));
  updatePadding();
};
for(const id of ['theme-align','slide-font','bold-weight','bold-effect','bold-color','slide-background']){
  $(id).oninput=()=>{
    const name=$('theme').value;
    typography[name]={...typography[name],align:$('theme-align').dataset.value,font:$('slide-font').value,weight:$('bold-weight').value,effect:$('bold-effect').value,
      background:id==='slide-background'?$('slide-background').value:typography[name]?.background ?? null,
      color:id==='bold-color'?$('bold-color').value:typography[name]?.color ?? null};
    editTypography();
  };
}
bindAlignment($('theme-align'),()=>$('theme-align').oninput());
$('typography').onpointerenter=$('typography').onfocusin=()=>paintTheme($('theme').value);
$('reset-background').onclick=()=>{
  const style=typography[$('theme').value];if(style)delete style.background;editTypography();
};
$('reset-type').onclick=()=>{
  const name=$('theme').value,background=typography[name]?.background;
  const {image,padding,paddingUnit}=typography[name] || {};
  if(background || image || padding!=null)typography[name]={background,image,padding,paddingUnit,font:'default',weight:'default',effect:'default',color:null};
  else delete typography[name];
  editTypography();
};
function storeThemeImage(name,image){
  const style=typography[name] ??= {font:'default',weight:'default',effect:'default',color:null};
  if(image)style.image=image;else delete style.image;
  try{
    if(image)localStorage.setItem('deckloom-theme-image:'+name,image);
    else localStorage.removeItem('deckloom-theme-image:'+name);
    $('theme-image-status').textContent=image?'Background image saved.':'Background image removed.';
  }catch{$('theme-image-status').textContent='Updated for this session. Export setup to keep it.'}
  editTypography();
}
function loadThemeImages(){
  for(const name of Object.keys(themes)){
    try{
      const image=localStorage.getItem('deckloom-theme-image:'+name);
      if(image && typography[name]?.image===undefined){
        typography[name] ??= {font:'default',weight:'default',effect:'default',color:null};
        typography[name].image=image;
      }
    }catch{}
  }
}
loadThemeImages();
$('clear-theme-image').onclick=()=>storeThemeImage($('theme').value,null);
$('theme-image').onchange=async e=>{
  const [file]=e.target.files,name=$('theme').value;e.target.value='';
  if(!file)return;
  const image=new Image(),url=URL.createObjectURL(file);
  try{
    image.src=url;await image.decode();
    const scale=Math.min(1,1600/image.naturalWidth,1600/image.naturalHeight);
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
    canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
    storeThemeImage(name,canvas.toDataURL('image/webp',.82));
  }catch{$('theme-image-status').textContent='This image could not be opened.'}finally{URL.revokeObjectURL(url)}
};
function paintTheme(name){
  const values=themes[name] || themes.Parchment;
  ['surface','ink','accent','panel','display'].forEach((key,i)=>document.documentElement.style.setProperty('--'+key,values[i]));
  const root=document.documentElement,style=typography[name];
  root.style.colorScheme=luminance(values[0])<luminance(values[1])?'dark':'light';
  if(textAlignments.includes(style?.align))root.dataset.themeAlign=style.align;
  else root.removeAttribute('data-theme-align');
  root.style.setProperty('--media-padding',style?.padding!=null?style.padding+(style.paddingUnit==='px'?'px':'vmin'):'');
  root.style.setProperty('--theme-align',textAlignments.includes(style?.align)?style.align:'');
  root.toggleAttribute('data-font',!!fontChoices[style?.font]);
  root.style.setProperty('--custom-font',fontChoices[style?.font] || '');
  if(fontChoices[style?.font])root.style.setProperty('--display',fontChoices[style.font]);
  root.style.setProperty('--bold-weight',style?.weight!=='default'?style?.weight || '':'');
  root.style.setProperty('--bold-color',style?.color || '');
  root.toggleAttribute('data-slide-background',!!style?.background);
  root.style.setProperty('--slide-background',style?.background || '');
  for(const button of $('theme-options').children)button.style.backgroundColor=typography[button.value]?.background || themes[button.value][3];
  root.toggleAttribute('data-theme-image',!!style?.image);
  root.style.setProperty('--theme-image',style?.image?'url('+JSON.stringify(style.image)+')':'none');
  root.dataset.boldEffect=style?.effect || 'default';
  root.dataset.theme=name;
  document.documentElement.style.setProperty('--photo-accent',values[2]);
  $('theme-preview').querySelector('h1').textContent=values[5];
}
function applyTheme(name){
  $('theme').value=name;editTypography();
  requestAnimationFrame(()=>document.querySelectorAll('#viewport .fit-card:not([hidden])').forEach(fitHeadings));
  for(const button of $('theme-options').children)button.setAttribute('aria-pressed',String(button.value===name));
  try {localStorage.setItem('chapterbook-theme',name)} catch {}
}
for(const [id,theme] of Object.entries(themes)){
  const label=themeIcons[id]+' '+theme[5];$('theme').add(new Option(label,id));
  const b=document.createElement('button');b.value=id;b.textContent=themeIcons[id];b.setAttribute('aria-label',theme[5]);b.title=theme[5];
  const sample=document.createElement('span');sample.textContent='Aa';sample.style.fontFamily=theme[4];
  sample.setAttribute('aria-hidden','true');b.append(sample);
  b.style.backgroundColor=theme[3];b.style.color=theme[1];b.style.borderInlineStart='6px solid '+theme[2];
  b.onpointerenter=b.onfocus=()=>paintTheme(id);
  b.onclick=()=>applyTheme(id);$('theme-options').append(b);
}
function luminance(hex){
  let rgb=hex.slice(1);
  if(rgb.length===3)rgb=[...rgb].map(c=>c+c).join('');
  const channels=rgb.match(/../g).map(pair=>{
    const v=parseInt(pair,16)/255;
    return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
  });
  return .2126*channels[0]+.7152*channels[1]+.0722*channels[2];
}
function sortPalette(){
  const grid=$('theme-options');
  const contrast=button=>{
    const theme=themes[button.value],ink=luminance(theme[1]),paper=luminance(typography[button.value]?.background || theme[3]);
    return (Math.max(ink,paper)+.05)/(Math.min(ink,paper)+.05);
  };
  grid.append(...[...grid.children].sort((a,b)=>contrast(b)-contrast(a) || a.title.localeCompare(b.title)));
}
const settingsScroll=$('settings-scroll'),settingsNav=$('theme-sections');
function markSettingsSection(id){
  for(const button of settingsNav.children){
    if(button.dataset.pane===id)button.setAttribute('aria-current','location');
    else button.removeAttribute('aria-current');
  }
}
function syncSettingsSection(){
  const top=settingsScroll.getBoundingClientRect().top+24;
  let section=settingsScroll.firstElementChild;
  for(const next of settingsScroll.children){
    if(next.getBoundingClientRect().top>top)break;
    section=next;
  }
  if(settingsScroll.scrollTop+settingsScroll.clientHeight>=settingsScroll.scrollHeight-1)section=settingsScroll.lastElementChild;
  markSettingsSection(section.id);
}
settingsScroll.addEventListener('scroll',syncSettingsSection);
for(const button of settingsNav.children)button.onclick=()=>{
  const section=$(button.dataset.pane);
  settingsScroll.scrollTop+=section.getBoundingClientRect().top-settingsScroll.getBoundingClientRect().top-12;
  syncSettingsSection();
};
$('theme-options').onpointerleave=()=>paintTheme($('theme').value);
$('theme-options').onfocusout=e=>{if(!$('theme-options').contains(e.relatedTarget))paintTheme($('theme').value)};
$('theme-picker').onclick=()=>{
  openBreakSettings();updateMotionPreviewButtons();sortPalette();
  $('theme-dialog').showModal();settingsScroll.scrollTop=0;syncSettingsSection();
  settingsNav.firstElementChild.focus({preventScroll:true});
};
$('theme-dialog').onclose=()=>paintTheme($('theme').value);
function closeOnBackdrop(dialog){
  let startedOutside=false;
  function onBackdrop(e){
    const r=dialog.getBoundingClientRect();
    return e.target===dialog && (e.clientX<r.left || e.clientX>=r.right || e.clientY<r.top || e.clientY>=r.bottom);
  }
  dialog.addEventListener('pointerdown',e=>{startedOutside=e.isPrimary && e.button===0 && onBackdrop(e)});
  dialog.addEventListener('pointercancel',()=>{startedOutside=false});
  dialog.addEventListener('click',e=>{
    if(startedOutside && onBackdrop(e))dialog.close();
    startedOutside=false;
  });
}
closeOnBackdrop($('theme-dialog'));
closeOnBackdrop($('map'));

$('close-themes').onclick=()=>$('theme-dialog').close();
const defaultTheme='Forest';
let saved=defaultTheme;
try {saved=localStorage.getItem('chapterbook-theme') || saved} catch {}
applyTheme(Object.hasOwn(themes,saved)?saved:defaultTheme);
$('theme').onchange=e=>applyTheme(e.target.value);

let pages=[], chapters=[], index=0, reading=false, blobs=new Map(), navChapter=-1;
let lastSidebarPage=null;
function revealSidebarPage(page){
  const railPane=$('rail-scroll');
  if(!page || !railPane.clientHeight || $('search').value.trim())return;
  const nav=$('chapters');
  let row=nav.querySelector('[data-slide="'+index+'"]');
  for(let chapter=page.chapter;!row && chapter;chapter=chapter.parent){
    row=nav.querySelector('.chapter-row[data-index="'+chapters.indexOf(chapter)+'"]');
  }
  if(!row)return;
  const top=railPane.getBoundingClientRect().top+railPane.clientTop;
  const bounds=row.getBoundingClientRect();
  const below=bounds.bottom-(top+railPane.clientHeight);
  if(bounds.top<top)railPane.scrollTop+=Math.floor(bounds.top-top);
  else if(below>0)railPane.scrollTop+=Math.ceil(below);
}
function rail(open){
  $('shell').classList.toggle('rail-closed',!open);$('menu').setAttribute('aria-expanded',open);
  if(open)revealSidebarPage(pages[index]);
}
rail(!small.matches);
small.onchange=e=>rail(!e.matches);
$('menu').onclick=()=>rail($('shell').classList.contains('rail-closed'));
function attrs(raw){
  const t=document.createElement('template');
  t.innerHTML='<i '+raw+'></i>';
  // An unclosed attribute quote can leave the template without a start tag.
  const element=t.content.firstElementChild;
  if(!element)return null;
  return Object.fromEntries([...element.attributes].map(a=>[a.name,a.value]));
}
function protectFences(source){
  const blocks=[];
  const lines=source.split('\n');
  for(let i=0;i<lines.length;i++){
    const fence=lines[i].match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if(!fence || (fence[1][0]==='`' && fence[2].includes('`')))continue;
    const start=i;
    const end=new RegExp('^ {0,3}'+fence[1][0]+'{'+fence[1].length+',}[ \\t]*$');
    while(i+1<lines.length){i++;if(end.test(lines[i]))break}
    blocks.push(lines.slice(start,i+1).join('\n'));
    lines[start]='\u0001code'+(blocks.length-1)+'\u0002';
    lines.fill(null,start+1,i+1);
  }
  return {text:lines.filter(line=>line!==null).join('\n'),
    restore:text=>text.replace(/\u0001code(\d+)\u0002/g,(_,n)=>blocks[n])};
}
function splitSlides(source,options){
  const comments=[];
  const held=source.replace(/<!--[\s\S]*?-->/g,s=>{if(options.markers?.includes(s))return s;comments.push(s);return '\u0001comment'+(comments.length-1)+'\u0002'});
  const breaks=new RegExp('(?:'+options.separator+')|(?:'+options.verticalSeparator+')','gm');
  const chunks=[];
  const major=new RegExp(options.separator,"my");
  let start=0,miniChapter=0;
  for(const match of held.matchAll(breaks)){
    major.lastIndex=match.index;
    chunks.push({body:held.slice(start,match.index),after:match[0],miniChapter});
    if(major.test(held))miniChapter++;
    start=match.index+match[0].length;
  }
  chunks.push({body:held.slice(start),after:'',miniChapter});
  return chunks.map(({body,after,miniChapter})=>({after,miniChapter,body:body.replace(/\u0001comment(\d+)\u0002/g,(_,n)=>comments[n])}));
}
function optionsFrom(header,options){
  if(options.fixed)return;
  for(const key of ['separator','verticalSeparator']){
    const match=header.match(new RegExp('^'+key+':\\s*(.+)$','m'));
    if(match)options[key]=match[1].trim().replace(/^(["'])(.*)\1$/,'$2');
  }
}
function chapterResolver(name,resolve){
  const dir=name.split('/').slice(0,-1).map(encodeURIComponent).join('/');
  return dir?raw=>resolve(/^(?:[a-z][a-z\d+.-]*:|\/|#)/i.test(raw)?raw:dir+'/'+raw):resolve;
}
const originalPaths=new WeakMap();
function parseChapter(source,options,resolve,doc=document){
  source=source.replace(/\r\n?/g,'\n');
  const original=source;source=source.replace(/^\uFEFF/,'');
  let name='',cover='';
  source=source.replace(/^---[ \t]*\n([\s\S]*?)\n---[ \t]*(?:\n|$)/,(block,header)=>{
    if(!/^\s*(?:#[^\n]*\n\s*)*[\w-]+:[^\n]*/.test(header))return block;
    optionsFrom(header,options);
    cover=(header.match(/^cover:[ \t]*(.*)$/mi)?.[1] || '').trim().replace(/^(["'])(.*)\1$/,'$2');
    name=(header.match(/^name:[ \t]*(.*)$/m)?.[1] || '').trim().replace(/^(["'])(.*)\1$/,'$2');
    return ''});
  let offset=original.length-source.length;
  const fenced=protectFences(source);
  source=fenced.text;
  const hiddenParts=[];
  source=source.replace(/<!-- hidden: [\s\S]*? -->/g,raw=>{
    hiddenParts.push(raw);return '\u0001hidden'+(hiddenParts.length-1)+'\u0002';
  });
  let css='';const styles=[];
  source=source.replace(/<style\b[^>]*>([\s\S]*?)<\/style>/gi,(raw,s)=>{css+=s+'\n';styles.push(raw);return '\u0001style'+(styles.length-1)+'\u0002'});
  const slides=[];
  for(const part of splitSlides(source,options)){
    const raw=fenced.restore(part.body.replace(/\u0001style(\d+)\u0002/g,(_,n)=>styles[n]).replace(/\u0001hidden(\d+)\u0002/g,(_,n)=>hiddenParts[n]));
    const start=offset;offset+=raw.length+part.after.length;
    const chunk=part.body.replace(/\u0001(?:style|hidden)\d+\u0002/g,'');
    let settings={};
    const directiveWarnings=[];
    function readDirective(kind,value,comment){
      const parsed=attrs(value);
      if(parsed)return parsed;
      const pos=raw.indexOf(comment);
      const location=pos>=0 && pos===raw.lastIndexOf(comment)
        ?'line '+original.slice(0,start+pos).split('\n').length+' · ':'';
      directiveWarnings.push(location+'Ignored .'+kind+' formatting. Check for an unclosed quote.');
      return {};
    }
    let notes='';
    const content=chunk.replace(/<!--\s*notes?:([\s\S]*?)-->/gi,(_,text)=>{notes+=text.trim()+'\n';return ''})
      .replace(/^notes?:[ \t]*([\s\S]*)/im,(_,text)=>{notes+=text.trim();return ''});
    const markdown=content.replace(/<!--\s*\.slide:\s*([\s\S]*?)-->/g,(comment,s)=>{Object.assign(settings,readDirective('slide',s,comment));return ''});
    const body=doc.createElement('div');
    body.className='content';
    body.innerHTML=marked.parse(fenced.restore(markdown.trim()));
    groupColumns(body);
    const walk=document.createTreeWalker(body,NodeFilter.SHOW_COMMENT);
    for(let n; (n=walk.nextNode());){
      const m=n.data.match(/^\s*\.element:\s*([\s\S]*)/);
      if(!m)continue;
      // A trailing inline directive belongs to its containing paragraph/list item.
      const parent=n.parentElement;
      const target=parent!==body && !parent.matches('.deck-column') && parent.textContent.trim()?parent:n.nextElementSibling || n.previousElementSibling;
      const a=readDirective('element',m[1],'<!--'+n.data+'-->');
      if(target && a['data-fragment-index']!=null)target.dataset.fragmentIndex=a['data-fragment-index'];
      if(target && a['data-id'])target.dataset.id=a['data-id'];
      if(target && a.class?.trim())target.classList.add(...a.class.trim().split(/\s+/));
    }
    for(const img of body.querySelectorAll('img')){
      const link=img.closest('a');
      const posterLink=link && /\.(mp4|m4v|webm|ogv|mov)(?:[?#]|$)/i.test(link.getAttribute('href'));
      img.dataset.sourcePath=img.getAttribute('src') || '';
      const path=(posterLink?link.getAttribute('href'):img.getAttribute('src')) || '';
      if(/\.(mp4|m4v|webm|ogv|mov|mp3|wav|ogg|m4a)(?:[?#]|$)/i.test(path)){
        const media=doc.createElement(/\.(mp3|wav|ogg|m4a)(?:[?#]|$)/i.test(path)?'audio':'video');
        media.controls=true;media.preload='metadata';media.setAttribute('playsinline','');
        media.setAttribute('aria-label',img.alt);media.setAttribute('src',path);
        if(posterLink){media.setAttribute('poster',img.getAttribute('src'));link.replaceWith(media)}
        else img.replaceWith(media);
      }
    }
    for(const el of body.querySelectorAll('[src],[poster],a[href]')){
      const originals={};
      for(const key of ['src','poster','href'])if(el.hasAttribute(key)){
        originals[key]=el.getAttribute(key);
        el.setAttribute(key,resolve(originals[key]));
      }
      originalPaths.set(el,originals);
    }
    if(!directiveWarnings.length && !body.textContent.trim() && !body.querySelector('img,video,audio,iframe,svg,canvas,hr,table') && !Object.keys(settings).length && !part.body.includes('\u0001hidden'))continue;
    const heading=body.querySelector('h1,h2,h3,h4')?.textContent;
    // Keep saved places compatible with the original heading-based IDs.
    const bookmarkTitle=heading || 'Slide '+(slides.length+1);
    const title=heading || slideMediaName(body,settings) || bookmarkTitle;
    slides.push({miniChapter:part.miniChapter,start,raw,body,settings,directiveWarnings,resolve,notes:fenced.restore(notes).trim(),title,bookmarkTitle});
  }
  return {css,slides,name,cover};
}
// Group only top-level Markdown comments. Examples inside code stay literal.
function groupColumns(body){
  const groups=[[]];
  for(const node of body.childNodes){
    if(node.nodeType===Node.COMMENT_NODE && /^\s*column\s*$/i.test(node.data))groups.push([]);
    else groups.at(-1).push(node);
  }
  if(groups.length===1)return;
  const columns=groups.filter(nodes=>nodes.some(node=>node.nodeType===Node.ELEMENT_NODE ||
    (node.nodeType===Node.TEXT_NODE && node.textContent.trim())));
  if(columns.length<2)return;
  body.classList.add('deck-columns');
  body.replaceChildren(...columns.map(nodes=>{
    const col=body.ownerDocument.createElement('div');
    col.className='deck-column';
    col.append(...nodes);
    return col;
  }));
}
function mediaOnlyLayout(card,body){
  const media=body.querySelectorAll('img,video,iframe');
  if(!media.length || body.querySelector('audio,svg,canvas,table,hr,button,input'))return;
  const text=document.createTreeWalker(body,NodeFilter.SHOW_TEXT);
  for(let node;(node=text.nextNode());){
    if(node.textContent.trim() && !node.parentElement.closest('video,iframe,style,script'))return;
  }
  card.classList.add('media-only');
  const columns=Math.ceil(Math.sqrt(media.length));
  card.style.setProperty('--media-columns',columns);
  card.style.setProperty('--media-rows',Math.ceil(media.length/columns));
  for(const item of media){
    for(let parent=item.parentElement;parent!==body;parent=parent.parentElement)parent.classList.add('media-wrapper');
  }
}
function slideMediaName(body,settings){
  const media=body.querySelector('img[src],video[src],audio[src],video source[src],audio source[src]');
  const path=originalPaths.get(media)?.src || settings['data-background-image'] || settings['data-background'];
  if(!path || /^(data|blob):/i.test(path) || CSS.supports('color',path))return '';
  const clean=path.split(/[?#]/,1)[0].replace(/^(?:https?:)?\/\/[^/]+/i,'');
  return decodeFilePath(clean.split(/[\\/]/).pop());
}
function renderCard(p,i){
  const doc=p.body.ownerDocument;
  const card=doc.createElement('article');card.className='card';card.hidden=true;
  card.id='page-'+(i+1);p.card=card;bindSlideMenu(card,p);
  const a=p.settings;
  if(Object.hasOwn(turnDuration,a['data-typewriter-speed']))card.dataset.typewriterSpeed=a['data-typewriter-speed'];
  if(textAlignments.includes(a['data-text-align']))card.dataset.textAlign=a['data-text-align'];
  if(a.class?.trim())card.classList.add(...a.class.trim().split(/\s+/));
  const bg=a['data-background-image'] || a['data-background'];
  if(a['data-background-color'])card.style.backgroundColor=a['data-background-color'];
  if(bg && CSS.supports('color',bg))card.style.backgroundColor=bg;
  else if(bg){
    card.classList.add('photo');card.style.setProperty('--photo','url('+JSON.stringify(p.resolve(bg))+')');
    const opacity=Number(a['data-background-opacity']??1);
    card.style.setProperty('--veil','rgba(12,21,30,'+(1-Math.max(0,Math.min(1,opacity)))+')');
    card.style.setProperty('--size',a['data-background-size'] || 'cover');
  }
  if(a['data-text-feather']!==undefined)setFeather(card,a['data-text-feather']);
  const media=p.body.querySelectorAll('img,video');
  for(const video of p.body.querySelectorAll('video')){
    video.autoplay=false;video.controls=true;video.playsInline=true;
  }
  const columns=p.body.classList.contains('deck-columns');
  if(columns)card.classList.add('has-columns');
  else mediaOnlyLayout(card,p.body);
  if(!columns && media.length===1 && media[0].matches('video') && !card.classList.contains('media-only')){
    card.classList.add('video-slide');
    for(let node=media[0].parentElement;node!==p.body;node=node.parentElement)node.classList.add('video-stack');
  }else if(!columns && media.length===1 && p.body.querySelector('h1,h2,h3,h4,h5,h6') && p.body.children.length<=6){
    let block=media[0];
    while(block.parentElement!==p.body)block=block.parentElement;
    if(block.matches('img,video,figure') || !block.textContent.trim()){
      block.classList.add('exhibit-media');
      card.classList.add('exhibit');
    }
  }
  const paper=doc.createElement('div');paper.className='paper';
  paper.append(p.body);card.append(paper);p.groups=fragmentGroups(p.body);p.fragments=p.groups.map(group=>group[0]);p.step=0;
  if(p.body.querySelector('.r-fit-text') && doc===document){card.classList.add('fit-card');fitObserver.observe(card)}
  return card;
}
function setDeckControls(ready){
  for(const id of ['new-chapter','library','check-talk','handout','static-html','static-pdf','versions','speaker','export-talk','export-index','export-setup','restore-setup','overview','present','read','edit-source','bookmark','presentation-mode','prev','next','search']){
    $(id).disabled=!ready;
  }
}
let deckResolve=null,editingFile=null,editTimer;
const sourceDrafts=new Map(),sourceMessages=new Map();
const savedSource=new WeakMap();
function updateDirtyIndicator(file){
  const current=file && (sourceDrafts.get(file.name) ?? file.text);
  $('source-dirty').hidden=!file || current===(savedSource.get(file)?.text ?? file.text);
}
function syncEditor(){
  const page=pages[index];
  $('edit-source').disabled=!page && $('source-pane').hidden;
  if($('source-pane').hidden)return;
  $('order-slides').disabled=!page || page.chapter.end-page.chapter.start<2 || writingSource;
  const name=page?.chapter.file;
  if(name!==editingFile){
    const file=activeFiles.find(f=>f.name===name);
    $('source-text').value=sourceDrafts.get(name) ?? file?.text ?? '';
    $('source-text').setSelectionRange(page?.start ?? 0,page?.start ?? 0);
    $('source-text').disabled=!file;$('save-source').disabled=!file;
    $('source-file').textContent=file?.playlist || name || 'No visible chapter';
    editingFile=name;
    sharedUsage(name);
  }
  updateDirtyIndicator(activeFiles.find(f=>f.name===name));
  syncSourcePosition(page);
  const inline=collection?.playlists?.has(collection.current) && activeFiles.find(f=>f.name===name)?.playlist;
  $('write-source').disabled=!page || (inline?!collection.directory:!window.showOpenFilePicker) || writingSource;
  $('write-source').title=inline?'Save the whole Markdown playlist':window.showOpenFilePicker?'Write this chapter to disk':'Direct file saving requires a browser with local file access, such as Chrome or Edge';
  $('source-status').textContent=sourceMessages.get(name) || page?.directiveWarnings?.[0] || 'Edits update the preview. Save or download to keep your chapter.';
}
$('edit-source').onclick=()=>{
  const pane=$('source-pane');
  pane.hidden=!pane.hidden;
  $('edit-source').setAttribute('aria-pressed',String(!pane.hidden));
  if(!pane.hidden){editingFile=null;syncEditor();$('source-text').focus({preventScroll:true})}
};
function updateSource(name){
  clearTimeout(editTimer);
  const text=sourceDrafts.get(name);
  if(text===undefined)return;
  const page=pages[index];
  const previous=page?index-page.chapter.start:0;
  try{
    const options=defaultSeparators(),updates=[];
    const byName=new Map(chapters.map(c=>[c.file,c]));
    for(const file of activeFiles){
      const chapter=byName.get(file.name);
      const inputOptions={...options};
      if(chapter && file.name!==name && options.separator===chapter.inputOptions.separator &&
          options.verticalSeparator===chapter.inputOptions.verticalSeparator){
        Object.assign(options,chapter.outputOptions);continue;
      }
      const parsed=parseChapter(file.name===name?text:file.text,options,chapterResolver(file.name,deckResolve));
      if(!chapter)continue;
      if(!parsed.slides.length)throw Error('Add slide content to update the preview.');
      const occurrences=new Map();
      const slides=parsed.slides.map(slide=>{
        const count=occurrences.get(slide.bookmarkTitle) || 0;occurrences.set(slide.bookmarkTitle,count+1);
        return {...slide,chapter,markId:JSON.stringify([file.name,slide.bookmarkTitle,count])};
      });
      updates.push({chapter,parsed,slides,inputOptions,outputOptions:{...options}});
    }
    const replacement=new Map();
    for(const {chapter,parsed,slides,inputOptions,outputOptions} of updates){
      Object.assign(chapter,{cover:parsed.cover,name:parsed.name || (activeFiles.find(f=>f.name===chapter.file)?.playlist?inlineLabel(slides[0].raw || text):null) || chapter.file.split('/').pop().replace(/\.md$/i,'').replace(/^\d+[\s._-]+/,'').replace(/[-_]+/g,' '),css:parsed.css,inputOptions,outputOptions});
      const old=allPages.filter(p=>p.chapter===chapter);
      old.forEach(p=>{p.card.querySelectorAll('audio,video').forEach(m=>m.pause());p.card.remove()});
      slides.forEach((p,i)=>{renderCard(p,i);p.step=Math.min(old[i]?.step || 0,p.fragments.length)});
      if(returnPoint?.page.chapter===chapter)clearReturn();
      replacement.set(chapter,slides);
    }
    const unchanged=allPages.filter(p=>!replacement.has(p.chapter));
    allPages=unchanged.concat(...replacement.values());
    const filesByName=new Map(chapters.map(c=>[c.file,c]));
    $('author-style').textContent=activeFiles.map(f=>filesByName.get(f.name)?.css || '').join('\n');
    activeFiles=activeFiles.map(f=>{
      if(f.name!==name)return f;
      const updated={...f,text};
      savedSource.set(updated,savedSource.get(f) || {text:f.text});return updated;
    });
    sourceDrafts.delete(name);sourceMessages.set(name,'Preview updated. Save or download to keep the edit.');
    applyOrder(chapters.map(c=>c.file),true);
    if(page && !page.chapter.excluded)index=Math.min(page.chapter.start+previous,page.chapter.end-1);
    renderBookmarks();setMode(reading);
  }catch(err){
    sourceMessages.set(name,'Preview paused. '+err.message);
    syncEditor();
  }
}
$('source-text').oninput=e=>{
  const name=editingFile;
  const file=activeFiles.find(f=>f.name===name);
  const crlf=file?.text.includes('\r\n');
  sourceDrafts.set(name,crlf?e.target.value.replaceAll('\n','\r\n'):e.target.value);
  updateDirtyIndicator(file);
  clearTimeout(editTimer);editTimer=setTimeout(()=>updateSource(name),220);
};
$('source-text').onblur=()=>updateSource(editingFile);
$('save-source').onclick=()=>{
  const file=activeFiles.find(f=>f.name===editingFile);
  if(!file)return;
  if(file.playlist && collection?.playlists?.has(collection.current))return saveInlinePlaylist(true);
  const url=URL.createObjectURL(new Blob([sourceDrafts.get(file.name) ?? file.text],{type:'text/markdown;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download=file.name.split('/').pop();
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
};
// Keep each separator and its surrounding newlines in its original slot.
function reorderedMarkdown(text,slides,order){
  const offsets=[0];
  for(let i=0;i<text.length;){
    i+=text[i]==='\r' && text[i+1]==='\n'?2:1;
    offsets.push(i);
  }
  const spans=slides.map(slide=>{
    const leading=slide.raw.match(/^(?:[ \t]*\n)*/)[0].length;
    const trailing=slide.raw.match(/(?:\n[ \t]*)*$/)[0].length;
    return [offsets[slide.start+leading],offsets[slide.start+slide.raw.length-trailing]];
  });
  let result='',cursor=0;
  spans.forEach(([start,end],i)=>{
    const [from,to]=spans[order[i]];
    result+=text.slice(cursor,start)+text.slice(from,to);
    cursor=end;
  });
  return result+text.slice(cursor);
}
let sortOrder=[],sortSelection=0,sortChapter=null;
const pickedSlides=new Set(),mapPickedSlides=new Set();
function syncSortSelection(){
  for(const card of mapGrid.children){
    const picked=pickedSlides.has(card.slideIndex);
    card.classList.toggle('chapter-picked',picked);card.querySelector('.map-slide').setAttribute('aria-pressed',String(picked));
  }
  $('sort-position').disabled=!pickedSlides.size;
  $('sort-position').value=pickedSlides.size?String(sortOrder.indexOf(sortSelection)):'';
}
function selectSortSlide(original,multiple){
  sortSelection=original;
  if(!multiple)pickedSlides.clear();
  if(multiple && pickedSlides.has(original))pickedSlides.delete(original);else pickedSlides.add(original);
  if(!pickedSlides.has(sortSelection) && pickedSlides.size)sortSelection=pickedSlides.values().next().value;
  syncSortSelection();
}
function refreshSlideOrder(){
  const slides=pages.slice(sortChapter.start,sortChapter.end);
  mapGrid.replaceChildren(...sortOrder.map((original,position)=>{
    const page=slides[original],card=document.createElement('section');
    card.slide=page;card.slideIndex=original;bindSlideMenu(card,page);
    const heading=document.createElement('h3');heading.className='map-heading';
    const number=document.createElement('span');number.className='chapter-order';number.textContent=String(position+1).padStart(2,'0');
    const grip=document.createElement('button');grip.className='map-grip';grip.textContent='⠿';grip.setAttribute('aria-label','Reorder '+page.title);
    const label=document.createElement('span');label.textContent=page.title;
    heading.append(grip,number,label);
    const preview=document.createElement('button');preview.className='map-slide';preview.append(mapPreview(page));
    preview.setAttribute('aria-label','Select slide '+(position+1)+' · '+page.title);
    const picked=pickedSlides.has(original);preview.setAttribute('aria-pressed',String(picked));card.classList.toggle('chapter-picked',picked);
    card.onclick=e=>{if(!e.target.closest('.map-grip,.path-link'))selectSortSlide(original,e.ctrlKey || e.metaKey)};
    bindChapterDrag(grip,page,true,(target,where)=>{
      if(!pickedSlides.has(original)){pickedSlides.clear();pickedSlides.add(original)}
      sortSelection=original;
      const slot=sortOrder.indexOf(slides.indexOf(target))+(where==='after'?1:0);
      moveSortedSlides(sortOrder.slice(0,slot).filter(n=>!pickedSlides.has(n)).length);
    },true);
    card.append(heading,preview);return card;
  }));
  sizeMap();
  syncSortSelection();
  $('sort-apply').disabled=sortOrder.every((original,i)=>original===i);
}
function moveSortedSlides(position){
  if(!pickedSlides.size)return;
  const moving=sortOrder.filter(n=>pickedSlides.has(n));
  sortOrder=sortOrder.filter(n=>!pickedSlides.has(n));sortOrder.splice(position,0,...moving);refreshSlideOrder();
}
$('sort-position').onchange=e=>moveSortedSlides(Number(e.target.value));
let previousMap=null;
function openChapterSlides(chapter){
  updateSource(editingFile);
  if(sourceDrafts.has(editingFile))return;
  previousMap=$('map').open && !sortChapter?{
    expanded:new Set([...mapGrid.querySelectorAll('.map-toggle[aria-expanded=true]')].map(b=>b.closest('section').chapter)),
    left:mapScroll.scrollLeft,top:mapScroll.scrollTop,scale:mapScale,title:$('map-title').textContent,locator:$('map-chapter').value
  }:null;
  $('back-to-map').hidden=!previousMap;
  if(pages[index]?.chapter!==chapter)jump(chapter.start,true);
  if($('source-pane').hidden)$('edit-source').click();
  sortChapter=chapter;sortSelection=index-sortChapter.start;
  pickedSlides.clear();pickedSlides.add(sortSelection);
  sortOrder=Array.from({length:sortChapter.end-sortChapter.start},(_,i)=>i);
  $('map-title').textContent=sortChapter.name+' · Slide order';
  $('sort-position').replaceChildren(...sortOrder.map(i=>new Option(String(i+1),String(i))));
  $('map').classList.add('sorting-slides');$('sort-controls').hidden=false;
  $('map-results').hidden=true;mapScroll.hidden=false;
  if(!$('map').open)$('map').showModal();
  refreshSlideOrder();
  mapGrid.children[sortSelection].querySelector('.map-slide').focus();
}
function returnToFullMap(){
  const state=previousMap,chapter=sortChapter;
  previousMap=null;sortChapter=null;
  $('map').classList.remove('sorting-slides');$('sort-controls').hidden=true;$('back-to-map').hidden=true;
  $('map-title').textContent=state.title;mapScale=state.scale;
  $('map-scale').textContent=Math.round(100*mapScale)+'%';
  renderMap(state.expanded);$('map-chapter').value=state.locator;
  mapScroll.scrollLeft=state.left;mapScroll.scrollTop=state.top;
  [...mapGrid.querySelectorAll('section')].find(el=>el.chapter===chapter)?.querySelector('.map-toggle')?.focus({preventScroll:true});
}
$('back-to-map').onclick=()=>{
  if(!previousMap)return;
  if(!$('sort-apply').disabled && !confirm('Discard the unapplied slide order and return to the chapter map?'))return;
  returnToFullMap();
};
$('order-slides').onclick=()=>openChapterSlides(pages[index].chapter);
const chapterMenu=document.createElement('div'),editChapter=document.createElement('button');
chapterMenu.id='chapter-context';chapterMenu.setAttribute('popover','manual');
chapterMenu.append(editChapter);
document.addEventListener('pointerdown',e=>{
  if(chapterMenu.matches(':popover-open') && !chapterMenu.contains(e.target))chapterMenu.hidePopover();
},true);
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && chapterMenu.matches(':popover-open')){
    e.preventDefault();e.stopImmediatePropagation();chapterMenu.hidePopover();
  }
},true);
function bindSlideMenu(node,page){
  bindEditMenu(node,'Edit slide',()=>{
    const i=pages.indexOf(page);if(i<0)return;
    if($('map').open)$('map').close();
    jump(i,true);
    if($('source-pane').hidden)$('edit-source').click();
    $('source-text').focus({preventScroll:true});
  },page);
}
function bindChapterMenu(node,chapter){
  bindEditMenu(node,'Edit chapter',()=>openChapterSlides(chapter),chapter);
}
function bindEditMenu(node,label,action,subject){
  node.oncontextmenu=e=>{
    if(document.body.classList.contains('presenting'))return;
    e.preventDefault();e.stopPropagation();editChapter.textContent=label;
    if(chapterMenu.matches(':popover-open'))chapterMenu.hidePopover();
    ($('map').open?$('map'):document.body).append(chapterMenu);
    chapterMenu.replaceChildren(editChapter);
    if(subject && chapters.includes(subject)){
      const create=document.createElement('button');
      create.textContent='New presentation from selection…';
      create.onclick=()=>{
        chapterMenu.hidePopover();
        const files=chapters.filter(c=>!c.excluded && (selected.has(subject)?selected.has(c):c===subject)).map(c=>c.file);
        if(!files.length)return;
        if($('map').open)$('map').close();
        openLibrary(collection || embeddedLibrary(),files);
      };
      const blank=document.createElement('button');blank.textContent='New chapter…';
      blank.onclick=()=>{chapterMenu.hidePopover();startChapter()};
      chapterMenu.append(blank,create);
    }
    if(subject && (mapGrid.contains(node) || $('map-results').contains(node) || $('chapters').contains(node))){
      const exportButton=document.createElement('button');exportButton.textContent='Export as new Markdown file…';
      exportButton.onclick=()=>{chapterMenu.hidePopover();openMarkdownExport(subject)};
      chapterMenu.append(exportButton);
    }
    chapterMenu.showPopover();
    const box=node.getBoundingClientRect();
    chapterMenu.style.left=Math.max(0,Math.min(e.clientX || box.left,innerWidth-chapterMenu.offsetWidth))+'px';
    chapterMenu.style.top=Math.max(0,Math.min(e.clientY || box.top,innerHeight-chapterMenu.offsetHeight))+'px';
    editChapter.onclick=()=>{chapterMenu.hidePopover();action()};
    editChapter.focus();
  };
}
let markdownExportPages=[];
function openMarkdownExport(subject){
  if(sortChapter){
    const slides=pages.slice(sortChapter.start,sortChapter.end);
    markdownExportPages=pickedSlides.has(slides.indexOf(subject))?sortOrder.filter(i=>pickedSlides.has(i)).map(i=>slides[i]):[subject];
  }else{
    const chapter=subject.chapter || subject;
    const useSelection=selected.has(chapter) || mapPickedSlides.has(subject);
    markdownExportPages=pages.filter(page=>useSelection
      ?selected.has(page.chapter) || mapPickedSlides.has(page)
      :subject===page || subject===page.chapter);
  }
  if(!markdownExportPages.length)return;
  const name=subject.chapter?subject.title:subject.name;
  $('export-md-name').value=name.replace(/[<>:"/\\|?*]/g,'-');
  $('export-md-count').textContent=markdownExportPages.length+' slide'+(markdownExportPages.length===1?'':'s');
  $('export-md-dialog').showModal();$('export-md-name').select();
}
function exportSlideBreak(previous,page){
  const major=previous.chapter!==page.chapter || previous.miniChapter!==page.miniChapter;
  if(activeBreaks.mode==='blank')return '\n'.repeat(1+(major && activeBreaks.group || activeBreaks.lines));
  if(activeBreaks.mode==='custom')return '\n'+(major && activeBreaks.section || activeBreaks.slide)+'\n';
  if(activeBreaks.mode==='dash')return '\n---\n';
  // Legacy files may define their own delimiters. Reuse an observed boundary.
  const sourcePages=pages.slice(page.chapter.start,page.chapter.end);
  const boundary=sourcePages.find((p,i)=>i>0 && (p.miniChapter!==sourcePages[i-1].miniChapter)===major);
  if(boundary){
    const before=sourcePages[sourcePages.indexOf(boundary)-1];
    const file=activeFiles.find(f=>f.name===page.chapter.file);
    const gap=file.text.replace(/\r\n?/g,'\n').slice(before.start+before.raw.length,boundary.start);
    if(gap && !gap.trim())return '\n'+gap;
    if(gap.trim() && !gap.trim().includes('\n'))return '\n'+gap.trim()+'\n';
  }
  return major?'\n\n\n\n':'\n\n\n';
}
$('cancel-export-md').onclick=()=>$('export-md-dialog').close();
$('export-md-form').onsubmit=e=>{
  e.preventDefault();
  const input=$('export-md-name'),name=input.value.trim().replace(/\.md$/i,'').trim();
  if(!name || /[<>:"/\\|?*]/.test(name)){input.setCustomValidity('Enter a filename without path separators or reserved characters.');input.reportValidity();return}
  let source='---\nname: '+JSON.stringify(name)+'\n---\n';
  markdownExportPages.forEach((page,i)=>{
    if(i)source+=exportSlideBreak(markdownExportPages[i-1],page);
    source+=page.raw.replace(/^(?:[ \t]*\n)+|(?:\n[ \t]*)+$/g,'');
  });
  const url=URL.createObjectURL(new Blob([source+'\n'],{type:'text/markdown;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download=name+'.md';
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  $('export-md-dialog').close();
};
$('export-md-name').oninput=e=>e.target.setCustomValidity('');
$('export-md-dialog').onclose=()=>{markdownExportPages=[];$('export-md-name').setCustomValidity('')};
$('sort-apply').onclick=()=>{
  const slides=pages.slice(sortChapter.start,sortChapter.end),name=sortChapter.file;
  const file=activeFiles.find(f=>f.name===name);
  const text=reorderedMarkdown(file.text,slides,sortOrder);
  sourceDrafts.set(name,text);$('source-text').value=text;
  updateSource(name);
  if(!sourceDrafts.has(name))jump(sortChapter.start+sortOrder.indexOf(sortSelection));
  if(previousMap && !sourceDrafts.has(name))returnToFullMap();else $('map').close();
};
const defaultBreaks={mode:'blank',lines:2,group:3};
let activeBreaks=defaultBreaks;
function checkedBreaks(value){
  if(!value || !['file','dash','blank','custom'].includes(value.mode))throw Error('Choose a slide-break format.');
  if(value.mode==='blank'){
    const lines=value.lines===undefined?2:value.lines,group=value.group===undefined?3:value.group;
    if(!Number.isInteger(lines) || lines<1 || lines>99 || (group!==null && (!Number.isInteger(group) || group<=lines || group>99)))
      throw Error('Use 1–99 empty lines. The optional subchapter count must be higher than the slide count.');
    return {mode:'blank',lines,group};
  }
  if(value.mode!=='custom')return {mode:value.mode};
  const clean=text=>typeof text==='string' && !/[\r\n]/.test(text) && text.length<=120?text.trim():null;
  const slide=clean(value.slide),section=clean(value.section ?? '');
  if(!slide || section===null || section===slide)throw Error('Enter a slide marker and use a different subchapter marker, or leave it empty.');
  return {mode:'custom',slide,section};
}
function storedBreaks(key){
  try{return checkedBreaks(JSON.parse(localStorage.getItem(key)))}catch{return null}
}
function defaultSeparators(format=activeBreaks){
  if(format.mode==='file')return {separator:'^\\n\\n\\n|^---[ \\t]*$',verticalSeparator:'^\\n\\n|^--[ \\t]*$'};
  if(format.mode==='blank'){
    const run=count=>'^(?:[ \\t]*\\n){'+count+',}';
    return {fixed:true,separator:format.group?run(format.group):'(?!)',verticalSeparator:run(format.lines)};
  }
  const marker=text=>text?'^[ \\t]*'+text.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'[ \\t]*$':'(?!)';
  const slide=format.mode==='dash'?'---':format.slide,section=format.mode==='dash'?'':format.section;
  return {fixed:true,markers:[slide,section],separator:marker(section),verticalSeparator:marker(slide)};
}
const breakHelp={
  dash:'A line containing --- starts a slide. Empty lines stay inside the slide. This format creates no subchapters.',
  blank:'Count the empty lines between two paragraphs. One empty line is the gap you get by pressing Enter twice after text. Leave the subchapter count empty to use slides only.',
  custom:'Put your chosen marker on a line by itself between slides. Leave the subchapter marker empty if you only need slide breaks.'
};
function showBreakFields(){
  const mode=$('break-mode').value;
  $('break-counts').hidden=mode!=='blank';
  $('break-markers').hidden=mode!=='custom';$('break-help').textContent=breakHelp[mode];
  const example=$('break-example');
  const lines=['# First slide'];
  function addBreak(marker,title){
    if(mode==='blank'){
      const count=Number(marker);
      if(!Number.isInteger(count) || count<1 || count>99)return;
      lines.push(...Array(count).fill(''));
    }else{
      if(!marker)return;
      lines.push(marker);
    }
    lines.push('# '+title);
  }
  if(mode==='blank'){
    addBreak($('break-lines').value,'Next slide');
    addBreak($('break-group-lines').value,'New subchapter');
  }else if(mode==='custom'){
    addBreak($('break-slide').value.trim(),'Next slide');
    addBreak($('break-section').value.trim(),'New subchapter');
  }else{
    addBreak('---','Next slide');
  }
  example.replaceChildren(...lines.map((text,i)=>{
    const row=document.createElement('span'),number=document.createElement('small'),code=document.createElement('code');
    row.className='break-row';number.textContent=i+1;number.setAttribute('aria-hidden','true');
    code.textContent=text;
    if(!text)code.setAttribute('aria-label','Empty line');
    row.append(number,code);return row;
  }));
}
function browserBreaks(){
  const saved=storedBreaks('deckloom-default-breaks');
  return saved && saved.mode!=='file'?saved:defaultBreaks;
}
function openBreakSettings(){
  const format=activeFiles.length && activeBreaks.mode!=='file'?activeBreaks:browserBreaks();
  $('break-mode').value=format.mode;$('break-slide').value=format.slide ?? '---';$('break-section').value=format.section ?? '';
  $('break-lines').value=format.lines ?? 2;$('break-group-lines').value=format.group===null?'':format.group ?? 3;
  $('apply-breaks').disabled=!activeFiles.length;
  $('break-status').textContent=activeFiles.length && activeBreaks.mode==='file'?'Choose Apply to replace this talk’s saved breaks.':'';showBreakFields();
}
$('break-mode').onchange=showBreakFields;
for(const id of ['break-slide','break-section','break-lines','break-group-lines'])$(id).oninput=showBreakFields;
$('apply-breaks').onclick=()=>{
  const status=$('break-status');
  try{
    const format=checkedBreaks({mode:$('break-mode').value,lines:$('break-lines').valueAsNumber,group:$('break-group-lines').value===''?null:$('break-group-lines').valueAsNumber,slide:$('break-slide').value,section:$('break-section').value});
    if(activeFiles.length){
      applySetup({...captureSetup(),slideBreaks:format});
      status.textContent='Applied · '+pages.length+' visible slides.';
    }
  }catch(err){status.textContent=err.message}
};
let storageName='';
function loadDeck(files,title,resolve,identity=title,format){
  const next=checkedBreaks(format ?? storedBreaks('deckloom-breaks:'+identity) ?? browserBreaks());
  const opts=defaultSeparators(next);
  const list=[], groups=[],styles=[];
  for(const file of files){
    const chapter={file:file.name,name:file.name.split('/').pop().replace(/\.md$/i,'').replace(/^\d+[\s._-]+/,'').replace(/[-_]+/g,' '),start:list.length};
    chapter.inputOptions={...opts};
    const parsed=parseChapter(file.text,opts,chapterResolver(file.name,resolve));
    chapter.outputOptions={...opts};chapter.css=parsed.css;chapter.cover=parsed.cover;
    if(!parsed.slides.length)continue;
    chapter.name=parsed.name || (file.playlist?inlineLabel(file.text):chapter.name);
    styles.push(parsed.css);groups.push(chapter);
    const occurrences=new Map();
    for(const slide of parsed.slides){
      const occurrence=occurrences.get(slide.bookmarkTitle) || 0;
      occurrences.set(slide.bookmarkTitle,occurrence+1);
      const markId=JSON.stringify([file.name,slide.bookmarkTitle,occurrence]);
      list.push({...slide,chapter,group:groups.length-1,markId});
    }
    chapter.end=list.length;
  }
  if(!list.length)throw Error('No slides found. Choose a folder with Markdown files in it or its subfolders.');
  activeBreaks=next;
  setDeckControls(true);$('viewport').setAttribute('aria-label','Slides');
  finishRun();
  clearTimeout(editTimer);activeFiles=files;deckResolve=resolve;sourceDrafts.clear();sourceMessages.clear();editingFile=null;
  $('search').value='';
  $('setup-status').hidden=true;
  clearReturn();resetOutlineHistory();
  presentationCover='';chapterCovers=new Map();
  allPages=list;pages=list;chapters=groups;navChapter=-1;index=0;
  let style=$('author-style');
  if(!style){style=document.createElement('style');style.id='author-style';document.head.append(style)}
  style.textContent=styles.join('\n');
  $('book').textContent=title;
  $('book').hidden=!$('talk-picker').hidden;
  $('viewport').replaceChildren(...pages.map(renderCard));
  storageName=identity;
  orderKey='chapterbook-order:'+identity;
  let order=[];
  try {order=JSON.parse(localStorage.getItem(orderKey)) || []} catch {}
  collapsed.clear();selected.clear();mapPickedSlides.clear();
  try{readParents(JSON.parse(localStorage.getItem(orderKey+':parents')) || [])}catch{}
  hiddenFiles=new Set();
  try{const saved=JSON.parse(localStorage.getItem(hiddenKey()));if(Array.isArray(saved))hiddenFiles=new Set(saved)}catch{}
  applyOrder(Array.isArray(order)?order:[],false);
  loadBookmarks(identity);
  setMode(reading);
}
let orderKey='',allPages=[],hiddenFiles=new Set();
const collapsed=new Set();
const selected=new Set();
function syncChapterSelection(){
  for(const node of document.querySelectorAll('#rail .chapter-row,#map-grid section')){
    if(node.slide)continue;
    const chapter=node.chapter || chapters[Number(node.dataset.index)];
    node.classList.toggle('chapter-picked',selected.has(chapter));
    node.querySelector(':scope > .chapter')?.setAttribute('aria-pressed',String(selected.has(chapter)));
  }
}
function bindSlideChoice(node,page){
  node.slide=page;
  node.classList.add('selectable-slide');
  node.title='Ctrl/⌘-click or drag across rows to select multiple slides';
  node.setAttribute('aria-pressed',String(mapPickedSlides.has(page)));
  node.addEventListener('click',e=>toggleSlidePick(e,page),true);
  bindSlideMenu(node,page);
}
function syncSlidePicks(){
  for(const node of document.querySelectorAll('.selectable-slide,#map-grid .map-slide')){
    if(node.slide)node.setAttribute('aria-pressed',String(mapPickedSlides.has(node.slide)));
  }
}
function toggleSlidePick(e,page){
  if(!e.ctrlKey && !e.metaKey)return false;
  e.preventDefault();e.stopPropagation();
  if(mapPickedSlides.has(page))mapPickedSlides.delete(page);else mapPickedSlides.add(page);
  syncSlidePicks();return true;
}
function selectChapter(chapter,on){
  if(on)selected.add(chapter);else selected.delete(chapter);
  syncChapterSelection();
}
function modifierSelect(event,chapter){
  if(!event.ctrlKey && !event.metaKey)return false;
  event.preventDefault();event.stopPropagation();
  selectChapter(chapter,!selected.has(chapter));return true;
}
function movingRoots(chapter){
  if(!selected.has(chapter))return [chapter];
  return chapters.filter(c=>selected.has(c) && !lineage(c.parent).some(parent=>selected.has(parent)));
}
function lineage(chapter){
  const chain=[];
  for(let c=chapter;c;c=c.parent)chain.push(c);
  return chain;
}
function readParents(entries){
  const byFile=new Map(chapters.map(c=>[c.file,c]));
  if(!Array.isArray(entries) || !entries.every(e=>Array.isArray(e) && e.length===2 && e.every(f=>typeof f==='string')))
    throw Error('Invalid chapter hierarchy.');
  const parents=new Map();
  for(const [file,parent] of entries){
    if(byFile.has(file) && byFile.has(parent))parents.set(file,parent);
  }
  for(const file of parents.keys()){
    const seen=new Set();
    for(let f=file;parents.has(f);f=parents.get(f)){
      if(seen.has(f))throw Error('Chapter hierarchy contains a cycle.');
      seen.add(f);
    }
  }
  for(const c of chapters)c.parent=byFile.get(parents.get(c.file));
}
function parentPairs(){return chapters.filter(c=>c.parent).map(c=>[c.file,c.parent.file])}
function saveOutline(){
  try{
    localStorage.setItem(orderKey,JSON.stringify(chapters.map(c=>c.file)));
    localStorage.setItem(orderKey+':parents',JSON.stringify(parentPairs()));
  }catch{}
}
function hiddenKey(){return orderKey+':hidden'}
function saveHidden(){try{localStorage.setItem(hiddenKey(),JSON.stringify([...hiddenFiles]))}catch{}}
function setVisibility(c,hide,group=[c]){
  rememberOutline();
  for(const root of group){
    if(hide)hiddenFiles.add(root.file);
    else {
      hiddenFiles.delete(root.file);
      if(root.parent?.excluded)root.parent=lineage(root.parent).find(parent=>!parent.excluded);
    }
  }
  if(hide && returnPoint && lineage(returnPoint.page.chapter).some(parent=>group.includes(parent)))clearReturn();
  $('search').value='';
  applyOrder(chapters.map(c=>c.file),true);
  saveHidden();if(!hide)saveOutline();renderBookmarks();setMode(reading);
  if(hide)showHideNotice(group);
}

function applyOrder(order,keepPage){
  const current=pages[index];
  const rank=new Map(order.map((file,i)=>[file,i]));
  chapters.sort((a,b)=>(rank.get(a.file)??Infinity)-(rank.get(b.file)??Infinity));
  const children=new Map();
  for(const c of chapters){
    if(!children.has(c.parent))children.set(c.parent,[]);
    children.get(c.parent).push(c);
  }
  const pending=[...(children.get(undefined) || [])].reverse();
  chapters=[];
  while(pending.length){
    const c=pending.pop();
    c.depth=c.parent?c.parent.depth+1:0;
    c.excluded=hiddenFiles.has(c.file) || Boolean(c.parent?.excluded);
    chapters.push(c);
    pending.push(...[...(children.get(c) || [])].reverse());
  }
  const grouped=new Map(chapters.map(c=>[c,[]]));
  allPages.forEach(p=>grouped.get(p.chapter).push(p));
  pages=[];
  chapters.forEach((c,i)=>{
    c.start=pages.length;
    for(const p of grouped.get(c)){
      p.group=i;
      if(c.excluded){
        p.card.querySelectorAll('audio,video').forEach(m=>m.pause());
        p.card.remove();
      }else pages.push(p);
    }
    c.end=pages.length;
  });
  pages.forEach((p,i)=>{p.card.id='page-'+(i+1);$('viewport').append(p.card)});
  navChapter=-1;index=keepPage && current?pages.indexOf(current):0;
  if(index<0)index=Math.min(current.chapter.start,Math.max(0,pages.length-1));
  const warnings=pages.filter(page=>page.directiveWarnings.length);
  $('markup-issues').hidden=!warnings.length;
  $('markup-issues').title=warnings.length+' slide(s) with ignored formatting. Review in Media check.';
  renderHidden();
}
let trashSlides=[],trashIndex=0;
function foldTrashChapter(){
  $('trash-preview').hidden=true;$('trash-slide').replaceChildren();trashSlides=[];
  $('hidden-slide-list')?.remove();
  for(const item of $('hidden-list').querySelectorAll('[aria-expanded=true]'))item.setAttribute('aria-expanded','false');
}
function collapseTrash(){
  $('hidden-zone').open=false;foldTrashChapter();
}
function numberSidebarSlide(button,index){
  const number=document.createElement('span');
  number.className='slide-number';
  number.textContent=String(index+1).padStart(2,'0');
  button.classList.add('numbered-slide');
  button.prepend(number);
}
function sidebarSlide(page,previous,onClick){
  const button=document.createElement('button');button.className='sub';
  if(previous && page.miniChapter!==previous.miniChapter){
    button.classList.add('subchapter-link');
    const label=document.createElement('small');label.textContent='Subchapter';button.append(label);
  }
  button.append(page.title);button.onclick=onClick;return button;
}
function showTrashSlide(position){
  const page=trashSlides[position];if(!page)return;
  trashIndex=position;
  for(const [i,link] of [...$('hidden-slide-list').children].entries())link.setAttribute('aria-current',String(i===position));
  const copy=page.card.cloneNode(true);copy.hidden=false;copy.removeAttribute('id');
  copy.querySelectorAll('script,object,embed,iframe').forEach(el=>el.remove());
  for(const el of copy.querySelectorAll('*')){
    el.removeAttribute('id');
    for(const attr of [...el.attributes])if(/^on/i.test(attr.name))el.removeAttribute(attr.name);
    if(el.matches('audio,video')){el.removeAttribute('autoplay');el.muted=true}
    if(el.classList.contains('fragment')){el.classList.add('visible');el.removeAttribute('aria-hidden')}
  }
  $('trash-location').textContent=page.chapter.name+' · '+(position+1)+' / '+trashSlides.length;
  $('trash-prev').disabled=!position;$('trash-next').disabled=position===trashSlides.length-1;
  $('trash-slide').replaceChildren(copy);$('trash-preview').hidden=false;
}
$('trash-prev').onclick=()=>showTrashSlide(trashIndex-1);
$('trash-next').onclick=()=>showTrashSlide(trashIndex+1);
$('trash-close').onclick=()=>{collapseTrash();$('hidden-title').focus()};
$('hidden-zone').ontoggle=()=>{if(!$('hidden-zone').open && !$('trash-preview').hidden)collapseTrash()};
document.addEventListener('click',e=>{
  if($('hidden-zone').open && !e.target.closest('#hidden-zone,#trash-preview'))collapseTrash();
},true);
function renderHidden(){
  collapseTrash();
  const nodes=[];
  chapters.forEach((c,i)=>{
    if(!hiddenFiles.has(c.file))return;
    const row=document.createElement('div');row.className='chapter-row';row.dataset.index=i;
    row.addEventListener('click',e=>{if(!e.target.closest('input,.grip'))modifierSelect(e,c)},true);
    const preview=document.createElement('button');preview.className='show-chapter';preview.textContent=c.name;
    bindEditMenu(row,'Restore chapter',()=>setVisibility(c,false));
    preview.title='Preview hidden chapter · Right-click to restore';preview.setAttribute('aria-controls','trash-preview');preview.setAttribute('aria-expanded','false');
    preview.onclick=()=>{
      const wasOpen=preview.getAttribute('aria-expanded')==='true';
      foldTrashChapter();if(wasOpen)return;
      preview.setAttribute('aria-expanded','true');trashSlides=allPages.filter(p=>p.chapter===c);
      const list=document.createElement('div');list.id='hidden-slide-list';
      trashSlides.forEach((page,n)=>list.append(sidebarSlide(page,trashSlides[n-1],()=>{
        showTrashSlide(n);if(small.matches)rail(false);
      })));
      row.after(list);showTrashSlide(0);
    };
    row.append(preview,dragHandle(i));nodes.push(row);
  });
  $('hidden-count').textContent=nodes.length;
  if(!nodes.length)nodes.push(document.createTextNode('Drop chapters here to skip them.'));
  $('hidden-list').replaceChildren(...nodes);syncChapterSelection();
}
function moveChapter(chapter,target,placement,reveal=false){
  const roots=movingRoots(chapter);
  if(!target || lineage(target).some(c=>roots.includes(c)))return;
  rememberOutline();
  const order=chapters.filter(c=>!roots.includes(c));
  const at=order.indexOf(target);
  for(const root of roots){
    root.parent=placement==='inside'?target:target.parent;
    if(reveal)hiddenFiles.delete(root.file);
  }
  if(reveal)saveHidden();
  if(placement==='inside')collapsed.delete(target);
  order.splice(at+(placement==='before'?0:1),0,...roots);
  applyOrder(order.map(c=>c.file),true);
  renderBookmarks();saveOutline();setMode(reading);
  const i=chapters.indexOf(chapter);
  $('rail').querySelector('.chapter-row[data-index="'+i+'"] .grip')?.focus({preventScroll:true});
}
const railPreviews=$('rail-previews');
try{railPreviews.checked=localStorage.getItem('deckloom-rail-previews')==='true'}catch{}
railPreviews.onchange=()=>{
  try{localStorage.setItem('deckloom-rail-previews',String(railPreviews.checked))}catch{}
  navChapter=-1;navigation();
};
function chapterPositions(scroller,inMap){
  const positions=new Map();
  const selector=inMap?'#map-grid section':'.chapter-row, #chapters [data-slide]';
  for(const node of scroller.querySelectorAll(selector)){
    if(!node.getClientRects().length)continue;
    const key=node.slide || node.chapter || (node.hasAttribute('data-slide')?pages[Number(node.dataset.slide)]:chapters[Number(node.dataset.index)]);
    const rect=node.getBoundingClientRect();
    positions.set(key,{node,x:rect.left+scroller.scrollLeft,y:rect.top+scroller.scrollTop});
  }
  return positions;
}
function animateChapterReflow(scroller,inMap,previous,roots){
  if(!previous)return;
  const scale=inMap?mapScale:1;
  const deltas=new Map();
  for(const [key,now] of chapterPositions(scroller,inMap)){
    const old=previous.get(key);
    if(!old || roots.includes(key) || lineage(key.chapter || key).some(chapter=>roots.includes(chapter)))continue;
    deltas.set(now.node,{x:(old.x-now.x)/scale,y:(old.y-now.y)/scale});
  }
  for(const [node,delta] of deltas){
    // Nested cards already inherit their parent's animated displacement.
    const parent=inMap && deltas.get(node.parentElement.closest('section'));
    const dx=delta.x-(parent?.x || 0),dy=delta.y-(parent?.y || 0);
    if(Math.abs(dx)+Math.abs(dy)<.5)continue;
    node.animate([{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'translate(0,0)'}],
      {id:'chapter-reflow',duration:460,easing:'cubic-bezier(.22,.72,.24,1)'});
  }
}
function showLandedChapters(scroller,roots,inMap){
  const nodes=[...scroller.querySelectorAll(inMap?'#map-grid section':'.chapter-row')].filter(el=>
    roots.includes(el.slide || el.chapter || chapters[Number(el.dataset.index)]) && el.getClientRects().length);
  // Reveal the first destination once, even when a group spans several rows.
  const first=nodes[0];
  (inMap?first?.querySelector('.map-heading'):first)?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
  for(const node of nodes){
    node.classList.add('chapter-landed');
    node.addEventListener('animationend',e=>{
      if(e.animationName==='chapter-arrival' || e.animationName==='chapter-arrival-still')node.classList.remove('chapter-landed');
    },{once:true});
  }
}
function bindChapterDrag(handle,chapter,inMap,commit,slideMode=false){
  handle.onpointerdown=e=>{
    if(e.button!==0 || !e.isPrimary)return;
    if(slideMode && (e.ctrlKey || e.metaKey)){selectSortSlide(handle.closest('section').slideIndex,true);return}
    if(!slideMode && modifierSelect(e,chapter))return;
    e.preventDefault();handle.setPointerCapture(e.pointerId);
    const scroller=inMap?mapScroll:$('rail-scroll');
    let roots=[chapter];
    if(!slideMode)roots=movingRoots(chapter);
    else if(pickedSlides.has(handle.closest('section').slideIndex)){
      roots=[...mapGrid.children].filter(card=>pickedSlides.has(card.slideIndex)).map(card=>card.slide);
    }
    const noun=slideMode?'slide':'chapter';
    const startX=e.clientX,startY=e.clientY,scrollX=scroller.scrollLeft,scrollY=scroller.scrollTop;
    const items=[...scroller.querySelectorAll(inMap?'#map-grid section':'#chapters .chapter-row')].filter(el=>el.getClientRects().length);
    const boxes=items.map(el=>({
      el,chapter:inMap?(el.slide || el.chapter):chapters[Number(el.dataset.index)],
      rect:el.getBoundingClientRect(),
      cover:inMap?el.querySelector(':scope > .map-slide').getBoundingClientRect():null,
      arrow:el.querySelector(':scope > .path-link')?.getBoundingClientRect()
    }));
    let x=startX,y=startY,ghost,message,active=null,where='',timer;
    const shifted=new Set(),sources=[];
    function reset(){
      for(const el of shifted){el.style.removeProperty('--shift-x');el.style.removeProperty('--shift-y');delete el.dataset.dragDrop}
      shifted.clear();
    }
    function shift(el,dx,dy){
      if(!el)return;
      el.style.setProperty('--shift-x',dx+'px');el.style.setProperty('--shift-y',dy+'px');shifted.add(el);
    }
    function feedback(item,place){
      if(active===item && where===place)return;
      reset();active=item;where=place;
      if(place==='hide' || place==='show'){const zone=$(place==='hide'?'hidden-zone':'chapters');zone.dataset.dragDrop='inside';shifted.add(zone);message.textContent=place==='hide'?'Move to Hidden':'Show chapters';return}
      if(!item){message.textContent='Move '+(roots.length===1?noun:roots.length+' '+noun+'s');return}
      message.textContent=({inside:'Nest under ',before:'Insert before ',after:'Insert after '})[place]+(slideMode?item.chapter.title:item.chapter.name);
      item.el.dataset.dragDrop=place;shifted.add(item.el);
      if(place==='inside')return;
      const peers=boxes.filter(b=>b.chapter.parent===item.chapter.parent);
      const after=place==='after',neighbor=peers[peers.indexOf(item)+(after?1:-1)];
      const horizontal=inMap && !item.chapter.parent && (!neighbor || item.rect.top===neighbor.rect.top);
      const direction=(after?-1:1)*(horizontal && item.el.classList.contains('path-reverse')?-1:1);
      const dx=horizontal?direction*27:0,dy=horizontal?0:direction*(inMap?26:21);
      shift(item.el,dx,dy);shift(neighbor?.el,-dx,-dy);
    }
    function start(){
      ghost=document.createElement('div');ghost.className='chapter-drag-ghost';ghost.setAttribute('aria-hidden','true');
      for(const c of roots.slice(0,3)){
        const row=document.createElement('div');row.className='drag-cover';
        const page=slideMode?c:allPages.find(p=>p.chapter===c);
        if(page)row.append(slideMode?mapPreview(page):chapterPreview(page));
        const name=document.createElement('strong');name.textContent=slideMode?c.title:c.name;row.append(name);ghost.append(row);
      }
      if(roots.length>3){const extra=document.createElement('small');extra.textContent='+'+(roots.length-3)+' more';ghost.append(extra)}
      message=document.createElement('small');message.textContent='Move '+(roots.length===1?noun:roots.length+' '+noun+'s');ghost.append(message);
      (inMap?$('map'):document.body).append(ghost);
      for(const box of boxes)if(roots.includes(box.chapter)){sources.push(box.el);box.el.classList.add('chapter-in-hand')}
      scroller.classList.add('chapter-drag-active');
      timer=setInterval(()=>{
        const r=scroller.getBoundingClientRect();
        if(x<r.left || x>r.right || y<r.top || y>r.bottom)return;
        const left=scroller.scrollLeft,top=scroller.scrollTop;
        if(y<r.top+28)scroller.scrollTop-=12;else if(y>r.bottom-28)scroller.scrollTop+=12;
        if(inMap){if(x<r.left+28)scroller.scrollLeft-=12;else if(x>r.right-28)scroller.scrollLeft+=12}
        if(left!==scroller.scrollLeft || top!==scroller.scrollTop)update();
      },50);
    }
    function update(){
      ghost.style.left=Math.max(0,Math.min(x+15,innerWidth-ghost.offsetWidth-4))+'px';
      ghost.style.top=Math.max(0,Math.min(y+15,innerHeight-ghost.offsetHeight-4))+'px';
      const px=x+scroller.scrollLeft-scrollX,py=y+scroller.scrollTop-scrollY;
      const contains=(r,a,b)=>r && a>=r.left && a<=r.right && b>=r.top && b<=r.bottom;
      if(!contains(scroller.getBoundingClientRect(),x,y)){feedback(null,'');return}
      if(!inMap && contains($('hidden-zone').getBoundingClientRect(),x,y)){feedback(null,'hide');return}
      if(!inMap && !boxes.length && contains($('chapters').getBoundingClientRect(),x,y)){feedback(null,'show');return}
      let hit,place;
      if(inMap){
        hit=boxes.find(b=>contains(b.arrow,px,py));
        if(hit)place='after';
        else{
          hit=boxes.find(b=>px>=b.rect.left && px<=b.rect.right && py>=b.rect.top && py<=b.cover.bottom);
          if(hit){
            const f=(px-hit.rect.left)/hit.rect.width;
            const ratio=hit.el.classList.contains('path-reverse')?1-f:f;
            place=slideMode?(ratio<.5?'before':'after'):ratio<.28?'before':ratio>.72?'after':'inside';
          }
        }
      }else if(contains($('chapters').getBoundingClientRect(),x,y)){
        hit=boxes.find(b=>py<=b.rect.bottom) || boxes.at(-1);
        if(hit){const f=(py-hit.rect.top)/hit.rect.height;place=f<.28?'before':f>.72?'after':'inside'}
      }
      if(hit && !lineage(hit.chapter).some(c=>roots.includes(c)))feedback(hit,place);else feedback(null,'');
    }
    function move(ev){
      x=ev.clientX;y=ev.clientY;
      if(!ghost){if(Math.hypot(x-startX,y-startY)<4)return;start()}
      update();
    }
    function finish(ev){
      if(ev.pointerId!==e.pointerId)return;
      if(ev.type==='pointerup' && ghost)move(ev);
      const apply=ev.type==='pointerup' && ghost;
      const previous=apply && (active || where) && !matchMedia('(prefers-reduced-motion: reduce)').matches
        ?chapterPositions(scroller,inMap):null;
      clearInterval(timer);reset();ghost?.remove();
      for(const el of sources)el.classList.remove('chapter-in-hand');
      scroller.classList.remove('chapter-drag-active');
      handle.onpointermove=handle.onpointerup=handle.onpointercancel=handle.onlostpointercapture=null;
      if(!apply)return;
      if(where==='hide' || where==='show')setVisibility(chapter,where==='hide',roots);
      else if(active)commit(active.chapter,where);
      else return;
      showLandedChapters(scroller,roots,inMap);
      animateChapterReflow(scroller,inMap,previous,roots);
    }
    handle.onpointermove=move;
    handle.onpointerup=handle.onpointercancel=handle.onlostpointercapture=finish;
  };
}
function dragHandle(chapterIndex){
  const handle=document.createElement('button');handle.className='grip';handle.textContent='⠿';
  handle.setAttribute('aria-label','Reorder '+chapters[chapterIndex].name);
  handle.title='Drop on the center to nest, or an edge to reorder. Arrow keys move, indent or outdent.';
  const chapter=chapters[chapterIndex];
  handle.onkeydown=e=>{
    if(!['ArrowUp','ArrowDown','ArrowRight','ArrowLeft'].includes(e.key))return;
    e.preventDefault();e.stopPropagation();
    const peers=chapters.filter(c=>c.parent===chapter.parent && c.excluded===chapter.excluded);
    const i=peers.indexOf(chapter);
    if(e.key==='ArrowRight')moveChapter(chapter,peers[i-1],'inside');
    if(e.key==='ArrowLeft')moveChapter(chapter,chapter.parent,'after');
    if(e.key==='ArrowUp')moveChapter(chapter,peers[i-1],'before');
    if(e.key==='ArrowDown')moveChapter(chapter,peers[i+1],'after');
  };
  bindChapterDrag(handle,chapter,false,(target,placement)=>moveChapter(chapter,target,placement,true));
  return handle;
}
let bookmarkKey='';
let bookmarks=new Map();
const bookmarkColors=['#ed986c','#e7c156','#79c59a','#62b9da','#aa9be7','#e88fb2','#83bec0','#ceac86'];
function bookmarkRecord(value,page){
  const step=typeof value==='number'?value:value?.step;
  if(!Number.isInteger(step) || step<0)return null;
  const color=bookmarkColors.includes(value.color)?value.color:bookmarkColors[Math.floor(Math.random()*bookmarkColors.length)];
  return {step:Math.min(step,page.fragments.length),name:typeof value.name==='string'?value.name.trim():'',color};
}
function persistBookmarks(){
  try{localStorage.setItem(bookmarkKey,JSON.stringify([...bookmarks]))}catch{}
}
function loadBookmarks(title){
  bookmarkKey='chapterbook-bookmarks:'+title;
  bookmarks=new Map();
  try{
    const saved=new Map(JSON.parse(localStorage.getItem(bookmarkKey)) || []);
    for(const page of allPages){
      const record=bookmarkRecord(saved.get(page.markId),page);
      if(record)bookmarks.set(page.markId,record);
    }
    if(bookmarks.size)persistBookmarks();
  }catch{}
  renderBookmarks();
}
const bookmarkIcon='<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4z"/></svg>';
function fillBookmarkList(list){
  const nodes=[];
  for(const [i,page] of pages.entries()){
    if(!bookmarks.has(page.markId))continue;
    const mark=bookmarks.get(page.markId),doc=list.ownerDocument;
    const row=doc.createElement('div'),button=doc.createElement('button'),rename=doc.createElement('button');
    row.className='bookmark-row';
    const location=page.chapter.name+' · '+page.title+(mark.step?' · Reveal '+mark.step:'');
    button.innerHTML=bookmarkIcon;
    button.firstChild.style.fill=mark.color;
    button.append(mark.name || location);
    button.title=location;
    button.onclick=()=>jump(i,doc===document,mark.step);
    rename.textContent='✎';
    rename.title='Rename bookmark';
    rename.setAttribute('aria-label','Rename bookmark: '+(mark.name || page.title));
    rename.onclick=()=>{
      const form=doc.createElement('form'),input=doc.createElement('input'),save=doc.createElement('button');
      input.value=mark.name;input.placeholder=page.title;input.setAttribute('aria-label','Bookmark name');
      save.textContent='Save';
      form.append(input,save);row.replaceChildren(form);input.focus();input.select();
      const finish=()=>{row.replaceChildren(button,rename);rename.focus()};
      input.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();finish()}};
      form.onsubmit=e=>{
        e.preventDefault();mark.name=input.value.trim();persistBookmarks();renderBookmarks();
        list.children[nodes.indexOf(row)]?.lastElementChild?.focus();
      };
    };
    row.append(button,rename);nodes.push(row);
  }
  list.replaceChildren(...nodes);return nodes.length;
}
function renderBookmarks(){
  const count=fillBookmarkList($('mark-list'));
  $('mark-count').textContent=count;
  if(!count)$('mark-list').textContent='Press B to bookmark the current slide.';
  const list=presenter && !presenter.closed && presenter.document.getElementById('speaker-marks');
  if(list)presenter.document.getElementById('marks-empty').hidden=!!fillBookmarkList(list);
}
function storeBookmark(remove=false){
  const page=pages[index];if(!page)return;
  if(remove)bookmarks.delete(page.markId);
  else {
    const step=reading?page.fragments.length:page.step;
    bookmarks.set(page.markId,bookmarkRecord({...bookmarks.get(page.markId),step},page));
  }
  persistBookmarks();
  renderBookmarks();navigation();
}
$('bookmark').onclick=()=>{
  if(pages[index])storeBookmark(bookmarks.has(pages[index].markId));
  $('viewport').focus({preventScroll:true});
};
let returnPoint=null;
function clearReturn(){returnPoint=null;$('resume').hidden=true}
$('resume').onclick=()=>{
  if(!returnPoint)return;
  const {page,step}=returnPoint;
  clearReturn();
  page.step=step;jump(pages.indexOf(page));$('viewport').focus();
};
function slideSearchText(p){
  return p.searchText ??= [...p.body.children].filter(el=>!el.matches('script,style')).map(el=>el.textContent).join(' ').replace(/\s+/g,' ').trim();
}
function findSlides(){
  const query=$('search').value.trim().toLocaleLowerCase();
  if(!query){navChapter=-1;navigation();return}
  const nodes=[];
  for(const c of chapters){
    const chapterMatch=c.name.toLocaleLowerCase().includes(query);
    if(c.excluded)continue;
    const results=[];
    for(let i=c.start;i<c.end;i++){
      const p=pages[i];
      const text=slideSearchText(p);
      const at=text.toLocaleLowerCase().indexOf(query);
      if(!chapterMatch && at<0 && !p.title.toLocaleLowerCase().includes(query))continue;
      const button=document.createElement('button');button.textContent=p.title;numberSidebarSlide(button,i);
      let step=0;
      if(at>=0 && !p.title.toLocaleLowerCase().includes(query)){
        const start=Math.max(0,at-45),end=Math.min(text.length,at+query.length+65);
        const snippet=document.createElement('small');snippet.className='search-snippet';
        const mark=document.createElement('mark');mark.textContent=text.slice(at,at+query.length);
        snippet.append((start?'…':'')+text.slice(start,at),mark,text.slice(at+query.length,end)+(end<text.length?'…':''));
        button.append(snippet);
        step=p.groups.findIndex(group=>group.some(f=>f.textContent.replace(/\s+/g,' ').toLocaleLowerCase().includes(query)))+1;
      }
      button.onclick=()=>{$('search').value='';navChapter=-1;jump(i,true,step)};
      bindSlideChoice(button,p);results.push(button);
    }
    if(results.length){
      const heading=document.createElement('strong');heading.className='result-group';heading.textContent=c.name;
      nodes.push(heading,...results);
    }
  }
  if(!nodes.length)nodes.push(document.createTextNode('No matching chapters or slides.'));
  $('chapters').replaceChildren(...nodes);
}
$('search').oninput=findSlides;
$('search').onkeydown=e=>{
  if(e.key==='Escape'){$('search').value='';findSlides();$('viewport').focus();if(small.matches)rail(false)}
  if(e.key==='Enter' && $('search').value.trim())$('chapters').querySelector('button')?.click();
};
let activeVideo=null,autoplayMode='';
const originalMute=new WeakMap();
function updatePlayback(){
  if($('library-dialog').open)return;
  const video=[...(pages[index]?.body.querySelectorAll('video') || [])].find(v=>reading || !v.closest('.fragment[aria-hidden=true]'));
  const mode=$('video-autoplay').value;
  if(activeVideo===video && autoplayMode===mode)return;
  if(activeVideo){
    activeVideo.pause();
    if(originalMute.has(activeVideo)){
      activeVideo.muted=originalMute.get(activeVideo);originalMute.delete(activeVideo);
    }
  }
  activeVideo=video;autoplayMode=mode;
  if(!video || mode==='off')return;
  originalMute.set(video,video.muted);video.muted=mode==='muted';
  video.play().catch(()=>{}); // Native controls stay available if playback requires a user gesture.
}
function setAutoplay(mode){
  if(!['off','sound','muted'].includes(mode))return;
  $('video-autoplay').value=mode;
  try{localStorage.setItem('chapterbook-autoplay',mode)}catch{}
}
try{setAutoplay(localStorage.getItem('chapterbook-autoplay'))}catch{}
$('video-autoplay').onchange=e=>{setAutoplay(e.target.value);updatePlayback()};
function presentationCounts(){
  const counts={Chapters:new Set(pages.map(p=>p.chapter)).size,Slides:pages.length,Images:0,Videos:0,Audio:0,Embeds:0,Fragments:0};
  for(const p of pages){
    counts.Images+=p.body.querySelectorAll('img').length+Number(p.card.classList.contains('photo'));
    counts.Videos+=p.body.querySelectorAll('video').length;
    counts.Audio+=p.body.querySelectorAll('audio').length;
    counts.Embeds+=p.body.querySelectorAll('iframe').length;
    counts.Fragments+=p.groups.flat().length;
  }
  return counts;
}
function updateProgress(){
  const p=pages[index],mode=$('counter-mode').value;
  const label=!p?'':mode==='percent'?Math.round(100*(index+1)/pages.length)+'%':mode==='pages'?'Page '+(index+1)+' of '+pages.length:'';
  const step=p && label && !reading && p.fragments.length?' · Reveal '+p.step+' of '+p.fragments.length:'';
  $('location').hidden=!!p && !label;
  $('location').disabled=!p;
  $('location').textContent=p?(mode==='pages'?(index+1)+' / '+pages.length:label)+step:chapters.length?'All chapters are hidden. Show a chapter in the sidebar to resume.':'No deck loaded';
  $('progress').max=pages.length || 1;$('progress').value=p?index+1:0;
  $('progress').setAttribute('aria-valuetext',p?'Page '+(index+1)+' of '+pages.length:'No visible slides');
  $('progress').hidden=!$('show-progress').checked;
  document.body.classList.toggle('show-present-progress',$('present-progress').checked);
  $('presentation-counter').textContent=label;$('presentation-counter').hidden=!label || !$('present-progress').checked;
}
for(const id of ['counter-mode','show-progress','present-progress'])$(id).onchange=updateProgress;
function navigation(){
  syncEditor();syncDetails();updateProgress();
  syncPresentationStrips();
  const p=pages[index];
  if(!$('search').value.trim() && navChapter!==(p?.group??-2)){
    navChapter=p?.group??-2;
    const nodes=[];
    let visibleNumber=0;
    chapters.forEach((c,i)=>{
      if(c.excluded || lineage(c.parent).some(parent=>collapsed.has(parent)))return;
      const b=document.createElement('button');b.className='chapter';b.classList.toggle('active',c===p.chapter);
      b.title='Ctrl/⌘-click or drag across rows to select multiple chapters';
      const n=document.createElement('small');n.textContent=String(++visibleNumber).padStart(2,'0');b.append(n,c.name);
      if(railPreviews.checked && pages[c.start])b.prepend(chapterPreview(pages[c.start]));
      const active=c===p?.chapter,hasChildren=chapters.some(child=>child.parent===c && !child.excluded);
      const canFold=hasChildren || (active && c.end-c.start>1);
      const toggleFold=()=>{if(collapsed.has(c))collapsed.delete(c);else collapsed.add(c);navChapter=-1;navigation()};
      if(canFold && active && !small.matches)b.setAttribute('aria-expanded',!collapsed.has(c));
      b.onclick=()=>{
        if(active && !small.matches && canFold){toggleFold();return}
        collapsed.delete(c);navChapter=-1;jump(c.start,true);
      };
      const row=document.createElement('div');row.className='chapter-row';row.dataset.index=i;
      row.addEventListener('click',e=>{if(!e.target.closest('input,.grip,.hide-chapter'))modifierSelect(e,c)},true);
      const hide=document.createElement('button');hide.className='hide-chapter';hide.append($('hidden-title').querySelector('svg').cloneNode(true));
      hide.title='Move '+c.name+' to Hidden';hide.setAttribute('aria-label',hide.title);hide.onclick=()=>setVisibility(c,true);
      row.style.setProperty('--depth',c.depth);row.dataset.depth=c.depth;
      if(canFold){
        const fold=document.createElement('button');fold.className='fold';
        fold.textContent=collapsed.has(c)?'▸':'▾';fold.setAttribute('aria-expanded',!collapsed.has(c));
        fold.setAttribute('aria-label','Toggle subchapters of '+c.name);
        fold.onclick=toggleFold;
        row.append(fold);
      }
      bindChapterMenu(row,c);row.append(b,hide,dragHandle(i));nodes.push(row);
      if(active && !collapsed.has(c) && c.end-c.start>1)for(let j=c.start;j<c.end;j++){
        const s=sidebarSlide(pages[j],j>c.start?pages[j-1]:null,()=>jump(j,true));
        numberSidebarSlide(s,j);bindSlideChoice(s,pages[j]);s.dataset.slide=j;
        nodes.push(s);
      }
    });
    $('chapters').replaceChildren(...nodes);syncChapterSelection();
  }
  for(const s of $('chapters').querySelectorAll('[data-slide]'))s.setAttribute('aria-current',Number(s.dataset.slide)===index);
  if(p!==lastSidebarPage){
    lastSidebarPage=p;revealSidebarPage(p);
    // Reassigning the same image source restarts animation on slide entry.
    if(p?.card.classList.contains('replay-images')){
      for(const img of p.card.querySelectorAll('img[src]'))img.setAttribute('src',img.getAttribute('src'));
    }
  }
  updatePlayback();
  trackPage(p);
  updatePresenter();
  $('bookmark').disabled=!p;
  $('present-options').disabled=!p;
  if(!p){
    $('prev').disabled=$('next').disabled=true;
    $('location').textContent='All chapters are hidden. Show a chapter in the sidebar to resume.';
    $('progress').value=0;
    return;
  }
  const saved=bookmarks.has(p.markId);
  $('bookmark').setAttribute('aria-pressed',String(saved));
  $('bookmark').innerHTML=bookmarkIcon;
  $('bookmark').setAttribute('aria-label',saved?'Remove bookmark':'Add bookmark');
  $('bookmark').title=saved?'Remove bookmark (B)':'Save this slide and reveal step (B)';
  $('prev').disabled=index===0 && (reading || !p.step);
  $('next').disabled=index===pages.length-1 && (reading || p.step===p.fragments.length);
}
function fragmentGroups(root){
  const indexed=new Map(),rest=[];
  for(const node of root.querySelectorAll('.fragment')){
    const value=node.dataset.fragmentIndex;
    if(!/^\d+$/.test(value)){rest.push([node]);continue}
    const key=Number(value);
    if(!indexed.has(key))indexed.set(key,[]);
    indexed.get(key).push(node);
  }
  return [...[...indexed.keys()].sort((a,b)=>a-b).map(k=>indexed.get(k)),...rest];
}
const initialEffects='.fade-out,.semi-fade-out,.grow,.shrink,.strike,.custom,.highlight-red,.highlight-blue,.highlight-green,.highlight-current-red,.highlight-current-blue,.highlight-current-green';
function showFragments(groups,step,all=false,notify=false){
  groups.forEach((group,i)=>{
    const active=all || i<step,current=!all && i===step-1;
    const changed=group[0].classList.contains('visible')!==active;
    for(const f of group){
      f.classList.toggle('visible',active);
      f.classList.toggle('current-fragment',current);
      const hidden=!all && (!active?!f.matches(initialEffects):f.matches('.fade-out')||(!current&&f.matches('.current-visible,.fade-in-then-out')));
      f.setAttribute('aria-hidden',String(hidden));
    }
    if(notify && changed){
      const event=new CustomEvent(active?'fragmentshown':'fragmenthidden',{bubbles:true});
      event.fragment=group[0];event.fragments=group;group[0].dispatchEvent(event);
    }
  });
}
function sync(p,notify=false){
  if(!notify)p.card.style.removeProperty('--reveal-time');
  showFragments(p.groups,p.step,reading,notify);
}
function playReveal(page,group){
  for(const el of group)animateElements([el],fragmentEntrance(page,el),motionDuration('fragment'));
}
function fitHeadings(card){
  if(!card?.clientWidth)return;
  const items=card.querySelectorAll('.r-fit-text');
  if(!items.length)return;
  const style=card.ownerDocument.defaultView.getComputedStyle(card);
  const height=card.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom);
  const paper=card.querySelector('.paper');
  let low=1,high=card.clientWidth;
  function size(px){for(const node of items)node.style.fontSize=px+'px'}
  for(let n=0;n<12;n++){
    const mid=(low+high)/2;size(mid);
    if(Math.max(paper.offsetHeight,paper.scrollHeight)>height+1 || [...items].some(el=>el.scrollWidth>el.clientWidth+1))high=mid;
    else low=mid;
  }
  size(Math.floor(low));
}
const fitObserver=new ResizeObserver(entries=>{for(const entry of entries)fitHeadings(entry.target)});
const turnDuration={off:0,fast:240,normal:460,slow:800};
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
let pageTurn;
const elementAnimations=new Set();
function stopPageTurn(){pageTurn?.cancel();pageTurn=null;for(const anim of elementAnimations)anim.cancel();elementAnimations.clear()}
const speedScopes=['main','sub','slide','fragment'];
function motionDuration(scope){return turnDuration[$(scope+'-speed').value]}
function setMotionSpeed(scope,value){
  if(!Object.hasOwn(turnDuration,value))return;
  stopPageTurn();$(scope+'-speed').value=value;
  try{localStorage.setItem('deckloom-speed-'+scope,value)}catch{}
}
for(const scope of speedScopes){
  try{setMotionSpeed(scope,localStorage.getItem('deckloom-speed-'+scope) ?? localStorage.getItem('chapterbook-page-turn'))}catch{}
  $(scope+'-speed').onchange=e=>setMotionSpeed(scope,e.target.value);
}
reducedMotion.addEventListener('change',stopPageTurn);
function entryScope(oldPage,newPage){
  if(!oldPage || lineage(oldPage.chapter).at(-1)!==lineage(newPage.chapter).at(-1))return 'main';
  if(oldPage.chapter!==newPage.chapter || oldPage.miniChapter!==newPage.miniChapter)return 'sub';
  return 'slide';
}
function entranceFor(scope){
  return $(scope==='slide'?'element-transition':scope+'-elements').value;
}
const fragmentEffects=new Map([
  ['fade-up','fade-up'],['fade-down','fade-down'],['fade-left','fade-left'],['fade-right','fade-right'],
  ['current-visible','fade'],['fade-in-then-out','fade'],['fade-in-then-semi-out','fade'],
  ['fade-in','fade'],['fly-in','fly'],['typewriter','typewriter'],['flow-in','flow'],
  ['scatter','scatter'],['scatter-zoom','scatter-zoom'],['no-animation','off']
]);
function fragmentEntrance(p,element){
  if(element.matches(initialEffects))return 'off';
  for(const token of element.classList){
    if(fragmentEffects.has(token))return fragmentEffects.get(token);
  }
  const effect=$('fragment-transition').value;
  return effect==='inherit'?entranceFor(p.entryScope || entryScope(pages[index-1],p)):effect;
}
function turnChapter(oldPage,newPage,forward){
  if(oldPage===newPage)return;
  newPage.entryScope=entryScope(oldPage,newPage);
  playEntrance(newPage,newPage.entryScope,forward);
}
function playEntrance(page,scope,forward){
  const duration=motionDuration(scope);
  const miniature=page.card.ownerDocument!==document;
  if(!duration || reducedMotion.matches || (reading && !miniature))return;
  const effect=scope==='main'?$('main-transition').value:'off';
  const entrance=entranceFor(scope);
  const elements=entrance==='scatter'?page.body.querySelectorAll(':scope > :not(ul,ol), :scope > :is(ul,ol) > li'):page.body.children;
  animateElements([...elements].filter(el=>!el.matches('.fragment:not(.visible)') && el.getClientRects().length),entrance,duration);
  const sign=forward?1:-1;
  const frames={
    fade:[{opacity:0},{opacity:1}],
    slide:[{transform:'translateX('+sign*12+'%)',opacity:0},{transform:'none',opacity:1}],
    zoom:[{transform:'scale(.88)',opacity:0},{transform:'none',opacity:1}],
    flip:[{transformOrigin:forward?'left center':'right center',transform:'perspective(1600px) rotateY('+sign*-78+'deg)'},{transform:'none'}]
  };
  if(frames[effect]){
    const animation=page.card.animate(frames[effect],{duration,easing:'ease-out'});
    if(!miniature)pageTurn=animation;
  }
}
// Lay out the original text first, keeping inline formatting and grapheme clusters intact.
function animateText(elements,effect,duration){
  const doc=elements[0]?.ownerDocument;
  if(!doc || (reading && doc===document))return;
  const typing=effect==='typewriter',range=doc.createRange(),runs=[];
  const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null;
  let step=-1,last,offset=0;
  for(const el of elements){
    const walker=doc.createTreeWalker(el,NodeFilter.SHOW_TEXT);
    for(let node;node=walker.nextNode();){
      if(!node.data.trim() || node.parentElement.closest('svg,video,audio,script,style,.fragment:not(.visible),[aria-hidden="true"]'))continue;
      // Bound the work on unusually long slides, such as pasted source files.
      offset+=node.length;
      if(offset>3000){animateElements(elements,'fade',duration);return}
      const parts=[],chars=segmenter?segmenter.segment(node.data):Array.from(node.data);
      let start=0;
      for(const item of chars){
        const text=segmenter?item.segment:item;
        if(typing)step++;
        else{
          range.setStart(node,start);range.setEnd(node,start+text.length);
          const rect=range.getBoundingClientRect();
          if(rect.height){
            if(!last || rect.top>=last.bottom-1 || rect.bottom<=last.top+1)step++;
            last=rect;
          }
        }
        start+=text.length;
        if(parts.length && parts.at(-1).step===step)parts.at(-1).text+=text;
        else parts.push({step,text});
      }
      runs.push({node,parts});
    }
  }
  if(!runs.length){animateElements(elements,'fade',duration);return}
  const spacing=Math.min(duration*(typing ? .055 : .52),duration*8/Math.max(1,step));
  for(const {node,parts} of runs){
    const spans=parts.map(part=>{
      const span=doc.createElement('span');
      span.dataset.motionText='';
      span.textContent=part.text;
      return span;
    });
    node.replaceWith(...spans);
    let remaining=spans.length;
    spans.forEach((span,i)=>{
      const frames=typing?[{opacity:0},{opacity:1}]:[{opacity:0,top:'.65em'},{opacity:1,top:'0em'}];
      if(!typing)span.style.position='relative';
      const animation=span.animate(frames,{duration:typing?1:duration,delay:Math.max(0,parts[i].step)*spacing,fill:'backwards',easing:'ease-out'});
      if(doc===document)elementAnimations.add(animation);
      animation.onfinish=animation.oncancel=()=>{
        elementAnimations.delete(animation);
        if(--remaining===0){
          spans[0].replaceWith(node);
          for(const extra of spans.slice(1))extra.remove();
        }
      };
    });
  }
}
function animateElements(elements,effect,duration){
  if(effect==='off' || !duration || reducedMotion.matches)return;
  if(effect==='typewriter'){
    const speed=elements[0]?.closest('.card')?.dataset.typewriterSpeed;
    if(Object.hasOwn(turnDuration,speed))duration=turnDuration[speed];
    if(!duration)return;
  }
  if(effect==='flow' || effect==='typewriter')return animateText(elements,effect,duration);
  let directions=[];
  elements.forEach((el,i)=>{
    const view=el.ownerDocument.defaultView,miniature=el.ownerDocument!==document;
    if(reading && !miniature)return;
    const inline=effect!=='fade' && view.getComputedStyle(el).display==='inline';
    if(inline)el.classList.add('moving-inline');
    const from={opacity:0};
    const shift={'fade-up':'0,1.5em','fade-down':'0,-1.5em','fade-left':'1.5em,0','fade-right':'-1.5em,0'}[effect];
    if(shift)from.transform='translate('+shift+')';
    if(effect==='fly')from.transform='translate3d(-2.5rem,1rem,0)';
    if(effect==='scatter' || effect==='scatter-zoom'){
      el.classList.add('entering-offscreen');
      if(!directions.length)directions=[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]];
      const [dx,dy]=directions.splice(Math.floor(Math.random()*directions.length),1)[0];
      const rect=el.getBoundingClientRect();
      const x=dx<0?-rect.right-24:dx>0?view.innerWidth-rect.left+24:0;
      const y=dy<0?-rect.bottom-24:dy>0?view.innerHeight-rect.top+24:0;
      from.transform='translate3d('+x+'px,'+y+'px,0)'+(effect==='scatter-zoom'?' scale(.72)':'');
    }
    const animation=el.animate([from,{opacity:1,transform:'none'}],{duration,delay:Math.min(i,5)*45,fill:'backwards',easing:'cubic-bezier(.16,.68,.26,1)'});
    if(!miniature)elementAnimations.add(animation);
    animation.onfinish=animation.oncancel=()=>{
      elementAnimations.delete(animation);
      if(!el.getAnimations().some(a=>elementAnimations.has(a)))el.classList.remove('moving-inline','entering-offscreen');
    };
  });
}
function updateMotionPreviewButtons(){
  for(const button of $('motion').querySelectorAll('[data-preview-motion]'))button.disabled=!pages[index];
}
let previewTimer;
function playMotionMiniature(button){
  const scope=button.dataset.previewMotion,current=pages[index];
  if(!current)return;
  clearTimeout(previewTimer);
  const section=button.closest('.motion-section');
  let stage=section.querySelector('.motion-miniature');
  if(!stage){
    stage=document.createElement('div');stage.className='motion-miniature';
    section.append(stage);
  }
  const chapterTurn=scope==='main' || scope==='sub';
  const incoming=chapterTurn?(pages.slice(index+1).find(p=>entryScope(current,p)===scope) || pages[index+1] || current):current;
  const step=current.fragments.length?Math.min(current.step,current.fragments.length-1):0;
  drawPresenterSlide(stage,current,scope==='fragment'?step:current.step,'Transition preview');
  const frame=stage.firstElementChild,doc=frame.contentDocument;
  doc.getAnimations().forEach(animation=>animation.cancel());
  doc.querySelectorAll('[data-motion-text]').forEach(span=>span.replaceWith(span.textContent));
  doc.body.normalize();
  doc.querySelector('[data-preview-sample]')?.remove();
  button.textContent='Replay';
  const run=()=>{
    if(!$('theme-dialog').open)return;
    if(scope==='fragment'){
      const groups=fragmentGroups(doc);
      if(groups[step]){
        doc.querySelector('.card').style.setProperty('--reveal-time',motionDuration('fragment')+'ms');
        showFragments(groups,step+1);playReveal(current,groups[step]);return;
      }
      const fragment=doc.createElement('p');fragment.dataset.previewSample='';fragment.textContent='Revealed text';
      doc.querySelector('.content').append(fragment);
      fragment.classList.add('visible');fragment.removeAttribute('aria-hidden');
      animateElements([fragment],fragmentEntrance(current,fragment),motionDuration('fragment'));
    }else{
      drawPresenterSlide(stage,incoming,0,'Transition preview');
      playEntrance({card:doc.querySelector('.card'),body:doc.querySelector('.content')},scope,true);
    }
  };
  if(scope==='slide')run();else previewTimer=setTimeout(run,350);
}
$('theme-dialog').addEventListener('close',()=>clearTimeout(previewTimer));
$('motion').addEventListener('click',e=>{
  const button=e.target.closest('[data-preview-motion]');
  if(button)playMotionMiniature(button);
});
function motionPositions(oldPage,newPage){
  const pair=oldPage?.settings['data-motion-pair'];
  if(!pair || newPage.settings['data-motion-pair']!==pair || oldPage.chapter!==newPage.chapter ||
     reading || reducedMotion.matches || !motionDuration(entryScope(oldPage,newPage)))return null;
  return new Map([...oldPage.body.querySelectorAll('[data-id]')].map(el=>[el.dataset.id,el.getBoundingClientRect()]));
}
function moveMatchingObjects(positions,page,previous){
  if(!positions)return false;
  let matched=false;
  for(const el of page.body.querySelectorAll('[data-id]')){
    const from=positions.get(el.dataset.id);
    if(!from || !el.getClientRects().length)continue;
    matched=true;
    const to=el.getBoundingClientRect();
    const animation=el.animate([
      {transform:'translate('+(from.left-to.left)+'px,'+(from.top-to.top)+'px)'},
      {transform:'translate(0,0)'}
    ],{duration:motionDuration(entryScope(previous,page))*1.6,easing:'ease-in-out'});
    elementAnimations.add(animation);
    animation.onfinish=animation.oncancel=()=>elementAnimations.delete(animation);
  }
  return matched;
}
function jump(target,fromRail=false,step=fromRail?0:undefined){
  if(target<0 || target>=pages.length)return;
  const old=pages[index];
  const forward=target>index;
  const positions=Math.abs(target-index)===1?motionPositions(old,pages[target]):null;
  stopPageTurn();
  if(fromRail && old && index!==target && !returnPoint){
    returnPoint={page:old,step:old.step};$('resume').hidden=false;
    $('resume').title='Return to '+old.title;
  }
  if(old && index!==target){old.card.querySelectorAll('video,audio').forEach(m=>m.pause());if(!reading)old.card.hidden=true}
  index=target;
  const p=pages[index];if(Number.isInteger(step))p.step=Math.max(0,Math.min(step,p.fragments.length));
  p.card.hidden=false;sync(p);
  if(reading)p.card.scrollIntoView({block:'start'});else p.card.scrollTop=0;
  if(!moveMatchingObjects(positions,p,old))turnChapter(old,p,forward);
  if(fromRail && small.matches)rail(false);
  if(fromRail)$('viewport').focus({preventScroll:true});
  navigation();
}
function sectionStartInDirection(slides,current,dir){
  for(let i=current+dir;i>=0 && i<slides.length;i+=dir){
    if(i===0 || slides[i].chapter!==slides[i-1].chapter || slides[i].miniChapter!==slides[i-1].miniChapter)return i;
  }
  return -1;
}
const navigationKeys=['Space','PageUp','PageDown','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
function handleNavigationKey(e){
  if(!navigationKeys.includes(e.code))return;
  $('exit-presentation').hidden=true;
  e.preventDefault();
  if(e.repeat)return;
  if(e.code==='ArrowLeft' || e.code==='ArrowRight'){
    const dir=e.code==='ArrowLeft'?-1:1;
    const browsingSlides=!slideStrip.nav.hidden && !slideStrip.closing && !chapterStrip.nav.matches(':hover');
    const target=browsingSlides?index+dir:sectionStartInDirection(pages,index,dir);
    if(pages[target])jump(target,false,0);
  }else{
    const backward=e.code==='ArrowUp' || e.code==='PageUp' || (e.code==='Space' && e.shiftKey);
    move(backward?-1:1);
  }
}
function move(dir){
  if(!pages.length)return;
  const p=pages[index];
  if(!reading && ((dir>0 && p.step<p.fragments.length) || (dir<0 && p.step>0))){
    stopPageTurn();p.card.style.setProperty('--reveal-time',motionDuration('fragment')+'ms');p.step+=dir;sync(p,true);navigation();
    if(dir>0){const el=p.fragments[p.step-1];el.scrollIntoView({block:'nearest'});playReveal(p,p.groups[p.step-1])}
  }else if(pages[index+dir]){
    pages[index+dir].step=dir<0?pages[index+dir].fragments.length:0;jump(index+dir);
  }
}
function setMode(on){
  stopPageTurn();
  reading=on;$('viewport').classList.toggle('reading',on);
  $('read').setAttribute('aria-pressed',on);$('present').setAttribute('aria-pressed',!on);
  pages.forEach((p,i)=>{p.card.hidden=!on && i!==index;sync(p)});
  if(pages.length)jump(index);else navigation();
}
const mapScroll=$('map-scroll'),mapGrid=$('map-grid'),mapStage=$('map-stage');
let mapScale=1;
function sizeMap(){
  if(!mapScroll.clientWidth)return;
  const roots=[...mapGrid.children].filter(el=>el.tagName==='SECTION');
  const width=mapScroll.clientWidth/mapScale;
  const columns=Math.max(1,Math.min(roots.length,Math.floor((width-28)/220)));
  mapGrid.style.width=width+'px';
  mapGrid.style.gridTemplateColumns='repeat('+columns+',minmax(0,1fr))';
  roots.forEach((card,i)=>{
    const row=Math.floor(i/columns),reverse=row%2===1;
    card.style.gridRow=row+1;card.style.gridColumn=reverse?columns-i%columns:i%columns+1;
    card.classList.toggle('path-reverse',reverse);
    if(i===roots.length-1)return;
    let link=card.querySelector(':scope > .path-link');
    if(!link){link=document.createElement('span');link.setAttribute('aria-hidden','true');card.append(link)}
    const turn=(i+1)%columns===0;
    link.className='path-link'+(turn?' path-turn':'');
    link.textContent=turn?(reverse?'→':'←'):(reverse?'←':'→');
  });
  roots.forEach((card,i)=>{
    const link=card.querySelector(':scope > .path-turn');
    if(link)link.style.height=(roots[i+1].offsetTop-card.offsetTop)+'px';
  });
  mapGrid.style.left='0';mapGrid.style.top='0';
  mapGrid.style.transform='scale('+mapScale+')';
  mapStage.style.height=Math.ceil(mapGrid.offsetHeight*mapScale)+'px';
}
const mapSizer=new ResizeObserver(sizeMap);
mapSizer.observe(mapGrid);mapSizer.observe(mapScroll);
function scaleMap(factor,x,y){
  const before=mapGrid.getBoundingClientRect(),scrollBox=mapScroll.getBoundingClientRect();
  x??=scrollBox.left+mapScroll.clientWidth/2;y??=scrollBox.top+mapScroll.clientHeight/2;
  const hovered=document.elementFromPoint(x,y)?.closest('.map-slide,.map-heading');
  const anchor=hovered && mapGrid.contains(hovered)?hovered:mapGrid;
  const bounds=anchor===mapGrid?before:anchor.getBoundingClientRect();
  const fraction=bounds.height?(y-bounds.top)/bounds.height:0;
  mapScale=Math.max(.2,Math.min(3,mapScale*factor));
  sizeMap();
  const after=anchor.getBoundingClientRect();
  mapScroll.scrollTop+=after.top+fraction*after.height-y;
  $('map-scale').textContent=Math.round(100*mapScale)+'%';
  $('map-out').disabled=mapScale<=.2;$('map-in').disabled=mapScale>=3;
}
function zoomMap(delta){scaleMap(1.12**delta)}
$('map-out').onclick=()=>zoomMap(-1);
$('map-in').onclick=()=>zoomMap(1);
mapScroll.addEventListener('wheel',e=>{
  if(!e.deltaY || e.target.closest('select'))return;
  e.preventDefault();
  const pixels=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?mapScroll.clientHeight:1);
  scaleMap(Math.exp(-Math.max(-120,Math.min(120,pixels))*.00065),e.clientX,e.clientY);
},{passive:false});
let mapDrag=null,suppressMapClick=false;
mapScroll.addEventListener('pointerdown',e=>{
  suppressMapClick=false;
  if(e.pointerType==='touch' || !(e.button===1 || (e.button===0 && e.altKey)) || e.target.closest('select,.map-grip'))return;
  e.preventDefault();
  const rect=mapScroll.getBoundingClientRect();
  if(e.clientX-rect.left>=mapScroll.clientWidth || e.clientY-rect.top>=mapScroll.clientHeight)return;
  mapDrag={id:e.pointerId,x:e.clientX,y:e.clientY,left:mapScroll.scrollLeft,top:mapScroll.scrollTop,panning:false};
});
mapScroll.addEventListener('pointermove',e=>{
  const d=mapDrag;
  if(!d || d.id!==e.pointerId)return;
  const dx=e.clientX-d.x,dy=e.clientY-d.y;
  if(!d.panning){
    if(Math.hypot(dx,dy)<5)return;
    mapScroll.setPointerCapture(e.pointerId);d.panning=true;mapScroll.classList.add('panning');
  }
  mapScroll.scrollLeft=d.left-dx;mapScroll.scrollTop=d.top-dy;
});
function endMapDrag(e){
  if(mapDrag?.id!==e.pointerId)return;
  suppressMapClick=mapDrag.panning;mapDrag=null;mapScroll.classList.remove('panning');
}
window.addEventListener('pointerup',endMapDrag);
mapScroll.addEventListener('pointercancel',endMapDrag);
mapScroll.addEventListener('click',e=>{
  if(suppressMapClick && e.detail){e.preventDefault();e.stopPropagation()}
  suppressMapClick=false;
},true);
mapScroll.addEventListener('dragstart',e=>e.preventDefault());
$('map').addEventListener('keydown',e=>{
  if(e.ctrlKey || e.altKey || e.metaKey || e.target.closest('select,input') || !['+','=','-'].includes(e.key))return;
  e.preventDefault();zoomMap(e.key==='-'?-1:1);
});
// Covers belong to the navigation UI. Never insert them into the slide DOM.
let presentationCover='',chapterCovers=new Map();
function readCovers(setup,files){
  const paths=setup?.chapterCovers;
  return {cover:typeof setup?.cover==='string'?setup.cover:'',
    chapterCovers:new Map(files.filter(f=>paths && Object.hasOwn(paths,f) && typeof paths[f]==='string').map(f=>[f,paths[f]]))};
}
function localCover(path,resolve){
  if(!path || /^(?:[a-z][a-z\d+.-]*:|[\\/])/i.test(path.trim()))return '';
  const src=resolve(path);
  return /^(blob:|data:image\/)/i.test(src)?src:'';
}
function coverTile(name,src,variant=0){
  const tile=document.createElement('span');
  tile.className='map-preview photo cover-tile';
  tile.setAttribute('aria-hidden','true');
  // Give text-only chapters a stable illustration without storing another image.
  let seed=variant;
  for(const char of name)seed=(Math.imul(seed,31)+char.codePointAt(0))>>>0;
  seed=Math.imul(seed^(seed>>>16),0x9e3779b1)>>>0;
  tile.style.setProperty('--cover-hue',Math.floor(seed/2**32*360));
  tile.style.setProperty('--sun-x',(55+seed%26)+'%');
  if(src){
    const image=document.createElement('img');image.alt='';image.loading='lazy';image.decoding='async';
    image.onerror=()=>image.remove();image.src=src;tile.append(image);
  }
  const title=document.createElement('strong');title.textContent=name;tile.append(title);
  return tile;
}
function chapterPreview(page){
  const c=page.chapter,custom=chapterCovers.get(c.file);
  if(custom==='@slide')return mapPreview(page);
  const src=custom?localCover(custom,deckResolve):localCover(c.cover,page.resolve);
  if(!src && (page.card.classList.contains('photo') || page.body.querySelector('img,video[poster]')))return mapPreview(page);
  return coverTile(c.name,src,1);
}
function mapPreview(page){
  const preview=document.createElement('span');preview.className='map-preview';preview.setAttribute('aria-hidden','true');
  if(page.card.dataset.textAlign)preview.dataset.textAlign=page.card.dataset.textAlign;
  if(page.card.hasAttribute('data-feather')){
    preview.dataset.feather='';
    preview.style.setProperty('--text-feather',page.card.style.getPropertyValue('--text-feather'));
  }
  if(page.card.classList.contains('photo')){
    preview.classList.add('photo');preview.classList.toggle('pixel-background',page.card.classList.contains('pixel-background'));
    preview.classList.toggle('glow-slide',page.card.classList.contains('glow-slide'));
    for(const key of ['--photo','--veil','--size'])preview.style.setProperty(key,page.card.style.getPropertyValue(key));
  }
  preview.style.backgroundColor=page.card.style.backgroundColor;
  const picture=page.body.querySelector('img,video[poster]');
  if(picture){
    const img=document.createElement('img');img.alt='';img.loading='lazy';img.src=picture.getAttribute('poster') || picture.src;preview.append(img);
    if(page.card.classList.contains('media-only')){preview.classList.add('media-thumbnail');return preview}
  }
  const text=document.createElement('span');text.className='map-excerpt';
  for(const block of [...page.body.children].slice(0,6)){
    if(!block.textContent.trim())continue;
    const line=document.createElement(/^H[1-6]$/.test(block.tagName)?'strong':'span');
    line.textContent=block.textContent.trim().slice(0,220);text.append(line);
  }
  if(!text.childElementCount)text.textContent=page.title;
  preview.prepend(text);return preview;
}
document.addEventListener('pointerdown',e=>{
  if(e.button!==0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)return;
  // Menu and sort commands act on the current selection.
  if(e.target.closest('#chapter-context,#export-md-dialog,#sort-controls'))return;
  const section=e.target.closest('#map-grid section');
  if(sortChapter && pickedSlides.size && !pickedSlides.has(section?.slideIndex)){
    pickedSlides.clear();syncSortSelection();
  }
  if(!selected.size && !mapPickedSlides.size)return;
  const row=e.target.closest('#chapters .chapter-row');
  const chapter=section?.chapter || (row && chapters[Number(row.dataset.index)]);
  const slide=e.target.closest('.selectable-slide,.map-slide')?.slide;
  if((chapter && selected.has(chapter)) || (slide && mapPickedSlides.has(slide)))return;
  selected.clear();mapPickedSlides.clear();syncChapterSelection();syncSlidePicks();
},true);
function enableBoxSelection(surface){
  let drag=null,ignoreClick=false;
  surface.addEventListener('pointerdown',e=>{
    ignoreClick=false;
    if(e.pointerType!=='mouse' || e.button!==0 || e.altKey ||
       e.target.closest('select,input,.map-grip,.grip,.hide-chapter,.path-link'))return;
    const rect=surface.getBoundingClientRect();
    if(e.clientX>=rect.left+surface.clientWidth || e.clientY>=rect.top+surface.clientHeight)return;
    const sorting=surface===mapScroll && !!sortChapter;
    const targets=[];
    const add=(node,set,value)=>targets.push({node,set,value});
    if(surface===mapScroll){
      for(const section of mapGrid.querySelectorAll('section')){
        if(sorting){add(section,pickedSlides,section.slideIndex);continue}
        add(section.querySelector(':scope > .map-heading'),selected,section.chapter);
        for(const node of section.querySelectorAll(':scope > .map-slide,:scope > .map-branch > .map-slide')){
          if(section.hasAttribute('data-folded') && node.parentElement===section)
            add(node,selected,section.chapter);
          else add(node,mapPickedSlides,node.slide);
        }
      }
    }else{
      for(const node of surface.children){
        if(node.slide)add(node,mapPickedSlides,node.slide);
        else if(node.matches('.chapter-row'))add(node,selected,chapters[Number(node.dataset.index)]);
      }
    }
    const sets=sorting?[pickedSlides]:[selected,mapPickedSlides];
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,targets,sorting,
      baseline:sets.map(set=>[set,e.ctrlKey || e.metaKey?Array.from(set):[]])};
  });
  surface.addEventListener('pointermove',e=>{
    if(!drag || drag.id!==e.pointerId)return;
    if(!drag.box){
      if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return;
      surface.setPointerCapture(e.pointerId);
      drag.box=document.createElement('div');drag.box.className='selection-box';
      (surface.closest('dialog') || document.body).append(drag.box);
    }
    const left=Math.min(drag.x,e.clientX),top=Math.min(drag.y,e.clientY);
    const right=Math.max(drag.x,e.clientX,left+1),bottom=Math.max(drag.y,e.clientY,top+1);
    Object.assign(drag.box.style,{left:left+'px',top:top+'px',width:right-left+'px',height:bottom-top+'px'});
    for(const [set,initial] of drag.baseline){set.clear();for(const item of initial)set.add(item)}
    for(const {node,set,value} of drag.targets){
      const r=node.getBoundingClientRect();
      if(r.width && r.height && r.right>left && r.left<right && r.bottom>top && r.top<bottom)set.add(value);
    }
    if(drag.sorting){
      if(pickedSlides.size)sortSelection=pickedSlides.values().next().value;
      syncSortSelection();
    }else{syncChapterSelection();syncSlidePicks()}
  });
  function finish(e){
    if(drag?.id!==e.pointerId)return;
    ignoreClick=!!drag.box;drag.box?.remove();drag=null;
  }
  window.addEventListener('pointerup',finish);
  window.addEventListener('pointercancel',finish);
  surface.addEventListener('click',e=>{
    if(ignoreClick && e.detail){e.preventDefault();e.stopImmediatePropagation()}
    ignoreClick=false;
  },true);
}
enableBoxSelection(mapScroll);
enableBoxSelection($('chapters'));
enableBoxSelection($('map-results'));
let mapMediaFindings=null;
function mapSlide(i,cover=false){
  const p=pages[i];
  const button=document.createElement('button');button.className='map-slide';button.slide=p;
  button.setAttribute('aria-label','Open slide '+(i+1)+' · '+p.title);
  button.append(cover && !mapMediaFindings?chapterPreview(p):mapPreview(p));
  if(mapMediaFindings?.has(p)){
    button.classList.add('media-finding');
    const badge=document.createElement('span');badge.className='media-finding-label';badge.textContent='⚠ Media issue';
    button.append(badge);button.title=mapMediaFindings.get(p).join('\n');
    button.setAttribute('aria-label',button.getAttribute('aria-label')+' · '+button.title);
  }
  if(i===index)button.setAttribute('aria-current','page');
  bindSlideMenu(button,p);
  button.setAttribute('aria-pressed',String(mapPickedSlides.has(p)));
  button.onclick=e=>{
    if(cover && button.parentElement?.hasAttribute('data-folded')){
      if(modifierSelect(e,p.chapter))return;
    }else if(toggleSlidePick(e,p))return;
    $('map').close();jump(i,true);
  };
  return button;
}
function mapGrip(chapter){
  const grip=document.createElement('button');grip.className='map-grip';grip.textContent='⠿';
  grip.setAttribute('aria-label','Reorder '+chapter.name);
  grip.title='Drag to an arrow to insert, or to the center of a cover to nest. Arrow keys reorder siblings.';
  function reorder(target,placement){
    if(!target || lineage(target).some(c=>movingRoots(chapter).includes(c)))return;
    const expanded=new Set([...mapGrid.querySelectorAll('.map-toggle[aria-expanded=true]')].map(b=>b.closest('section').chapter));
    if(placement==='inside')expanded.add(target);
    moveChapter(chapter,target,placement);
    renderMap(expanded);
    const moved=[...mapGrid.querySelectorAll('section')].find(el=>el.chapter===chapter);
    moved?.querySelector('.map-grip')?.focus({preventScroll:true});
  }
  grip.onkeydown=e=>{
    if(!['ArrowLeft','ArrowUp','ArrowRight','ArrowDown'].includes(e.key))return;
    e.preventDefault();const siblings=chapters.filter(c=>c.parent===chapter.parent && !c.excluded);
    const delta=['ArrowLeft','ArrowUp'].includes(e.key)?-1:1;
    reorder(siblings[siblings.indexOf(chapter)+delta],delta<0?'before':'after');
  };
  bindChapterDrag(grip,chapter,true,reorder);
  return grip;
}
function mapChapter(chapter,children,openBranch,order){
  const section=document.createElement('section');
  section.chapter=chapter;bindChapterMenu(section,chapter);
  section.addEventListener('click',e=>{
    if(e.target.closest('section')===section && !e.target.closest('.map-grip,.map-slide,select'))modifierSelect(e,chapter);
  },true);
  section.style.setProperty('--branch-indent',Math.min(chapter.depth,4)*.65+'em');
  const heading=document.createElement('h'+Math.min(3+chapter.depth,6));heading.className='map-heading';
  const toggle=document.createElement('button');toggle.className='map-toggle';
  const count=chapter.end-chapter.start;
  const number=document.createElement('span');number.className='chapter-order';number.textContent=order;
  const label=document.createElement('span');label.textContent=chapter.name+' · '+count+(count===1?' slide':' slides');
  toggle.append(number,label);
  const panel=document.createElement('div');panel.className='map-branch';panel.id='map-branch-'+chapter.start;
  toggle.setAttribute('aria-controls',panel.id);
  const first=mapSlide(chapter.start,true),cover=first.querySelector('.cover-tile');
  heading.append(mapGrip(chapter),toggle);section.append(heading,first);
  (children.get(chapter) || []).forEach((child,i)=>section.append(mapChapter(child,children,openBranch,order+'.'+(i+1))));
  section.append(panel);
  function expand(on){
    // A folded cover represents the whole chapter. Expanded previews are slides.
    if(on)bindSlideMenu(first,pages[chapter.start]);
    else bindChapterMenu(first,chapter);
    toggle.setAttribute('aria-expanded',on);panel.hidden=!on;section.toggleAttribute('data-folded',!on);
    if(cover){
      const size=count+(count===1?' slide':' slides');
      label.textContent=on?chapter.name+' · '+size:size;
      toggle.title=chapter.name;
      toggle.setAttribute('aria-label',order+' · '+chapter.name+' · '+size);
      first.replaceChildren(on?mapPreview(pages[chapter.start]):cover);
    }
    if(!on || panel.childElementCount)return;
    const topics=document.createElement('select');topics.setAttribute('aria-label','Jump to a topic in '+chapter.name);
    topics.add(new Option('Jump to topic…',''));
    for(let i=chapter.start;i<chapter.end;i++){
      const p=pages[i];
      if(!p.notes && p.body.children.length===1 && p.body.firstElementChild.matches('h1,h2,h3'))
        topics.add(new Option(p.title,String(i)));
      if(i===chapter.start)continue;
      if(p.miniChapter!==pages[i-1].miniChapter){
        const label=document.createElement('h4');label.className='map-mini-title';
        label.textContent='Subchapter · '+p.title;panel.append(label);
      }
      panel.append(mapSlide(i));
    }
    if(topics.length>1){
      topics.onchange=()=>{if(topics.value!==''){$('map').close();jump(Number(topics.value),true)}};
      panel.prepend(topics);
    }

  }
  toggle.onclick=()=>expand(panel.hidden);
  expand(openBranch.has(chapter));
  return section;
}
function renderMap(openBranch){
  const children=new Map();
  for(const chapter of chapters){
    if(chapter.excluded)continue;
    if(!children.has(chapter.parent))children.set(chapter.parent,[]);
    children.get(chapter.parent).push(chapter);
  }
  const groups=(children.get(undefined) || []).map((c,i)=>mapChapter(c,children,openBranch,String(i+1).padStart(2,'0')));
  $('map-grid').replaceChildren(...(groups.length?groups:['All chapters are hidden.']));
  const picker=$('map-chapter');picker.replaceChildren(new Option('Locate chapter…',''));
  for(const c of chapters.filter(c=>!c.excluded))picker.add(new Option('　'.repeat(c.depth)+c.name,String(c.start)));
  syncChapterSelection();showMapMatches();sizeMap();
}
function openChapterMap(findings=null){
  mapMediaFindings=findings;
  const expanded=new Set();
  if(findings){
    for(const page of findings.keys())for(const chapter of lineage(page.chapter))expanded.add(chapter);
    $('map-title').textContent='Chapter map · Media issues';
  }else for(const chapter of lineage(pages[index]?.chapter?.parent))expanded.add(chapter);
  $('map-query').value='';renderMap(expanded);
  $('map').showModal();sizeMap();
  mapScroll.scrollLeft=0;mapScroll.scrollTop=0;
  const current=mapGrid.querySelector('.media-finding') || [...mapGrid.querySelectorAll('section')].find(el=>el.chapter===pages[index]?.chapter)?.querySelector('.map-toggle');
  current?.focus({preventScroll:true});current?.scrollIntoView({block:'nearest',inline:'nearest'});
}
$('overview').onclick=()=>openChapterMap();
$('map-chapter').onchange=e=>{
  if(e.target.value==='')return;
  $('map-query').value='';showMapMatches();
  const chapter=pages[Number(e.target.value)].chapter;
  for(const c of lineage(chapter).reverse()){
    const branch=$('map-branch-'+c.start);
    if(branch?.hidden)branch.parentElement.querySelector('.map-toggle').click();
  }
  $('map-branch-'+chapter.start)?.parentElement.querySelector('.map-heading').scrollIntoView({block:'start',inline:'center'});
};
function showMapMatches(){
  const query=$('map-query').value.trim().toLowerCase(),results=$('map-results');
  results.replaceChildren();results.hidden=!query;$('map-scroll').hidden=!!query;
  if(!query)return;
  pages.forEach((p,i)=>{
    if(!(p.chapter.name+' '+p.title+' '+p.body.textContent).toLowerCase().includes(query))return;
    const b=document.createElement('button');b.textContent=p.chapter.name+' · '+(i+1)+' · '+p.title;
    bindSlideChoice(b,p);b.onclick=()=>{$('map').close();jump(i,true)};results.append(b);
  });
  if(!results.childElementCount)results.textContent='No matching slides.';
}
$('map-query').oninput=showMapMatches;
$('map').onclose=()=>{previousMap=null;$('back-to-map').hidden=true;mapMediaFindings=null;sortChapter=null;$('map').classList.remove('sorting-slides');$('map-title').textContent='Chapter map';$('sort-controls').hidden=true;mapDrag=null;suppressMapClick=false;mapScroll.classList.remove('panning');$('map-grid').replaceChildren()};
$('close-map').onclick=()=>$('map').close();
$('present').onclick=()=>{if(!$('source-pane').hidden)$('edit-source').click();setMode(false);$('viewport').focus({preventScroll:true})};
$('read').onclick=()=>{if(!$('source-pane').hidden)$('edit-source').click();setMode(true);$('viewport').focus({preventScroll:true})};
$('next').onclick=()=>move(1);$('prev').onclick=()=>move(-1);
$('viewport').addEventListener('scroll',()=>{
  if(!reading)return;
  const top=$('viewport').getBoundingClientRect().top+4;
  let i=pages.findLastIndex(p=>p.card.getBoundingClientRect().top<=top);
  if($('viewport').scrollTop+$('viewport').clientHeight >= $('viewport').scrollHeight-2)i=pages.length-1;
  if(i>=0 && i!==index){index=i;navigation()}
},{passive:true});
function makeStrip(navId,trackId,backId,forwardId){
  const nav=$(navId),track=$(trackId),back=$(backId),forward=$(forwardId);
  const strip={nav,track,back,forward,timer:0,closing:false,motion:null,resizing:false,height:0};
  const grip=document.createElement('div');
  grip.className='strip-resizer';grip.tabIndex=0;
  grip.setAttribute('role','separator');grip.setAttribute('aria-orientation','horizontal');
  grip.setAttribute('aria-controls',trackId);
  grip.title='Resize '+nav.querySelector('.strip-label').textContent+' banner';
  grip.setAttribute('aria-label',grip.title);nav.append(grip);
  strip.grip=grip;
  const direction=navId==='chapter-carousel'?1:-1;
  let startY,startHeight;
  grip.onpointerdown=e=>{
    if(e.button!==0 || !e.isPrimary)return;
    keepStripOpen(strip);strip.resizing=true;startY=e.clientY;startHeight=nav.offsetHeight;
    grip.setPointerCapture(e.pointerId);e.preventDefault();
  };
  grip.onpointermove=e=>{
    if(grip.hasPointerCapture(e.pointerId))resizeStrip(strip,startHeight+direction*(e.clientY-startY));
  };
  grip.onlostpointercapture=e=>{
    strip.resizing=false;
    if(!nav.contains(document.elementFromPoint(e.clientX,e.clientY)))scheduleStripClose(strip);
  };
  grip.onkeydown=e=>{
    if(!['ArrowUp','ArrowDown'].includes(e.key))return;
    e.preventDefault();e.stopPropagation();resizeStrip(strip,nav.offsetHeight+direction*(e.key==='ArrowDown'?12:-12));
  };
  back.onclick=()=>track.scrollBy({left:-track.clientWidth*.8});
  forward.onclick=()=>track.scrollBy({left:track.clientWidth*.8});
  nav.addEventListener('wheel',e=>{
    if(e.ctrlKey)return;
    e.preventDefault();
    const distance=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
    track.scrollLeft+=distance*(e.deltaMode===1?16:e.deltaMode===2?track.clientWidth:1);
  },{passive:false});
  track.onscroll=()=>{
    if(strip===slideStrip && !strip.nav.hidden){
      if(track.scrollLeft<track.clientWidth && firstThumbnail>0)extendSlideStrip(-1);
      if(track.scrollWidth-track.scrollLeft-track.clientWidth<track.clientWidth && nextThumbnail<pages.length)extendSlideStrip(1);
    }
    updateStripArrows(strip);
  };
  nav.onpointerenter=()=>keepStripOpen(strip);
  nav.onpointerleave=()=>scheduleStripClose(strip);
  return strip;
}
const chapterStrip=makeStrip('chapter-carousel','carousel-track','carousel-back','carousel-forward');
const slideStrip=makeStrip('slide-carousel','slides-track','slides-back','slides-forward');
let firstThumbnail=0,nextThumbnail=0,highlightedSlide=null;
function updateStripArrows({track,back,forward}){
  back.disabled=track.scrollLeft<=1;
  forward.disabled=track.scrollLeft+track.clientWidth>=track.scrollWidth-1;
}
function cancelStripClose(strip){clearTimeout(strip.timer);strip.timer=0}
function keepStripOpen(strip){
  cancelStripClose(strip);
  if(strip.closing)animateStrip(strip,false);
}
function animateStrip(strip,closing,from){
  const nav=strip.nav;
  const outside=strip===chapterStrip?'translateY(-100%)':'translateY(100%)';
  const start=from || getComputedStyle(nav).transform;
  strip.motion?.cancel();strip.motion=null;strip.closing=closing;
  function finish(){
    strip.motion=null;strip.closing=false;
    if(closing){nav.hidden=true;strip.track.replaceChildren()}
  }
  if(reducedMotion.matches){finish();return}
  const animation=nav.animate([{transform:start},{transform:closing?outside:'translateY(0)'}],
    {duration:180,easing:closing?'ease-in':'ease-out'});
  strip.motion=animation;
  animation.onfinish=()=>{if(strip.motion===animation)finish()};
}
function resizeStrip(strip,height){
  const max=Math.max(68,Math.floor(innerHeight*.45));
  strip.height=Math.min(max,Math.max(68,Math.round(height)));
  strip.nav.style.height=strip.height+'px';
  const first=strip.track.querySelector('button');
  if(first){
    const frame=first.firstChild,clone=frame.firstChild;
    const overhead=strip.nav.clientHeight-strip.track.clientHeight+strip.track.offsetHeight-strip.track.clientHeight+
      first.offsetHeight-frame.offsetHeight+6;
    const ratio=parseFloat(clone.style.width)/parseFloat(clone.style.height);
    strip.nav.style.setProperty('--thumb-width',Math.max(32,(strip.height-overhead)*ratio)+'px');
    scaleStripFrames(strip.track.children);
  }
  strip.grip.setAttribute('aria-valuenow',String(strip.height));
  strip.grip.setAttribute('aria-valuemin','68');strip.grip.setAttribute('aria-valuemax',String(max));
  updateStripArrows(strip);
}
function scheduleStripClose(strip){
  if(!strip.nav.hidden && !strip.timer && !strip.closing && !strip.resizing)strip.timer=setTimeout(()=>closeStrip(strip),1000);
}
function closeStrip(strip,immediate=false){
  cancelStripClose(strip);
  if(strip.nav.hidden)return;
  if(strip.nav.contains(document.activeElement))$('viewport').focus({preventScroll:true});
  if(immediate){strip.motion?.cancel();strip.motion=null;strip.closing=false;strip.nav.hidden=true;strip.track.replaceChildren()}
  else animateStrip(strip,true);
}
function stripButton(page,label,cover=false){
  const button=document.createElement('button');
  const caption=document.createElement('span');caption.className='map-caption';caption.textContent=label;
  const frame=document.createElement('span');frame.className='film-frame';
  const preview=cover?chapterPreview(page):null;
  const clone=preview?.classList.contains('cover-tile')?preview:page.card.cloneNode(true);
  clone.hidden=false;clone.inert=true;clone.removeAttribute('id');
  clone.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));
  clone.querySelectorAll('iframe,audio,video').forEach(media=>{
    const poster=media.getAttribute('poster');
    if(poster){const img=document.createElement('img');img.src=poster;media.replaceWith(img)}
    else{const icon=document.createElement('span');icon.textContent='▶';media.replaceWith(icon)}
  });
  const box=$('viewport').getBoundingClientRect();
  clone.style.width=box.width+'px';clone.style.height=box.height+'px';
  frame.style.aspectRatio=box.width+' / '+box.height;
  frame.append(clone);button.append(frame,caption);button.title=label;
  button.onclick=()=>{const target=pages.indexOf(page);if(target>=0)jump(target,true)};
  return button;
}
function scaleStripFrames(buttons){
  for(const button of buttons){
    const frame=button.firstChild;
    frame.firstChild.style.transform='scale('+frame.clientWidth/parseFloat(frame.firstChild.style.width)+')';
  }
}
function appendStripButtons(strip,buttons){
  strip.track.append(...buttons);
  if(strip.height)resizeStrip(strip,strip.height);else scaleStripFrames(buttons);
  updateStripArrows(strip);
}
function extendSlideStrip(dir){
  const track=slideStrip.track;
  const start=dir<0?Math.max(0,firstThumbnail-24):nextThumbnail;
  const end=dir<0?firstThumbnail:Math.min(pages.length,nextThumbnail+24);
  if(start>=end)return;
  const buttons=[];
  for(let i=start;i<end;i++)buttons.push(stripButton(pages[i],(i+1)+' · '+pages[i].title));
  if(dir>0){
    nextThumbnail=end;
    appendStripButtons(slideStrip,buttons);
  }else{
    firstThumbnail=start;
    const anchor=track.firstElementChild,oldX=anchor.getBoundingClientRect().left;
    track.prepend(...buttons);scaleStripFrames(buttons);
    track.scrollLeft+=anchor.getBoundingClientRect().left-oldX;
  }
}
function syncPresentationStrips(){
  const current=pages[index];
  if(!chapterStrip.nav.hidden && current){
    const root=lineage(current.chapter).at(-1);
    const active=Array.from(chapterStrip.track.children).find(button=>button.chapter===root);
    if(active && !active.hasAttribute('aria-current')){
      chapterStrip.track.querySelector('[aria-current]')?.removeAttribute('aria-current');
      active.setAttribute('aria-current','true');
      active.scrollIntoView({block:'nearest',inline:'nearest'});
    }
  }
  if(!slideStrip.nav.hidden && current && highlightedSlide!==current){
    highlightedSlide=current;
    const track=slideStrip.track;
    if(!track.children.length || index<firstThumbnail || index>=nextThumbnail){
      track.replaceChildren();
      firstThumbnail=nextThumbnail=Math.max(0,index-8);
      extendSlideStrip(1);
    }
    const active=track.children[index-firstThumbnail];
    track.querySelector(':scope > [aria-current]')?.removeAttribute('aria-current');
    active.setAttribute('aria-current','page');
    active.scrollIntoView({block:'nearest',inline:'nearest'});
    updateStripArrows(slideStrip);
  }
}
function openStrip(strip){
  keepStripOpen(strip);
  if(!strip.nav.hidden || !pages[index])return;
  strip.nav.hidden=false;
  if(strip===chapterStrip){
    const buttons=chapters.filter(c=>!c.parent && !c.excluded).map(chapter=>{
      const button=stripButton(pages[chapter.start],chapter.name,true);button.chapter=chapter;return button;
    });
    appendStripButtons(strip,buttons);
  }else highlightedSlide=null;
  syncPresentationStrips();
  strip.grip.setAttribute('aria-valuenow',String(strip.nav.offsetHeight));
  animateStrip(strip,false,strip===chapterStrip?'translateY(-100%)':'translateY(100%)');
}
document.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse' || !document.body.classList.contains('presenting') || e.buttons)return;
  if(audienceView){
    const button=$('return-main');
    if(e.clientY<=12){
      button.hidden=false;
      button.style.left=Math.max(0,Math.min(innerWidth-button.offsetWidth,e.clientX-button.offsetWidth/2))+'px';
    }else if(!button.contains(e.target))button.hidden=true;
    return;
  }
  for(const strip of [chapterStrip,slideStrip]){
    const atEdge=strip===chapterStrip?e.clientY<=12:e.clientY>=innerHeight-12;
    if(atEdge)openStrip(strip);
    else if(strip.nav.contains(e.target))keepStripOpen(strip);
    else scheduleStripClose(strip);
  }
},{passive:true});
window.addEventListener('blur',()=>{scheduleStripClose(chapterStrip);scheduleStripClose(slideStrip)});
const hideAudienceReturn=()=>{$('return-main').hidden=true};
window.addEventListener('blur',hideAudienceReturn);
document.documentElement.addEventListener('pointerleave',hideAudienceReturn);
let audienceView=false;
$('return-main').onclick=()=>setAudienceView(false,presenter && !presenter.closed?presenter.document:null,false);
function presentationView(on){
  closeStrip(chapterStrip,true);closeStrip(slideStrip,true);hideAudienceReturn();
  document.body.classList.toggle('presenting',on);
  if(on)$('presentation-counter').after($('progress'));
  else $('location').after($('progress'));
  $('presentation-mode').setAttribute('aria-pressed',String(on));
  $('exit-presentation').hidden=true;
  if(on && !reading && pages[index]){stopPageTurn();const p=pages[index];p.entryScope=entryScope(pages[index-1],p);playEntrance(p,p.entryScope,true)}
  if(reading && pages[index])pages[index].card.scrollIntoView({block:'start'});
  $('viewport').focus({preventScroll:true});
}
$('presentation-mode').onclick=()=>presentationView(!document.body.classList.contains('presenting'));
$('exit-presentation').onclick=()=>presentationView(false);
$('viewport').addEventListener('click',e=>{
  if(audienceView || !document.body.classList.contains('presenting') || e.target.closest('a,button,input,select,textarea,video,audio,iframe'))return;
  $('exit-presentation').hidden=!$('exit-presentation').hidden;
});
document.addEventListener('keydown',e=>{
  if(!$('trash-preview').hidden){
    if(e.key==='Escape'){e.preventDefault();collapseTrash();return}
    if(navigationKeys.includes(e.code) && !e.altKey && !e.ctrlKey && !e.metaKey &&
       !e.target.closest('input,select,textarea,video,audio') && !(e.code==='Space' && e.target.closest('button,summary'))){
      e.preventDefault();
      const backward=['ArrowLeft','ArrowUp','PageUp'].includes(e.code) || (e.code==='Space' && e.shiftKey);
      const dir=backward?-1:1;
      const target=['ArrowRight','ArrowLeft'].includes(e.code)?sectionStartInDirection(trashSlides,trashIndex,dir):trashIndex+dir;
      if(!e.repeat && target>=0 && target<trashSlides.length)showTrashSlide(target);
    }
    return;
  }

  if(e.defaultPrevented || e.isComposing || e.ctrlKey || e.altKey || e.metaKey)return;
  if(e.target.isContentEditable || e.target.closest('input,select,textarea,video,audio'))return;
  const key=e.key.toLowerCase();
  if(audienceView && !navigationKeys.includes(e.code)){
    if(key==='escape' && (!presenter || presenter.closed)){audienceView=false;presentationView(false)}
    e.preventDefault();return;
  }
  const dialog=document.querySelector('dialog[open]');
  if(dialog){
    if(dialog===$('map') && key==='m'){e.preventDefault();if(!e.repeat)dialog.close()}
    return;
  }
  if(e.key==='Escape' && (!chapterStrip.nav.hidden || !slideStrip.nav.hidden)){closeStrip(chapterStrip);closeStrip(slideStrip);return}
  if(e.key==='Escape' && document.body.classList.contains('presenting')){presentationView(false);return}
  if(!$('welcome').hidden)return;
  const actions={m:'overview',f:'presentation-mode',p:'presentation-mode',b:'bookmark',s:reading?'present':'read',e:'edit-source'};
  if(Object.hasOwn(actions,key)){
    const button=$(actions[key]);
    if(button.disabled)return;
    e.preventDefault();
    if(e.repeat)return;
    if(key==='e' && document.body.classList.contains('presenting'))presentationView(false);
    button.click();return;
  }
  if(e.code==='Space' && e.target.closest('button,a') && e.target!==$('next') && e.target!==$('prev'))return;
  if(e.key==='/'){e.preventDefault();if(document.body.classList.contains('presenting'))presentationView(false);rail(true);$('search').focus();$('search').select();return}
  if(e.code==='Space' && e.target===$('prev'))return;
  handleNavigationKey(e);
});
const setupMarker='<!-- deckloom-setup -->',legacySetupMarker='<!-- chapterbook-setup -->';
function isSetup(text){return [setupMarker,legacySetupMarker].some(marker=>text.trimStart().startsWith(marker))}
function setupMessage(message){
  $('setup-status').textContent=message;
  $('setup-status').hidden=false;
}
function savedPosition(page,step){
  return {slide:JSON.parse(page.markId),step};
}
function captureSetup(){
  return {
    version:1,cover:presentationCover,chapterCovers:Object.fromEntries(chapterCovers),slideBreaks:{...activeBreaks},counterMode:$('counter-mode').value,showProgress:$('show-progress').checked,presentProgress:$('present-progress').checked,
    chapters:chapters.map(c=>c.file),
    parents:parentPairs(),
    hidden:chapters.filter(c=>hiddenFiles.has(c.file)).map(c=>c.file),
    theme:$('theme').value,
    animationSpeeds:Object.fromEntries(speedScopes.map(scope=>[scope,$(scope+'-speed').value])),
    mainTransition:$('main-transition').value,
    fragmentTransition:$('fragment-transition').value,mainElements:$('main-elements').value,subElements:$('sub-elements').value,
    elementTransition:$('element-transition').value,typography:structuredClone(typography),
    autoplay:$('video-autoplay').value,
    mode:reading?'scroll':'slides',
    position:pages[index]?savedPosition(pages[index],pages[index].step):null,
    bookmarks:allPages.filter(p=>bookmarks.has(p.markId)).map(p=>({slide:JSON.parse(p.markId),...bookmarks.get(p.markId)}))
  };
}
const indexName='deckloom-index.md',indexMarker='<!-- deckloom-index -->';
const legacyIndexName='chapterbook-index.md',legacyIndexMarker='<!-- chapterbook-index -->';
function settingsMarkdown(marker,title,data){
  return [marker,'','# '+title,'','```json',JSON.stringify(data,null,2),'```',''].join('\n');
}
function downloadSettings(filename,marker,title,data){
  const url=URL.createObjectURL(new Blob([settingsMarkdown(marker,title,data)],{type:'text/markdown;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download=filename;
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function exportSetup(){downloadSettings('deckloom-setup.md',setupMarker,'Deckloom setup',captureSetup())}
function exportIndex(){
  if(collection?.playlists?.has(collection.current))return saveInlinePlaylist(true);
  const talks=new Map(collection?.indexes);
  talks.set(collection?.hasManifest?collection.current:'',captureSetup());
  downloadSettings(indexName,indexMarker,'Deckloom folder index',legacyIndexData(collection,collection?.current,talks));
  setupMessage('Place '+indexName+' in the folder you open with Deckloom.');
};
function settingsJson(text,marker){
  const block=text.match(/^```json[ \t]*\r?\n([\s\S]*?)\r?\n```[ \t]*\r?$/m);
  if(!text.trimStart().startsWith(marker) || !block)throw Error('Unrecognized Deckloom settings file.');
  return JSON.parse(block[1]);
}
function readIndex(text){
  const index=settingsJson(text,text.trimStart().startsWith(legacyIndexMarker)?legacyIndexMarker:indexMarker);
  if(index?.version!==1 || !Array.isArray(index.talks) || !index.talks.every(row=>Array.isArray(row) && row.length===2 && typeof row[0]==='string'))
    throw Error('Unsupported Deckloom folder index.');
  return index;
}
function restoreSetup(text){applySetup(settingsJson(text,text.trimStart().startsWith(legacySetupMarker)?legacySetupMarker:setupMarker))}
function applySetup(setup){
  const validPosition=p=>p && Array.isArray(p.slide) && p.slide.length===3 &&
    typeof p.slide[0]==='string' && typeof p.slide[1]==='string' &&
    Number.isSafeInteger(p.slide[2]) && p.slide[2]>=0 && Number.isSafeInteger(p.step) && p.step>=0;
  if(setup?.version!==1 || !Array.isArray(setup.chapters) || !setup.chapters.every(c=>typeof c==='string') ||
    new Set(setup.chapters).size!==setup.chapters.length || !Object.hasOwn(themes,setup.theme) ||
    (setup.pageTurn!==undefined && !Object.hasOwn(turnDuration,setup.pageTurn)) ||
    (setup.animationSpeeds!==undefined && (!setup.animationSpeeds || !speedScopes.every(scope=>Object.hasOwn(turnDuration,setup.animationSpeeds[scope])))) ||
    !['scroll','slides'].includes(setup.mode) || (setup.position!==null && !validPosition(setup.position)) ||
    (setup.hidden!==undefined && !(Array.isArray(setup.hidden) && setup.hidden.every(f=>typeof f==='string'))) ||
    !Array.isArray(setup.bookmarks) || !setup.bookmarks.every(validPosition)){
    throw Error('This setup is incomplete or uses an unsupported format.');
  }
  // Older indexes linked chapter entrances to the ordinary slide entrance.
  setup={...setup};
  for(const key of ['mainElements','subElements']){
    if(setup[key]==null || setup[key]==='inherit')setup[key]=setup.elementTransition ?? 'off';
  }
  for(const [key,id] of [['mainTransition','main-transition'],['elementTransition','element-transition'],['mainElements','main-elements'],['subElements','sub-elements'],['fragmentTransition','fragment-transition']]){
    if(setup[key]!==undefined && ![...$(id).options].some(o=>o.value===setup[key]))throw Error('Unknown transition in settings.');
  }
  if((setup.counterMode!==undefined && !['pages','percent','off'].includes(setup.counterMode)) ||
    ['showProgress','presentProgress'].some(key=>setup[key]!==undefined && typeof setup[key]!=='boolean'))throw Error('Invalid progress display settings.');
  validateTypography(setup.typography ?? {});
  const nextBreaks=checkedBreaks(setup.slideBreaks ?? activeBreaks);
  if(JSON.stringify(nextBreaks)!==JSON.stringify(activeBreaks)){
    if(sourceDrafts.size)throw Error('Finish the paused Markdown edit before changing slide breaks.');
    if(!setup.chapters.some(file=>activeFiles.some(f=>f.name===file)))throw Error('Open the matching chapter folder before restoring this setup.');
    loadDeck(activeFiles,$('book').textContent,deckResolve,storageName,nextBreaks);
  }
  const available=new Set(chapters.map(c=>c.file));
  const order=setup.chapters.filter(file=>available.has(file));
  if(!order.length)throw Error('Open the matching chapter folder before restoring this setup.');
  const byId=new Map(allPages.map(page=>[page.markId,page]));
  const restored=new Map();
  for(const entry of setup.bookmarks){
    const page=byId.get(JSON.stringify(entry.slide));
    if(page)restored.set(page.markId,bookmarkRecord({...bookmarks.get(page.markId),...entry},page));
  }
  const covers=readCovers(setup,[...available]);
  presentationCover=covers.cover;chapterCovers=covers.chapterCovers;
  readParents(setup.parents ?? []);resetOutlineHistory();collapsed.clear();selected.clear();
  hiddenFiles=new Set((setup.hidden || []).filter(file=>available.has(file)));
  const position=byId.get(JSON.stringify(setup.position?.slide));
  applyOrder(order,false);
  bookmarks=restored;
  renderBookmarks();clearReturn();$('search').value='';
  if(position && pages.includes(position)){index=pages.indexOf(position);position.step=Math.min(setup.position.step,position.fragments.length)}
  else if(pages[index])pages[index].step=0;
  saveHidden();saveOutline();
  if(setup.slideBreaks)try{localStorage.setItem('deckloom-breaks:'+storageName,JSON.stringify(activeBreaks))}catch{}
  pages.forEach(p=>p.card.querySelectorAll('audio,video').forEach(m=>m.pause()));
  if(setup.autoplay!==undefined)setAutoplay(setup.autoplay);
  for(const scope of speedScopes)setMotionSpeed(scope,setup.animationSpeeds?.[scope] ?? setup.pageTurn);
  $('main-transition').value=setup.mainTransition ?? 'zoom';
  $('fragment-transition').value=setup.fragmentTransition ?? 'scatter-zoom';
  $('main-elements').value=setup.mainElements;$('sub-elements').value=setup.subElements;
  $('element-transition').value=setup.elementTransition ?? 'fade';typography=structuredClone(setup.typography ?? {});loadThemeImages();
  $('counter-mode').value=setup.counterMode ?? 'pages';$('show-progress').checked=setup.showProgress ?? true;
  $('present-progress').checked=setup.presentProgress ?? false;
  applyTheme(setup.theme);setMode(setup.mode==='scroll');
  try{
    localStorage.setItem(orderKey,JSON.stringify(chapters.map(c=>c.file)));
    localStorage.setItem(bookmarkKey,JSON.stringify([...bookmarks]));
  }catch{}
  const details=['Setup restored.'];
  if(order.length<setup.chapters.length)details.push('Missing chapters: '+(setup.chapters.length-order.length)+'.');
  if(restored.size<setup.bookmarks.length)details.push('Skipped bookmarks: '+(setup.bookmarks.length-restored.size)+'.');
  if(setup.position && !position)details.push('Saved slide unavailable. Showing the first page.');
  if(details.length>1)setupMessage(details.join(' '));else $('setup-status').hidden=true;
}
$('restore-setup').onclick=()=>$('setup-file').click();
$('setup-file').onchange=async e=>{
  const [file]=e.target.files;e.target.value='';
  if(!file)return;
  try{restoreSetup(await file.text())}catch(err){setupMessage(err.message)}
};
function decodeFilePath(path){
  // Decode one UTF-8 character at a time so literal or malformed escapes survive.
  return path.replace(/%(?:[cd][0-9a-f]%[89ab][0-9a-f]|e[0-9a-f](?:%[89ab][0-9a-f]){2}|f[0-4](?:%[89ab][0-9a-f]){3}|[0-7][0-9a-f])/gi,encoded=>{
    try{return decodeURIComponent(encoded)}catch{return encoded}
  });
}
let collection=null,importId=0;
function presentationLists(text,paths,allowMissing=false){
  let lists;
  try{lists=JSON.parse(text.replace(/^\uFEFF/,''))}catch{throw Error('chapterbook.json must contain valid JSON.')}
  if(!lists || Array.isArray(lists) || typeof lists!=='object' || !Object.keys(lists).length)
    throw Error('chapterbook.json needs at least one named presentation.');
  const result=new Map(Object.entries(lists));
  for(const [name,files] of result){
    if(!name.trim() || !Array.isArray(files) || !files.length || new Set(files).size!==files.length)
      throw Error('Each presentation needs a name and a list of distinct Markdown files.');
    for(const file of files)if(typeof file!=='string' || !/\.md$/i.test(file) || (!allowMissing&&!paths.has(file)))
      throw Error('Chapter missing from “'+name+'”: '+file);
  }
  return result;
}
function fileResolver(library,fresh,references){
  const {paths}=library;
  return function resolve(raw){
    if(/^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(raw))return raw;
    let url;
    try{url=new URL(raw,'https://chapterbook.invalid/')}catch{return raw}
    const pathname=url.pathname.slice(1);
    const decoded=decodeFilePath(pathname);
    const key=paths.has(decoded)?decoded:pathname;
    const file=paths.get(key);
    if(!file)return library.embedded && Object.hasOwn(demoAssets,raw)?demoAssets[raw]:raw;
    references?.set(raw,{file,hash:url.hash});
    if(!fresh.has(key))fresh.set(key,URL.createObjectURL(file));
    return fresh.get(key)+url.hash;
  }
}
function showTalk(library,name,remember=true){
  const {root,lists,sources,hasManifest}=library;
  if(remember && library===collection){
    if(sourceDrafts.size)throw Error('Finish the paused Markdown edit before switching presentations.');
    for(const file of activeFiles)sources.set(file.name,file);
    library.indexes.set(hasManifest?library.current:'',captureSetup());
  }
  const fresh=new Map(),references=new Map();
  const resolve=fileResolver(library,fresh,references);
  try{
    const missing=lists.get(name).filter(path=>!sources.has(path));
    if(missing.length)throw Error('Missing chapters: '+missing.join(', ')+'. Use Library → Arrange to remove missing references.');
    const files=lists.get(name).map(path=>sources.get(path)).filter(f=>!isSetup(f.text));
    const settings=library.indexes.get(hasManifest?name:'');
    let format;
    try{if(settings?.slideBreaks)format=checkedBreaks(settings.slideBreaks)}catch{}
    loadDeck(files,name,resolve,hasManifest?JSON.stringify([root,name]):root,format);
  }catch(err){fresh.forEach(u=>URL.revokeObjectURL(u));throw err}
  assetFiles=library.embedded?null:references;blobs.forEach(u=>URL.revokeObjectURL(u));blobs=fresh;
  refreshButton.hidden=!!library.embedded;
  collection=library;library.current=name;sharedUsage(editingFile);
  const playlist=library.playlists?.get(name);
  $('export-index').lastChild.textContent=playlist?'Download playlist':'Export index';
  $('export-index').title=playlist?'Download the current presentation as a Markdown playlist':'Download deckloom-index.md';
  $('talk-choice').replaceChildren(...Array.from(lists.keys(),title=>new Option(title,title)));
  $('book').hidden=hasManifest;
  $('talk-choice').value=name;$('talk-picker').hidden=!hasManifest;$('error').hidden=true;
  const key=hasManifest?name:'';
  if(library.indexes.has(key)){
    try{applySetup(library.indexes.get(key))}catch(err){setupMessage('Folder index skipped. '+err.message)}
  }
  if(!library.indexes.has(key))library.indexes.set(key,captureSetup());
}
$('talk-choice').onchange=e=>{
  try{showTalk(collection,e.target.value)}catch(err){
    e.target.value=collection.current;$('error').textContent=err.message;$('error').hidden=false;
  }
};
const refreshButton=$('refresh-content');
function checkRefresh(lib){
  if(lib!==collection || lib.embedded)throw Error('Open a local presentation folder first.');
  if(writingSource || sourceDrafts.size)throw Error('Finish your Markdown edit before refreshing.');
  const files=new Map(lib.sources);
  for(const file of activeFiles)files.set(file.name,file);
  for(const file of files.values()){
    const saved=savedSource.get(file);
    if(saved && saved.text!==file.text)throw Error('Save '+file.name+' before refreshing. Your edits are still open.');
  }
}
function discoverChapters(paths){
  const files=[];
  for(const path of paths.keys()){
    const parts=path.split('/'),file=parts.pop().toLowerCase();
    if(playlistPath(path) || !file.endsWith('.md') || [indexName,legacyIndexName].includes(file))continue;
    if(parts.some(part=>part.startsWith('.') || part==='node_modules'))continue;
    files.push(path);
  }
  const compare=new Intl.Collator(undefined,{numeric:true}).compare;
  return files.sort((a,b)=>{
    const x=a.split('/'),y=b.split('/');
    for(let i=0;;i++){
      const left=i===x.length-1,right=i===y.length-1;
      if(left!==right)return left?-1:1;
      if(left || x[i]!==y[i])return compare(x[i],y[i]) || (x[i]<y[i]?-1:x[i]>y[i]?1:0);
    }
  });
}
async function refreshContent(lib,root,paths,directory,id){
  if(root!==lib.root)throw Error('Select the original folder, '+lib.root+', to refresh.');
  const name=lib.current;
  const sources=new Map(lib.sources);
  // Refresh the existing library without changing the saved presentation lists.
  for(const file of lib.lists.get(name)){
    if(!sources.get(file)?.playlist && !paths.has(file))throw Error('Missing '+file+'. The presentation was left unchanged.');
  }
  await Promise.all([...new Set([...discoverChapters(paths),...sources.keys()])].map(async file=>{
    if(sources.get(file)?.playlist)return;
    if(paths.has(file))sources.set(file,{name:file,text:await paths.get(file).text()});
    else sources.delete(file);
  }));
  if(id!==importId || collection!==lib || name!==lib.current)return;
  checkRefresh(lib);
  const old=pages[index],offset=old?index-old.chapter.start:0;
  const indexes=new Map(lib.indexes);
  indexes.set(lib.hasManifest?name:'',captureSetup());
  // Keep the index conflict check tied to the version originally opened.
  const originalIndex=lib.paths.get(indexName);
  if(originalIndex)paths.set(indexName,originalIndex);
  else paths.delete(indexName);
  const next={...lib,paths,sources,indexes,directory,lists:new Map(lib.lists),playlists:new Map(lib.playlists)};
  for(const [title,oldEntry] of next.playlists){
    const raw=await paths.get(oldEntry.path)?.text();
    if(raw==null || raw===oldEntry.original)continue;
    const entry=readPlaylist(oldEntry.path,raw);
    if(entry.name!==title)throw Error('Reopen the folder to load renamed playlists.');
    for(const f of oldEntry.inline)sources.delete(f.name);
    registerPlaylist(next,entry);
  }
  if(id!==importId || collection!==lib || name!==lib.current)return;
  checkRefresh(lib);
  showTalk(next,name,false);
  if(old && pages[index]?.markId!==old.markId){
    const chapter=chapters.find(c=>c.file===old.chapter.file);
    if(chapter && !chapter.excluded)jump(Math.min(chapter.start+offset,chapter.end-1),false,old.step);
  }
  setupMessage('Refreshed from '+root+'.');
}
async function readFolder(directory,lib=null){
  const paths=new Map(),entries=[],id=++importId;
  async function visit(folder,prefix){
    for await(const entry of folder.values()){
      if(id!==importId)return;
      const key=prefix+entry.name;
      if(entry.kind==='directory'){
        if(!['.git','.hg','.svn'].includes(entry.name))await visit(entry,key+'/');
      }else entries.push([key,entry]);
    }
  }
  await visit(directory,'');
  for(let i=0;i<entries.length;i+=32){
    if(id!==importId)return;
    const batch=await Promise.all(entries.slice(i,i+32).map(async ([key,entry])=>[key,await entry.getFile()]));
    for(const [key,file] of batch)paths.set(key,file);
  }
  if(id!==importId)return;
  if(lib)await refreshContent(lib,directory.name,paths,directory,id);
  else await openPresentationFolder(directory.name,paths,id,directory);
}
async function chooseFolder(lib=null){
  const fallback=lib?$('refresh-folder'):$('folder');
  if(!window.showDirectoryPicker){fallback.click();return}
  let directory;
  try{
    directory=await window.showDirectoryPicker({id:'deckloom-presentations',mode:'read'});
  }catch(err){
    if(err.name!=='AbortError')fallback.click();
    return;
  }
  await readFolder(directory,lib);
}
$('open').onclick=$('welcome-open').onclick=()=>chooseFolder().catch(folderError);
refreshButton.onclick=async()=>{
  const lib=collection;
  try{
    checkRefresh(lib);
    refreshButton.disabled=true;
    if(!lib.directory){await chooseFolder(lib);return}
    if(await lib.directory.requestPermission({mode:'read'})!=='granted'){
      setupMessage('Allow folder access to refresh your slides.');return;
    }
    await readFolder(lib.directory,lib);
  }catch(err){setupMessage(err.message)}
  finally{refreshButton.disabled=false}
};
let droppedDirectory;
$('refresh-folder').onchange=$('welcome-folder').onchange=$('folder').onchange=async e=>{
  const selected=[...e.target.files];e.target.value='';if(!selected.length)return;
  const root=selected[0].webkitRelativePath.split('/')[0];
  const paths=new Map(selected.map(f=>[f.webkitRelativePath.slice(root.length+1),f]));
  const id=++importId;
  if(e.target===$('refresh-folder')){
    try{await refreshContent(collection,root,paths,null,id)}catch(err){setupMessage(err.message)}
    return;
  }
  const handle=e.target===$('welcome-folder')?await droppedDirectory:null;
  droppedDirectory=null;
  if(id===importId)openPresentationFolder(root,paths,id,handle?.kind==='directory' && handle.name===root?handle:null);
};
function folderError(err){
  if(!$('welcome').hidden)$('welcome-status').textContent=err.message;
  else {$('error').textContent=err.message;$('error').hidden=false}
}
async function openPresentationFolder(root,paths,id,directory=null){
  try{
    const manifest=paths.get('chapterbook.json');
    let designs,active,indexes=new Map(),indexError='';
    const indexFile=paths.get(indexName) ?? paths.get(legacyIndexName);
    if(indexFile){
      try{const index=readIndex(await indexFile.text());indexes=new Map(index.talks);designs=index.designs;active=index.active}catch(err){indexError='Folder index skipped. '+err.message}
    }
    const chapterFiles=discoverChapters(paths);
    const lists=manifest?presentationLists(await manifest.text(),paths,!!indexFile&&!indexError):new Map([[root,chapterFiles]]);
    const names=new Set(chapterFiles);
    for(const files of lists.values())for(const path of files)if(paths.has(path))names.add(path);
    if(!designs && !manifest && indexes.size && !indexes.has('')){
      designs=[...indexes].map(([name,setup])=>[name,setup?.chapters]);
    }
    for(const entry of Array.isArray(designs)?designs:[]){
      if(Array.isArray(entry?.[1]))for(const path of entry[1])if(paths.has(path) && /\.md$/i.test(path))names.add(path);
    }
    const sources=new Map(await Promise.all([...names].map(async name=>[name,{name,text:await paths.get(name).text()}])));
    if(id!==importId)return;
    if(!manifest)lists.set(root,chapterFiles.filter(path=>!isSetup(sources.get(path).text)));
    const library={root,paths,lists,sources,directory,indexes,hasManifest:!!manifest,savedActive:active};
    loadDesigns(library,designs);
    if(designs?.length&&!library.designs)throw Error('Invalid presentation list in the folder index. Check the names and Markdown file paths.');
    await loadPlaylists(library);
    if(id!==importId)return;
    library.active=library.lists.has(active)?active:library.lists.keys().next().value;
    if(library.playlists.size || library.playlistWarning || indexFile && !indexError && (library.designs || [...indexes.values()].some(s=>s?.chapters?.length))){
      endTour(false);openLibrary(library);return;
    }
    showTalk(library,library.active);
    $('welcome').hidden=true;endTour(false);
    $('viewport').focus({preventScroll:true});
    if(indexError)setupMessage(indexError);
  }catch(err){if(id===importId)folderError(err)}
}
const welcome=$('welcome');
// A native directory input enumerates dropped files just like the folder picker,
// including on file:// origins where the legacy directory reader can fail.
welcome.ondragenter=e=>{if(e.dataTransfer.types.includes('Files'))welcome.classList.add('drag-over')};
welcome.ondragleave=e=>{if(!welcome.contains(e.relatedTarget))welcome.classList.remove('drag-over')};
welcome.ondrop=e=>{
  welcome.classList.remove('drag-over');
  const item=e.dataTransfer.items[0];
  droppedDirectory=e.target===$('welcome-folder') && item?.getAsFileSystemHandle
    ?item.getAsFileSystemHandle().catch(()=>null):null;
  if(e.target!==$('welcome-folder')){
    e.preventDefault();$('welcome-status').textContent='Drop your folder inside the marked area.';
  }
};

function presenterPreview(p,current){
  if(!p)return 'End of presentation';
  const copy=p.body.cloneNode(true);
  if(current && !reading)copy.querySelectorAll('.fragment[aria-hidden=true]').forEach(el=>el.remove());
  for(const el of copy.querySelectorAll('img,video,audio,iframe')){
    el.replaceWith(document.createTextNode(el.alt || el.getAttribute('aria-label') || ''));
  }
  return [...copy.children].map(el=>el.textContent.trim()).filter(Boolean).join('\n\n') || p.title;
}
function drawPresenterSlide(slot,page,step,title){
  if(!page){slot.resizeObserver?.disconnect();slot.replaceChildren('End of presentation');return}
  let frame=slot.querySelector('iframe');
  if(!frame){
    frame=slot.ownerDocument.createElement('iframe');
    frame.setAttribute('sandbox','allow-same-origin');frame.tabIndex=-1;slot.replaceChildren(frame);
    const observer=slot.resizeObserver=new ResizeObserver(()=>frame.style.transform='scale('+slot.clientWidth/960+')');
    observer.observe(slot);frame.style.transform='scale('+slot.clientWidth/960+')';

  }
  frame.title=title;
  const doc=frame.contentDocument,root=doc.documentElement;
  for(const attr of [...root.attributes])if(attr.name.startsWith('data-'))root.removeAttribute(attr.name);
  for(const attr of document.documentElement.attributes)if(attr.name.startsWith('data-'))root.setAttribute(attr.name,attr.value);
  root.style.cssText=document.documentElement.style.cssText;
  if(frame.slide!==page || frame.css!==page.chapter.css){
    doc.head.replaceChildren(...[...document.querySelectorAll('head style')].map(style=>style.cloneNode(true)));
    const copy=page.card.cloneNode(true);copy.hidden=false;copy.removeAttribute('id');
    copy.querySelectorAll('[data-motion-text]').forEach(span=>span.replaceWith(span.textContent));
    copy.normalize();
    copy.querySelectorAll('script,object,embed,iframe,style').forEach(el=>el.remove());
    for(const node of copy.querySelectorAll('*')){
      for(const attr of [...node.attributes])if(/^on/i.test(attr.name))node.removeAttribute(attr.name);
      if(node.matches('video,audio')){node.removeAttribute('autoplay');node.muted=true;node.controls=false;node.preload='metadata'}
    }
    doc.body.className='presenting';doc.body.replaceChildren(copy);frame.slide=page;frame.css=page.chapter.css;
  }
  showFragments(fragmentGroups(doc.body),step,reading);
  fitHeadings(doc.querySelector('.card'));
}
function updatePresenter(){
  if(!presenter || presenter.closed)return;
  const doc=presenter.document,p=pages[index];
  if(!doc.querySelector('#lookup-return'))return;
  syncPresenterRehearsal(doc);
  doc.getElementById("lookup-return").disabled=!returnPoint;
  if(doc.lookupPages!==pages)doc.refreshLookup();
  doc.querySelector('#where').textContent=p?p.chapter.name+' · Page '+(index+1)+' of '+pages.length:'All chapters hidden';
  drawPresenterSlide(doc.querySelector('#current'),p,reading?p?.fragments.length:p?.step,'Current slide preview');
  const nextReveal=p && !reading && p.step<p.fragments.length;
  const upcoming=pages[index+1];
  doc.querySelector('#reveal-heading').textContent=nextReveal?'Next reveal · '+(p.step+1)+' of '+p.fragments.length:'Next reveal';
  doc.querySelector('#reveal').hidden=!nextReveal;
  doc.querySelector('#no-reveal').hidden=!!nextReveal;
  if(nextReveal){
    const slot=doc.querySelector('#reveal');
    drawPresenterSlide(slot,p,p.step+1,'Next reveal preview');
    const fragments=fragmentGroups(slot.querySelector('iframe').contentDocument);
    fragments.forEach((group,i)=>group.forEach(element=>element.toggleAttribute('data-next-reveal',i===p.step)));
  }
  drawPresenterSlide(doc.querySelector('#upcoming'),upcoming,reading?upcoming?.fragments.length:0,'Next slide preview');
  doc.querySelector('#forward').textContent=nextReveal?'Reveal':'Next slide';
  const saved=readSetting(deckKey('presenter-place')),target=pages.find(page=>page.markId===saved?.id);
  doc.querySelector('#add-mark').disabled=!p;
  doc.querySelector('#save-place').disabled=!p;
  doc.querySelector('#continue-place').disabled=!target;
  doc.querySelector('#place-label').textContent=target?'Saved · '+target.chapter.name+' · '+target.title:'';
  const notes=doc.querySelector('#notes');
  const template=document.createElement('template');
  template.innerHTML=marked.parse(p?.notes || 'No speaker notes for this slide.');
  // Notes support Markdown formatting without creating active embeds in the speaker window.
  for(const el of [...template.content.querySelectorAll('*')].reverse()){
    if(!/^(P|UL|OL|LI|STRONG|EM|CODE|PRE|BLOCKQUOTE|H[1-6]|BR|HR)$/.test(el.tagName))el.replaceWith(...el.childNodes);
    else for(const a of [...el.attributes])el.removeAttribute(a.name);
  }
  notes.replaceChildren(template.content);
  doc.querySelector('#back').disabled=!p || (index===0 && (reading || !p.step));
  doc.querySelector('#forward').disabled=!p || (index===pages.length-1 && (reading || p.step===p.fragments.length));
}
function setAudienceView(on,doc,focusSpeaker=true){
  audienceView=on;
  if(on){
    collapseTrash();endTour(false);closeFormatMenu();
    for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close();
    if(reading)setMode(false);
  }
  presentationView(on);
  if(doc)doc.querySelector('#audience').textContent=on?'End audience view':'Start audience view';
  if(focusSpeaker)presenter.focus();
}
function installSpeakerSettings(doc){
  const panel=doc.querySelector('#speaker-settings'),fields=[];
  function sync(){
    for(const [source,control] of fields){
      control.disabled=source.disabled;
      if(source.id==='media-padding')control.max=source.max;
      if(control.classList.contains('alignment-buttons'))showAlignment(control,source.dataset.value);
      else if(control.type==='checkbox')control.checked=source.checked;
      else if(!['file','button','submit'].includes(control.type))control.value=source.value;
    }
  }
  const groups=[
    ['Appearance',[['theme','Theme'],['slide-font','Slide font'],['theme-align','Text alignment'],['media-padding','Media padding'],['padding-unit','Padding unit'],['bold-weight','Bold weight'],['bold-effect','Bold effect'],['bold-color','Bold color'],['slide-background','Slide background'],['reset-background'],['theme-image','Default background image'],['clear-theme-image'],['reset-type']]],
    ['Playback',[['video-autoplay','Video autoplay'],['main-transition','Main chapter transition'],['main-elements','Main chapter entrance'],['sub-elements','Subchapter entrance'],['element-transition','Slide entrance'],['fragment-transition','Fragment reveal'],['main-speed','Main chapter speed'],['sub-speed','Subchapter speed'],['slide-speed','Ordinary slide speed'],['fragment-speed','Fragment speed']]],
    ['Progress display',[['counter-mode','Slide counter'],['show-progress','Show progress bar'],['present-progress','Also show in presentation view']]]
  ];
  for(const [name,items] of groups){
    const group=doc.createElement('fieldset'),legend=doc.createElement('legend');legend.textContent=name;group.append(legend);
    for(const [id,title] of items){
      const source=$(id),control=source.cloneNode(true);control.id='speaker-'+id;control.hidden=false;
      fields.push([source,control]);
      if(id==='theme-align'){
        const wrapper=doc.createElement('div');wrapper.className='alignment-setting';wrapper.append(title,control);group.append(wrapper);
        bindAlignment(control,value=>{source.querySelector('[value="'+value+'"]').click();sync();updatePresenter()});continue;
      }
      if(control.tagName==='BUTTON'){
        control.onclick=()=>{source.click();sync();updatePresenter()};group.append(control);continue;
      }
      const label=doc.createElement('label');label.append(title,control);group.append(label);
      control.onchange=async()=>{
        if(id==='theme')applyTheme(control.value);
        else if(control.type==='file')await source.onchange({target:control});
        else{
          if(control.type==='checkbox')source.checked=control.checked;else source.value=control.value;
          source.dispatchEvent(new Event('input',{bubbles:true}));source.dispatchEvent(new Event('change',{bubbles:true}));
        }
        sync();updatePresenter();
      };
    }
    panel.append(group);
  }
  panel.ontoggle=()=>{if(panel.open)sync()};sync();
}
let presenterStarted=0;
$('speaker').onclick=openPresenter;
function openPresenter(){
  if(presenter && !presenter.closed){setAudienceView(true,presenter.document);updatePresenter();return}
  presenter=window.open('','_blank','popup=yes,width=1160,height=820,resizable=yes,scrollbars=yes');
  if(!presenter){setupMessage('Allow pop-ups to open the presenter window.');return}
  const doc=presenter.document;
  doc.title='Deckloom · Presenter';
  doc.head.insertAdjacentHTML('beforeend',`<meta name="viewport" content="width=device-width, initial-scale=1"><style>
    *{box-sizing:border-box}body{margin:0;padding:clamp(12px,2.4vw,32px);background:#0d1916;color:#edf2eb;font:15px/1.45 system-ui;color-scheme:dark}
    header,footer,.actions{display:flex;align-items:center;justify-content:space-between;gap:.6rem;flex-wrap:wrap}
    h1{font:600 clamp(1.7rem,3vw,2.6rem)/1.1 Georgia,serif;margin:0}h2{font-size:.92rem;color:#c5d6c9;margin:0 0 .55rem}
    .clock{text-align:right}.clock small{display:block;color:#bed1c3}.clock time{font:600 1.65rem/1.2 ui-monospace,monospace}
    main{display:grid;grid-template-columns:3fr 2fr;gap:12px}section{margin-top:12px;background:#182923;border:1px solid #374a41;padding:14px;border-radius:10px;overflow-wrap:anywhere;min-width:0}
    .preview{width:100%;aspect-ratio:16/9;position:relative;overflow:hidden;border-radius:6px;background:#0d1916;align-content:center;text-align:center}
    .preview iframe{position:absolute;inset:0;width:960px;height:540px;transform-origin:top left;border:0;pointer-events:none}
    button,input,select{font:inherit;color:inherit;padding:.45em .7em;background:#263a31;border:1px solid #57705e;border-radius:6px}button{cursor:pointer}button:disabled{opacity:.5}
    #forward{background:#c9e69e;color:#132416}#notes{font-size:1.13rem}#notes>:first-child{margin-top:0}#notes>:last-child{margin-bottom:0}
    #where,#place-label{color:#c1d4c6}footer{margin-top:12px}.timing-row{display:flex;justify-content:space-between}
    .alignment-setting{display:grid;align-content:start;gap:.3rem;font-size:.86rem}.alignment-buttons{display:inline-flex;justify-self:start;gap:2px}.alignment-buttons button{display:grid;place-items:center;padding:.4em;min-width:2em}.alignment-buttons button:last-child{margin-inline-start:.35em}.alignment-buttons button[aria-pressed=true]{background:var(--ink,#c9e69e);color:var(--panel,#132416)}
    #speaker-settings fieldset{display:flex;align-items:end;flex-wrap:wrap;gap:.6rem;border:1px solid #374a41;margin-top:.7rem}#speaker-settings label{display:grid;gap:.25rem;font-size:.85rem}#speaker-settings input,#speaker-settings select{max-width:100%}#speaker-settings summary{cursor:pointer}
    .bookmark-row,.bookmark-row form{display:flex;align-items:center;gap:.3rem}.bookmark-row form,.bookmark-row input,.bookmark-row>button:first-child{flex:1;min-width:0}.bookmark-row>button:first-child{overflow-wrap:anywhere;text-align:start}.bookmark-row>button:last-child,.bookmark-row form button{width:auto;flex:none}
    #speaker-marks{display:grid;gap:.35rem;margin:.5rem 0}#speaker-marks button,#add-mark{display:flex;align-items:center;gap:.5rem;text-align:start}#speaker-marks svg,#add-mark svg{flex:none;color:#c9e69e}#add-mark kbd{border:1px solid currentColor;border-radius:.2em;padding:0 .25em}#mark-feedback{display:block}
    main{grid-template-columns:2.18fr 1fr;align-items:start;max-width:min(100%,150vh);margin:auto}
    #no-reveal{margin:0;padding:1em;text-align:center;color:#bed1c3;background:#101f1a;border-radius:6px}
    #upcoming-heading{margin-top:12px}#notes{margin-top:.5em}
    #private-lookup img{max-height:12vh}details{margin-top:.6em}@media(max-width:600px){main{grid-template-columns:1fr 1fr}.clock time{font-size:1.3rem}}
  </style>`);
  doc.body.innerHTML=`<header><div><h1>Presenter</h1><span id="where"></span></div><div class="clock"><small>Running time</small><time id="talk-clock">0:00</time></div></header>
    <main><section><h2>Current slide</h2><div id="current" class="preview"></div></section>
    <section><h2 id="reveal-heading">Next reveal</h2><div id="reveal" class="preview" hidden></div><p id="no-reveal">No more reveals</p>
    <h2 id="upcoming-heading">Next slide</h2><div id="upcoming" class="preview"></div></section></main>
    <footer><button id="audience">Start audience view</button><div class="actions"><button id="back">Previous</button><button id="forward">Next</button></div></footer>
    <section><header><h2>Speaker notes</h2><div class="actions"><button id="notes-smaller" aria-label="Smaller notes">A−</button><button id="notes-larger" aria-label="Larger notes">A+</button></div></header><div id="notes"></div></section>
    <section><header><h2>Bookmarks</h2><button id="add-mark" aria-keyshortcuts="S" title="Save or update this slide and reveal step (S)">${bookmarkIcon} Save bookmark <kbd>S</kbd></button></header><nav id="speaker-marks" aria-label="Bookmarked slides"></nav><small id="marks-empty">No bookmarked slides yet.</small><small id="mark-feedback" role="status"></small></section>
    <section><h2>Continue next time</h2><button id="save-place">Bookmark this place</button> <button id="continue-place">Resume bookmark</button> <span id="place-label" role="status"></span></section>
    <section><details id="speaker-settings"><summary>Appearance &amp; playback</summary></details></section>
    <section id="practice"><header><h2>Rehearsal</h2><time id="run-clock" hidden></time><button id="run-control">Start rehearsal</button></header><details id="practice-details"><summary>Last rehearsal report</summary><div id="practice-report"></div></details></section>`;
  doc.querySelector('footer').insertAdjacentHTML('afterend','<small>Share the main presentation window to keep these notes private.</small>');
  renderBookmarks();
  doc.querySelector('#add-mark').onclick=()=>{
    const page=pages[index];if(!page)return;
    storeBookmark();doc.querySelector('#mark-feedback').textContent='Saved · '+page.title;
  };
  presenterStarted=performance.now();
  doc.querySelector('#save-place').onclick=()=>{
    const page=pages[index];if(!page)return;
    const persisted=writeSetting(deckKey('presenter-place'),{id:page.markId,step:page.step});updatePresenter();
    if(!persisted)doc.querySelector('#place-label').textContent+=' · Available in this session only';
  };
  doc.querySelector('#continue-place').onclick=()=>{
    const place=readSetting(deckKey('presenter-place')),i=pages.findIndex(p=>p.markId===place?.id);
    if(i>=0)jump(i,false,place.step);
  };
  installPrivateLookup(doc);
  installSpeakerSettings(doc);
  doc.querySelector('#audience').onclick=()=>setAudienceView(!audienceView,doc);
  doc.querySelector('#run-control').onclick=()=>{
    if(rehearsal){
      finishRun();
      doc.querySelector('#practice-details').open=true;
    }else{
      startRun();
      doc.querySelector('#practice-details').open=false;
      doc.querySelector('#forward').focus();
    }
  };
  const host=presenter,timer=window.setInterval(()=>{
    if(host.closed || presenter!==host){
      clearInterval(timer);
      if(presenter===host)finishRun();
      return;
    }
    doc.querySelector('#talk-clock').textContent=elapsed(performance.now()-presenterStarted);
    if(rehearsal)updateRunClock(doc);
  },500);
  let noteSize=18;
  for(const [id,delta] of [['notes-smaller',-2],['notes-larger',2]]){
    doc.getElementById(id).onclick=()=>{
      noteSize=Math.max(12,Math.min(42,noteSize+delta));
      doc.getElementById('notes').style.fontSize=noteSize+'px';
    };
  }
  doc.querySelector('#back').onclick=()=>move(-1);
  doc.querySelector('#forward').onclick=()=>move(1);
  doc.addEventListener('keydown',e=>{
    if(e.isComposing || e.target.isContentEditable || e.target.closest('input,select,textarea') || e.altKey || e.ctrlKey || e.metaKey)return;
    if(e.key.toLowerCase()==='s' && !e.shiftKey){e.preventDefault();if(!e.repeat)doc.querySelector('#add-mark').click();return}
    if(e.defaultPrevented || e.target.closest('#private-lookup,video,audio'))return;
    if(e.code==='Space' && e.target.closest('button'))return;
    handleNavigationKey(e);
  });
  setAudienceView(true,doc);updatePresenter();
}
window.addEventListener('pagehide',()=>{if(presenter && !presenter.closed)presenter.close()});
function dataUrl(file){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(reader.result);
    reader.onerror=()=>reject(Error('Could not read '+file.name));
    reader.readAsDataURL(file);
  });
}
async function exportEditable(){
  if(sourceDrafts.size){
    setupMessage('Fix the paused Markdown preview before exporting: '+[...sourceDrafts.keys()].join(', '));
    return;
  }
  const button=$('export-talk');button.disabled=true;
  // Register covers even if the user has not opened the map or the carousel.
  localCover(presentationCover,deckResolve);
  for(const c of chapters){
    const path=chapterCovers.get(c.file);
    if(path!=='@slide')localCover(path || c.cover,path?deckResolve:chapterResolver(c.file,deckResolve));
  }
  const files=activeFiles,refs=assetFiles,title=$('book').textContent,setup=captureSetup();
  try{
    const assets=Object.create(null);
    if(refs){
      const encoded=new Map();
      for(const [key,{file,hash}] of refs){
        if(!encoded.has(file))encoded.set(file,await dataUrl(file));
        assets[key]=encoded.get(file)+hash;
      }
    }else Object.assign(assets,demoAssets);
    const html=shellTemplate.cloneNode(true);
    const literal=value=>JSON.stringify(value).replace(/</g,'\\u003c');
    html.querySelector('#embedded-deck').textContent=
      'const demo='+literal(files)+';const demoAssets='+literal(assets)+';const embeddedTitle='+literal(title)+';const embeddedSetup='+literal(setup)+';';
    html.querySelector('title').textContent=title+' · Deckloom';
    const url=URL.createObjectURL(new Blob(['<!doctype html>\n',html.outerHTML],{type:'text/html;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='Deckloom-editable.html';
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
    setupMessage('Standalone presentation exported.');
  }catch(err){setupMessage('Export failed. '+err.message)}finally{button.disabled=false}
};
const memorySettings=new Map();
function readSetting(key){
  if(memorySettings.has(key))return memorySettings.get(key);
  try{return JSON.parse(localStorage.getItem(key))}catch{return null}
}
function writeSetting(key,value){
  memorySettings.set(key,value);
  try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}
}
function deckKey(kind){return 'chapterbook-'+kind+':'+storageName}
for(const button of document.querySelectorAll('.dismiss')){
  button.onclick=()=>button.closest('dialog').close();
}
function designsKey(lib){return 'chapterbook-designer:'+JSON.stringify([!!lib.embedded,lib.root])}
function loadDesigns(lib,fromIndex){
  const stored=readSetting(designsKey(lib));
  const entries=fromIndex ?? stored?.designs;
  if(!Array.isArray(entries))return;
  const lists=new Map();
  for(const entry of entries){
    if(!Array.isArray(entry) || entry.length!==2)return;
    const [name,files]=entry;
    if(typeof name!=='string' || !name.trim() || lists.has(name) || !Array.isArray(files) || !files.length ||
      new Set(files).size!==files.length || !files.every(file=>typeof file==='string' && /\.md$/i.test(file) &&
        ![indexName,legacyIndexName].includes(file) && (lib.sources.has(file)?!isSetup(lib.sources.get(file).text):!!fromIndex)))return;
    lists.set(name,files);
  }
  if(!lists.size)return;
  lib.lists=lists;lib.hasManifest=true;lib.designs=entries;
  if(!fromIndex && Array.isArray(stored?.indexes)){
    for(const [name,setup] of stored.indexes)if(!lib.indexes.has(name))lib.indexes.set(name,setup);
  }
}
function embeddedLibrary(){
  const root=typeof embeddedTitle==='string'?embeddedTitle:'Presentation';
  return {embedded:true,root,current:root,paths:new Map(),sources:new Map(activeFiles.map(f=>[f.name,f])),
    lists:new Map([[root,activeFiles.map(f=>f.name)]]),indexes:new Map(),hasManifest:false};
}
async function saveLibraryIndex(lib,next,name,separate=false){
  if(separate || lib.playlists?.has(name)){
    const entry=playlistMarkdown(lib,name,next.indexes.get(name),next.sources);
    const message=await writePlaylist(lib,entry);
    next.sources=new Map(next.sources);next.playlists=new Map(lib.playlists);
    for(const file of lib.playlists?.get(name)?.inline || [])next.sources.delete(file.name);
    for(const [id,file] of next.sources)if(file.playlist==='draft')next.sources.delete(id);
    registerPlaylist(next,entry);
    return message;
  }
  const data=legacyIndexData(next,name,next.indexes);
  let message;
  let handle=lib.indexHandle;
  if(!handle && window.showSaveFilePicker){
    try{handle=await window.showSaveFilePicker({id:'deckloom-index',suggestedName:indexName,types:[{description:'Presentation folder index',accept:{'text/markdown':['.md']}}]})}
    catch(err){if(!['SecurityError','NotAllowedError'].includes(err.name))throw err}
  }
  if(handle){
    if(handle.name!==indexName)throw Error('Use the filename '+indexName+' in your presentation folder.');
    const current=await (await handle.getFile()).text();
    const expected=lib.indexText ?? (lib.paths.has(indexName)?await lib.paths.get(indexName).text():'');
    if(current!==expected)throw Error('The index on disk differs from the open folder. Reopen that folder before saving.');
    const text=settingsMarkdown(indexMarker,'Deckloom folder index',data);
    const writer=await handle.createWritable();
    try{await writer.write(text);await writer.close()}catch(err){await writer.abort().catch(()=>{});throw err}
    next.indexHandle=handle;next.indexText=text;message='Saved '+name+' to '+indexName+'.';
  }else{
    downloadSettings(indexName,indexMarker,'Deckloom folder index',data);
    message='Downloaded the updated index. Place it in the presentation folder as '+indexName+'.';
  }
  return message;
}
$('versions').onclick=()=>{
  const isPlaylist=!!collection?.playlists?.has(collection.current);
  $('copy-playlist').checked=isPlaylist;
  $('copy-playlist').disabled=isPlaylist || !!collection?.embedded;
  $('presentation-name').value=($('book').textContent || 'Presentation')+' copy';
  $('version-message').textContent='';$('version-dialog').showModal();$('presentation-name').select();
};
$('save-named').onsubmit=async e=>{
  e.preventDefault();
  const button=e.submitter || $('save-named').querySelector('button'),status=$('version-message');
  const lib=collection || embeddedLibrary(),name=$('presentation-name').value.trim();
  if(!name || lib.lists.has(name)){status.textContent='Choose a new presentation name.';return}
  if(sourceDrafts.size){status.textContent='Finish the paused Markdown edit before saving.';return}
  const setup=captureSetup(),lists=new Map(lib.lists),indexes=new Map(lib.indexes);
  if(!indexes.has(lib.current))indexes.set(lib.current,indexes.get('') || setup);
  indexes.delete('');lists.set(name,[...setup.chapters]);indexes.set(name,{...setup,cover:''});
  const designs=[...lists];
  const next={...lib,lists,indexes,designs,hasManifest:true,sources:new Map(lib.sources)};
  button.disabled=true;
  try{
    for(const file of activeFiles)next.sources.set(file.name,file);
    const message=await saveLibraryIndex(lib,next,name,$('copy-playlist').checked);
    showTalk(next,name,false);$('version-dialog').close();setupMessage(message);
  }catch(err){status.textContent=err.name==='AbortError'?'Save canceled.':err.message}finally{button.disabled=false}
};

let rehearsal=null;
function trackPage(page){
  if(!rehearsal || rehearsal.page===page)return;
  const now=performance.now();
  if(rehearsal.page){
    const delta=now-rehearsal.since;
    rehearsal.rows.get(rehearsal.page).ms+=delta;rehearsal.total+=delta;
  }
  rehearsal.page=page;rehearsal.since=now;
  if(page && !rehearsal.rows.has(page)){
    rehearsal.rows.set(page,{file:page.chapter.file,chapter:page.chapter.name,title:page.title,ms:0});
  }
}
function finishRun(){
  if(!rehearsal)return;
  trackPage(null);
  writeSetting(rehearsal.key,[...rehearsal.rows.values()]);
  saveChapterTimings(rehearsal);
  rehearsal=null;
  if(presenter && !presenter.closed)syncPresenterRehearsal(presenter.document,true);
}
function elapsed(ms){
  const seconds=Math.round(ms/1000);
  return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
}
function renderTimingReport(target){
  const rows=readSetting(deckKey('timing')) || [];
  const nodes=[];
  if(rows.length){
    const summary=document.createElement('h3');
    summary.textContent='Last rehearsal · '+elapsed(rows.reduce((total,row)=>total+row.ms,0));
    nodes.push(summary);
    const groups=new Map();
    for(const row of rows){
      if(!groups.has(row.file))groups.set(row.file,[]);
      groups.get(row.file).push(row);
    }
    for(const group of groups.values()){
      const heading=document.createElement('h4');
      heading.textContent=group[0].chapter+' · '+elapsed(group.reduce((sum,row)=>sum+row.ms,0));
      nodes.push(heading);
      for(const row of group){
        const line=document.createElement('div');line.className='timing-row';
        const title=document.createElement('span');title.textContent=row.title;
        const time=document.createElement('time');time.textContent=elapsed(row.ms);
        line.append(title,time);nodes.push(line);
      }
    }
  }else nodes.push('Start on the slide you want to practice. Finish the rehearsal to see times by chapter and slide.');
  target.replaceChildren(...nodes);
}
function updateRunClock(doc){
  if(!rehearsal)return;
  const delta=rehearsal.page?performance.now()-rehearsal.since:0;
  const slideTime=rehearsal.page?rehearsal.rows.get(rehearsal.page).ms+delta:0;
  doc.querySelector('#run-clock').textContent='Total '+elapsed(rehearsal.total+delta)+' · Slide '+elapsed(slideTime);
}
function syncPresenterRehearsal(doc,refresh=false){
  const button=doc.querySelector('#run-control'),report=doc.querySelector('#practice-report');
  button.textContent=rehearsal?'Finish rehearsal':'Start rehearsal';button.disabled=!rehearsal && !pages.length;
  doc.querySelector('#run-clock').hidden=!rehearsal;updateRunClock(doc);
  const key=deckKey('timing');
  if(refresh || report.dataset.key!==key){renderTimingReport(report);report.dataset.key=key}
}
function startRun(){
  if(!pages.length || rehearsal)return;
  rehearsal={libraryKey:timingLibraryKey(),key:deckKey('timing'),rows:new Map(),page:null,since:performance.now(),total:0};
  trackPage(pages[index]);
  if(presenter && !presenter.closed)syncPresenterRehearsal(presenter.document);
}
window.addEventListener('pagehide',finishRun);
const divider=$('rail-divider');
function sidebarWidth(desired){
  const min=small.matches?150:195,max=Math.floor(innerWidth*(small.matches ? .85 : .65));
  const width=Math.min(max,Math.max(min,desired));
  divider.setAttribute('aria-valuemin',min);divider.setAttribute('aria-valuemax',max);
  divider.setAttribute('aria-valuenow',width);
  document.documentElement.style.setProperty('--rail-width',width+'px');
}
function storeWidth(){try{localStorage.setItem('chapterbook-rail-width',divider.getAttribute('aria-valuenow'))}catch{}}
function restoreWidth(){
  let stored;try{stored=Number(localStorage.getItem('chapterbook-rail-width'))}catch{}
  sidebarWidth(stored || (small.matches?Math.min(innerWidth*.8,300):Math.min(innerWidth*.23,310)));
}
restoreWidth();window.addEventListener('resize',restoreWidth);
divider.onpointerdown=e=>{if(e.button===0){divider.setPointerCapture(e.pointerId);e.preventDefault()}};
divider.onpointermove=e=>{if(divider.hasPointerCapture(e.pointerId))sidebarWidth(e.clientX-$('shell').getBoundingClientRect().left)};
divider.onpointerup=e=>{if(divider.hasPointerCapture(e.pointerId))storeWidth()};
divider.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
  e.preventDefault();e.stopPropagation();
  sidebarWidth(e.key==='Home'?0:e.key==='End'?innerWidth:Number(divider.getAttribute('aria-valuenow'))+(e.key==='ArrowRight'?16:-16));storeWidth();
};
function details(open){
  $('inspector').hidden=!open;$('slide-details').setAttribute('aria-expanded',open);
  if(open){syncDetails();if(small.matches)rail(false)}
}
$('slide-details').onclick=()=>details($('inspector').hidden);
$('close-details').onclick=()=>{details(false);$('slide-details').focus()};
function editableLines(page,keepLegacyMarker=false){
  // Mask literal code, styles and notes without moving any source offsets.
  const fenced=protectFences(page.raw);
  const masked=fenced.restore(fenced.text.replace(/\u0001code\d+\u0002/g,m=>' '.repeat(fenced.restore(m).length)))
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>|<!--(?!\s*\.slide:)[\s\S]*?-->|^notes?:[^]*$/gim,m=>keepLegacyMarker && m==='<!-- background image -->'?m:' '.repeat(m.length));
  return masked;
}
function backgroundImages(p){
  const choices=[];
  for(const line of editableLines(p).matchAll(/^ *(!\[[^\n]+) *$/gm)){
    const source=line[1].trimEnd(),tokens=marked.lexer(source);
    const token=tokens[0]?.tokens?.[0];
    if(token?.type!=='image' || token.raw!==source)continue;
    const template=document.createElement('template');template.innerHTML=marked.parse(source);
    const path=template.content.querySelector('img')?.getAttribute('src');
    if(!path || ![...p.body.querySelectorAll('img')].some(img=>img.dataset.sourcePath===path))continue;
    choices.push({path,alt:token.text,start:line.index+line[0].indexOf(source),length:source.length});
  }
  return choices;
}
function syncDetails(){
  const p=pages[index];$('slide-details').disabled=!p;
  if($('inspector').hidden || !p)return;
  $('detail-location').textContent=p.chapter.name+' · '+(index-p.chapter.start+1)+' / '+(p.chapter.end-p.chapter.start);
  $('detail-title').textContent=p.title;$('detail-notes').textContent=p.notes || 'No speaker notes.';
  showAlignment($('slide-align'),p.card.dataset.textAlign || 'default');
  const choices=backgroundImages(p),select=$('background-image');
  select.replaceChildren(...choices.map((item,i)=>new Option(item.alt || item.path,String(i))));
  if(!choices.length)select.add(new Option('No standalone Markdown image',''));
  select.disabled=!choices.length;$('use-background').disabled=!choices.length;
  $('background-options').hidden=!p.card.classList.contains('photo');
  $('text-feather').value=p.settings['data-text-feather'] ?? (p.card.classList.contains('glow-slide')?12:0);
  $('feather-value').textContent=$('text-feather').value+' px';
  $('background-fit').value=p.settings['data-background-size'] || 'cover';
  $('background-dim').value=Math.round((1-Number(p.settings['data-background-opacity']??1))*100);
  $('background-pixels').checked=p.card.classList.contains('pixel-background');
}
function editBackground(changes,choice,restore=false){
  const p=pages[index],name=p.chapter.file,file=activeFiles.find(f=>f.name===name);
  if(sourceDrafts.has(name))return;
  const raw=p.raw,source=file.text.replace(/\r\n?/g,'\n');
  if(source.slice(p.start,p.start+raw.length)!==raw)return;
  const directives=[...editableLines(p).matchAll(/<!--\s*\.slide:\s*([\s\S]*?)-->/g)].filter(d=>attrs(d[1])!==null);
  const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  function comment(values){return '<!-- .slide: '+Object.entries(values).map(([k,v])=>k+'="'+escape(v)+'"').join(' ')+' -->'}
  const edits=[];
  const last=directives.at(-1),imageKey='data-chapterbook-image';
  if(restore){
    if(!last)return;
    const bg=p.settings['data-background-image'] || p.settings['data-background'];
    const marker=directives.find(d=>Object.hasOwn(attrs(d[1]),imageKey));
    const legacy=editableLines(p,true).indexOf('<!-- background image -->');
    const target=marker || last;
    let markdown='![](<'+bg.replaceAll('<','%3C').replaceAll('>','%3E')+'>)';
    if(marker){try{markdown=decodeURIComponent(attrs(marker[1])[imageKey])}catch{}}
    if(!marker && legacy>=0)edits.push({at:legacy,len:'<!-- background image -->'.length,value:markdown});
    for(const d of directives){
      const values=attrs(d[1]),old=JSON.stringify(values);
      for(const key of [imageKey,'data-background-image','data-background-size','data-background-opacity','data-text-feather'])delete values[key];
      if(values['data-background'] && !CSS.supports('color',values['data-background']))delete values['data-background'];
      if(values.class?.split(/\s+/).includes('pixel-background')){
        values.class=values.class.split(/\s+/).filter(c=>c && c!=='pixel-background').join(' ');
        if(!values.class)delete values.class;
      }
      const insert=d===target && (marker || legacy<0);
      if(!insert && JSON.stringify(values)===old)continue;
      let value=Object.keys(values).length?comment(values):'';
      if(insert)value+=(value?'\n':'')+markdown;
      // Keep neighboring blank lines from joining into a new slide separator.
      edits.push({at:d.index,len:d[0].length,value:value || '<!-- .slide: -->'});
    }
  }else{
    if(last)edits.push({at:last.index,len:last[0].length,value:comment({...attrs(last[1]),...changes})});
    if(!last && !choice)edits.push({at:Math.max(0,raw.search(/\S/)),len:0,value:comment(changes)+'\n'});
    if(choice){
      const original=raw.slice(choice.start,choice.start+choice.length);
      const metadata={[imageKey]:encodeURIComponent(original).replaceAll('-','%2D')};
      for(const d of directives){
        const values=attrs(d[1]);if(!Object.hasOwn(values,imageKey))continue;
        delete values[imageKey];
        if(d===last)edits[0].value=comment({...values,...changes});
        else edits.push({at:d.index,len:d[0].length,value:comment(values)});
      }
      edits.push({at:choice.start,len:choice.length,value:comment(last?metadata:{...changes,...metadata})});
    }
  }
  if(!edits.length)return;
  let updated=raw;
  for(const edit of edits.sort((a,b)=>b.at-a.at))updated=updated.slice(0,edit.at)+edit.value+updated.slice(edit.at+edit.len);
  let text=source.slice(0,p.start)+updated+source.slice(p.start+raw.length);
  if(file.text.includes('\r\n'))text=text.replaceAll('\n','\r\n');
  sourceDrafts.set(name,text);editingFile=null;updateSource(name);
  if($('source-pane').hidden)$('edit-source').click();
}
bindAlignment($('slide-align'),value=>editBackground({'data-text-align':value}));
$('restore-image').onclick=()=>editBackground({},null,true);
$('use-background').onclick=()=>{
  const choice=backgroundImages(pages[index])[Number($('background-image').value)];
  if(choice)editBackground({'data-background-image':choice.path,'data-background-size':'cover','data-background-opacity':'.65'},choice);
};
function setFeather(card,value){
  card.dataset.feather='';
  const n=Math.max(0,Math.min(24,Number(value)||0));
  const color=card.classList.contains('photo')?'#000':'color-mix(in srgb, currentColor 32%, transparent)';
  card.style.setProperty('--text-feather',n?'0 0 '+n+'px '+color+', 0 1px '+Math.max(1,n/3)+'px '+color:'none');
}
$('text-feather').oninput=e=>{setFeather(pages[index].card,e.target.value);$('feather-value').textContent=e.target.value+' px'};
$('text-feather').onchange=e=>editBackground({'data-text-feather':e.target.value});
$('background-fit').onchange=e=>editBackground({'data-background-size':e.target.value});
$('background-dim').oninput=e=>pages[index].card.style.setProperty('--veil','rgba(12,21,30,'+Number(e.target.value)/100+')');
$('background-dim').onchange=e=>editBackground({'data-background-opacity':(100-Number(e.target.value))/100});
$('background-pixels').onchange=e=>{
  const classes=new Set((pages[index].settings.class || '').split(/\s+/).filter(Boolean));
  if(e.target.checked)classes.add('pixel-background');else classes.delete('pixel-background');
  editBackground({class:[...classes].join(' ')});
};
$('viewport').addEventListener('click',e=>{
  if($('source-pane').hidden || document.body.classList.contains('presenting') || !e.target.matches('img') || e.target.closest('a'))return;
  const i=pages.findIndex(p=>p.card===e.target.closest('.card'));if(i<0)return;
  if(i!==index)jump(i);
  details(true);
  const choice=backgroundImages(pages[i]).findIndex(item=>item.path===e.target.dataset.sourcePath);
  if(choice>=0)$('background-image').value=String(choice);
});
const editor=$('source-text'),sourceLines=$('source-lines');
let mappedChapter=null,mappedText=null,mappedFirst=null,activeMark=null;
let followingSource=false,writingSource=false,sourceSlide=-1;
function sizeSourceMirror(){
  sourceLines.style.width=editor.clientWidth+'px';
  $('source-wrap').style.setProperty('--source-edge',Math.floor(editor.clientHeight/2)+'px');
}
function centerSourceMark(){
  if(!activeMark || $('source-pane').hidden || sourceDrafts.has(editingFile))return;
  const rect=activeMark.getBoundingClientRect(),height=editor.clientHeight;
  // A long slide stays freely scrollable. Enter it at its opening lines.
  const top=rect.top-sourceLines.getBoundingClientRect().top;
  editor.scrollTop=rect.height>=height?top-8:top+(rect.height-height)/2;
  sourceLines.style.transform='translateY('+(-editor.scrollTop)+'px)';
}
function syncSourcePosition(page){
  if(!page){sourceLines.replaceChildren();mappedChapter=null;activeMark=null;return}
  const chapter=page.chapter,text=editor.value;
  const slideChanged=mappedChapter!==chapter || sourceSlide!==index-chapter.start;
  if(sourceDrafts.has(chapter.file))return;
  if(mappedChapter!==chapter || mappedText!==text || mappedFirst!==pages[chapter.start]){
    mappedChapter=chapter;mappedText=text;mappedFirst=pages[chapter.start];activeMark=null;
    const nodes=[];let offset=0;
    for(let i=chapter.start;i<chapter.end;i++){
      const slide=pages[i],mark=document.createElement('span');
      nodes.push(text.slice(offset,slide.start));mark.dataset.slide=String(i-chapter.start);
      mark.textContent=slide.raw;nodes.push(mark);offset=slide.start+slide.raw.length;
    }
    nodes.push(text.slice(offset),'\u200b');sourceLines.replaceChildren(...nodes);
  }
  sizeSourceMirror();
  const mark=sourceLines.children[index-chapter.start];
  if(mark && mark!==activeMark){
    sourceSlide=index-chapter.start;
    activeMark?.classList.remove('current-source');mark.classList.add('current-source');activeMark=mark;
    if(slideChanged && !followingSource)centerSourceMark();
  }
  sourceLines.style.transform='translateY('+(-editor.scrollTop)+'px)';
}
new ResizeObserver(()=>{
  if(!$('source-pane').hidden)sizeSourceMirror()
}).observe(editor);
function followSource(i){
  if(!pages[i] || index===i || sourceDrafts.has(editingFile))return;
  followingSource=true;
  try{jump(i)}finally{followingSource=false}
}
editor.addEventListener('scroll',()=>{
  sourceLines.style.transform='translateY('+(-editor.scrollTop)+'px)';
});
const mediaFilename=/\.(?:avif|bmp|gif|ico|jpe?g|png|svg|tiff?|webp|apng|mp4|m4v|webm|ogv|mov)(?:$)/i;
function chapterRelativePath(chapter,path){
  const from=chapter.split('/').slice(0,-1),to=path.split('/');
  while(from.length && from[0]===to[0]){from.shift();to.shift()}
  return [...from.map(()=>'..'),...to.map(part=>encodeURIComponent(part).replace(/[()]/g,ch=>ch==='('? '%28':'%29'))].join('/');
}
function mediaTextPaths(text){
  const lines=text.trim().split(/\r?\n/).map(line=>line.trim().replace(/^"(.*)"$/,'$1'));
  // Ordinary Markdown and prose retain the browser's normal paste behavior.
  if(!lines.every(line=>mediaFilename.test(line) && !/[<>\n]/.test(line) && !/^\s*(?:!\[|\[|# |[-*] )/.test(line)))return null;
  return lines;
}
function findTextMedia(raw,library,chapter){
  const fileURL=/^file:\/\//i.test(raw);
  if(!fileURL && /^[a-z][a-z\d+.-]*:\/\//i.test(raw))return;
  const path=(fileURL?decodeFilePath(raw.replace(/^file:\/\//i,'')):raw).replaceAll('\\','/');
  if(/^(?:\/|[a-z]:\/)/i.test(path)){
    const parts=path.split('/');
    const matches=parts.flatMap((part,i)=>part===library.root?[parts.slice(i+1).join('/')]:[]).filter(key=>library.paths.has(key));
    if(matches.length===1)return matches[0];
    return;
  }
  for(const candidate of [path,decodeFilePath(path)]){
    const base=chapter.split('/').slice(0,-1);
    let valid=true;
    for(const part of candidate.split('/')){
      if(part==='..'){if(!base.length){valid=false;break}base.pop()}
      else if(part && part!=='.')base.push(part);
    }
    const key=base.join('/');
    if(valid && library.paths.has(key))return key;
    if(library.paths.has(candidate))return candidate;
  }
}
function findFileMedia(file,library){
  // Dropped files do not expose their absolute path. Match the file snapshot
  // from the folder picker, and reject ambiguous same-named assets.
  const matches=[];
  for(const [path,known] of library.paths){
    if(known===file)return path;
    if(known.name===file.name && known.size===file.size && known.lastModified===file.lastModified)matches.push(path);
  }
  if(matches.length===1)return matches[0];
}
function editorDropOffset(x,y){
  const mask=$('source-mask');
  mask.style.pointerEvents='auto';editor.style.pointerEvents='none';
  try{
    const caret=document.caretPositionFromPoint?.(x,y);
    const range=document.createRange();
    if(caret)range.setStart(caret.offsetNode,caret.offset);
    else{
      const hit=document.caretRangeFromPoint?.(x,y);if(!hit)return editor.selectionStart;
      range.setStart(hit.startContainer,hit.startOffset);
    }
    if(!sourceLines.contains(range.startContainer))return editor.selectionStart;
    range.setEnd(range.startContainer,range.startOffset);range.setStart(sourceLines,0);
    return Math.min(editor.value.length,range.toString().length);
  }finally{mask.style.pointerEvents='';editor.style.pointerEvents=''}
}
function insertEditorMedia(event){
  const transfer=event.clipboardData || event.dataTransfer;
  if(!transfer)return;
  const files=[...transfer.files];
  const text=files.length?null:mediaTextPaths(transfer.getData('text/uri-list') || transfer.getData('text/plain'));
  if(!files.length && !text)return;
  event.preventDefault();
  const library=collection;
  if(!library || library.embedded || !editingFile){
    $('source-status').textContent='Open the presentation folder to insert local media.';return;
  }
  const paths=files.length?files.map(file=>findFileMedia(file,library)):text.map(raw=>findTextMedia(raw,library,editingFile));
  if(paths.some(path=>!path || !mediaFilename.test(path))){
    $('source-status').textContent='Choose an image or video already in the open folder. For duplicate filenames, paste the relative path.';return;
  }
  const markdown=paths.map(path=>{
    const alt=path.split('/').pop().replace(/\.[^.]*$/,'').replace(/[\\[\]]/g,'\\$&').replace(/[\r\n]/g,' ');
    return '!['+alt+']('+chapterRelativePath(editingFile,path)+')';
  }).join('\n\n');
  editor.focus({preventScroll:true});
  if(event.type==='drop'){
    const offset=editorDropOffset(event.clientX,event.clientY);editor.setSelectionRange(offset,offset);
  }
  document.execCommand('insertText',false,markdown);
}
editor.addEventListener('paste',insertEditorMedia);
editor.addEventListener('dragover',e=>{
  if(e.dataTransfer.types.includes('Files') || e.dataTransfer.types.includes('text/uri-list')){e.preventDefault();e.dataTransfer.dropEffect='copy'}
});
editor.addEventListener('drop',insertEditorMedia);
function caretSlide(){
  if(!mappedChapter || sourceDrafts.has(editingFile))return;
  const offset=editor.selectionStart;
  let i=mappedChapter.start;
  while(i+1<mappedChapter.end && pages[i+1].start<=offset)i++;
  followSource(i);
}
editor.addEventListener('pointerup',caretSlide);
editor.addEventListener('keyup',e=>{if(['ArrowUp','ArrowDown','Home','End','PageUp','PageDown'].includes(e.key))caretSlide()});
$('format-tools').onmousedown=e=>e.preventDefault();
$('format-tools').onclick=e=>formatSelection(e.target.closest('button')?.dataset.format);
function formatSelection(format){
  if(!format || !editingFile)return;
  if(sourceDrafts.has(editingFile))updateSource(editingFile);
  const a=editor.selectionStart,b=editor.selectionEnd;
  const comment=format==='comment';
  const hidden=comment && Array.from(editor.value.matchAll(/<!-- hidden: ([\s\S]*?) -->/g)).find(m=>a>=m.index && b<=m.index+m[0].length);
  if(a===b && !hidden){$('source-status').textContent='Select the Markdown text to format first.';editor.focus();return}
  caretSlide();
  const slide=pages[index];
  if(!slide || a<slide.start || b>slide.start+slide.raw.length){
    $('source-status').textContent='Select text within one slide.';return;
  }
  const original=editor.value.slice(a,b);
  const pairs={bold:['**','**'],italic:['*','*'],strike:['~~','~~'],code:['`','`'],fragment:['<span class="fragment">','</span>'],'bold-fragment':['<span class="fragment">**','**</span>']};
  const block={heading:'## ',list:'- ',quote:'> '};
  let start=a,end=b,replacement,left=0,right=0;
  if(hidden){
    start=hidden.index;end=start+hidden[0].length;replacement=hidden[1];
  }else if(comment){
    if(/<!--|-->|--!>/.test(original) || editor.value.lastIndexOf('<!--',a)>editor.value.lastIndexOf('-->',a)){
      $('source-status').textContent='Select content outside existing comment markers.';return;
    }
    const open='<!-- hidden: ',close=' -->';
    replacement=open+original+close;left=open.length;right=close.length;
  }else if(block[format]){
    start=editor.value.lastIndexOf('\n',a-1)+1;
    replacement=editor.value.slice(start,b).split('\n').map(line=>line.trim()?block[format]+line:line).join('\n');
  }else{
    const [open,close]=pairs[format];
    replacement=original.split('\n').map(line=>line.replace(/^(\s*)(\S(?:.*\S)?)(\s*)$/,(all,lead,body,tail)=>lead+open+body+close+tail)).join('\n');
    if(!original.includes('\n')){left=open.length+original.length-original.trimStart().length;right=close.length+original.length-original.trimEnd().length}
  }
  editor.focus({preventScroll:true});
  editor.setSelectionRange(start,end);
  // Insert through the browser's editing history so typing and formatting undo in order.
  if(!document.execCommand('insertText',false,replacement)){
    editor.setSelectionRange(a,b);
    $('source-status').textContent='The browser could not apply this formatting.';
    return;
  }
  editor.setSelectionRange(start+left,Math.max(start+left,start+replacement.length-right));
}
const formatMenu=$('format-menu');
for(const command of $('format-tools').querySelectorAll('[data-format]')){
  const item=document.createElement('button');item.type='button';item.setAttribute('role','menuitem');
  item.textContent=command.getAttribute('aria-label');item.value=command.dataset.format;item.tabIndex=-1;
  formatMenu.append(item);
}
function closeFormatMenu(){formatMenu.hidden=true}
function openFormatMenu(x,y){
  formatMenu.hidden=false;
  const box=formatMenu.getBoundingClientRect();
  formatMenu.style.left=Math.max(0,Math.min(x,innerWidth-box.width))+'px';
  formatMenu.style.top=Math.max(0,Math.min(y,innerHeight-box.height))+'px';
  formatMenu.firstElementChild.focus({preventScroll:true});
}
editor.addEventListener('mousedown',e=>{
  if(e.button===2 && editor.selectionStart!==editor.selectionEnd)e.preventDefault();
});
editor.addEventListener('contextmenu',e=>{
  e.preventDefault();openFormatMenu(e.clientX,e.clientY);
});
editor.addEventListener('keydown',e=>{
  if(e.key==='ContextMenu' || (e.shiftKey && e.key==='F10')){
    e.preventDefault();const box=editor.getBoundingClientRect();openFormatMenu(box.left+16,box.top+16);
  }
});
formatMenu.onclick=e=>{
  const item=e.target.closest('button');if(!item)return;
  closeFormatMenu();editor.focus({preventScroll:true});formatSelection(item.value);
};
formatMenu.onkeydown=e=>{
  e.stopPropagation();
  if(e.key==='Escape' || e.key==='Tab'){closeFormatMenu();editor.focus({preventScroll:true});return}
  const items=[...formatMenu.children],i=items.indexOf(document.activeElement);
  const next={ArrowDown:(i+1)%items.length,ArrowUp:(i+items.length-1)%items.length,Home:0,End:items.length-1}[e.key];
  if(next!==undefined){e.preventDefault();items[next].focus()}
};
document.addEventListener('pointerdown',e=>{if(!formatMenu.contains(e.target))closeFormatMenu()},true);
formatMenu.addEventListener('focusout',e=>{if(!formatMenu.contains(e.relatedTarget))closeFormatMenu()});
window.addEventListener('resize',closeFormatMenu);
const fileBindings=new WeakMap(),embeddedBindings=new Map();
const newDialog=$('new-chapter-dialog'),newName=$('new-chapter-name');
function startChapter(){
  if($('map').open)$('map').close();
  newName.value='';
  $('new-chapter-error').textContent='';
  $('new-chapter-help').textContent=window.showSaveFilePicker
    ?'Save the new .md file in your presentation folder.'
    :'Your browser will download the .md file. Move it into your presentation folder.';
  newDialog.showModal();newName.focus();
}
$('new-chapter').onclick=startChapter;
$('cancel-new-chapter').onclick=()=>newDialog.close();
closeOnBackdrop(newDialog);
$('new-chapter-form').onsubmit=async event=>{
  event.preventDefault();
  const error=$('new-chapter-error'),lib=collection;
  const title=newName.value.trim().replace(/\.md$/i,'').trim(),name=title+'.md';
  if(!title || /[<>:"/\\|?*\x00-\x1f]|[. ]$/.test(title) || title.startsWith('.') || /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(title)){
    error.textContent='Choose a valid chapter name without path separators.';return;
  }
  const names=[indexName,legacyIndexName,...activeFiles.map(f=>f.name),...lib?.sources.keys()||[],...lib?.paths.keys()||[]];
  if(names.some(n=>n.toLowerCase()===name.toLowerCase())){error.textContent='That filename is already in use.';return}
  if(writingSource || sourceDrafts.size){error.textContent='Finish the current edit first.';return}
  const text='# '+title+'\n',file={name,text};
  const opts=defaultSeparators(activeBreaks),parsed=parseChapter(text,opts,chapterResolver(name,deckResolve));
  if(parsed.slides.length!==1){error.textContent='Choose a heading that is not a slide break.';return}
  const chapter={file:name,name:title,inputOptions:{...opts},outputOptions:{...opts},css:parsed.css,cover:parsed.cover};
  const slide=parsed.slides[0],page={...slide,chapter,markId:JSON.stringify([name,slide.bookmarkTitle,0])};
  newDialog.inert=true;
  let handle;
  try{
    if(window.showSaveFilePicker){
      try{handle=await window.showSaveFilePicker({suggestedName:name,types:[{description:'Markdown',accept:{'text/markdown':['.md']}}]})}
      catch(err){if(!['SecurityError','NotAllowedError'].includes(err.name))throw err}
    }
    if(handle){
      if(handle.name!==name || (await handle.getFile()).size)throw Error('Choose a new, empty file named '+name+'.');
      const writer=await handle.createWritable();
      try{await writer.write(text);await writer.close()}catch(err){await writer.abort().catch(()=>{});throw err}
      const bindings=lib&&!lib.embedded?fileBindings: null;
      if(bindings&&!bindings.has(lib.paths))bindings.set(lib.paths,new Map());
      (bindings?bindings.get(lib.paths):embeddedBindings).set(name,{handle,previous:text});
    }
    if(lib){
      lib.sources.set(name,file);
      lib.paths.set(name,new File([text],name,{type:'text/markdown'}));
      lib.lists.set(lib.current,[...lib.lists.get(lib.current),name]);
      if(lib.hasManifest)lib.designs=[...lib.lists];
    }
    renderCard(page,allPages.length);
    activeFiles=[...activeFiles,file];allPages=[...allPages,page];chapters.push(chapter);
    hiddenFiles.delete(name);$('search').value='';resetOutlineHistory();
    applyOrder(chapters.map(c=>c.file),true);saveOutline();
    newDialog.close();if(small.matches)rail(false);
    jump(chapter.start,false,0);
    if($('source-pane').hidden)$('edit-source').click();
    if(!handle)$('save-source').click();
    editor.focus();editor.setSelectionRange(2,text.length-1);
    setupMessage((handle?'Created ':'Downloaded ')+name+'. '+(handle?'':'Keep it in your presentation folder. ')+(lib?.hasManifest?'Export the updated index to keep this chapter in the talk.':''));
  }catch(err){error.textContent=err.name==='AbortError'?'Save canceled.':err.message}
  finally{newDialog.inert=false}
};
async function saveChapter(){
  const file=activeFiles.find(f=>f.name===editingFile);
  if(file?.playlist && collection?.playlists?.has(collection.current))return saveInlinePlaylist(false);
  if(!file || writingSource || !window.showOpenFilePicker)return;
  const library=collection?.embedded?null:collection,name=file.name,text=sourceDrafts.get(name) ?? file.text;
  const baseline=savedSource.get(file) || {text:file.text};
  savedSource.set(file,baseline);
  let bindings=embeddedBindings;
  if(library){if(!fileBindings.has(library.paths))fileBindings.set(library.paths,new Map());bindings=fileBindings.get(library.paths)}
  writingSource=true;$('write-source').disabled=true;
  let message='';
  try{
    let binding=bindings.get(name);
    if(!binding){
      const base=name.split('/').pop();
      const types=[{description:'Markdown chapter',accept:{'text/markdown':['.md']}}];
      if(library){
        const [handle]=await window.showOpenFilePicker({types,id:'chapterbook-md'});
        if(handle.name!==base)throw Error('Choose the original chapter file, '+base+'.');
        binding={handle,previous:await library.paths.get(name).text()};
      }else{
        const handle=await window.showSaveFilePicker({suggestedName:base,types});
        binding={handle,previous:await (await handle.getFile()).text()};
      }
    }
    if(await (await binding.handle.getFile()).text()!==binding.previous)
      throw Error('The file differs from the imported or last saved chapter. Download your edit or reopen the folder to reconcile changes.');
    const writer=await binding.handle.createWritable();
    try{await writer.write(text);await writer.close()}catch(err){await writer.abort().catch(()=>{});throw err}
    baseline.text=text;
    bindings.set(name,{handle:binding.handle,previous:text});message='Saved '+name+' to disk.';
  }catch(err){message=err.name==='AbortError'?'Save canceled.':err.message}
  finally{
    writingSource=false;
    if(library===(collection?.embedded?null:collection)){sourceMessages.set(name,message);syncEditor()}
  }
}
$('write-source').onclick=saveChapter;
editor.addEventListener('keydown',e=>{if((e.ctrlKey || e.metaKey) && e.key.toLowerCase()==='s'){
  e.preventDefault();if(!$('write-source').disabled)saveChapter();else $('save-source').click();
}});
const tour=$('quick-tour'),tourKey='chapterbook-quick-tour-v1';
const tourSteps=[
  ['open','Open your chapter folder','Choose the folder containing your Markdown files. Each file becomes a chapter, and local images and videos load with it.'],
  ['menu','Find a chapter','After opening your folder, use this button to show the chapter list. Select a chapter to jump straight to its first slide.'],
  ['overview','See the whole presentation','Once your chapters are loaded, open Map to see their covers. Select a thumbnail to present that slide.']
];
let tourStep=0,tourTarget=null,tourReturn=null;
function positionTour(){
  if(tour.hidden || !tourTarget)return;
  const anchor=tourTarget.getBoundingClientRect(),box=tour.getBoundingClientRect();
  const margin=9,gap=12,center=anchor.left+anchor.width/2;
  const left=Math.max(margin,Math.min(center-box.width/2,innerWidth-box.width-margin));
  const below=anchor.bottom+gap+box.height<=innerHeight-margin || anchor.top<innerHeight/2;
  const top=below?anchor.bottom+gap:anchor.top-box.height-gap;
  tour.style.left=left+'px';tour.style.top=Math.max(margin,Math.min(top,innerHeight-box.height-margin))+'px';
  tour.style.setProperty('--tip-x',Math.max(14,Math.min(center-left,box.width-14))+'px');
  tour.dataset.side=below?'below':'above';
}
function showTourStep(step){
  tourStep=step;tourTarget?.classList.remove('tour-target');
  const [id,title,copy]=tourSteps[step];tourTarget=$(id);tourTarget.classList.add('tour-target');
  $('tour-count').textContent='Quick tutorial · '+(step+1)+' of '+tourSteps.length;
  $('tour-title').textContent=title;$('tour-text').textContent=copy;
  $('tour-back').disabled=!step;$('tour-next').textContent=step===tourSteps.length-1?'Done':'Next';
  tour.hidden=false;positionTour();
}
function startTour(from){
  tourReturn=from;
  if(small.matches)rail(false);
  showTourStep(0);$('tour-next').focus({preventScroll:true});
}
function endTour(restoreFocus=true){
  if(tour.hidden)return;
  tour.hidden=true;tourTarget?.classList.remove('tour-target');tourTarget=null;
  try{localStorage.setItem(tourKey,'done')}catch{}
  if(restoreFocus)(tourReturn?.getClientRects().length?tourReturn:$('open')).focus({preventScroll:true});
}
$('tour-skip').onclick=()=>endTour();
$('tour-back').onclick=()=>{showTourStep(tourStep-1);if(!tourStep)$('tour-next').focus()};
$('tour-next').onclick=()=>{if(tourStep+1===tourSteps.length)endTour();else showTourStep(tourStep+1)};
$('restart-tour').onclick=()=>startTour($('restart-tour'));
document.addEventListener('keydown',e=>{
  if(tour.hidden)return;
  if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();endTour()}
},true);
tour.addEventListener('keydown',e=>{if(e.key!=='Escape')e.stopPropagation()});
document.addEventListener('pointerdown',e=>{
  if(!tour.hidden && !tour.contains(e.target) && !e.target.closest('#open,#restart-tour'))endTour(false);
});
window.addEventListener('resize',positionTour);
document.addEventListener('scroll',positionTour,true);
const hints={
  open:'Read Markdown chapters and media from a local folder.', 'theme-picker':'Open theme, playback, transition, progress and slide-break settings.',
  menu:'Show or hide the chapter list and presentation settings.',search:'Find a chapter, slide heading, or phrase in the visible talk.',
  'export-setup':'Download one talk’s arrangement. Load it manually with Restore setup.',
  'restore-setup':'Apply a saved setup Markdown file to the currently open talk.',
  'export-index':'Download deckloom-index.md. Place it in the chapter folder to load settings automatically when that folder opens.',
  'export-talk':'Download a standalone HTML copy of this talk with its referenced local media.',
  versions:'Save a named presentation to the folder index or export audience slides.',
  speaker:'Show the audience slides here and open a separate window for speaker controls.',
  'video-autoplay':'Choose whether videos start automatically and whether they start muted.',
  'open-motion':'Choose and preview transitions for chapters, slides and fragment reveals.',
  'counter-mode':'Show the current visible slide as a page number, percentage, or hide the counter.',
  'show-progress':'Show a bar indicating your position among visible slides.',
  'present-progress':'Include your selected counter and bar in presentation and audience views.',
  'restart-tour':'Replay the introduction to folders, chapters and Map.',
  'edit-source':'Edit the Markdown chapter beside its live slide preview (E).',
  'slide-details':'View notes and adjust or restore this slide’s background image.',
  overview:'Explore chapter covers, search slides, and zoom around the map (M).',
  present:'Show one slide at a time and reveal fragments as you advance.',
  read:'Read all visible slides and their fragments in a continuous scroll.',
  'write-source':'Save the edited Markdown directly to a chapter file in a supported browser.',
  'save-source':'Download the edited chapter as a Markdown file.',
  'use-background':'Move the selected Markdown image behind the slide text.',
  'restore-image':'Put the background image back into the slide as an ordinary image.',
  'background-fit':'Fill the slide or keep the whole background image visible.',
  'background-dim':'Darken the background so text is easier to read.',
  'text-feather':'Adjust the shadow around text on this slide.',
  'prev':'Go back one reveal step or slide.','next':'Reveal the next fragment or advance one slide.',
  'slide-background':'Choose a solid background for ordinary slides in this theme.',
  'reset-background':'Restore this theme’s original slide background.',
  'resume':'Return to the slide and reveal step you left before jumping.',
  'map-query':'Search across all visible chapters. Select a result to present it.',
  'map-chapter':'Find and expand a chapter on the map.',
  'fragment-transition':'Choose how hidden content appears when you advance.'
};
for(const [id,hint] of Object.entries(hints)){
  const control=$(id);if(control)control.title=hint;
}
for(const control of document.querySelectorAll('button[aria-label]:not([title]),select[aria-label]:not([title])'))control.title=control.getAttribute('aria-label');

// Workspace menus route to the same actions as the keyboard and map.
for(const dialog of document.querySelectorAll('.workspace-dialog'))closeOnBackdrop(dialog);
$('all-settings').onclick=()=>$('theme-picker').click();
$('markup-issues').onclick=()=>$('check-talk').click();
$('location').onclick=()=>{
  $('counter-mode').value=$('counter-mode').value==='pages'?'percent':'pages';
  $('counter-mode').dispatchEvent(new Event('change',{bubbles:true}));
};
$('present-options').onclick=()=>$('present-dialog').showModal();
$('present-dialog').addEventListener('click',e=>{
  if(e.target.closest('button'))$('present-dialog').close();
},true);
$('slides-only').onclick=()=>$('presentation-mode').click();
$('rehearse').onclick=()=>{
  openPresenter();
  if(presenter && !presenter.closed)startRun();
};
$('organize').onclick=()=>{
  const list=$('chapter-choices');
  list.replaceChildren(...chapters.map(c=>{
    const row=document.createElement('div'),name=document.createElement('span'),toggle=document.createElement('button');
    name.textContent=c.name;
    toggle.textContent=c.excluded?'Restore':'Hide';
    toggle.onclick=()=>{$('organize-dialog').close();setVisibility(c,!c.excluded)};
    row.append(name,toggle);return row;
  }));
  $('organize-dialog').showModal();
};
const workspaceCommands=[
  ['library','Presentation library'],['overview','Chapter map','M'],['theme-picker','Settings',','],
  ['slide-details','Slide settings'],['save-menu','Save & export'],['check-talk','Media & layout check'],
  ['edit-source','Edit Markdown','E'],['bookmark','Toggle bookmark','B'],['presentation-mode','Presentation view','F / P'],
  ['speaker','Presenter window'],['rehearse','Rehearse'],['organize','Organize chapters'],['shortcuts','Keyboard shortcuts','?']
];
function commandLabel(element,label,key){
  element.textContent=label;
  if(key){const shortcut=document.createElement('kbd');shortcut.textContent=key;element.append(shortcut)}
}
for(const [label,key] of [['Quick find','Ctrl / ⌘ K'],['Find a slide','/'],['Next step','Space / ↓'],['Previous step','Shift Space / ↑'],
  ['Previous / next section','← / →'],['Slides / Scroll','S'],...workspaceCommands.filter(c=>c[2]).map(c=>c.slice(1)),['Exit presentation','Esc']]){
  const row=document.createElement('div');commandLabel(row,label,key);$('key-list').append(row);
}
$('shortcuts').onclick=()=>$('shortcuts-dialog').showModal();
$('restart-tour').addEventListener('click',()=>$('shortcuts-dialog').close(),true);
const quickInput=$('find-input'),quickResults=$('find-results');
function showMatches(){
  const q=quickInput.value.trim().toLocaleLowerCase();
  const matches=[];
  function add(label,key,action){
    const button=document.createElement('button');commandLabel(button,label,key);
    button.onclick=()=>{$('find-dialog').close();action()};
    matches.push(button);
  }
  for(const [id,label,key] of workspaceCommands){
    if(!$(id).disabled && label.toLocaleLowerCase().includes(q))add(label,key,()=>$(id).click());
  }
  if(q)for(const [i,page] of pages.entries()){
    if(matches.length>=100)break;
    if([page.chapter.name,page.title,slideSearchText(page)].some(value=>value.toLocaleLowerCase().includes(q))){
      add(page.chapter.name+' · '+page.title,String(i+1),()=>jump(i,true));
    }
  }
  quickResults.replaceChildren(...matches);
  if(!matches.length)quickResults.textContent='No matches found.';
}
$('quick-find').onclick=()=>{
  quickInput.value='';showMatches();$('find-dialog').showModal();quickInput.focus();
};
quickInput.oninput=showMatches;
$('find-dialog').onkeydown=e=>{
  if(e.isComposing)return;
  if(e.key==='Enter' && e.target===quickInput){e.preventDefault();quickResults.firstElementChild?.click()}
  if(e.key==='ArrowDown' || e.key==='ArrowUp'){
    e.preventDefault();
    const items=[quickInput,...quickResults.children],index=items.indexOf(e.target);
    items[(index+(e.key==='ArrowDown'?1:-1)+items.length)%items.length].focus();
  }
};
document.addEventListener('keydown',e=>{
  if(e.defaultPrevented || e.isComposing || e.altKey || !$('welcome').hidden || document.body.classList.contains('presenting') ||
    document.querySelector('dialog[open]') || e.target.closest('textarea,input,select,[contenteditable]'))return;
  const action=e.ctrlKey || e.metaKey?(e.key.toLowerCase()==='k'?'quick-find':null):e.key==='?'?'shortcuts':e.key===','?'theme-picker':null;
  if(action){e.preventDefault();if(!e.repeat)$(action).click()}
});

/*PLAYLISTS*/
/*LIBRARY*/
/*TALK_TOOLS*/
if(demo.length){
  loadDeck(demo,typeof embeddedTitle==='string'?embeddedTitle:'Presentation',path=>Object.hasOwn(demoAssets,path)?demoAssets[path]:path,undefined,typeof embeddedSetup==='undefined'?(typeof embeddedBreaks==='undefined'?undefined:embeddedBreaks):embeddedSetup.slideBreaks);
  if(typeof embeddedSetup!=='undefined'){applySetup(embeddedSetup);$('setup-status').hidden=true}
  const lib=embeddedLibrary();
  if(typeof embeddedTalkIndex!=='undefined'){
    lib.indexes=new Map(embeddedTalkIndex.talks);
    lib.lists=new Map(embeddedTalkIndex.designs);
    lib.hasManifest=true;lib.designs=embeddedTalkIndex.designs;
  }
  loadDesigns(lib);
  if(lib.designs)showTalk(lib,lib.lists.keys().next().value,false);
  else collection=lib;
  if(typeof embeddedTalkIndex!=='undefined' && lib.lists.size>1)openLibrary(lib);
}else{
  $('welcome').hidden=false;
  $('book').textContent='Open a folder to present your Markdown chapters.';
  $('viewport').setAttribute('aria-label','No deck loaded');
  $('location').textContent='No deck loaded';
  $('progress').value=0;
  setDeckControls(false);
  let seen=false;try{seen=localStorage.getItem(tourKey)==='done'}catch{}
  if(!seen)startTour($('open'));
}
