(()=>{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

/* nav + sticky bar */
const nav=$('#nav'),bar=$('#bar');
let ticking=false;
const onScroll=()=>{ticking=false;const y=scrollY;nav.classList.toggle('solid',y>24);bar.classList.toggle('show',y>innerHeight*.85&&!priceVisible&&!roomVisible)};
let priceVisible=false,roomVisible=false;
addEventListener('scroll',()=>{if(!ticking){ticking=true;requestAnimationFrame(onScroll)}},{passive:true});onScroll();

/* split caption words (signature pop) */
const splitEl=el=>{let i=0;const walk=n=>{[...n.childNodes].forEach(c=>{if(c.nodeType===3){const parts=c.textContent.match(/\S+\s*/g);if(!parts)return;const f=document.createDocumentFragment();parts.forEach(p=>{const s=document.createElement('span');s.className='w';s.setAttribute('aria-hidden','true');s.style.setProperty('--i',i++);s.textContent=p;f.appendChild(s)});c.replaceWith(f)}else if(c.nodeType===1&&c.tagName!=='BR')walk(c)})};walk(el)};
$$('.pop').forEach(splitEl);
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.25});
$$('.pop:not(#h1),.rv').forEach(e=>io.observe(e));
const start=()=>$('#h1').classList.add('in');
(document.fonts&&document.fonts.ready?document.fonts.ready:Promise.resolve()).then(()=>setTimeout(start,60));

/* hero background loop */
const bgv=$('#bgvid');const mob=matchMedia('(max-aspect-ratio: 4/5)').matches,bgk=mob?'bg-mobile':'bg-desktop';$('#bgsrc').src='media/'+bgk+'.mp4';bgv.poster='media/'+bgk+'.jpg';$('#bgimg').src='media/'+bgk+'.jpg';bgv.load();
if(!reduce){bgv.play().then(()=>{$('#bgimg').style.display='none'}).catch(()=>{})}
else{bgv.style.display='none'}
new IntersectionObserver(es=>es.forEach(e=>{if(reduce)return;e.isIntersecting?bgv.play().catch(()=>{}):bgv.pause()})).observe($('#hero'));

/* hero demo: typing idea + step tabs */
const ideas=['In this town every kid gets a creature at twelve...','The Old King...','The Accidental Captain...'];
const out=$('#idea-out'),scrTxt=$('#idea-scr');
let ideaN=0,typeT=null;
const typeIdea=()=>{const s=ideas[ideaN%ideas.length];ideaN++;clearInterval(typeT);if(reduce){out.textContent=scrTxt.textContent=s;return}
  let k=0;out.textContent=scrTxt.textContent='';typeT=setInterval(()=>{k++;out.textContent=scrTxt.textContent=s.slice(0,k);if(k>=s.length)clearInterval(typeT)},s.length>30?50:85)};
const tabs=$$('.tab'),layers=$$('.layer'),segs=$$('#segs i'),chip=$('#chip'),hero=$('#hero'),reel=$('#reelvid');
const chips=[['01 IDEA','One sentence is enough to start.'],['02 SHOT PLAN','Claude drafts every shot. You approve each panel before anything is built.'],['03 VOICE','Your ElevenLabs voice, timed to the shots.'],['04 FILM','Captured, composed and exported. Vertical, ready to post.']];
const durs=[4600,4200,3600,7200];
let cur=-1,mode=reduce?'manual':'loop',timer=null,heroVisible=true;
const setTab=(i)=>{
  cur=i;
  tabs.forEach((t,k)=>t.setAttribute('aria-selected',k===i));
  layers.forEach((l,k)=>l.classList.toggle('on',k===i));
  hero.style.setProperty('--dur',durs[i]+'ms');
  segs.forEach((s,k)=>{s.className=k<i?'done':'';});
  void hero.offsetWidth;
  segs[i].className='cur';
  chip.innerHTML='<b>'+chips[i][0]+'</b><span>'+chips[i][1]+'</span>';
  if(i===0)typeIdea();
  if(i===3){reel.currentTime=0;reel.play().catch(()=>{})}else reel.pause();
  clearTimeout(timer);
  if(mode==='manual'){hero.classList.add('paused');return}
  hero.classList.remove('paused');
  timer=setTimeout(()=>{if(!heroVisible){setTab(cur);return}
    if(mode==='once'&&i===3){mode='loop';setTab(0);return}
    setTab((i+1)%4)},durs[i]);
};
tabs.forEach(t=>t.addEventListener('click',()=>{mode='manual';setTab(+t.dataset.i)}));
$('#make').addEventListener('click',()=>{mode=reduce?'manual':'once';if(reduce){setTab(3);return}setTab(0)});
new IntersectionObserver(es=>es.forEach(e=>{heroVisible=e.isIntersecting;if(!heroVisible)reel.pause();else if(cur===3)reel.play().catch(()=>{})})).observe($('#phone'));
setTab(0);

