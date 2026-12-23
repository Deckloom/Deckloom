// A playlist references chapters by their root-relative paths. Each intervening
// Markdown slide has a private identity in the playlist's own media directory.
function playlistPath(path){
  return /^presentations\/[^/]+\.md$/i.test(path) && ![indexName,legacyIndexName].includes(path.split('/')[1].toLowerCase());
}
function inlineLabel(text){
  return text.match(/^#{1,6}\s+(.+)$/m)?.[1].trim() || 'Presentation slide';
}
function playlistParts(body){
  const fenced=protectFences(body);
  return splitSlides(fenced.text,{separator:'^---[ \\t]*$',verticalSeparator:'^!include[ \\t]+[^\\n]+$'})
    .flatMap(({body,after})=>{
      const text=fenced.restore(body).replace(/^\n+|\n+$/g,'');
      const list=text.trim()?[{text}]:[];
      if(after.startsWith('!include'))list.push({file:after.slice(8).trim()});
      return list;
    });
}
function readPlaylist(path,original){
  const raw=original.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
  const header=raw.match(/^---[ \t]*\n([\s\S]*?)\n---[ \t]*(?:\n|$)/);
  const fields=new Map(),extra=[];
  for(const line of header?.[1].split('\n') || []){
    const pair=line.match(/^(name|theme|deckloom):\s*(.*)$/);
    if(pair)fields.set(pair[1],pair[2]);else extra.push(line);
  }
  const value=key=>(fields.get(key)||'').trim().replace(/^(["'])(.*)\1$/,'$2');
  const name=value('name') || path.split('/').pop().slice(0,-3);
  const themeName=value('theme') || 'Forest';
  const theme=Object.keys(themes).find(id=>[id,themes[id][5]].some(t=>t.toLowerCase()===themeName.toLowerCase()));
  if(!theme)throw Error('Unknown theme “'+themeName+'”.');
  const files=[],inline=[];
  for(const part of playlistParts(raw.slice(header?.[0].length || 0))){
    if(part.file!==undefined){
      const file=part.file.replace(/^\.\//,'');
      if(!/\.md$/i.test(file) || file.split('/').some(v=>!v || v==='.' || v==='..') || /[\\:]/.test(file) ||
         playlistPath(file) || [indexName,legacyIndexName].includes(file.split('/').pop().toLowerCase()))
        throw Error('Use a chapter path from the folder root after !include. Found '+file);
      if(files.includes(file))throw Error('Repeated chapter: '+file);
      files.push(file);
    }else{
      const id=path.slice(0,-3)+' · '+(inline.length+1)+'.md';
      inline.push({name:id,text:part.text,playlist:path});files.push(id);
    }
  }
  if(!files.length)throw Error('Add Markdown or an !include line.');
  const settings=JSON.parse(fields.get('deckloom') || '{}');
  const setup={mode:'slides',bookmarks:[],position:null,mainElements:'scatter',subElements:'fly',autoplay:'off',
    animationSpeeds:{main:'slow',sub:'normal',slide:'fast',fragment:'slow'},...settings,
    version:1,theme,chapters:files};
  return {path,name,files,inline,setup,extra,original};
}
function registerPlaylist(lib,entry){
  lib.playlists.set(entry.name,entry);
  lib.lists.set(entry.name,entry.files);
  lib.indexes.set(entry.name,entry.setup);
  for(const file of entry.inline)lib.sources.set(file.name,file);
  lib.hasManifest=true;
  lib.designs=[...lib.lists];
}
async function loadPlaylists(lib){
  const files=[...lib.paths.keys()].filter(playlistPath).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
  lib.playlists=new Map();
  if(!files.length)return;
  const warnings=[];
  let first=true;
  for(const path of files){
    try{
      const raw=await lib.paths.get(path).text();
      if(isSetup(raw))continue;
      const entry=readPlaylist(path,raw);
      if(first && !lib.hasManifest){
        if(lib.indexes.has('')){
          lib.indexes.set(lib.root,lib.indexes.get(''));lib.indexes.delete('');
        }else lib.lists.clear();
      }
      first=false;
      if(lib.lists.has(entry.name))throw Error('Choose a unique presentation name for “'+entry.name+'”.');
      registerPlaylist(lib,entry);
    }catch(error){warnings.push(path+' — '+error.message)}
  }
  if(warnings.length && !lib.playlists.size && !lib.hasManifest)throw Error(warnings.join(' '));
  lib.playlistWarning=warnings.join(' ');
}
function playlistMarkdown(lib,name,setup,sources){
  const old=lib.playlists?.get(name);
  if(!old && /[\\/:*?"<>|\r\n]/.test(name))throw Error('Use a presentation name that is also a valid filename.');
  const path=old?.path || 'presentations/'+name+'.md';
  if(!playlistPath(path) || !old && [...lib.playlists?.values() || []].some(item=>item.path.toLowerCase()===path.toLowerCase()))
    throw Error('Choose a different playlist filename.');
  const parts=[],keys=new Map();
  let n=0;
  for(const file of setup.chapters){
    const source=sources.get(file);
    if(source?.playlist){
      const parsed=playlistParts(source.text);
      if(parsed.length!==1 || !parsed[0].text)throw Error('Keep each inline slide in its own block. Edit the playlist file to add !include or --- lines.');
      parts.push(source.text);keys.set(file,path.slice(0,-3)+' · '+(++n)+'.md');
    }else parts.push('!include '+file);
  }
  const key=f=>keys.get(f) || f;
  const settings={...setup};
  for(const field of ['theme','chapters','version'])delete settings[field];
  settings.hidden=(setup.hidden || []).map(key);
  settings.parents=(setup.parents || []).map(pair=>pair.map(key));
  settings.chapterCovers=Object.fromEntries(Object.entries(setup.chapterCovers || {}).map(([f,v])=>[key(f),v]));
  const position=p=>({...p,slide:[key(p.slide[0]),...p.slide.slice(1)]});
  if(setup.position)settings.position=position(setup.position);
  if(!setup.position?.step && setup.position?.slide[0]===setup.chapters[0] && !setup.position.slide[2] &&
      allPages.find(page=>page.chapter.file===setup.chapters[0])?.bookmarkTitle===setup.position.slide[1])delete settings.position;
  settings.bookmarks=(setup.bookmarks || []).map(position);
  const defaults={mode:'slides',counterMode:'pages',showProgress:true,presentProgress:false,mainTransition:'zoom',
    fragmentTransition:'scatter-zoom',mainElements:'scatter',subElements:'fly',elementTransition:'fade',autoplay:'off'};
  for(const [k,v] of Object.entries(settings)){
    if(v==null || v==='' || v===defaults[k] || typeof v==='object' && !Object.keys(v).length)delete settings[k];
  }
  if(JSON.stringify(settings.animationSpeeds)===JSON.stringify({main:'slow',sub:'normal',slide:'fast',fragment:'slow'}))delete settings.animationSpeeds;
  if(JSON.stringify(settings.slideBreaks)===JSON.stringify(defaultBreaks))delete settings.slideBreaks;
  const header=['---','name: '+name,'theme: '+setup.theme,...(old?.extra || [])];
  if(Object.keys(settings).length)header.push('deckloom: '+JSON.stringify(settings));
  const entry=readPlaylist(path,[...header,'---','',parts.join('\n\n---\n\n'),''].join('\n'));
  if(entry.files.length!==parts.length || entry.name!==name)throw Error('Check the playlist name and slide separators before saving.');
  return entry;
}
async function writePlaylist(lib,entry,download=false){
  const {path,name,original}=entry,filename=path.split('/')[1];
  const old=lib.playlists?.get(name);
  if(!download && lib.directory){
    const root=lib.directory;
    if(!root.requestPermission || await root.requestPermission({mode:'readwrite'})==='granted'){
      const folder=await root.getDirectoryHandle(path.split('/')[0],{create:true});
      const handle=await folder.getFileHandle(filename,{create:!old});
      const current=await (await handle.getFile()).text();
      if(current!==(old?.original ?? ''))throw Error(path+' changed on disk. Reopen the folder before saving.');
      const writer=await handle.createWritable();
      try{await writer.write(original);await writer.close()}catch(err){await writer.abort().catch(()=>{});throw err}
      return 'Saved '+path+'.';
    }
  }
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([original],{type:'text/markdown;charset=utf-8'}));
  link.download=filename;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  return 'Downloaded '+filename+'. Place it in presentations/ and reopen the folder.';
}
function legacyIndexData(lib,name,indexes){
  const legacy=([key])=>!lib?.playlists?.has(key);
  const designs=lib?.designs?.filter(legacy);
  return {version:1,active:lib?.playlists?.has(name)?designs?.[0]?.[0]:name,designs,talks:[...indexes].filter(legacy)};
}
async function saveInlinePlaylist(download){
  if(writingSource)return;
  const lib=collection,name=lib.current,file=editingFile;
  writingSource=true;
  try{
    if(sourceDrafts.has(file))updateSource(file);
    if(sourceDrafts.size)throw Error('Finish your edits before saving the playlist.');
    const sources=new Map(lib.sources);
    for(const f of activeFiles)sources.set(f.name,f);
    const entry=playlistMarkdown(lib,name,captureSetup(),sources);
    const message=await writePlaylist(lib,entry,download);
    if(!download && message.startsWith('Saved ')){
      lib.playlists.set(name,entry);
      for(const f of activeFiles)if(f.playlist)savedSource.set(f,{text:f.text});
    }
    if(file && sources.get(file)?.playlist)sourceMessages.set(file,message);
    setupMessage(message);
  }catch(err){sourceMessages.set(file,err.message);setupMessage(err.message)}
  finally{writingSource=false;syncEditor()}
}
