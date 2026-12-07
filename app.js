const categories=[['newyear','✦','Новогодние песни'],['bards','♬','Барды'],['cartoons','☀','Песни из советских мультфильмов'],['films','▣','Песни из советских фильмов'],['rurock','ϟ','Русский рок'],['enrock','ϟ','English Rock'],['rupop','♪','Русская эстрада'],['enpop','♫','English Pop'],['jazz','♬','Jazz & Classics'],['hebrew','א','שירים בעברית'],['favorites','♡','Избранное']];
const $=s=>document.querySelector(s);
const songById=new Map(SONGS.map(s=>[s.id,s]));
function readList(key){try{const parsed=JSON.parse(localStorage.getItem(key));return Array.isArray(parsed)?parsed:[]}catch{return []}}
function sanitizeFavorites(list){return Array.isArray(list)?list.filter(id=>typeof id==='string'&&songById.has(id)):[]}
function sanitizeQueue(list){
 if(!Array.isArray(list))return [];
 const clean=[];
 for(const q of list){
  if(q&&typeof q==='object'&&!Array.isArray(q)&&typeof q.id==='string'&&songById.has(q.id)){
   clean.push({id:q.id,singer:typeof q.singer==='string'?q.singer.trim().slice(0,60):''});
  }
 }
 return clean;
}
let favorites=new Set(sanitizeFavorites(readList('karaoke-favorites')));
let queue=sanitizeQueue(readList('karaoke-queue'));
function groupedCategory(id=category){return id==='rurock'||id==='bards'||id==='enrock'||id==='rupop'||id==='jazz'||id==='enpop'}
function rawPerformerGroups(id=category){return id==='bards'?BARD_GROUPS:id==='enrock'?EN_ROCK_GROUPS:id==='rupop'?POP_GROUPS:id==='jazz'?JAZZ_GROUPS:id==='enpop'?EN_POP_GROUPS:ROCK_GROUPS}
function rawGroupMember(song,id,target=category){return target==='bards'?(song.bardGroups||[]).includes(id):target==='enrock'?song.enRockGroup===id:target==='rupop'?(song.popGroups||[]).includes(id):target==='jazz'?song.jazzGroup===id:target==='enpop'?song.enPopGroup===id:song.rockGroup===id}
function collectionMember(song,target=category){return (COLLECTION_IDS[target]||[]).includes(song.id)}
function performerGroups(id=category){return [...rawPerformerGroups(id).filter(g=>g.id!=='collection'&&(['campfire','zatsepin'].includes(g.id)||SONGS.filter(s=>s.categories.includes(id)&&rawGroupMember(s,g.id,id)).length>5)),{id:'collection',title:'Сборник хитов'}]}
function inPerformerGroup(song,id,target=category){return id==='collection'?collectionMember(song,target):rawGroupMember(song,id,target)}
function resolveGroup(id,target=category){if(!id)return '';if(performerGroups(target).some(g=>g.id===id))return id;if(rawPerformerGroups(target).some(g=>g.id===id))return 'collection';return ''}
function isTranslatedGroup(id){return id==='collection'||id==='campfire'||id==='zatsepin'}
function isYoutubeSong(s){return s.source==='YouTube'||/(?:youtube\.com|youtu\.be)/i.test(s.url)}
function youtubeSearchUrl(s){return 'https://www.youtube.com/results?search_query='+encodeURIComponent((s.movie||s.artist)+' '+s.title+(s.language==='he'?' קריוקי מילים':s.language==='en'?' karaoke lyrics instrumental':' караоке минус со словами'))}
function parseRoute(hash=location.hash){
 const raw=String(hash||'').replace(/^#/,'');
 const parts=raw.split('/');
 let catPart=parts[0]||'',subPart=parts[1]||'';
 try{catPart=decodeURIComponent(catPart);subPart=decodeURIComponent(subPart)}catch{}
 const cat=categories.some(c=>c[0]===catPart)?catPart:'newyear';
 if(groupedCategory(cat)){
  const grp=resolveGroup(subPart,cat);
  return {category:cat,rockGroup:grp,collectionOnly:false,hash:'#'+cat+(grp?'/'+grp:'')};
 }
 if(cat==='favorites')return {category:'favorites',rockGroup:'',collectionOnly:false,hash:'#favorites'};
 const col=subPart==='collection';
 return {category:cat,rockGroup:'',collectionOnly:col,hash:'#'+cat+(col?'/collection':'')};
}
const initialRoute=parseRoute(location.hash);
let category=initialRoute.category,rockGroup=initialRoute.rockGroup,collectionOnly=initialRoute.collectionOnly,kind='Все',visible=[],randomPool=[];
if(location.hash&&location.hash!==initialRoute.hash)history.replaceState(null,'',initialRoute.hash);
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n}
function bdiOriginal(text,cls){const b=el('bdi',text,cls);b.dir='auto';b.dataset.original='true';return b}
function groupTitleNode(group){return isTranslatedGroup(group.id)?el('span',group.title):bdiOriginal(group.title)}
function button(text,callback,cls,label){const b=el('button',text,cls);b.type='button';b.onclick=callback;if(label)b.setAttribute('aria-label',label);return b}
function link(text,url,cls,label){const a=el('a',text,cls);a.href=url;a.target='_blank';a.rel='noopener noreferrer';if(label)a.setAttribute('aria-label',label);return a}
const rockGrid=el('div',undefined,'rock-grid');rockGrid.id='rock-groups';$('#song-list').before(rockGrid);
const rockBack=button('← К исполнителям',()=>chooseRock(''),'rock-back');$('.toolbar').before(rockBack);
const collectionSwitch=button('Сборник хитов',()=>changeCategory(category,!collectionOnly),'rock-back');$('.toolbar').before(collectionSwitch);
const movieSelect=el('select');movieSelect.id='movie-filter';movieSelect.setAttribute('aria-label','Мультфильм');$('#sort').before(movieSelect);
function applyRoute(next,{push=true,preserveSearch=false}={}){
 const sameCat=next.category===category;
 category=next.category;
 rockGroup=next.rockGroup;
 collectionOnly=next.collectionOnly;
 if(!sameCat){kind='Все';$('#search').value='';movieSelect.value=''}
 else if(!preserveSearch)$('#search').value='';
 if(groupedCategory(category))movieSelect.value=rockGroup;
 else if(category==='hebrew'){
  if(collectionOnly)movieSelect.value='__collection';
  else if(movieSelect.value==='__collection')movieSelect.value='';
 }else if(!sameCat)movieSelect.value='';
 const atDefaultRoot=!location.hash&&next.hash==='#newyear';
 if(push){
  if(!atDefaultRoot&&location.hash!==next.hash)history.pushState(null,'',next.hash);
 }else if(location.hash&&location.hash!==next.hash){
  history.replaceState(null,'',next.hash);
 }
 render();
}
function chooseRock(id,target=category){
 const cat=groupedCategory(target)?target:'rurock';
 const grp=resolveGroup(id,cat);
 applyRoute({category:cat,rockGroup:grp,collectionOnly:false,hash:'#'+cat+(grp?'/'+grp:'')},{push:true,preserveSearch:cat===category});
}
function changeCategory(id,inCollection=false){
 const route=parseRoute('#'+id+(inCollection?'/collection':''));
 applyRoute(route,{push:true,preserveSearch:route.category===category});
}
movieSelect.onchange=()=>{
 if(groupedCategory())chooseRock(movieSelect.value);
 else if(movieSelect.value==='__collection')changeCategory(category,true);
 else if(category==='hebrew'&&collectionOnly){
  const picked=movieSelect.value;
  changeCategory('hebrew',false);
  movieSelect.value=picked;
  render();
 }else render();
};
function syncFromHash(){
 const next=parseRoute(location.hash);
 if(next.category===category&&next.rockGroup===rockGroup&&next.collectionOnly===collectionOnly){
  if(location.hash&&location.hash!==next.hash)history.replaceState(null,'',next.hash);
  return;
 }
 applyRoute(next,{push:false,preserveSearch:next.category===category});
}
window.addEventListener('popstate',syncFromHash);
window.addEventListener('hashchange',syncFromHash);
function rockCount(id){return SONGS.filter(s=>s.categories.includes(category)&&inPerformerGroup(s,id)).length}
function renderRockGrid(query){
 rockGrid.replaceChildren();
 rockGrid.hidden=!groupedCategory()||!!rockGroup;
 if(rockGrid.hidden)return;
 for(const group of performerGroups()){
  const songs=SONGS.filter(s=>s.categories.includes(category)&&inPerformerGroup(s,group.id));
  if(query&&!norm(group.title+' '+(group.aliases||'')).includes(query)&&!songs.some(s=>norm(s.title+' '+s.artist+' '+(s.aliases||'')).includes(query)))continue;
  const card=button('',()=>chooseRock(group.id),'rock-card');
  const cardTitle=el('strong');cardTitle.append(groupTitleNode(group));
  card.append(el('span',category==='bards'?'♬':category==='rupop'?'♪':category==='jazz'?'♬':category==='enpop'?'♫':'ϟ','rock-card-icon'),cardTitle,el('small','Караоке-записей: '+songs.length),el('span','Открыть →','rock-card-open'));
  rockGrid.append(card);
 }
}
function upperSubsections(n){return n+' '+ruPlural(n,'ПОДРАЗДЕЛ','ПОДРАЗДЕЛА','ПОДРАЗДЕЛОВ')}
function lowerSubsections(n){return n+' '+ruPlural(n,'подраздел','подраздела','подразделов')}
function categoryRecordsCount(n){return n+' '+ruPlural(n,'караоке-запись','караоке-записи','караоке-записей')+' в категории'}
function karaopaCategoryUrl(){
 return category==='enpop'?'https://karaopa2.ru/karaoke/performer/abba/'
  :category==='jazz'?'https://karaopa2.ru/karaoke/performer/frank_sinatra/'
  :category==='rupop'?'https://karaopa2.ru/karaoke/performer/yuriy_antonov/'
  :category==='enrock'?'https://karaopa2.ru/karaoke/performer/the_beatles/'
  :category==='bards'?'https://karaopa2.ru/karaoke/performer/bulat_okudzhava/'
  :category==='rurock'?'https://karaopa2.ru/karaoke/tag/rok/'
  :category==='films'?'https://karaopa2.ru/karaoke/performer/pesni_iz_kinofilmov/'
  :category==='cartoons'?'https://karaopa2.ru/karaoke/performer/pesni_iz_multfilmov/'
  :category==='favorites'?'https://karaopa2.ru/karaoke/'
  :'https://karaopa2.ru/karaoke/tag/novy_god/';
}
function youtubeCategoryUrl(scopeSongs){
 if(category==='hebrew')return 'https://www.youtube.com/results?search_query='+encodeURIComponent('קריוקי עברית');
 const groupObj=groupedCategory()&&rockGroup&&rockGroup!=='collection'?performerGroups().find(g=>g.id===rockGroup):null;
 const sample=scopeSongs.find(isYoutubeSong);
 const q=groupObj?groupObj.title+(['enrock','enpop','jazz'].includes(category)?' karaoke':' караоке'):sample?sample.artist+(sample.language==='en'?' karaoke':sample.language==='he'?' קריוקי':' караоке'):'караоке';
 return 'https://www.youtube.com/results?search_query='+encodeURIComponent(q);
}
function updateSourcesAndHint(scopeSongs){
 const hasYt=scopeSongs.some(isYoutubeSong),hasK2=scopeSongs.some(s=>!isYoutubeSong(s));
 const box=$('#catalog-sources');
 box.replaceChildren();
 if(hasYt&&!hasK2){
  $('.hint').textContent='«Петь» открывает караоке на YouTube. «Поиск» помогает найти другую версию. Доступность и реклама зависят от YouTube.';
  box.append(link('Источник каталога: YouTube ↗',youtubeCategoryUrl(scopeSongs)));
 }else if(hasK2&&!hasYt){
  $('.hint').textContent='«Петь» открывает страницу караоке в новой вкладке. «YouTube» — запасной поиск караоке. Доступ и реклама зависят от выбранного сервиса.';
  box.append(link('Источник каталога: Караопа2 ↗',karaopaCategoryUrl()));
 }else{
  $('.hint').textContent='«Петь» открывает караоке в новой вкладке. «YouTube» или «Поиск» — запасной поиск на YouTube. Доступ и реклама зависят от выбранного сервиса.';
  box.append(el('span','Источники каталога:'),' ',link('Караопа2 ↗',karaopaCategoryUrl()),el('span',' · '),link('YouTube ↗',youtubeCategoryUrl(scopeSongs)));
 }
}
function updateCategoryView(){
 const cartoons=category==='cartoons',films=category==='films',hebrew=category==='hebrew',rock=category==='rurock',bard=category==='bards',englishRock=category==='enrock',pop=category==='rupop',jazz=category==='jazz',englishPop=category==='enpop',screenCategory=cartoons||films||hebrew||rock||bard||englishRock||pop||jazz||englishPop;
 rockBack.hidden=!groupedCategory()||!rockGroup;
 collectionSwitch.hidden=groupedCategory()||category==='favorites';collectionSwitch.textContent=collectionOnly?'← Все песни категории':'Сборник хитов';collectionSwitch.setAttribute('aria-pressed',String(collectionOnly));
 movieSelect.setAttribute('aria-label',hebrew||rock||bard||englishRock||pop||jazz||englishPop?'Исполнитель':films?'Фильм':'Мультфильм');
 movieSelect.hidden=!screenCategory;$('#filters').hidden=category!=='newyear';
 if(rock||bard||englishRock||pop||jazz||englishPop){
  movieSelect.replaceChildren();
  const placeholder=el('option','Выберите исполнителя');placeholder.value='';movieSelect.append(placeholder);
  for(const group of performerGroups()){const option=el('option',group.title);option.value=group.id;if(!isTranslatedGroup(group.id))option.dataset.original='true';movieSelect.append(option)}
  movieSelect.value=rockGroup;
 }else if(screenCategory){
  const previous=movieSelect.value;movieSelect.replaceChildren();
  const all=el('option',hebrew?'Все исполнители':films?'Все фильмы':'Все мультфильмы');all.value='';movieSelect.append(all);
  if(hebrew){const collectionOption=el('option','Сборник хитов');collectionOption.value='__collection';movieSelect.append(collectionOption)}
  for(const movie of [...new Set(base().map(s=>hebrew?s.artist:s.movie).filter(Boolean))].filter(name=>!hebrew||base().filter(s=>s.artist===name).length>5).sort((a,b)=>a.localeCompare(b,hebrew?'he':'ru'))){const option=el('option',movie);option.value=movie;option.dataset.original='true';movieSelect.append(option)}
  movieSelect.value=hebrew&&collectionOnly?'__collection':previous;
 }
 const headline=$('.hero h1'),intro=$('.hero-copy p:not(.eyebrow)'),eyebrow=$('.hero .eyebrow');
 if(cartoons){headline.textContent='Знакомые голоса.\nЛюбимые герои.';intro.textContent='От Бременских музыкантов до кота Леопольда.\nПесни, которые хочется петь всей компанией.';eyebrow.textContent='ПЕСНИ ИЗ СОВЕТСКИХ МУЛЬТФИЛЬМОВ';$('.hero-art .year').textContent='ПОЁМ С ЛЮБИМЫМИ ГЕРОЯМИ';}
 else if(films){headline.textContent='Любимое кино.\nЗнакомые песни.';intro.textContent='Романсы, комедии и песни с большого экрана.\nВыбирайте фильм — и пойте вместе.';eyebrow.textContent='ПЕСНИ ИЗ СОВЕТСКИХ ФИЛЬМОВ';$('.hero-art .year').textContent='ПОЁМ ЛЮБИМОЕ КИНО';}
 else if(hebrew){headline.textContent='Поём на иврите.\nВместе.';intro.textContent='Израильская классика и любимые хиты.\nВыберите песню или исполнителя.';eyebrow.textContent='שירים בעברית · ПЕСНИ НА ИВРИТЕ';$('.hero-art .year').textContent='שרים ביחד · ПОЁМ ВМЕСТЕ';}
 else if(rock){headline.textContent='Русский рок.\nСвои голоса.';intro.textContent='Сначала выберите исполнителя.\nУ каждой группы — свой раздел с песнями.';eyebrow.textContent=upperSubsections(performerGroups('rurock').length)+' · ВАШИ ИСПОЛНИТЕЛИ';$('.hero-art .year').textContent='ПОЁМ РУССКИЙ РОК';}
 else if(englishRock){headline.textContent='Rock classics.\nВаш выход!';intro.textContent='Выберите исполнителя и любимую песню.\nНазвания исполнителей и песен — на английском.';eyebrow.textContent=upperSubsections(performerGroups('enrock').length)+' · АНГЛОЯЗЫЧНЫЙ РОК';$('.hero-art .year').textContent='LET’S ROCK';}
 else if(pop){headline.textContent='Знакомые песни.\nТёплый вечер.';intro.textContent='Советская эстрада, любимые ВИА и песни для компании.\nВыберите исполнителя или откройте сборник.';eyebrow.textContent='РУССКАЯ ЭСТРАДА · '+upperSubsections(performerGroups('rupop').length);$('.hero-art .year').textContent='ПОЁМ ЛЮБИМОЕ';}
 else if(jazz){headline.textContent='Вечная классика.\nВаш голос.';intro.textContent='Джаз, свинг и любимые мелодии.\nВыберите исполнителя и песню для своего вечера.';eyebrow.textContent='ДЖАЗ И СВИНГ · '+upperSubsections(performerGroups('jazz').length);$('.hero-art .year').textContent='THE CLASSICS';}
 else if(englishPop){headline.textContent='Хиты на все времена.\nВаш выход!';intro.textContent='От диско до любимых поп-хитов.\nВыберите исполнителя — и пойте вместе.';eyebrow.textContent='АНГЛОЯЗЫЧНЫЙ ПОП · '+upperSubsections(performerGroups('enpop').length);$('.hero-art .year').textContent='LET’S SING';}
 else if(bard){headline.textContent='Песни под гитару.\nДля своих.';intro.textContent='Выберите барда или подборку у костра.\nУ каждого исполнителя — свой раздел.';eyebrow.textContent='АВТОРСКАЯ ПЕСНЯ · '+upperSubsections(performerGroups('bards').length);$('.hero-art .year').textContent='СОБИРАЕМСЯ У КОСТРА';}
 else if(category==='newyear'){headline.textContent='Новый год.\nВаш выход!';intro.textContent='Знакомые с детства мелодии и праздничные хиты.\nВыбирайте песню — остальное подхватят друзья.';eyebrow.textContent='ВЕЧЕР, КОТОРЫЙ ЗАПОМНИТСЯ';$('.hero-art .year').textContent='ПОЁМ ВМЕСТЕ';}
 else {headline.textContent='Ваша песня.\nВаш выход!';intro.textContent='Выбирайте знакомую мелодию\nи пойте вместе с друзьями.';eyebrow.textContent=categories.find(c=>c[0]===category)[2];$('.hero-art .year').textContent='ПОЁМ ВМЕСТЕ';}
 $('#search').placeholder=groupedCategory()&&!rockGroup?'Найти исполнителя или песню':hebrew?'Песня на иврите или исполнитель на иврите / русском':films?'Название песни, фильма или исполнитель':cartoons?'Песня, герой или мультфильм':'Название песни или исполнитель';
 const catTitle=categories.find(c=>c[0]===category)[2];
 const activeGroup=groupedCategory()&&rockGroup?performerGroups().find(g=>g.id===rockGroup):null;
 const titleParts=[];
 if(activeGroup)titleParts.push({text:activeGroup.title,translate:isTranslatedGroup(activeGroup.id)});
 else if(collectionOnly)titleParts.push({text:'Сборник хитов',translate:true});
 titleParts.push({text:catTitle,translate:true},{text:'Поём вместе',translate:true});
 setPageTitle(titleParts);
}
function persist(){try{localStorage.setItem('karaoke-favorites',JSON.stringify([...favorites]));localStorage.setItem('karaoke-queue',JSON.stringify(queue))}catch{toast('Браузер не разрешает сохранить очередь. Она останется до закрытия страницы.')}}
const norm=s=>s.normalize('NFKD').replace(/[\u0591-\u05c7\u200e\u200f]/g,'').toLocaleLowerCase('ru').replaceAll('ё','е');
function matchesQuery(s,query){return !query||norm(s.title+' '+s.artist+' '+(s.movie||'')+' '+(s.aliases||'')).includes(query)}
function base(){return SONGS.filter(s=>category==='favorites'?favorites.has(s.id):s.categories.includes(category))}
function nav(){
 const n=$('#categories');n.replaceChildren();
 for(const [id,icon,title] of categories){
  const count=id==='favorites'?favorites.size:SONGS.filter(s=>s.categories.includes(id)).length;
  const b=button('',()=>changeCategory(id),id===category?'selected':'');
  b.setAttribute('aria-pressed',String(id===category));
  b.append(el('span',icon,'nav-icon'),el('span',title),el('span',String(count),'nav-count'));
  n.append(b);
  if(id===category&&groupedCategory()){
   const sub=el('div',undefined,'rock-subnav');
   for(const group of performerGroups()){
    const child=button('',()=>chooseRock(group.id),rockGroup===group.id?'active':'');
    child.setAttribute('aria-pressed',String(rockGroup===group.id));
    child.append(groupTitleNode(group),el('span',' · '+rockCount(group.id)));
    sub.append(child);
   }
   n.append(sub);
  }
 }
}
function filters(){const n=$('#filters');n.replaceChildren();for(const k of ['Все','Новогодние','Детские и семейные','Зимние','Рождественские']){const b=button(k,()=>{kind=k;render()},kind===k?'active':'');b.setAttribute('aria-pressed',String(kind===k));n.append(b)}}
function buildSongSubtitle(s){
 const subtitle=el('p');
 if(!s.movie){
  subtitle.append(bdiOriginal(s.artist));
 }else{
  subtitle.append(el('span',s.screenType==='film'?'Фильм':'Мультфильм'),' ',bdiOriginal('«'+s.movie+'»'));
  if(!/^Песни из/i.test(s.artist))subtitle.append(' · ',bdiOriginal(s.artist));
 }
 subtitle.append(el('span',s.kind,'tag'));
 return subtitle;
}
function render(){
 nav();filters();updateCategoryView();
 const catTitle=categories.find(c=>c[0]===category)[2];
 const activeGroup=groupedCategory()&&rockGroup?performerGroups().find(g=>g.id===rockGroup):null;
 const heading=$('#section-title');
 if(activeGroup)heading.replaceChildren(groupTitleNode(activeGroup));
 else if(collectionOnly)heading.replaceChildren(el('span','Сборник хитов'),el('span',' · '),el('span',catTitle));
 else heading.replaceChildren(el('span',catTitle));
 const query=norm($('#search').value.trim());
 const sort=$('#sort').value==='artist'?'artist':'title';
 const locale=category==='hebrew'?'he':['enrock','jazz','enpop'].includes(category)?'en':'ru';
 const filteredBase=base().filter(s=>(!collectionOnly||collectionMember(s))&&(category!=='newyear'||kind==='Все'||s.kind===kind)&&matchesQuery(s,query)&&(!['cartoons','films','hebrew'].includes(category)||!movieSelect.value||movieSelect.value==='__collection'||(category==='hebrew'?s.artist:s.movie)===movieSelect.value));
 visible=(groupedCategory()&&!rockGroup?[]:filteredBase.filter(s=>!groupedCategory()||inPerformerGroup(s,rockGroup))).sort((a,b)=>a[sort].localeCompare(b[sort],locale));
 randomPool=groupedCategory()&&!rockGroup?filteredBase:visible;
 renderRockGrid(query);
 const scopeSongs=visible.length?visible:groupedCategory()&&rockGroup?SONGS.filter(s=>s.categories.includes(category)&&inPerformerGroup(s,rockGroup)):randomPool.length?randomPool:base();
 updateSourcesAndHint(scopeSongs);
 $('#result-count').textContent=groupedCategory()&&!rockGroup?lowerSubsections(rockGrid.childElementCount):'Караоке-записей: '+visible.length;
 $('#hero-count').textContent=categoryRecordsCount(base().length);
 $('#empty').hidden=visible.length>0||(groupedCategory()&&!rockGroup&&rockGrid.childElementCount>0);
 $('#random').disabled=!randomPool.length;
 const list=$('#song-list');list.replaceChildren();
 visible.forEach((s,i)=>{
  const row=el('article',undefined,'song');
  row.append(el('span',String(i+1).padStart(2,'0'),'song-number'));
  const info=el('div',undefined,'song-info');
  if(s.language==='he')info.classList.add('hebrew-song');
  const title=el('h3');title.append(bdiOriginal(s.title));info.append(title);
  info.append(buildSongSubtitle(s));
  const ytSong=isYoutubeSong(s);
  const actions=el('div',undefined,'actions');
  actions.append(link('▶ Петь ↗',s.url,'play'),link(ytSong?'Поиск ↗':'YouTube ↗',youtubeSearchUrl(s),'fallback-search','Поиск на YouTube: '+s.title),button(favorites.has(s.id)?'♥':'♡',()=>{favorites.has(s.id)?favorites.delete(s.id):favorites.add(s.id);persist();render()},'icon-button'+(favorites.has(s.id)?' faved':''),'Избранное: '+s.title),button('+',()=>{queue.push({id:s.id,singer:$('#singer').value.trim()});persist();renderQueue();toast('Песня добавлена в очередь')},'icon-button','Добавить в очередь: '+s.title));
  row.append(info,actions);list.append(row);
 });
 applyUiLanguage();
}
function renderQueue(){
 const list=$('#queue-list');list.replaceChildren();
 $('#queue-count').textContent=queue.length;
 const jumpCount=$('#queue-jump-count');if(jumpCount)jumpCount.textContent=queue.length;
 $('#queue-empty').hidden=!!queue.length;
 queue.forEach((q,i)=>{
  const s=songById.get(q.id);if(!s)return;
  const li=el('li');
  const queueTitle=el('strong');queueTitle.append(bdiOriginal(s.title));
  const queueArtist=el('small');
  if(q.singer)queueArtist.append(bdiOriginal(q.singer),' · ');
  queueArtist.append(bdiOriginal(s.artist));
  const queueActions=el('div',undefined,'queue-actions');
  queueActions.append(link('Петь ↗',s.url),link(isYoutubeSong(s)?'Поиск ↗':'YouTube ↗',youtubeSearchUrl(s),'queue-fallback','Поиск на YouTube: '+s.title),button('Убрать',()=>{queue.splice(i,1);persist();renderQueue()},'','Убрать из очереди: '+s.title));
  li.append(queueTitle,queueArtist,queueActions);list.append(li);
 });
 applyUiLanguage();
}
let toastTimer;function toast(text){$('#toast').textContent=uiText(text);$('#toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').hidden=true,2800)}
$('#ui-language').onchange=()=>{uiLanguage=$('#ui-language').value==='he'?'he':'ru';try{localStorage.setItem('karaoke-ui-language',uiLanguage)}catch{}render();renderQueue()};
$('#search').oninput=render;$('#sort').onchange=render;
$('#random').onclick=()=>{if(!randomPool.length)return;const s=randomPool[Math.floor(Math.random()*randomPool.length)];window.open(s.url,'_blank','noopener,noreferrer')};
if($('#queue-jump'))$('#queue-jump').onclick=()=>{const panel=$('#queue-panel');if(panel){panel.scrollIntoView({behavior:'smooth',block:'start'});panel.focus({preventScroll:true})}};
if($('#catalog-jump'))$('#catalog-jump').onclick=()=>{const cat=$('#catalog-section');if(cat)cat.scrollIntoView({behavior:'smooth',block:'start'})};
render();renderQueue();
