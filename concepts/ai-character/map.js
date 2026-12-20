const $=x=>document.getElementById(x),vp=$('viewport'),world=$('world'),side=$('side'),list=$('list'),scene=$('scene'),filter=$('filter'),modal=$('modal'),reader=$('reader'),mobile=()=>innerWidth<=850;
let idx=0,z=1,x=0,y=0,target='',active=-1,notice,touches=new Map(),moved=false,down;
const dx=474,dy=390,w=346,h=311,gw=dx*2+w,origin=i=>[(i%4)*1640,Math.floor(i/4)*2650],gh=i=>Math.max(...Object.values(flows[i].nodes).map(n=>n.y))*dy+h;
const stepNames=['','MVP','Окремо','Пізніше'];
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'),loc=r=>[Number(r.slice(0,-1)),r.slice(-1)],node=r=>{let [i,k]=loc(r);return flows[i]?.nodes[k]},block=r=>$('block'+r),qURL=(i,r=questions[i].refs[0])=>'#q'+(i+1)+'-'+r;
function edge(i,a,b,label){
 let A=flows[i].nodes[a],B=flows[i].nodes[b],X=A.x*dx+w/2,Y=A.y*dy+h/2,U=B.x*dx+w/2,V=B.y*dy+h/2,sg=Math.sign(U-X),tx=(X+U)/2,ty=(Y+V)/2,path;
 if(X===U)path='M'+X+' '+(Y+h/2)+'V'+(V-h/2-3);
 else if(Y===V)path='M'+(X+sg*w/2)+' '+Y+'H'+(U-sg*(w/2+3));
 else path='M'+(X+sg*105)+' '+(Y+h/2)+'V'+ty+'H'+(U-sg*105)+'V'+(V-h/2-3);
 if(i===9&&a==='g'&&b==='o'){
  tx=gw+64;ty=Y+dy;path='M'+(X+w/2)+' '+Y+'H'+tx+'V'+(V-dy/2)+'H'+U+'V'+(V-h/2-3)
 }
 let width=label.length*7.6+13;
 return '<g data-ends="'+a+b+'"><path d="'+path+'" stroke="#73839b" stroke-width="1.8" fill="none" marker-end="url(#arr'+i+')"/><rect fill="#f4f6fa" x="'+(tx-width/2)+'" y="'+(ty-12)+'" width="'+width+'" height="24" rx="6"/><text x="'+tx+'" y="'+(ty+5)+'" font-weight="600" fill="#415572" text-anchor="middle" font-size="14">'+esc(label)+'</text></g>'
}
flows.forEach((f,i)=>{
 scene.add(new Option(f.title,i));let el=document.createElement('section'),[u,v]=origin(i);el.className='plane';el.style.left=u+'px';el.style.top=v+'px';el.id='plane'+i;
 el.innerHTML='<h2>'+f.title+'</h2><p>'+esc(f.desc)+'</p><svg class="edges" width="'+(gw+(i===9?138:0))+'" height="'+gh(i)+'"><defs><marker id="arr'+i+'" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#73839b"/></marker></defs>'+f.links.map(l=>edge(i,...l)).join('')+'</svg>';
 for(let [k,n] of Object.entries(f.nodes)){
  let r=i+k,card=document.createElement('button');card.id='block'+r;card.className='block c'+(n.risk?4:n.step)+(n.alt?' long':'');card.style.left=n.x*dx+'px';card.style.top=n.y*dy+'px';card.dataset.ref=r;
  card.innerHTML='<div class="meta"><span>'+stepNames[n.step]+(n.risk?'　·　Складно':'')+(n.ask?'　·　Умова':'')+'</span><span>'+n.ids.map(v=>'S'+String(v).padStart(2,'0')).join(' ')+'</span></div><div class="body"><div class="copy"><b>'+esc(n.name)+'</b><span>'+esc(n.info)+'</span></div>'+(n.ids.length?'<img draggable="false" alt="Макет S'+n.ids[0]+'" src="./'+n.ids[0]+'.jpg">':'')+'</div>'+(n.alt?'<div class="alt">Рішення · '+esc(n.alt)+'</div>':'');
  card.onclick=e=>{if(!e.detail)inspect(r)};card.onfocus=()=>{if(card.matches(':focus-visible')){focusRef(r);vp.scrollLeft=vp.scrollTop=0}};el.append(card)
 }
 world.append(el)
});
function adjustCards(){
 for(let b of world.querySelectorAll('.block')){
  let c=b.querySelector('.copy span'),t=b.querySelector('.copy b'),a=b.querySelector('.alt');
  if(b.scrollHeight>b.clientHeight-5){c.style.fontSize='14px';t.style.fontSize='17px';if(a)a.style.fontSize='13px';b.style.gap='6px'}
  if(b.scrollHeight>b.clientHeight-5){b.style.padding='11px';c.style.lineHeight='1.2';if(a)a.style.paddingTop='4px'}
  if(b.scrollHeight>b.clientHeight){c.style.fontSize='13px';if(a)a.style.fontSize='12px'}
 }
}
adjustCards();document.fonts.ready.then(adjustCards);
function transform(){world.style.transform='translate('+x+'px,'+y+'px) scale('+z+')';$('percent').textContent=Math.round(z*100)+'%'}
function zoomTo(n,cx=vp.clientWidth/2,cy=vp.clientHeight/2){let nz=Math.min(2.7,Math.max(.075,n));x=cx-(cx-x)*nz/z;y=cy-(cy-y)*nz/z;z=nz;transform()}
function scaleBy(k){zoomTo(z*k)}
function highlight(){
 let f=+filter.value;
 flows.forEach((a,i)=>{
 let match=k=>!f||(f===4?a.nodes[k].risk:a.nodes[k].step===f);
 for(let k of Object.keys(a.nodes))block(i+k).classList.toggle('dim',!match(k));
 $('plane'+i).querySelectorAll('[data-ends]').forEach(g=>g.classList.toggle('dim',![...g.dataset.ends].every(match)))
 })
}
function resetFocus(){if(target)block(target)?.classList.remove('chosen');target='';active=-1;$('focusNote').hidden=true;list.querySelectorAll('.active').forEach(el=>el.classList.remove('active'))}
function arrange(i,fitAll=false){
 idx=i;scene.value=idx;let W=vp.clientWidth,H=vp.clientHeight,[u,v]=origin(i);
 z=fitAll?Math.min((W-30)/(gw+(i===9?138:0)),(H-88)/(gh(i)+98),1.2):W<740?Math.min(1,(W-24)/w):Math.min(1.15,(W-32)/gw);
 x=(W-(gw+(fitAll&&i===9?138:0))*z)/2-u*z;y= -v*z+(W<740&&!fitAll?16:18+z*100);transform()
}
function fit(){arrange(idx,true)}
function home(){filter.value=0;highlight();navigate('#flow0')}
function focusRef(r){
 if(!node(r))return;let [i,k]=loc(r),n=node(r),[u,v]=origin(i);idx=i;scene.value=i;if(target)block(target).classList.remove('chosen');
 target=r;block(r).classList.add('chosen');
 z=Math.min(1.17,(vp.clientWidth-46)/w,(vp.clientHeight-(mobile()?185:104))/h);x=vp.clientWidth/2-(u+n.x*dx+w/2)*z;y=(vp.clientHeight-(mobile()?132:60))/2-(v+n.y*dy+h/2)*z;transform()
}
function togglePanel(show=side.hidden,adjust=true){side.hidden=!show;$('toggle').setAttribute('aria-expanded',String(show));if(adjust&&!mobile()){if(target)focusRef(target);else arrange(idx)}}
let mode=0,restoreAt=0;
const sets=[decisions,questions,costs],prefix=['d','q','h'],groups=[
 ['Підписка та платежі','Каталог і «Моменти»','Стосунки та пам’ять','Медіа й формати чату','Безпека й керування'],
 ['Персонажі та контент','Емоції й стосунки','Аватар · на майбутнє','Відповідальність і приймання','Цінність підписки та платежі'],
 ['Бекенд MVP','Окремі роботи','Відкладені модулі']
];
const deep=(m,j,r)=>'#'+prefix[m]+(j+1)+'-'+r, ns=(m,j,r,caption,cl='ref')=>'<a class="'+cl+'" data-r="'+r+'" href="'+deep(m,j,r)+'">'+esc(caption)+'</a>';
const intros=['У кожному рішенні наведено початковий задум, межі першого релізу й причини. Натисніть назву або посилання під пунктом, щоб побачити блок на карті.','Відкрийте питання або оберіть конкретний блок під ним. Питання про відкладені функції знадобляться під час їх окремого планування.','<b>'+total+' год · бекенд MVP</b>Попередня оцінка для однієї мови й ринку за готових сценаріїв, механік і матеріалів. Без мобільного застосунку, дизайну, авторської роботи, вартості сервісів та публікації. Окремі роботи не входять у суму. Залежні розширення не слід механічно додавати.'];
function reasons(d){return '<div class="reason"><strong>Чому так</strong><ul>'+d.why.map(w=>'<li>'+esc(w)+'</li>').join('')+'</ul><p>'+esc(d.next)+'</p></div>'}
function row(item,i){
 let r=item.refs[0],head=mode===0?'<small class="status s'+node(r).step+'">'+esc(item.status)+'</small>':mode===2?'<small class="status s'+node(r).step+'">'+item.lo+'–'+item.hi+' год</small>':'';
 return '<article class="question" id="qrow'+i+'">'+head+ns(mode,i,r,item.title,'entryname')+(mode===0?'<p class="orig"><strong>Задум</strong> '+esc(item.original)+'</p>':'')+'<p>'+(mode===0?'<strong>Пропозиція</strong> ':'')+(mode===1?ns(mode,i,r,item.body,'qtext'):esc(item.body))+'</p>'+(mode===0?reasons(item):'')+'<div class="refs">'+item.refs.map((r,k)=>ns(mode,i,r,(k?'':'На карті · ')+node(r).name)).join('')+'</div></article>'
}
function renderQ(){
 const str=$('find').value.toLowerCase().trim();
 list.innerHTML=str?'':'<div class="intro">'+intros[mode]+'</div>';
 Array.from($('tabs').children).forEach((b,i)=>b.setAttribute('aria-pressed',i===mode));
 (mode===1?[4,0,1,3,2]:groups[mode].map((g,k)=>k)).forEach((k,p)=>{
 let g=groups[mode][k],items=sets[mode].map((q,i)=>[q,i]).filter(([q,i])=>q.group===k&&[g,q.title,q.body,q.original,q.next,q.status,...(q.why||[]),...q.refs.map(r=>node(r).name)].join(' ').toLowerCase().includes(str));
 if(!items.length)return;
 let sect=document.createElement('details');sect.open=!!str||(active<0?p===0:sets[mode][active].group===k);
 sect.innerHTML='<summary>'+g+'<small>'+items.length+'</small></summary>'+items.map(([q,i])=>row(q,i)).join('');list.append(sect)
 });if(!list.children.length)list.innerHTML='<p style="padding:0 20px">Збігів немає. Спробуйте інше слово.</p>';markQ(false)
}
function markQ(scroll){
 list.querySelectorAll('.question').forEach(el=>{let yes=el.id==='qrow'+active;el.classList.toggle('active',yes);el.querySelectorAll('[data-r]').forEach(b=>b.classList.toggle('active',b.dataset.r===target))});
 let el=$('qrow'+active);if(el&&scroll){el.closest('details').open=true;list.scrollTop+=el.getBoundingClientRect().top-list.getBoundingClientRect().top-48}
}
function showTab(m){if(modal.open)modal.close();togglePanel(true);if(mode!==m){mode=m;active=-1;$('find').value='';renderQ();list.scrollTop=0;$('focusNote').hidden=true}}
function returnPanel(){togglePanel(true,false);list.scrollTop=restoreAt}
function navigate(hash){if(location.hash!==hash)history.pushState(null,'',hash);route()}
function route(){
 let fromSide=!side.hidden&&!modal.open,old=list.scrollTop;
 if(modal.open)modal.close();resetFocus();let hash=location.hash;let q=hash.match(/^#([dqh])(\d+)-(\d+[a-z])$/),b=hash.match(/^#block(\d+[a-z])$/),f=hash.match(/^#flow(\d+)$/);
 let m=q?prefix.indexOf(q[1]):-1;
 if(q&&sets[m][q[2]-1]?.refs.includes(q[3])){
 active=q[2]-1;filter.value=0;highlight();let reuse=mode===m&&$('qrow'+active)?.closest('details').open&&fromSide;mode=m;
 if(!reuse){$('find').value='';renderQ()}togglePanel(true,false);
 let rowel=$('qrow'+active),rect=rowel.getBoundingClientRect(),box=list.getBoundingClientRect();
 let keep=reuse&&rect.bottom>box.top&&rect.top<box.bottom;
 if(!keep)markQ(true);restoreAt=keep?old:list.scrollTop;
 togglePanel(!mobile(),false);focusRef(q[3]);markQ(false);if(!mobile())list.scrollTop=restoreAt;
 let note=$('focusNote');note.hidden=!mobile();note.innerHTML='<button onclick="returnPanel()">До тексту</button><strong>'+esc(sets[mode][active].title)+'</strong>';
 }else if(b&&node(b[1])){filter.value=0;highlight();if(mobile())togglePanel(false,false);focusRef(b[1]);markQ(false)}
 else{arrange(f&&flows[+f[1]]?+f[1]:0);markQ(false)}
}
function showModal(title,html,small=false){$('modtitle').textContent=title;modal.classList.toggle('small',small);reader.innerHTML=html;reader.querySelectorAll('table').forEach(t=>{let scroll=document.createElement('div');scroll.className='scroll';t.before(scroll);scroll.append(t)});modal.showModal();modal.scrollTop=0}
function documentView(){
 showModal('Технічний аудит',$('audit').innerHTML);
 let toc=document.createElement('div');reader.querySelectorAll('h2').forEach((h,i)=>{let b=document.createElement('button');b.className='tag';b.textContent=h.textContent;b.onclick=()=>h.scrollIntoView({block:'start'});toc.append(b);
 let r=['0b','8d','4g','7d','10e','4a','10j','10b','12m','9h'][i];if(r)h.insertAdjacentHTML('afterend','<a class="tag" href="#block'+r+'">На карті · '+esc(node(r).name)+'</a>'+(i===7?'<button class="tag" onclick="showTab(2)">Розрахунок за функціями</button>':''))});reader.querySelector('h1').after(toc)
}
function inspect(r){
 let [i,k]=loc(r),n=node(r);focusRef(r);if(active<0||!sets[mode][active].refs.includes(r)){active=-1;markQ(false);$('focusNote').hidden=true;history.replaceState(null,'','#block'+r)}
 let qs=questions.map((q,m)=>q.refs.includes(r)?ns(1,m,r,q.body,'file'):'').join(''),links=flows[i].links.filter(l=>l[0]===k).map(l=>'<a class="tag" href="#block'+i+l[1]+'">'+esc(l[2])+' · '+esc(flows[i].nodes[l[1]].name)+'</a>').join('');
 let ds=decisions.map((d,j)=>[d,j]).filter(([d])=>d.refs.includes(r)).sort((a,b)=>a[0].refs.indexOf(r)-b[0].refs.indexOf(r));
 if(!ds.length&&n.related!==undefined)ds=[[decisions[n.related],n.related]];
 let detail=ds.map(([d,j],ii)=>'<details class="detail" '+(!ii?'open':'')+'><summary>'+esc(d.title)+'</summary><div><p><b>Задум</b> '+esc(d.original)+'</p><p><b>Пропозиція</b> '+esc(d.body)+'</p>'+reasons(d)+ns(0,j,d.refs.includes(r)?r:d.refs[0],'До рішення на панелі','tag')+'</div></details>').join('');
 let est=costs.map((c,j)=>c.refs.includes(r)?ns(2,j,r,c.title+' · '+c.lo+'–'+c.hi+' год','tag'):'').join('');
 showModal(flows[i].title,'<small class="status s'+n.step+'">'+stepNames[n.step]+'</small><h1>'+esc(n.name)+'</h1><p>'+esc(n.info)+'</p>'+(n.alt?'<p><b>Рішення</b> '+esc(n.alt)+'</p>':'')+(n.jump?'<a class="tag" href="#flow'+n.jump+'">'+flows[+n.jump].title+'</a>':'')+links+detail+est+(qs?'<h3>Пов’язані питання</h3>'+qs:'')+(n.ids.length?'<div class="examples">'+n.ids.map(id=>'<img src="./'+id+'.jpg" alt="S'+id+'">').join('')+'</div>':''),true)
}

document.addEventListener('click',e=>{let a=e.target.closest('a[href^="#"]');if(a&&/^#([dqh]|block|flow)/.test(a.hash)&&!e.ctrlKey&&!e.metaKey){e.preventDefault();navigate(a.hash)}});
$('find').oninput=renderQ;scene.onchange=()=>navigate('#flow'+scene.value);filter.onchange=highlight;window.onpopstate=route;
async function copyLink(){
 let link=location.href;
 try{await navigator.clipboard.writeText(link);let note=$('toast');note.textContent='Посилання скопійовано';note.hidden=false;clearTimeout(notice);notice=setTimeout(()=>note.hidden=true,2200)}catch{showModal('Посилання','<input style="width:100%;padding:10px" readonly>',true);let a=reader.querySelector('input');a.value=link;a.select()}
}
function pos(){let a=[...touches.values()],b=a[1]||a[0],r=vp.getBoundingClientRect();return [(a[0][0]+b[0])/2-r.left,(a[0][1]+b[1])/2-r.top,Math.hypot(a[0][0]-b[0],a[0][1]-b[1])]}
vp.onpointerdown=e=>{if(e.button!==0)return;if(!touches.size){moved=false;down=[e.clientX,e.clientY,e.target.closest('.block')?.dataset.ref]}else moved=true;touches.set(e.pointerId,[e.clientX,e.clientY]);vp.setPointerCapture(e.pointerId);vp.classList.add('drag')};
vp.onpointermove=e=>{if(!touches.has(e.pointerId))return;let a=pos();touches.set(e.pointerId,[e.clientX,e.clientY]);let b=pos();if(Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)moved=true;if(moved){x+=b[0]-a[0];y+=b[1]-a[1];if(a[2]&&b[2])zoomTo(z*b[2]/a[2],b[0],b[1]);else transform()}};
vp.onpointerup=e=>{if(!touches.delete(e.pointerId))return;if(!touches.size){vp.classList.remove('drag');if(!moved&&down[2])inspect(down[2])}};vp.onpointercancel=e=>{touches.delete(e.pointerId);moved=true;vp.classList.remove('drag')};
vp.onwheel=e=>{e.preventDefault();if(e.ctrlKey||e.metaKey){let r=vp.getBoundingClientRect();zoomTo(z*Math.exp(-e.deltaY/320),e.clientX-r.left,e.clientY-r.top)}else{x-=e.deltaX;y-=e.deltaY;transform()}};
vp.onkeydown=e=>{if(e.key==='+')scaleBy(1.2);else if(e.key==='-')scaleBy(.8);else if(e.key.startsWith('Arrow')){e.preventDefault();x+=(e.key==='ArrowLeft'?90:e.key==='ArrowRight'?-90:0);y+=(e.key==='ArrowUp'?90:e.key==='ArrowDown'?-90:0);transform()}};
window.onresize=()=>{if(target)focusRef(target);else arrange(idx)};
togglePanel(!mobile(),false);renderQ();route()
