'use strict';
const $=s=>document.querySelector(s);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let tg;
function initTelegram(){try{const next=window.Telegram?.WebApp;if(!next||tg===next)return;tg=next;tg.ready();tg.expand();tg.setHeaderColor?.('#0b0f18');tg.setBackgroundColor?.('#0b0f18');tg.BackButton?.onClick(closeLightbox)}catch{}}
initTelegram();document.querySelector('#telegram-sdk')?.addEventListener('load',initTelegram);
function feedback(){try{tg?.HapticFeedback?.selectionChanged()}catch{}}
let chapter=0, frame=0, lastFocus=null;
const map=$('#map'),planetHost=$('#planets'),rail=$('#chapter-rail'),story=$('#story');
const mainImg=$('#memory-image'),mainVideo=$('#memory-video'),lightbox=$('#lightbox'),lightImg=$('#lightbox-image'),lightVideo=$('#lightbox-video');
const coords=[[18,62],[32,27],[50.5,52],[70.8,25],[85,65]];
const num=n=>String(n).padStart(2,'0');
const shortDate=m=>m.date.replace(' 2026','');
memories.forEach((m,i)=>{
  const planet=document.createElement('button');planet.className='planet';planet.type='button';planet.dataset.chapter=i;planet.style.left=coords[i][0]+'%';planet.style.top=coords[i][1]+'%';planet.style.setProperty('--planet',m.color);
  planet.setAttribute('aria-label',m.date+' — '+m.title);planet.setAttribute('aria-pressed','false');
  const img=new Image();img.src=m.planet;img.alt='';img.draggable=false;
  const label=document.createElement('span');label.className='planet-label';
  const date=document.createElement('span');date.textContent=shortDate(m);const n=document.createElement('small');n.textContent='ГЛАВА '+num(i+1);
  label.append(date,n);planet.append(img,label);planet.addEventListener('click',()=>selectChapter(i,true));planetHost.append(planet);
  const chip=document.createElement('button');chip.className='chapter-chip';chip.type='button';chip.dataset.chapter=i;chip.setAttribute('aria-pressed','false');
  const id=document.createElement('small');id.textContent=num(i+1);const text=document.createElement('span');text.textContent=shortDate(m);chip.append(id,text);chip.addEventListener('click',()=>selectChapter(i,true));rail.append(chip);
});
function pause(v){v.pause();v.removeAttribute('src');v.load()}
function formatTitle(m){return m.date+' · '+m.title}
function setMedia(image,video,item,alt){
  if(item.type==='video'){image.hidden=true;image.removeAttribute('src');video.hidden=false;video.poster=item.poster||'';video.src=item.src}
  else {pause(video);video.hidden=true;image.hidden=false;image.src=item.src;image.alt=alt}
}
function selectFrame(i,withFeedback=true){
  const m=memories[chapter];if(i<0||i>=m.media.length)return;
  frame=i;const item=m.media[i];
  const alt=formatTitle(m)+' — кадр '+(i+1);
  setMedia(mainImg,mainVideo,item,alt);
  $('#media-backdrop').style.backgroundImage='url("'+(item.poster||item.src)+'")';
  $('#media-count').textContent=num(i+1)+' / '+num(m.media.length);
  $('#prev-media').disabled=i===0;$('#next-media').disabled=i===m.media.length-1;
  $('#enlarge').setAttribute('aria-label',item.type==='video'?'Открыть видео на весь экран':'Открыть фотографию на весь экран');
  document.querySelectorAll('.thumb').forEach((el,k)=>el.setAttribute('aria-pressed',String(k===i)));
  if(lightbox.open)renderLightbox();
  if(withFeedback)feedback();
}
function renderThumbs(){
 const host=$('#thumbnails');host.replaceChildren();
 memories[chapter].media.forEach((item,i)=>{
  const button=document.createElement('button');button.type='button';button.className='thumb';button.setAttribute('aria-label',(item.type==='video'?'Видео ':'Кадр ')+(i+1));button.setAttribute('aria-pressed','false');
  const img=new Image();img.src=item.poster||item.src;img.alt='';img.loading='lazy';button.append(img);
  if(item.type==='video'){const icon=document.createElement('span');icon.className='thumb-video';icon.textContent='▶';button.append(icon)}
  button.addEventListener('click',()=>selectFrame(i));host.append(button);
 });
}
function selectChapter(i,fromMap=false){
 if(i<0||i>=memories.length)return;
 chapter=i;frame=0;const m=memories[i];document.documentElement.style.setProperty('--accent',m.color);
 document.querySelectorAll('[data-chapter]').forEach(e=>e.setAttribute('aria-pressed',String(Number(e.dataset.chapter)===i)));
 $('#chapter-count').textContent=num(i+1)+' — '+num(memories.length);
 $('#map-count').textContent=num(i+1)+' / '+num(memories.length);
 $('#route-lit').style.strokeDashoffset=String([100,75,50,25,0][i]);
 $('#chapter-date').textContent=m.date;$('#chapter-title').textContent=m.title;$('#chapter-text').textContent=m.text;
 $('#prev-chapter').disabled=i===0;$('#next-label').textContent=i===memories.length-1?'Вернуться к началу':'Следующая планета';
 $('#live').textContent=formatTitle(m);
 renderThumbs();selectFrame(0,false);
 if(fromMap){feedback();if(matchMedia('(max-width:740px)').matches)story.scrollIntoView({behavior:reduced.matches?'auto':'smooth',block:'start'});}
 if(!reduced.matches&&story.animate)story.animate([{opacity:.76,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0)'}],{duration:280,easing:'ease-out'});
}
$('#prev-media').addEventListener('click',()=>selectFrame(frame-1));
$('#next-media').addEventListener('click',()=>selectFrame(frame+1));
$('#prev-chapter').addEventListener('click',()=>{selectChapter(chapter-1);feedback()});
$('#next-chapter').addEventListener('click',()=>{selectChapter((chapter+1)%memories.length);feedback()});
$('.brand').addEventListener('click',e=>{e.preventDefault();selectChapter(0);window.scrollTo({top:0,behavior:reduced.matches?'auto':'smooth'})});
function renderLightbox(){
 const m=memories[chapter],item=m.media[frame];mainVideo.pause();
 setMedia(lightImg,lightVideo,item,formatTitle(m));
 $('#lightbox-meta').textContent=m.date+' · '+num(frame+1)+' / '+num(m.media.length);
 $('#lightbox-prev').disabled=frame===0;$('#lightbox-next').disabled=frame===m.media.length-1;
}
function closeLightbox(){if(lightbox.open)lightbox.close()}
$('#enlarge').addEventListener('click',()=>{lastFocus=document.activeElement;lightbox.showModal();document.body.style.overflow='hidden';renderLightbox();try{tg?.BackButton?.show()}catch{};$('#lightbox-close').focus()});
$('#lightbox-close').addEventListener('click',closeLightbox);
lightbox.addEventListener('close',()=>{pause(lightVideo);document.body.style.overflow='';try{tg?.BackButton?.hide()}catch{};lastFocus?.focus()});
lightbox.addEventListener('click',e=>{if(e.target===lightbox)closeLightbox()});
$('#lightbox-prev').addEventListener('click',()=>selectFrame(frame-1));
$('#lightbox-next').addEventListener('click',()=>selectFrame(frame+1));
document.addEventListener('keydown',e=>{if(e.target instanceof HTMLVideoElement||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
  if(lightbox.open||e.target.closest('.gallery')){e.preventDefault();selectFrame(frame+(e.key==='ArrowRight'?1:-1))}
  else if(e.target.closest('#planets,#chapter-rail')){e.preventDefault();const next=Math.max(0,Math.min(memories.length-1,chapter+(e.key==='ArrowRight'?1:-1)));selectChapter(next);e.target.parentElement.querySelector('[data-chapter="'+next+'"]')?.focus()}
 }
});
function addSwipe(el){let x=null,y=null;el.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'||e.target.closest('button,video'))return;x=e.clientX;y=e.clientY},{passive:true});el.addEventListener('pointerup',e=>{if(x===null)return;const dx=e.clientX-x,dy=e.clientY-y;x=null;y=null;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5)selectFrame(frame+(dx<0?1:-1))},{passive:true});el.addEventListener('pointercancel',()=>{x=null;y=null},{passive:true})}
addSwipe($('#media-stage'));addSwipe(lightbox);
const canvas=$('#stars'),ctx=canvas.getContext('2d');let seed=17;
const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
const stars=Array.from({length:210},()=>({x:rand(),y:rand(),r:rand()*.95+.25,a:.18+rand()*.64,s:rand()}));
function drawStars(){
 const rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);
 canvas.width=Math.round(rect.width*dpr);canvas.height=Math.round(rect.height*dpr);ctx.scale(dpr,dpr);
 for(const star of stars){
  const x=star.x*rect.width,y=star.y*rect.height;
  ctx.globalAlpha=star.a;ctx.fillStyle=star.s>.8?'#d4b992':'#bfc9dc';
  ctx.beginPath();ctx.arc(x,y,star.r,0,Math.PI*2);ctx.fill();
  if(star.r>1&&star.s>.9){ctx.globalAlpha=star.a*.4;ctx.fillRect(x-3,y-.3,6,.6);ctx.fillRect(x-.3,y-3,.6,6)}
 }ctx.globalAlpha=1;
}
new ResizeObserver(drawStars).observe(map);drawStars();
selectChapter(0);
