// Library previews use an inert document. Only the chosen talk is mounted in the viewer.
function sharedUsage(file){
  const names=collection?[...collection.lists].filter(([,paths])=>paths.includes(file)).map(([name])=>name):[];
  $('shared-usage').textContent=names.length>1?'Shared by '+names.length+' presentations':'';
  $('shared-usage').title=names.join(' · ');
}

const openLibrary=(()=>{
  const dialog=$('library-dialog'),items=$('lib-items'),outline=$('lib-order'),message=$('library-message');
  const search=$('library-search'),filter=$('library-filter'),save=$('lib-save'),nameInput=$('lib-name');
  const inert=document.implementation.createHTMLDocument('');
  let lib,draft,cache,urls,resolve,dragging,saving=false;
  function el(tag,cls,text){
    const node=document.createElement(tag);
    if(cls)node.className=cls;
    if(text!=null)node.textContent=text;
    return node;
  }
  function button(label,fn,cls,title){
    const b=el('button',cls,label);b.type='button';b.onclick=fn;
    if(title){b.title=title;b.setAttribute('aria-label',title)}
    return b;
  }
  const count=(n,label)=>n+' '+label+(n===1?'':'s');
  const key=name=>lib.hasManifest?name:'';
  function formatFor(name){
    const setup=lib.indexes.get(key(name));
    try{if(setup?.slideBreaks)return checkedBreaks(setup.slideBreaks)}catch{}
    return storedBreaks('deckloom-breaks:'+(lib.hasManifest?JSON.stringify([lib.root,name]):lib.root)) || browserBreaks();
  }
  function chapter(file,options){
    const id=JSON.stringify([file,options]);
    if(cache.has(id)){
      const entry=cache.get(id);Object.assign(options,entry.options);return entry;
    }
    const source=draft?.local?.get(file) || lib.sources.get(file);
    const info={file,name:file,count:0,keywords:'',duration:0};
    try{
      if(!source || isSetup(source.text))throw Error('Missing chapter');
      const parsed=parseChapter(source.text,options,chapterResolver(file,resolve),inert);
      info.name=parsed.name || (source.playlist?inlineLabel(source.text):null) || file.split('/').pop().replace(/\.md$/i,'').replace(/^\d+[\s._-]+/,'').replace(/[-_]+/g,' ') || file;
      info.count=parsed.slides.length;
      const header=source.text.match(/^\uFEFF?---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/)?.[1] || '';
      const duration=Number(header.match(/^duration:[ \t]*(\d+(?:\.\d+)?)[ \t]*\r?$/mi)?.[1]);
      info.duration=Number.isFinite(duration)?duration:0;
      info.keywords=[...header.matchAll(/^(?:tags|difficulty|category):[ \t]*(.*)$/gmi)].map(m=>m[1].replace(/[[\]"']/g,'')).join(' · ');
      const first=parsed.slides[0];
      if(first){
        renderCard(first,0);info.cover=mapPreview(first);
        info.image=localCover(parsed.cover,first.resolve);
        info.hasMedia=first.card.classList.contains('photo') || !!first.body.querySelector('img,video[poster]');
      }
    }catch(error){info.error=error.message}
    info.options={...options};cache.set(id,info);return info;
  }
  function outlineFor(name){
    const setup=lib.indexes.get(key(name)),files=lib.lists.get(name);
    const order=[...new Set([...(Array.isArray(setup?.chapters)?setup.chapters:[]),...files])].filter(f=>files.includes(f));
    const parents=new Map(Array.isArray(setup?.parents)?setup.parents.filter(p=>Array.isArray(p)&&p.length===2):[]);
    const hidden=new Set(Array.isArray(setup?.hidden)?setup.hidden:[]);
    return {name,order,parents,hidden,format:formatFor(name),...readCovers(setup,order)};
  }
  function branches(plan){
    const options=defaultSeparators(plan.format),rows=[],seen=new Set(),children=new Map();
    for(const file of plan.order){
      const parent=plan.parents.get(file);
      if(!children.has(parent))children.set(parent,[]);
      children.get(parent).push(file);
    }
    function visit(file,depth=0,hidden=false){
      if(seen.has(file))return;
      seen.add(file);
      hidden=hidden || plan.hidden.has(file);
      rows.push({...chapter(file,options),depth,hidden});
      for(const child of children.get(file)||[])visit(child,depth+1,hidden);
    }
    for(const f of plan.order)if(!plan.order.includes(plan.parents.get(f)))visit(f);
    for(const f of plan.order)visit(f);
    return rows;
  }
  function summary(rows){
    const visible=rows.filter(row=>!row.hidden && row.count),minutes=visible.reduce((a,b)=>a+b.duration,0);
    return [count(visible.length,'chapter'),count(visible.reduce((a,b)=>a+b.count,0),'slide'),
      minutes?(visible.some(r=>!r.duration)?'≥ ':'')+Number(minutes.toFixed(1))+' min':''].filter(Boolean).join(' · ');
  }
  const coverIcon='<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.6"/><path d="m3 17 5-5 4 4 4-6 5 7"/></svg>';
  function chapterCover(info,path){
    if(!info?.cover)return el('span','map-preview lib-empty',info?.error || 'No visible slides');
    const src=path?localCover(path,resolve):info.image;
    if(path==='@slide'||(!src&&info.hasMedia))return info.cover.cloneNode(true);
    return coverTile(info.name,src,1);
  }
  function talkCover(plan,first,name){
    if(plan.cover==='@slide' && first?.cover)return first.cover.cloneNode(true);
    return coverTile(name,localCover(plan.cover,resolve));
  }
  const picker=$('cover-dialog'),grid=$('cover-grid'),query=$('cover-search');
  const batch=24;
  let target,images,offset;
  function pickCover(info=null){
    target=info;query.value='';offset=0;
    $('cover-title').textContent=info?'Chapter cover · '+info.name:'Presentation cover · '+(nameInput.value.trim()||'New presentation');
    images=[...(lib.embedded?Object.keys(demoAssets):lib.paths.keys())]
      .filter(f=>/\.(avif|gif|jpe?g|png|svg|webp|bmp|apng)$/i.test(f) && !/(^|\/)\./.test(f))
      .sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
    drawCovers();picker.showModal();
  }
  function drawCovers(){
    const matches=images.filter(f=>f.toLocaleLowerCase().includes(query.value.trim().toLocaleLowerCase()));
    const current=(target?draft.chapterCovers.get(target.file):draft.cover)||'';
    const name=target?.name || nameInput.value.trim() || 'New presentation';
    const first=target || branches(draft).find(r=>!r.hidden&&r.count);
    grid.replaceChildren();
    function option(path,label,tile){
      const choice=button('',()=>{
        if(target){
          if(path)draft.chapterCovers.set(target.file,path);else draft.chapterCovers.delete(target.file);
        }else draft.cover=path;
        picker.close();changed();
      },'',label);
      choice.setAttribute('aria-pressed',String(path===current));
      choice.append(tile,el('small','',label));grid.append(choice);
    }
    if(!offset && !query.value.trim()){
      option('',target?.image?'From Markdown':'Automatic',target?chapterCover(target):coverTile(name,''));
      if(first?.cover)option('@slide','First slide',first.cover.cloneNode(true));
    }
    for(const file of matches.slice(offset,offset+batch)){
      const path=lib.embedded?file:chapterRelativePath('',file);
      const src=localCover(path,resolve);
      if(!src)continue;
      const tile=coverTile(name,src);
      const img=tile.querySelector('img');
      option(path,file,tile);
      const choice=tile.parentElement;
      img.onerror=()=>{img.remove();choice.disabled=true;choice.lastChild.textContent='Unreadable · '+file};
    }
    $('cover-range').textContent=matches.length?(offset+1)+'–'+Math.min(offset+batch,matches.length)+' of '+matches.length:'No matching images in this folder.';
    $('cover-prev').disabled=!offset;$('cover-next').disabled=offset+batch>=matches.length;
    grid.scrollTop=0;
  }
  query.oninput=()=>{offset=0;drawCovers()};
  $('cover-prev').onclick=()=>{offset-=batch;drawCovers()};
  $('cover-next').onclick=()=>{offset+=batch;drawCovers()};
  $('lib-set-cover').onclick=()=>pickCover();
  nameInput.oninput=()=>{
    if(!draft || draft.cover==='@slide')return;
    $('lib-set-cover').firstChild.replaceWith(coverTile(nameInput.value.trim()||'New presentation',localCover(draft.cover,resolve)));
  };
  picker.onclose=()=>{grid.replaceChildren();images=target=null};
  closeOnBackdrop(picker);
  function choose(name,present=false,next=lib){
    try{
      showTalk(next,name,false);
      $('welcome').hidden=true;endTour(false);
      if(small.matches)rail(false);
      if(present && pages.length){
        if(!$('source-pane').hidden)$('edit-source').click();
        setMode(false);jump(0,false,0);
      }
      dialog.close();
      if(present && pages.length)presentationView(true);
      else $('viewport').focus({preventScroll:true});
      updatePlayback();
    }catch(err){message.textContent=err.message;return false}
    return true;
  }
  function talkTile(name){
    const plan=outlineFor(name),rows=branches(plan),first=rows.find(r=>!r.hidden&&r.count);
    const tile=el('div','lib-tile'),head=button('',()=>choose(name),'lib-open','Open '+name);
    const label=el('strong','lib-label',name);
    head.append(talkCover(plan,first,name),label,el('small','',summary(rows)));
    const titles=rows.filter(row=>!row.hidden&&row.count).map(row=>row.name);
    const contents=el('small','lib-contents',titles.join('  ›  '));
    contents.title=titles.join(' → ');head.append(contents);
    if(name===(lib.current || lib.savedActive)){
      const badge=el('span','lib-badge',lib.current?'Current':'Last selected');
      head.append(badge);
    }
    const actions=el('div','lib-actions');
    const play=button('Present',()=>choose(name,true),'lib-primary','Present '+name+' from the beginning');
    const missing=rows.filter(row=>row.error);
    if(missing.length)head.append(el('small','lib-warning','Unavailable: '+missing.map(row=>row.file).join(', ')+'. Choose Arrange to repair.'));
    head.disabled=!!missing.length||!rows.some(r=>r.count);
    play.disabled=!first||head.disabled;
    actions.append(button('Arrange',()=>edit(name),'','Arrange '+name),button('Open',()=>choose(name),'','Open '+name+' at its saved position'),play);
    actions.children[1].disabled=head.disabled;
    const change=button('',()=>{edit(name);pickCover()},'lib-change-cover','Change cover for '+name);
    change.innerHTML=coverIcon;
    tile.append(change);
    tile.append(head,actions);
    return tile;
  }
  function edit(name,files){
    draft=name?outlineFor(name):{cover:'',chapterCovers:new Map(),name:'',order:[],parents:new Map(),hidden:new Set(),format:formatFor(lib.current||lib.active)};
    if(files){
      const setup=captureSetup();
      draft.order=files;
      draft.parents=new Map(setup.parents.filter(([child,parent])=>files.includes(child)&&files.includes(parent)));
      draft.chapterCovers=readCovers(setup,files).chapterCovers;
      draft.format=setup.slideBreaks;
    }
    draft.local=new Map();
    $('lib-inline').open=false;$('lib-inline-text').value='';
    nameInput.value=draft.name;nameInput.readOnly=!!name;
    switchView();if(!name)nameInput.focus();
  }
  function switchView(){
    const editing=!!draft;
    const separate=lib.playlists?.has(draft?.name);
    $('playlist-choice').hidden=!editing || !!lib.embedded || !!draft?.name;
    $('lib-playlist').checked=!!separate || (!draft?.name && !!lib.playlists?.size);
    $('lib-playlist').onchange=()=>{
      $('lib-inline').hidden=!$('lib-playlist').checked;
      save.textContent=$('lib-playlist').checked?'Save playlist':'Save to index';
    };
    $('lib-playlist').onchange();
    $('library-title').textContent=editing?'Chapter library':'Presentation library';
    $('lib-current').textContent=lib.current?'Edit current chapters':'Browse chapters';
    $('library-back').hidden=$('lib-outline').hidden=filter.hidden=save.hidden=!editing;
    $('lib-current').hidden=$('library-new').hidden=editing;
    search.value='';filter.value='all';search.placeholder=editing?'Search chapters, files or tags…':'Find a presentation…';
    message.textContent=editing?'Drag chapters into place or use the arrow buttons.':lib.playlistWarning || 'Open resumes the saved slide. Present starts at the beginning.';
    if(editing)drawOrder();
    refresh();items.scrollTop=0;outline.scrollTop=0;$('library-body').scrollTop=0;
  }
  let inlineId=0;
  $('lib-inline-add').onclick=()=>{
    const field=$('lib-inline-text'),text=field.value.trim(),parts=playlistParts(text);
    if(parts.length!==1 || !parts[0].text){
      message.textContent='Enter one Markdown slide without a separator or !include line.';field.focus();return;
    }
    const name='presentations/:draft'+(++inlineId)+'.md';
    draft.local.set(name,{name,text,playlist:'draft'});
    field.value='';$('lib-inline').open=false;
    move(name);
    message.textContent='Slide added at the end. Use the arrows or drag it to its place.';
  };
  function move(file,target){
    if(!draft || file===target)return;
    const order=draft.order,at=order.indexOf(file);
    if(at!==-1 && draft.parents.get(file)!==draft.parents.get(target)){
      message.textContent='Move within the same level here. Use Map to change nesting.';return;
    }
    if(at===-1 && target)draft.parents.set(file,draft.parents.get(target));
    if(at!==-1)order.splice(at,1);
    order.splice(target?order.indexOf(target):order.length,0,file);
    changed(file);
  }
  function remove(file){
    draft.order=draft.order.filter(f=>f!==file);
    for(const [child,parent] of draft.parents)if(parent===file)draft.parents.set(child,draft.parents.get(file));
    draft.parents.delete(file);draft.hidden.delete(file);changed();
  }
  function changed(file){
    message.textContent='Changes stay in this draft until you save.';
    drawOrder();refresh();
    if(file)Array.from(outline.children).find(row=>row.file===file)?.scrollIntoView({block:'nearest'});
  }
  function draggable(node,file){
    node.draggable=true;
    node.ondragstart=e=>{dragging=file;e.dataTransfer.setData('text/plain',file);e.dataTransfer.effectAllowed='move'};
    node.ondragend=()=>{dragging=null;highlight(null)};
  }
  function highlight(node){
    outline.querySelector('.lib-target')?.classList.remove('lib-target');
    node?.classList.add('lib-target');
    outline.classList.toggle('lib-end',node===outline);
  }
  outline.ondragover=e=>{
    if(!dragging)return;
    e.preventDefault();e.dataTransfer.dropEffect='move';
    highlight(e.target.closest('.lib-row') || outline);
  };
  outline.ondragleave=e=>{if(!outline.contains(e.relatedTarget))highlight(null)};
  outline.ondrop=e=>{
    e.preventDefault();highlight(null);
    if(dragging)move(dragging,e.target.closest('.lib-row')?.file);
    dragging=null;
  };
  function drawOrder(){
    const rows=branches(draft);
    draft.order=rows.map(r=>r.file);
    $('lib-selection').textContent=summary(rows);
    $('lib-set-cover').replaceChildren(talkCover(draft,rows.find(r=>!r.hidden&&r.count),nameInput.value.trim()||'New presentation'),el('span','','Change presentation cover'));
    outline.replaceChildren();
    if(!rows.length)outline.append(el('p','lib-empty','Add chapters to build your presentation.'));
    rows.forEach(({file,name,hidden,depth},i)=>{
      const row=el('div','lib-row');row.file=file;row.title=file;draggable(row,file);
      row.style.paddingInlineStart=Math.min(depth,3)*10+'px';
      const siblings=draft.order.filter(f=>draft.parents.get(f)===draft.parents.get(file)),pos=siblings.indexOf(file);
      const up=button('↑',()=>move(file,siblings[pos-1]),'','Move '+name+' earlier');
      const down=button('↓',()=>move(siblings[pos+1],file),'','Move '+name+' later');
      up.disabled=pos===0;down.disabled=pos===siblings.length-1;
      const title=el('span','',name);
      if(rows[i].error)title.append(el('small','lib-warning',' · Unavailable'));
      if(hidden)title.append(el('small','',' · Hidden'));
      row.append(el('small','',String(i+1).padStart(2,'0')),title,up,down,button('×',()=>remove(file),'','Remove '+name+' from this presentation'));
      outline.append(row);
    });
    save.disabled=!rows.some(row=>row.count) || rows.some(row=>row.error);
  }
  const folded=new Set();
  function renderFolders(group,query){
    const nodes=[...group.tiles];
    for(const [name,child] of group.children){
      const section=el('details','lib-folder'),heading=el('summary'),grid=el('div','lib-folder-grid');
      heading.append(el('strong','',name),el('small','',count(child.total,'chapter')));
      heading.title=child.path;
      section.open=!!query || !folded.has(child.path);
      if(!query)section.dataset.folder=child.path;
      grid.append(...renderFolders(child,query));
      section.append(heading,grid);nodes.push(section);
    }
    return nodes;
  }
  function refresh(){
    for(const section of items.querySelectorAll('details[data-folder]')){
      if(section.open)folded.delete(section.dataset.folder);else folded.add(section.dataset.folder);
    }
    const query=search.value.toLocaleLowerCase().trim(),nodes=[];
    const tree={tiles:[],children:new Map(),total:0};
    if(!draft){
      for(const name of lib.lists.keys())if(name.toLocaleLowerCase().includes(query))nodes.push(talkTile(name));
    }else{
      const used=new Map();
      for(const [name,files] of lib.lists)for(const path of files){
        if(!used.has(path))used.set(path,[]);
        used.get(path).push(name);
      }
      for(const [file,source] of lib.sources){
        if(isSetup(source.text) || source.playlist && !draft.order.includes(file) && source.playlist!==lib.playlists?.get(draft.name)?.path)continue;
        const info=chapter(file,defaultSeparators(draft.format)),names=used.get(file)||[];
        const included=draft.order.includes(file);
        if(![info.name,file,info.keywords,...names].join(' ').toLocaleLowerCase().includes(query))continue;
        if(filter.value==='in'&&!included || filter.value==='out'&&included || filter.value==='shared'&&names.length<2)continue;
        const tile=el('div','lib-tile lib-chapter');
        const preview=chapterCover(info,draft.chapterCovers.get(file));preview.title=info.name;
        const title=el('strong','lib-label',info.name);
        tile.append(preview,title,el('small','lib-file',source.playlist?'Presentation-only slide':file),el('small','',count(info.count,'slide')+(info.duration?' · '+info.duration+' min':'')));
        if(info.keywords)tile.append(el('small','lib-tags',info.keywords));
        if(names.length){
          const usage=el('details','lib-usage');
          usage.append(el('summary','','Used in '+count(names.length,'presentation')),el('small','',names.join(' · ')));
          tile.append(usage);
        }
        const add=button(included?'✓ In presentation':'＋ Add chapter',()=>included?remove(file):move(file),included?'lib-in':'',
          (included?'Remove ':'Add ')+info.name+(included?' from':' to')+' this presentation');
        add.disabled=!included&&!info.count;
        if(info.count)draggable(tile,file);
        tile.append(add);
        if(info.count && included){
          const change=button('',()=>pickCover(info),'lib-change-cover','Change cover for '+info.name);
          change.innerHTML=coverIcon;tile.append(change);
        }
        let group=tree,path='';
        tree.total++;
        for(const folder of file.split('/').slice(0,-1)){
          path+=folder+'/';
          if(!group.children.has(folder))group.children.set(folder,{path,tiles:[],children:new Map(),total:0});
          group=group.children.get(folder);group.total++;
        }
        group.tiles.push(tile);
      }
      nodes.push(...renderFolders(tree,query));
    }
    $('library-count').textContent=count(draft?tree.total:nodes.length,draft?'chapter':'presentation');
    items.replaceChildren(...(nodes.length?nodes:[el('p','lib-empty','No matches. Try another search or filter.')]));
  }
  async function commit(){
    const name=nameInput.value.trim();
    if(!name || (!draft.name && (lib.lists.has(name)||lib.indexes.has(name)))){message.textContent='Choose a new presentation name.';nameInput.focus();return}
    if($('lib-playlist').checked && $('lib-inline-text').value.trim()){
      message.textContent='Add the draft slide or clear its text before saving.';return;
    }
    if(draft.order.some(f=>draft.local.has(f) || lib.sources.get(f)?.playlist) && !$('lib-playlist').checked){
      message.textContent='Choose a separate Markdown playlist to keep the inline slides.';return;
    }
    const lists=new Map(lib.lists),indexes=new Map(lib.indexes);
    if(indexes.has('')){indexes.set(lib.root,indexes.get(''));indexes.delete('')}
    const base=indexes.get(name) || captureSetup(),files=draft.order;
    if(!Array.isArray(base.bookmarks)){message.textContent='Cannot save an incomplete setup. Check your index file.';return}
    const setup={...base,cover:draft.cover,chapterCovers:Object.fromEntries([...draft.chapterCovers].filter(([file])=>files.includes(file))),
      chapters:files,slideBreaks:draft.format,parents:[...draft.parents].filter(([a,b])=>files.includes(a)&&files.includes(b)),
      hidden:files.filter(f=>draft.hidden.has(f)),position:draft.name&&files.includes(base.position?.slide[0])?base.position:null,
      bookmarks:draft.name?base.bookmarks.filter(b=>files.includes(b.slide[0])):[]};
    indexes.set(name,setup);lists.set(name,files);
    const next={...lib,lists,indexes,hasManifest:true,designs:[...lists],active:name};
    if(draft.local.size)next.sources=new Map([...lib.sources,...draft.local]);
    saving=true;dialog.inert=true;
    try{
      const status=await saveLibraryIndex(lib,next,name,$('lib-playlist').checked);
      if(choose(name,false,next))setupMessage(status);
    }catch(err){message.textContent=err.name==='AbortError'?'Save canceled.':err.message}
    finally{saving=false;dialog.inert=false}
  }
  filter.replaceChildren(...[['all','All chapters'],['in','In presentation'],['out','Available to add'],['shared','Shared chapters']].map(([value,label])=>new Option(label,value)));
  filter.onchange=search.oninput=refresh;
  $('library-new').onclick=()=>edit();
  $('lib-current').onclick=()=>edit(lib.current||lib.active);
  $('library-back').onclick=()=>{draft=null;switchView()};
  $('library-close').onclick=()=>dialog.close();
  save.onclick=commit;
  dialog.oncancel=e=>{if(saving)e.preventDefault()};
  dialog.onclose=()=>{
    if(dialog.open || !urls)return;
    for(const url of urls.values())URL.revokeObjectURL(url);
    $('lib-set-cover').replaceChildren();items.replaceChildren();outline.replaceChildren();lib=cache=resolve=urls=draft=dragging=null;
  };
  closeOnBackdrop(dialog);
  return (library,files)=>{
    if(dialog.open)return;
    if(library===collection){
      if(editingFile&&sourceDrafts.has(editingFile))updateSource(editingFile);
      if(sourceDrafts.size){setupMessage('Finish the paused Markdown edit before opening the library.');return}
      for(const file of activeFiles)library.sources.set(file.name,file);
      library.indexes.set(library.hasManifest?library.current:'',captureSetup());
    }
    if(lib!==library)folded.clear();
    lib=library;draft=null;cache=new Map();urls=new Map();
    const local=fileResolver(lib,urls);
    resolve=path=>{const url=local(path);return /^(blob:|data:image\/)/i.test(url)?url:''};
    $('library-root').textContent=lib.root;
    for(const media of $('viewport').querySelectorAll('video,audio'))if(!media.paused)media.pause();
    if(files){
      edit(null,files);dialog.showModal();nameInput.focus();return;
    }
    switchView();dialog.showModal();
    if(!small.matches)search.focus();
  };
})();
$('library').onclick=()=>openLibrary(collection || embeddedLibrary());
