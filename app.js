const API='https://pokeapi.co/api/v2';
const MODEL_API='https://pokemon-3d-api.onrender.com/v1/pokemon';
const $=id=>document.getElementById(id);
const state={dex:[],models:new Map(),types:new Map(),team:[],active:0,foe:null,bp:0,streak:0,best:0,wins:0,floor:1,busy:false,filter:'all',loaded:false,allyModelId:0,foeModelId:0};
const typeKR={normal:'노말',fire:'불꽃',water:'물',electric:'전기',grass:'풀',ice:'얼음',fighting:'격투',poison:'독',ground:'땅',flying:'비행',psychic:'에스퍼',bug:'벌레',rock:'바위',ghost:'고스트',dragon:'드래곤',dark:'악',steel:'강철',fairy:'페어리'};
const typeColor={normal:'#a8a69a',fire:'#fa805d',water:'#63b8ed',electric:'#f2c94c',grass:'#70c88a',ice:'#80d8e8',fighting:'#db806c',poison:'#b58bd4',ground:'#c9a66b',flying:'#a9b8e8',psychic:'#e88cb4',bug:'#a8bd65',rock:'#b8a47a',ghost:'#927fbd',dragon:'#8b8ce0',dark:'#8a8292',steel:'#9caebe',fairy:'#e8a8d0'};
const genRanges={1:[1,151],2:[152,251],3:[252,386],4:[387,493],5:[494,649],6:[650,721],7:[722,809],8:[810,905],9:[906,1025]};
const starterIds=[3,6,9];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function toast(message){const el=$('toast');el.textContent=message;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),2100)}
function log(message){$('battleLog').textContent=message}
function save(){localStorage.setItem('tower-arena-save',JSON.stringify({team:state.team.map(p=>({id:p.id,level:p.level,hp:p.hp,moves:p.moves.map(m=>m.key),nature:p.nature,ivs:p.ivs,evs:p.evs,ability:p.ability,item:p.item})),active:state.active,bp:state.bp,streak:state.streak,best:state.best,wins:state.wins,floor:state.floor}))}
function calcHP(base,level,iv=31,ev=0){return Math.floor(((2*base+iv+Math.floor(ev/4))*level)/100)+level+10}
function calcStat(base,level,iv=31,ev=0){return Math.floor((Math.floor(((2*base+iv+Math.floor(ev/4))*level)/100)+5))}
function modelFor(id){return state.models.get(id)||''}
function getModelElement(side){return $(side==='ally'?'allyModel':'foeModel')}
function getFallback(side){return $(side==='ally'?'allyFallback':'foeFallback')}
function mountModel(side,p){
 const el=getModelElement(side),fallback=getFallback(side),url=p?modelFor(p.id):'';
 const old=side==='ally'?state.allyModelId:state.foeModelId;
 if(side==='ally')state.allyModelId=p?.id||0;else state.foeModelId=p?.id||0;
 if(!p||old!==p.id){const wrap=document.querySelector('.'+side+'-wrap');wrap?.classList.remove('attacking','hit','entering','fainting','celebrating')}
 fallback.src=p?.art||'';fallback.alt=p?.name||'';
 if(!p){el.removeAttribute('src');el.style.display='none';fallback.style.display='none';return}
 if(url){
  fallback.style.display='none';el.style.display='block';
  if(el.getAttribute('src')!==url){
   el.removeAttribute('src');
   el.addEventListener('error',()=>{if((side==='ally'?state.allyModelId:state.foeModelId)===p.id){el.style.display='none';fallback.style.display='block';}}, {once:true});
   el.addEventListener('load',()=>{if((side==='ally'?state.allyModelId:state.foeModelId)!==p.id)return;fallback.style.display='none';const clips=el.availableAnimations||[];const idle=clips.find(n=>/idle|wait|stand|breath/i.test(n))||clips[0];if(idle){el.animationName=idle;el.autoplay=true}}, {once:true});
   el.setAttribute('src',url);
  }else if(old!==p.id){const clips=el.availableAnimations||[];const idle=clips.find(n=>/idle|wait|stand|breath/i.test(n))||clips[0];if(idle){el.animationName=idle;el.autoplay=true}}
 }else{el.style.display='none';fallback.style.display='block'}
}
function findClip(clips,patterns){for(const pattern of patterns){const found=clips.find(n=>pattern.test(n));if(found)return found}return null}
async function playMotion(side,kind,move=null){
 const p=side==='ally'?state.team[state.active]:state.foe;if(!p)return;
 const el=getModelElement(side),wrap=document.querySelector('.'+side+'-wrap'),clips=el.availableAnimations||[];
 const choices={
  idle:[/^battle idle$/i,/^idle$/i,/idle variation/i,/idle|wait|stand|breath/i],
  entry:[/jump up/i,/appeal/i,/battle idle/i,/idle/i],
  attack:move?.damageClass==='physical'?[/^attack 1$/i,/^attack 2$/i,/attack/i,/ranged attack/i]:[/^ranged attack 1$/i,/^ranged attack 2$/i,/attack/i],
  hit:[/^damage 1$/i,/^damage 2$/i,/^damage 3$/i,/damage|hurt|flinch/i],
  faint:[/^down$/i,/damage 3/i,/damage/i],
  victory:[/^happy$/i,/appeal/i,/roar/i,/idle/i]
 };
 const clip=findClip(clips,choices[kind]||choices.idle);
 if(clip){el.pause?.();el.animationName=clip;el.currentTime=0;el.autoplay=true;el.play?.()}
 if(wrap){wrap.classList.remove('attacking','hit','entering','fainting','celebrating');void wrap.offsetWidth;const cls={attack:'attacking',hit:'hit',entry:'entering',faint:'fainting',victory:'celebrating'}[kind];if(cls)wrap.classList.add(cls)}
 const duration={attack:move?.damageClass==='physical'?720:820,hit:440,entry:900,faint:900,victory:1100,idle:250}[kind]||500;
 await sleep(duration);
 if(kind!=='idle'&&kind!=='faint'){
  const idle=findClip(clips,choices.idle);
  if(idle){el.pause?.();el.animationName=idle;el.currentTime=0;el.autoplay=true;el.play?.()}
 }
 if(wrap&&kind!=='faint')wrap.classList.remove('attacking','hit','entering','celebrating');
}
async function loadData(){
 $('dexStatus').textContent='전국도감 및 3D 모델 데이터를 연결하고 있습니다...';
 const saved=JSON.parse(localStorage.getItem('tower-arena-save')||'null');
 try{
  const [dexRes,modelRes]=await Promise.all([fetch(API+'/pokemon?limit=1025'),fetch(MODEL_API).catch(()=>null)]);
  if(!dexRes.ok)throw Error('도감 연결 실패');
  const dex=await dexRes.json();state.dex=dex.results.map((x,i)=>({id:i+1,name:x.name,url:x.url}));
  if(modelRes?.ok){const data=await modelRes.json();for(const p of(data.pokemon||data)){const f=p.forms?.find(x=>x.formName==='regular')||p.forms?.[0];if(f?.model)state.models.set(p.id,f.model)}}
  await Promise.all(Object.keys(typeKR).map(async t=>{try{const d=await fetch(API+'/type/'+t).then(r=>r.json());const rel={};d.damage_relations.double_damage_to.forEach(x=>rel[x.name]=2);d.damage_relations.half_damage_to.forEach(x=>rel[x.name]=.5);d.damage_relations.no_damage_to.forEach(x=>rel[x.name]=0);state.types.set(t,rel)}catch{}}));
  const roster=saved?.team?.map(x=>x.id)||starterIds;
  for(const id of roster.slice(0,6)){const p=await fetchPokemon(id);if(!p)continue;const old=saved?.team?.find(x=>x.id===id);if(old){p.level=old.level||50;p.nature=old.nature||'성실';p.ivs={...p.ivs,...old.ivs};p.evs={...p.evs,...old.evs};p.ability=old.ability||p.ability;p.item=old.item||'없음';recalc(p,false);p.hp=Math.min(p.maxHp,old.hp??p.maxHp);if(old.moves?.length){const restored=await Promise.all(old.moves.map(fetchMove));p.moves=restored.filter(Boolean).slice(0,4)}}state.team.push(p)}
  if(!state.team.length){for(const id of starterIds)state.team.push(await fetchPokemon(id))}
  if(saved){state.active=Math.min(saved.active||0,state.team.length-1);state.bp=saved.bp||0;state.streak=saved.streak||0;state.best=saved.best||0;state.wins=saved.wins||0;state.floor=saved.floor||1}
  state.loaded=true;
  $('dexStatus').textContent='도감 '+state.dex.length+'마리 연결 · 3D 모델 '+state.models.size+'개 확인';
  renderAll();renderDex();
 }catch(error){console.error(error);$('dexStatus').textContent='데이터 연결에 실패했습니다. 새로고침 후 다시 시도해 주세요.';log('데이터 연결 오류: '+error.message)}
}
async function fetchPokemon(id){
 const response=await fetch(API+'/pokemon/'+id);if(!response.ok)return null;const raw=await response.json();
 const species=await fetch(raw.species.url).then(r=>r.json()).catch(()=>null);
 const name=species?.names?.find(n=>n.language.name==='ko')?.name||raw.name;
 const baseStats={};raw.stats.forEach(s=>baseStats[s.stat.name]=s.base_stat);
 const pool=raw.moves.filter(m=>m.version_group_details?.some(v=>v.move_learn_method.name==='level-up')).sort((a,b)=>Math.max(...b.version_group_details.map(v=>v.level_learned_at))-Math.max(...a.version_group_details.map(v=>v.level_learned_at)));
 const selected=(pool.length?pool.slice(0,4):raw.moves.slice(0,4)).map(x=>x.move.name);
 const moves=(await Promise.all(selected.map(fetchMove))).filter(Boolean);
 const art=raw.sprites.other?.['official-artwork']?.front_default||raw.sprites.front_default;
 const p={id:raw.id,name,english:raw.name,types:raw.types.map(t=>t.type.name),level:50,baseStats,ivs:{hp:31,attack:31,defense:31,'special-attack':31,'special-defense':31,speed:31},evs:{hp:0,attack:0,defense:0,'special-attack':0,'special-defense':0,speed:0},nature:'성실',ability:raw.abilities[0]?.ability.name||'',abilities:raw.abilities.map(a=>a.ability.name),item:'없음',moves,learnset:raw.moves.map(m=>m.move.name),art,sprite:raw.sprites.front_default};
 recalc(p,false);return p;
}
async function fetchMove(key){try{const d=await fetch(API+'/move/'+key).then(r=>r.json());return {key:d.name,name:d.names?.find(n=>n.language.name==='ko')?.name||d.name,type:d.type.name,power:d.power||0,accuracy:d.accuracy??100,pp:d.pp||10,damageClass:d.damage_class.name,priority:d.priority||0}}catch{return {key,name:key,type:'normal',power:40,accuracy:100,pp:10,damageClass:'physical',priority:0}}}
function recalc(p,keepRatio=true){
 const old=p.maxHp||1,ratio=p.hp/old,iv=p.ivs,ev=p.evs;
 const stat=(key)=>calcStat(p.baseStats[key],p.level,iv[key],ev[key]);
 p.maxHp=calcHP(p.baseStats.hp,p.level,iv.hp,ev.hp);p.atk=stat('attack');p.def=stat('defense');p.spa=stat('special-attack');p.spdDef=stat('special-defense');p.spd=stat('speed');p.hp=keepRatio?Math.max(1,Math.min(p.maxHp,Math.round(ratio*p.maxHp))):p.maxHp;
}
function renderBattle(){
 const p=state.team[state.active],f=state.foe;
 if(p){$('allyName').textContent=p.name;$('allyLevel').textContent='Lv. '+p.level;$('allyHpText').textContent='HP '+p.hp+' / '+p.maxHp;$('allyHpBar').style.width=(100*p.hp/p.maxHp)+'%';$('allyCondition').textContent=p.status||'—';mountModel('ally',p)}
 $('foeName').textContent=f?.name||'상대 대기 중';$('foeLevel').textContent=f?'Lv. '+f.level:'—';$('foeHpText').textContent=f?'HP '+f.hp+' / '+f.maxHp:'배틀을 시작하세요';$('foeHpBar').style.width=f?(100*f.hp/f.maxHp)+'%':'100%';$('foeCondition').textContent=f?.status||'—';mountModel('foe',f);
 $('floorTop').textContent=String(state.floor).padStart(2,'0');$('battleFloor').textContent='FLOOR '+String(state.floor).padStart(2,'0');$('streakTop').textContent=state.streak;$('bpTop').textContent=state.bp;
 const grid=$('moveGrid');if(!f){grid.innerHTML='<button id="startBattle" class="start-match">배틀 시작 <span>→</span></button>';$('startBattle').onclick=startBattle;$('commandHint').textContent='상대 트레이너에게 도전하세요';return}
 $('commandHint').textContent='사용할 기술을 선택하세요';
 grid.innerHTML=p.moves.map((m,i)=>'<button class="move-btn" data-move="'+i+'"><span><i class="move-type" style="background:'+(typeColor[m.type]||'#aaa')+'"></i>'+m.name+'<small>'+ (typeKR[m.type]||m.type)+' · 위력 '+(m.power||'—')+' · 명중 '+(m.accuracy??100)+'</small></span><b>›</b></button>').join('');
 grid.querySelectorAll('[data-move]').forEach(b=>b.onclick=()=>attack(+b.dataset.move));
}
function renderTeam(){
 $('teamCount').textContent=state.team.length;
 $('teamGrid').innerHTML=state.team.map((p,i)=>'<article class="team-card '+(i===state.active?'active':'')+'"><img src="'+p.art+'" alt="'+p.name+'"><div class="team-info"><h3>'+p.name+'</h3><small>Lv. '+p.level+' · '+p.types.map(t=>typeKR[t]).join(' / ')+'</small><div class="team-hp"><i style="width:'+(p.hp/p.maxHp*100)+'%"></i></div><small>HP '+p.hp+' / '+p.maxHp+'</small><div class="team-actions"><button class="primary-action" data-active="'+i+'">출전</button><button data-edit="'+i+'">레벨 +10</button><button data-remove="'+i+'">제외</button></div></div></article>').join('');
 $('teamGrid').querySelectorAll('[data-active]').forEach(b=>b.onclick=()=>{if(state.foe)return toast('배틀 중에는 교체 버튼을 이용하세요.');state.active=+b.dataset.active;renderAll()});
 $('teamGrid').querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{const p=state.team[+b.dataset.edit];p.level=Math.min(100,p.level+10);recalc(p);save();renderAll();toast(p.name+' 레벨을 올렸습니다.')});
 $('teamGrid').querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{if(state.foe)return toast('배틀 중에는 파티를 변경할 수 없습니다.');if(state.team.length===1)return toast('파티에 최소 한 마리는 필요합니다.');state.team.splice(+b.dataset.remove,1);state.active=0;save();renderAll()});
}
function renderDex(){
 const q=$('dexSearch').value.trim().toLowerCase(),range=genRanges[state.filter];
 const list=state.dex.filter(p=>(!range||(p.id>=range[0]&&p.id<=range[1]))&&(p.name.includes(q)||String(p.id)===q)).slice(0,96);
 $('dexGrid').innerHTML=list.map(p=>'<button class="dex-card" data-add="'+p.id+'"><img loading="lazy" src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/'+p.id+'.png" alt=""><span>#'+String(p.id).padStart(3,'0')+'</span><b>'+p.name+'</b></button>').join('');
 $('dexGrid').querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>addPokemon(+b.dataset.add));
}
async function addPokemon(id){if(state.foe)return toast('배틀 중에는 파티를 변경할 수 없습니다.');if(state.team.length>=6)return toast('파티는 최대 6마리입니다.');if(state.team.some(p=>p.id===id))return toast('이미 파티에 있는 포켓몬입니다.');toast('포켓몬 데이터를 불러오는 중...');const p=await fetchPokemon(id);if(!p)return toast('포켓몬을 불러오지 못했습니다.');state.team.push(p);save();renderAll();toast(p.name+'을(를) 파티에 추가했습니다.')}
function enemyId(){let id;do{id=1+Math.floor(Math.random()*1025)}while(state.team.some(p=>p.id===id));return id}
async function startBattle(){if(state.foe||state.busy)return;state.busy=true;log('상대 트레이너가 포켓몬을 준비하고 있습니다...');const id=enemyId();const f=await fetchPokemon(id);if(f){const boss=state.floor%10===0;f.level=Math.min(100,50+Math.floor(state.floor/2)+(boss?8:0));recalc(f,false);state.foe=f;log((boss?'보스 트레이너의 ':'상대의 ')+f.name+'이(가) 나타났다!');renderBattle();await playMotion('foe','entry');await playMotion('ally','idle')}else log('상대 포켓몬을 불러오지 못했습니다.');state.busy=false}
function damage(att,def,m){
 if(!m.power||m.damageClass==='status')return {amount:0,mult:1};
 let mult=1;for(const t of def.types)mult*=state.types.get(m.type)?.[t]??1;
 const stab=att.types.includes(m.type)?1.5:1,physical=m.damageClass==='physical';
 let atk=physical?att.atk:att.spa,defense=physical?def.def:def.spdDef;
 if(att.status==='burn'&&physical)atk=Math.floor(atk*.5);
 let base=Math.floor(((((2*att.level/5+2)*m.power*atk/Math.max(1,defense))/50)+2));
 let itemMult=att.item==='생명의구슬'?1.3:1;
 const random=.85+Math.random()*.15;
 return {amount:mult===0?0:Math.max(1,Math.floor(base*mult*stab*itemMult*random)),mult};
}
function showFx(type,move=null){
 const el=$('battleFx'),arena=document.querySelector('.stage-sky');
 const symbols={fire:'🔥',water:'💧',grass:'🍃',electric:'⚡',ice:'❄️',psychic:'✦',rock:'🪨',ground:'💥',dragon:'🐉',fairy:'✨',ghost:'👻',normal:'✴️',fighting:'💢',poison:'☠️',bug:'🟢',steel:'⚙️',dark:'🌑',flying:'🌪️'};
 el.textContent=symbols[type]||'✦';el.className='battle-fx pop '+(move?.damageClass==='physical'?'physical-fx':'special-fx');
 if(arena){arena.classList.remove('impact-shake');void arena.offsetWidth;arena.classList.add('impact-shake');setTimeout(()=>arena.classList.remove('impact-shake'),420)}
}
function applyStatus(target,m){if(m.damageClass!=='status')return '';const k=m.key;if(k==='thunder-wave'&&!target.types.includes('ground'))target.status='paralysis';else if(k==='will-o-wisp'&&!target.types.includes('fire'))target.status='burn';else if(['toxic','poison-powder'].includes(k))target.status='poison';else if(['sleep-powder','hypnosis','spore'].includes(k))target.status='sleep';else return '';return target.name+'에게 상태 변화가 발생했다!'}
async function useMove(att,def,m,side){
 await playMotion(side,'attack',m);showFx(m.type,m);
 if(Math.random()*100>(m.accuracy??100)){log(att.name+'의 '+m.name+'! 하지만 빗나갔다!');return}
 const status=applyStatus(def,m);if(status){log(status);await sleep(500);return}
 const result=damage(att,def,m);def.hp=Math.max(0,def.hp-result.amount);await playMotion(side==='ally'?'foe':'ally','hit');
 const effectiveness=result.mult===0?'효과가 없는 것 같다...':result.mult>1?'효과가 굉장했다!':result.mult<1?'효과가 별로인 듯하다...':'';
 log(att.name+'의 '+m.name+'! '+(result.amount?result.amount+' 데미지. ':'')+effectiveness);renderBattle();await sleep(400);
}
async function attack(index){
 if(!state.foe||state.busy)return;const p=state.team[state.active],f=state.foe,m=p.moves[index];if(!m)return;state.busy=true;
 const fm=f.moves[Math.floor(Math.random()*f.moves.length)]||{name:'몸통박치기',key:'tackle',type:'normal',power:40,accuracy:100,damageClass:'physical'};
 const first=p.spd>=f.spd?[[p,f,m,'ally'],[f,p,fm,'foe']]:[[f,p,fm,'foe'],[p,f,m,'ally']];
 for(const [att,def,move,side] of first){if(att.hp<=0||def.hp<=0)continue;await useMove(att,def,move,side);if(f.hp<=0||p.hp<=0)break}
 if(f.hp<=0){await playMotion('foe','faint');await playMotion('ally','victory');state.streak++;state.wins++;state.best=Math.max(state.best,state.streak);const reward=state.floor%10===0?60:12;state.bp+=reward;state.floor++;state.foe=null;save();renderAll();log('승리! '+reward+' BP 획득. 다음 층으로 이동할 수 있습니다.');state.busy=false;return}
 if(p.hp<=0){await playMotion('ally','faint');const next=state.team.findIndex((x,i)=>i!==state.active&&x.hp>0);if(next>=0){state.active=next;log(p.name+'이(가) 쓰러졌다! '+state.team[next].name+' 출전!')}else{state.streak=0;state.floor=1;state.foe=null;state.team.forEach(x=>x.hp=x.maxHp);log('파티가 전투 불능! 파티를 회복하고 다시 도전하세요.')}}save();renderAll();state.busy=false;
}
function switchPokemon(){if(!state.foe)return toast('배틀 중에만 교체할 수 있습니다.');const next=state.team.findIndex((p,i)=>i!==state.active&&p.hp>0);if(next<0)return toast('교체할 수 있는 포켓몬이 없습니다.');state.active=next;renderAll();log(state.team[next].name+' 출전!')}
function healActive(){if(!state.foe)return toast('배틀 중에만 사용할 수 있습니다.');if(state.bp<10)return toast('BP가 부족합니다.');const p=state.team[state.active];if(p.hp===p.maxHp)return toast('이미 HP가 가득 찼습니다.');state.bp-=10;p.hp=Math.min(p.maxHp,p.hp+Math.floor(p.maxHp*.35));save();renderAll();log(p.name+'의 HP를 회복했습니다.')}
function retreat(){if(!state.foe)return toast('현재 배틀이 없습니다.');if(state.busy)return;state.foe=null;state.streak=0;state.floor=1;save();renderAll();log('배틀을 포기했습니다. 연승 기록이 초기화됩니다.')}
function renderTower(){ $('bestStreak').textContent=state.best;$('totalWins').textContent=state.wins;$('bpRecord').textContent=state.bp;$('towerProgress').innerHTML=Array.from({length:30},(_,i)=>'<div class="floor-node '+(i<state.floor-1?'cleared ':'')+((i+1)%10===0?'boss':'')+'">'+(i+1)+'</div>').join('')}
function renderShop(){ $('bpShop').textContent=state.bp;const goods=[['상처약','출전 중인 포켓몬의 HP 35% 회복',20,()=>{const p=state.team[state.active];p.hp=Math.min(p.maxHp,p.hp+Math.ceil(p.maxHp*.35))}],['좋은상처약','출전 중인 포켓몬의 HP 70% 회복',35,()=>{const p=state.team[state.active];p.hp=Math.min(p.maxHp,p.hp+Math.ceil(p.maxHp*.7))}],['풀회복약','파티 전원의 HP 완전 회복',90,()=>state.team.forEach(p=>p.hp=p.maxHp)]];$('shopGrid').innerHTML=goods.map((g,i)=>'<article class="shop-item"><h3>'+g[0]+'</h3><p>'+g[1]+'</p><strong>◆ '+g[2]+' BP</strong><button data-buy="'+i+'">교환하기</button></article>').join('');$('shopGrid').querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>{const g=goods[+b.dataset.buy];if(state.bp<g[2])return toast('BP가 부족합니다.');state.bp-=g[2];g[3]();save();renderAll();toast(g[0]+' 교환 완료!')})}
function renderAll(){renderBattle();renderTeam();renderTower();renderShop()}
document.querySelectorAll('.nav-btn').forEach(b=>b.onclick=()=>{document.querySelectorAll('.nav-btn,.page-panel').forEach(x=>x.classList.remove('active'));b.classList.add('active');$(b.dataset.panel).classList.add('active')});
document.querySelectorAll('.dex-gen').forEach(b=>b.onclick=()=>{state.filter=b.dataset.gen;document.querySelectorAll('.dex-gen').forEach(x=>x.classList.toggle('active',x===b));renderDex()});
$('dexSearch').addEventListener('input',renderDex);$('startBattle').onclick=startBattle;$('switchBtn').onclick=switchPokemon;$('healBtn').onclick=healActive;$('retreatBtn').onclick=retreat;$('saveBtn').onclick=()=>{save();toast('진행 상황을 저장했습니다.')};
loadData();