/* film gallery: lazy load, play in view, lightbox with sound */
const films=[
['oldking1','The Old King','Part 1'],['oldking2','The Old King','Part 2'],['oldking3','The Old King','Part 3'],['oldking4','The Old King','Part 4'],['oldking5','The Old King','Part 5'],
['captain1','The Accidental Captain','Part 1'],['captain2','The Accidental Captain','Part 2'],['captain3','The Accidental Captain','Part 3'],['captain4','The Accidental Captain','Part 4'],['captain5','The Accidental Captain','Part 5'],
['tomato','Tomato','Stadium film'],['hero','Hero intro','Six elements']];
const gal=$('#gallery');
gal.innerHTML=films.map(([k,a,b])=>{const pre=k==='hero'?'media/':'media/g_';return '<figure class="gc"><button type="button" data-k="'+k+'" aria-label="Watch '+a+' '+b+' with sound"><div class="box"><video muted loop playsinline preload="none" poster="'+pre+k+'.jpg" data-src="'+pre+k+'.mp4"></video></div><span class="gt"><small>'+a+'</small>'+b+'</span></button></figure>'}).join('');
const vio=new IntersectionObserver(es=>es.forEach(e=>{const v=e.target;if(e.isIntersecting){if(v.dataset.src&&!v.getAttribute('src'))v.src=v.dataset.src;if(!reduce)v.play().catch(()=>{})}else v.pause()}),{rootMargin:'250px',threshold:.2});
$$('.gc video').forEach(v=>vio.observe(v));
const lb=$('#lb'),lbv=$('#lbv');
gal.addEventListener('click',e=>{const b=e.target.closest('button[data-k]');if(!b)return;const v=$('video',b);lbv.src=v.dataset.src;lbv.poster=v.poster;lbv.muted=false;lbv.volume=1;$('#lbt').textContent=b.getAttribute('aria-label').replace(/^Watch | with sound$/g,'');if(lb.showModal)lb.showModal();else lb.setAttribute('open','');lbv.currentTime=0;lbv.play().catch(()=>{lbv.muted=true;lbv.play().catch(()=>{})});$$('.gc video').forEach(x=>x.pause())});
const closeLb=()=>{lbv.pause();lbv.removeAttribute('src');lbv.load();if(lb.close)lb.close()};
$('#lbx').addEventListener('click',closeLb);lb.addEventListener('click',e=>{if(e.target===lb||e.target.classList.contains('lb-in'))closeLb()});lb.addEventListener('close',()=>{lbv.pause()});
const cmp=$('#cmp');$$('video',cmp).forEach(v=>vio.observe(v));

/* before / after slider */
let pos=50;
const setPos=p=>{pos=Math.max(0,Math.min(100,p));cmp.style.setProperty('--x',pos+'%');cmp.setAttribute('aria-valuenow',Math.round(pos))};
const fromEvent=e=>{const r=cmp.getBoundingClientRect();setPos((e.clientX-r.left)/r.width*100)};
let drag=false,touched=false;
cmp.addEventListener('pointerdown',e=>{drag=true;touched=true;cmp.setPointerCapture(e.pointerId);fromEvent(e)});
cmp.addEventListener('pointermove',e=>{if(drag)fromEvent(e)});
['pointerup','pointercancel'].forEach(n=>cmp.addEventListener(n,()=>drag=false));
cmp.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'){setPos(pos-5);e.preventDefault()}if(e.key==='ArrowRight'){setPos(pos+5);e.preventDefault()}});
setPos(50);
if(!reduce){const sw=new IntersectionObserver(es=>{if(es[0].isIntersecting){sw.disconnect();const t0=performance.now();const f=t=>{if(touched)return;const k=(t-t0)/2400;if(k>=1){setPos(50);return}setPos(50+Math.sin(k*Math.PI*2)*28*(1-k*.4));requestAnimationFrame(f)};requestAnimationFrame(f)}},{threshold:.6});sw.observe(cmp)}

/* count up */
$$('[data-count]').forEach(el=>{const to=+el.dataset.count,dec=+(el.dataset.dec||0),suf=el.dataset.suf||'';
  const fmt=v=>(dec?v.toFixed(dec):Math.round(v).toLocaleString('en-US'))+suf;
  if(reduce){el.textContent=fmt(to);return}
  el.textContent=fmt(0);
  const o=new IntersectionObserver(es=>{if(es[0].isIntersecting){o.disconnect();const t0=performance.now();const f=t=>{const k=Math.min(1,(t-t0)/1500),e=1-Math.pow(1-k,3);el.textContent=fmt(to*e);if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)}},{threshold:.4});o.observe(el)});

/* hide sticky bar while price card is on screen */
new IntersectionObserver(es=>{priceVisible=es[0].isIntersecting;onScroll()}).observe($('#price'));
new IntersectionObserver(es=>{roomVisible=es[0].isIntersecting;onScroll()},{threshold:.05}).observe($('#room'));
})();
