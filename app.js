const API='https://pokeapi.co/api/v2',MODEL_API='https://pokemon-3d-api.onrender.com/v1/pokemon';
const $=id=>document.getElementById(id),KR='ko';
const state={dex:[],models:new Map(),typeChart:new Map(),team:[],active:0,foe:null,bp:0,streak:0,round:0,busy:false,loaded:false};
const initial=[1,4,7];
const typeKR={normal:'노말',fire:'불꽃',water:'물',electric:'전기',grass:'풀',ice:'얼음',fighting:'격투',poison:'독',ground:'땅',flying:'비행',psychic:'에스퍼',bug:'벌레',rock:'바위',ghost:'고스트',dragon:'드래곤',dark:'악',steel:'강철',fairy:'페어리'};
const moveFallback={tackle:['몸통박치기','normal',40],vinewhip:['덩굴채찍','grass',45],razorleaf:['잎날가르기','grass',55],ember:['불꽃세례','fire',40],flamethrower:['화염방사','fire',90],watergun:['물대포','water',40],bubblebeam:['거품광선','water',65],quickattack:['전광석화','normal',40],thunderbolt:['10만볼트','electric',90],scratch:['할퀴기','normal',40],gust:['바람일으키기','flying',40],bite:['물기','dark',60]};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function save(){localStorage.setItem('pbt-save',JSON.stringify({team:state.team.map(p=>({id:p.id,level:p.level,hp:p.hp,moves:p.moves.map(m=>m.key),nature:p.nature,ivs:p.ivs,evs:p.evs,ability:p.ability,item:p.item})),active:state.active,bp:state.bp,streak:state.streak,round:state.round}));}
function calcHP(base,level,iv=31,ev=0){return Math.floor(((2*base+iv+Math.floor(ev/4))*level)/100)+level+10;}
function calcStat(base,level,iv=31,ev=0){return Math.floor((Math.floor(((2*base+iv+Math.floor(ev/4))*level)/100)+5));}
function refreshTrainedStats(p){
 if(!p.baseStats)return;
 const mods={'외로움':['atk','def'],'고집':['atk','spa'],'개구쟁이':['atk','spd'],'용감':['atk','spe'],'대담':['def','atk'],'의젓':['def','spa'],'무사태평':['def','spe'],'촐랑':['def','spd'],'조심':['spa','atk'],'의젓함':['spa','def'],'냉정':['spa','spe'],'덜렁':['spa','spd'],'차분':['spd','atk'],'신중':['spd','spa'],'건방':['spd','spe'],'얌전':['spd','def'],'겁쟁이':['spe','atk'],'성급':['spe','def'],'명랑':['spe','spa'],'천진난만':['spe','spd']};
 const pair=mods[p.nature]||[];
 const calc=(key)=>{let v=calcStat(p.baseStats[key==='spe'?'speed':({atk:'attack',def:'defense',spa:'special-attack',spd:'special-defense'}[key])],p.level,p.ivs[key],p.evs[key]);if(pair[0]===key)v=Math.floor(v*1.1);if(pair[1]===key)v=Math.floor(v*.9);return v};
 p.maxHp=calcHP(p.baseStats.hp,p.level,p.ivs.hp,p.evs.hp);p.atk=calc('atk');p.def=calc('def');p.spa=calc('spa');p.spdDef=calc('spd');p.spd=calc('spe');p.hp=Math.min(p.hp,p.maxHp);
}
function modelFor(id){return state.models.get(id)||''}
function sprite(p){return p.art||p.sprite||''}
function modelViewer(el,url){
 const isAlly=el.id==='allyModel';
 const picker=$(isAlly?'allyAnimation':'foeAnimation');
 const fallback=$(isAlly?'allyFallback':'foeFallback');
 const p=isAlly?state.team[state.active]:state.foe;
 fallback.src=p?.art||'';fallback.style.display=p?.art?'block':'none';
 el.style.display=url?'block':'none';
 if(!url){el.removeAttribute('src');picker.innerHTML='<option>3D 모델 없음 · 이미지 표시</option>';return}
 if(el.getAttribute('src')===url)return;
 picker.innerHTML='<option>모델 로딩 중...</option>';
 el.addEventListener('error',()=>{picker.innerHTML='<option>모델 로드 실패 · 이미지 표시</option>';el.style.display='none';fallback.style.display=p?.art?'block':'none';},{once:true});
 el.addEventListener('load',()=>{
  const names=el.availableAnimations||[];picker.innerHTML='';
  if(!names.length){picker.innerHTML='<option>포함된 애니메이션 없음</option>';return}
  names.forEach(name=>{const o=document.createElement('option');o.value=name;o.textContent=name;picker.appendChild(o)});
  const idle=names.find(n=>/idle|wait|stand|breath/i.test(n))||names[0];
  el.animationName=idle;picker.value=idle;el.autoplay=true;
 },{once:true});
 el.setAttribute('src',url);
}
function bindAnimationPicker(id,modelId){$(id).addEventListener('change',()=>{$(modelId).animationName=$(id).value;$(modelId).autoplay=true;});}
bindAnimationPicker('allyAnimation','allyModel');bindAnimationPicker('foeAnimation','foeModel');
async function loadData(){
 $('dexStatus').textContent='포켓몬 도감과 3D 모델 목록을 연결하고 있어요...';
 const saved=JSON.parse(localStorage.getItem('pbt-save')||'null');
 try{const [listRes,modelResult]=await Promise.all([fetch(API+'/pokemon?limit=1025'),fetch(MODEL_API).catch(()=>null)]);
 if(!listRes.ok)throw Error('PokéAPI 연결 실패');
 const list=await listRes.json();state.dex=list.results.map((p,i)=>({id:i+1,name:p.name,url:p.url}));
 await Promise.all(Object.keys(typeKR).map(async t=>{try{const d=await fetch(API+'/type/'+t).then(r=>r.json());const rel={};for(const x of d.damage_relations.double_damage_to)rel[x.name]=2;for(const x of d.damage_relations.half_damage_to)rel[x.name]=.5;for(const x of d.damage_relations.no_damage_to)rel[x.name]=0;state.typeChart.set(t,rel)}catch{}}));
 if(modelResult?.ok){const d=await modelResult.json();for(const p of (d.pokemon||d)){const f=p.forms?.find(x=>x.formName==='regular')||p.forms?.[0];if(f?.model)state.models.set(p.id,f.model)}}
 const ids=saved?.team?.map(x=>x.id)||initial;
 state.team=[];for(const id of ids.slice(0,3)){const p=await fetchPokemon(id);if(p){const old=saved?.team?.find(x=>x.id===id);if(old){p.level=old.level||50;p.nature=old.nature||'성실';p.ivs={...p.ivs,...old.ivs};p.evs={...p.evs,...old.evs};p.ability=old.ability||p.ability;p.item=old.item||'없음';p.maxHp=calcHP(p.baseHp,p.level,p.ivs.hp,p.evs.hp);p.hp=Math.min(p.maxHp,old.hp??p.maxHp);if(p.baseStats){p.atk=calcStat(p.baseStats.attack,p.level,p.ivs.atk,p.evs.atk);p.def=calcStat(p.baseStats.defense,p.level,p.ivs.def,p.evs.def);p.spa=calcStat(p.baseStats['special-attack'],p.level,p.ivs.spa,p.evs.spa);p.spdDef=calcStat(p.baseStats['special-defense'],p.level,p.ivs.spd,p.evs.spd);p.spd=calcStat(p.baseStats.speed,p.level,p.ivs.spe,p.evs.spe)}if(old.moves?.length)p.moves=old.moves.map(k=>makeMove(k));}state.team.push(p)}}
 if(!state.team.length)for(const id of initial)state.team.push(await fetchPokemon(id));
 if(saved){state.active=Math.min(saved.active||0,state.team.length-1);state.bp=saved.bp||0;state.streak=saved.streak||0;state.round=saved.round||0}
 state.loaded=true;$('dexStatus').textContent='도감 연결 완료 · '+state.dex.length+'마리 · 3D 모델 '+state.models.size+'개 연결';
 render();renderDex();
 }catch(e){console.error(e);$('dexStatus').textContent='데이터 연결에 실패했어요. 인터넷 연결 후 새로고침해 주세요.';$('log').textContent='데이터를 불러오지 못했습니다: '+e.message}
}
async function fetchPokemon(id){
 const r=await fetch(API+'/pokemon/'+id);if(!r.ok)return null;const raw=await r.json();
 const species=await fetch(raw.species.url).then(x=>x.json()).catch(()=>null);
 const name=species?.names?.find(x=>x.language.name===KR)?.name||raw.name;
 const types=raw.types.map(x=>x.type.name);
 const stats={};raw.stats.forEach(s=>stats[s.stat.name]=s.base_stat);
 const moves=raw.moves.map(x=>x.move.name).slice(0,70);
 const chosen=await selectMoves(raw.moves);
 const ivs={hp:31,atk:31,def:31,spa:31,spd:31,spe:31},evs={hp:0,atk:0,def:0,spa:0,spd:0,spe:0};const maxHp=calcHP(stats.hp,50);return {id:raw.id,name,english:raw.name,types,level:50,baseHp:stats.hp,baseStats:stats,maxHp,hp:maxHp,atk:calcStat(stats.attack,50),def:calcStat(stats.defense,50),spa:calcStat(stats['special-attack'],50),spd:calcStat(stats.speed,50),spdDef:calcStat(stats['special-defense'],50),nature:'성실',ivs,evs,ability:raw.abilities[0]?.ability.name||'',abilities:raw.abilities.map(x=>x.ability.name),item:'없음',moves:chosen,learnset:raw.moves.map(x=>x.move.name),art:raw.sprites.other?.['official-artwork']?.front_default||raw.sprites.front_default,sprite:raw.sprites.front_default};
}
async function selectMoves(raw){
 const pool=raw.filter(x=>x.version_group_details?.some(v=>v.level_learned_at>0)).sort((a,b)=>Math.max(...b.version_group_details.map(v=>v.level_learned_at))-Math.max(...a.version_group_details.map(v=>v.level_learned_at)));
 const picks=pool.slice(0,4);
 const keys=picks.length?picks.map(x=>x.move.name):['tackle'];
 return await Promise.all(keys.map(async key=>{try{
  const d=await fetch(API+'/move/'+key).then(r=>r.json());
  return {key,name:d.names?.find(n=>n.language.name==='ko')?.name||moveFallback[key]?.[0]||key,type:d.type.name,power:d.power||0,accuracy:d.accuracy||100,pp:d.pp||10,damageClass:d.damage_class.name};
 }catch{return makeMove(key)}}));
}
function makeMove(key){const n=moveFallback[key]||[key.replaceAll('-',' '), 'normal',55];return {key,name:n[0],type:n[1],power:n[2]}}
function render(){const p=state.team[state.active];$('bp').textContent='BP '+state.bp;$('shopBP').textContent=state.bp;$('record').textContent='연승 '+state.streak+' · FLOOR '+(state.streak+1);if(p){$('allyName').textContent=p.name;$('allyHp').textContent='HP '+p.hp+' / '+p.maxHp;$('allyBar').style.width=(100*p.hp/p.maxHp)+'%';modelViewer($('allyModel'),modelFor(p.id));$('allyModel').alt=p.name}
 const f=state.foe;$('foeName').textContent=f?.name||'상대 대기 중';$('foeHp').textContent=f?'HP '+f.hp+' / '+f.maxHp:'배틀을 시작하세요';$('foeBar').style.width=f?(100*f.hp/f.maxHp)+'%':'100%';modelViewer($('foeModel'),f?modelFor(f.id):'');
 $('moves').innerHTML=f?p.moves.map((m,i)=>'<button class="move" data-move="'+i+'">'+m.name+'<small>'+typeKR[m.type]+' · 위력 '+m.power+'</small></button>').join(''):'배틀 시작을 눌러주세요.';
 document.querySelectorAll('[data-move]').forEach(b=>b.onclick=()=>attack(+b.dataset.move));renderTeam();renderShop();}
function renderTeam(){$('teamGrid').innerHTML=state.team.map((p,i)=>'<article class="team-card '+(i===state.active?'selected':'')+'"><img src="'+sprite(p)+'" alt="'+p.name+'"><div><b>'+p.name+'</b><small>#'+String(p.id).padStart(3,'0')+' · '+p.types.map(t=>typeKR[t]||t).join(' / ')+'</small><label>레벨 <input type="number" min="1" max="100" value="'+p.level+'" data-level="'+i+'"></label><button data-active="'+i+'">출전 포켓몬</button><button class="remove" data-remove="'+i+'">파티에서 제외</button></div></article>').join('');
 document.querySelectorAll('[data-active]').forEach(b=>b.onclick=()=>{state.active=+b.dataset.active;render()});
 document.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{if(state.team.length===1)return log('최소 한 마리는 파티에 있어야 해요.');state.team.splice(+b.dataset.remove,1);state.active=0;save();render()});
 document.querySelectorAll('[data-level]').forEach(el=>el.onchange=()=>{const p=state.team[+el.dataset.level];p.level=Math.max(1,Math.min(100,+el.value||50));const oldMax=p.maxHp;p.maxHp=calcHP(p.baseHp,p.level);p.hp=Math.min(p.maxHp,Math.round(p.hp/oldMax*p.maxHp));save();render()});
document.querySelectorAll('.team-card').forEach((card,i)=>{
  const p=state.team[i],details=document.createElement('details'),summary=document.createElement('summary');
  details.className='training-details';summary.textContent='상세 육성 설정';details.appendChild(summary);
  const box=document.createElement('div');box.className='training-box';
  const select=(label,values,current,fn)=>{const wrap=document.createElement('label');wrap.textContent=label+' ';const s=document.createElement('select');values.forEach(v=>{const o=document.createElement('option');o.value=v;o.textContent=v;o.selected=v===current;s.appendChild(o)});s.onchange=()=>fn(s.value);wrap.appendChild(s);box.appendChild(wrap)};
  select('성격',['노력','외로움','고집','개구쟁이','용감','대담','온순','의젓','촐랑','무사태평','조심','수줍음','얌전','덜렁','차분','신중','건방','꼼꼼','냉정','겁쟁이','성급','명랑','천진난만','성실'],p.nature||'성실',v=>{p.nature=v;refreshTrainedStats(p);save()});
  select('특성',p.abilities||[p.ability],p.ability,v=>{p.ability=v;save()});
  select('지닌 도구',['없음','먹다남은음식','생명의구슬','구애머리띠','구애안경','구애스카프','기합의띠','돌격조끼','풍선'],p.item||'없음',v=>{p.item=v;save()});
  [['hp','HP'],['atk','공격'],['def','방어'],['spa','특공'],['spd','특방'],['spe','스피드']].forEach(([key,label])=>{const row=document.createElement('div');row.className='training-row';row.innerHTML='<span>'+label+'</span>';['ivs','evs'].forEach(kind=>{const input=document.createElement('input');input.type='number';input.min='0';input.max=kind==='ivs'?'31':'252';input.value=p[kind]?.[key]??(kind==='ivs'?31:0);input.title=kind==='ivs'?'IV':'EV';input.onchange=()=>{p[kind][key]=Math.max(0,Math.min(+input.max,+input.value||0));if(kind==='evs'){const total=Object.values(p.evs).reduce((a,b)=>a+b,0);if(total>510)p.evs[key]=Math.max(0,p.evs[key]-(total-510));p.evs[key]=Math.floor(p.evs[key]/4)*4;}refreshTrainedStats(p);save()};row.appendChild(input)});box.appendChild(row)});
  p.moves.forEach((m,j)=>select('기술 '+(j+1),p.learnset||[m.key],m.key,async v=>{const d=await fetch(API+'/move/'+v).then(r=>r.json()).catch(()=>null);if(d)p.moves[j]={key:d.name,name:d.names?.find(n=>n.language.name==='ko')?.name||d.name,type:d.type.name,power:d.power||0,accuracy:d.accuracy||100,pp:d.pp||10,damageClass:d.damage_class.name};save();render()}));
  details.appendChild(box);card.querySelector('div')?.appendChild(details);
 });
}
function renderDex(){const q=$('dexSearch').value.trim().toLowerCase();const items=state.dex.filter(p=>p.name.includes(q)||p.id.toString()===q||p.name.includes(q)).slice(0,90);$('dexGrid').innerHTML=items.map(p=>'<button class="dex-card" data-add="'+p.id+'"><img loading="lazy" src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/'+p.id+'.png" alt=""><span>#'+String(p.id).padStart(3,'0')+'</span><b>'+p.name+'</b></button>').join('');document.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>addPokemon(+b.dataset.add));}
async function addPokemon(id){if(state.team.length>=3)return log('파티는 최대 3마리까지 구성할 수 있어요.');if(state.team.some(p=>p.id===id))return log('이미 파티에 있는 포켓몬이에요.');log('포켓몬 데이터를 불러오는 중...');const p=await fetchPokemon(id);if(!p)return log('포켓몬을 불러오지 못했어요.');state.team.push(p);save();render();log(p.name+'을(를) 파티에 추가했어요!');}
function log(s){$('log').textContent=s}
function enemy(){const pool=[4,7,10,16,25,39,52,58,63,74,92,133,147,175,252,255,258,387,495,498,501,650,653,656,722,725,728,810,813,816,906,909,912];return pool[Math.floor(Math.random()*pool.length)]}
async function startBattle(){if(state.foe)return log('이미 배틀 중이에요.');state.busy=true;const id=enemy();state.foe=await fetchPokemon(id);if(state.foe){state.foe.level=50+Math.floor(state.round/2);state.foe.maxHp+=state.round*2;state.foe.hp=state.foe.maxHp;state.foe.atk+=Math.floor(state.round/2);log('야생의 '+state.foe.name+'이(가) 나타났다!');render()}state.busy=false}
function damage(att,def,m){
 let mult=1;for(const t of def.types)mult*=state.typeChart.get(m.type)?.[t]??1;
 const stab=att.types.includes(m.type)?1.5:1;
 const physical=m.damageClass==='physical';
 const attackStat=physical?att.atk:att.spa;
 const defenseStat=physical?def.def:def.spdDef;
 const base=Math.floor((((2*att.level/5+2)*m.power*attackStat/Math.max(1,defenseStat))/50)+2);
 return {amount:Math.max(1,Math.floor(base*mult*stab*(.85+Math.random()*.15))),mult};
}
async function attack(i){
 if(!state.foe||state.busy)return;
 const p=state.team[state.active],f=state.foe,m=p.moves[i];if(!m)return;
 state.busy=true;
 const order=p.spd>=f.spd?[[p,f,m,true],[f,p,null,false]]:[[f,p,null,false],[p,f,m,true]];
 let message='';
 for(const [att,def,move,isPlayer] of order){
  if(att.hp<=0||def.hp<=0)continue;
  let chosen=move;
  if(!isPlayer)chosen=att.moves[Math.floor(Math.random()*att.moves.length)];
  if(Math.random()*100>(chosen.accuracy??100)){message=att.name+'의 '+chosen.name+'! 하지만 빗나갔다!';log(message);await sleep(550);continue}
  const result=damage(att,def,chosen);def.hp=Math.max(0,def.hp-result.amount);
  showFx(chosen.type);
  const effectivenessText=result.mult===0?'효과가 없는 것 같다...':result.mult>1?'효과가 굉장했다!':result.mult<1?'효과가 별로인 듯하다...':'';
  message=att.name+'의 '+chosen.name+'! '+result.amount+' 데미지. '+effectivenessText;
  log(message);render();await sleep(700);
 }
 if(state.foe.hp<=0){
  state.streak++;state.round++;const reward=state.round%10===0?50:10;state.bp+=reward;state.foe=null;state.busy=false;save();render();log('승리! BP '+reward+' 획득! '+(state.round%10===0?'보스 층 돌파!':''));return;
 }
 if(p.hp<=0){
  const next=state.team.findIndex((x,j)=>j!==state.active&&x.hp>0);
  if(next>=0){state.active=next;log(p.name+'은(는) 쓰러졌다! '+state.team[next].name+' 출전!')}
  else{state.streak=0;state.round=0;state.team.forEach(x=>x.hp=x.maxHp);state.foe=null;log('파티가 전투 불능! 파티 HP를 회복하고 다시 도전하세요.')}
 }
 state.busy=false;save();render();
}
function showFx(type){const fx=$('battleFx');fx.className='fx '+type;fx.textContent=({fire:'🔥',water:'💧',grass:'🍃',electric:'⚡',ice:'❄️',psychic:'✨',normal:'💥'})[type]||'💥';setTimeout(()=>{fx.className='';fx.textContent=''},700)}
function renderShop(){const goods=[['상처약','출전 포켓몬 HP 50 회복',20],['고급상처약','파티 전원 HP 50 회복',45],['풀회복약','파티 전원 완전 회복',80]];$('shopGrid').innerHTML=goods.map((g,i)=>'<article class="shop-card"><h3>'+g[0]+'</h3><p>'+g[1]+'</p><b>'+g[2]+' BP</b><button data-buy="'+i+'">교환하기</button></article>').join('');document.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>{const i=+b.dataset.buy;if(state.bp<goods[i][2])return log('BP가 부족합니다.');state.bp-=goods[i][2];if(i===0){const p=state.team[state.active];p.hp=Math.min(p.maxHp,p.hp+50)}if(i===1)state.team.forEach(p=>p.hp=Math.min(p.maxHp,p.hp+50));if(i===2)state.team.forEach(p=>p.hp=p.maxHp);save();render();log(goods[i][0]+'을(를) 사용했어요!')})}
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{document.querySelectorAll('.tab,.panel').forEach(x=>x.classList.remove('active'));b.classList.add('active');$(b.dataset.tab).classList.add('active')});
$('start').onclick=startBattle;$('save').onclick=()=>{save();log('진행 상황을 저장했어요!')};$('switch').onclick=()=>{const n=state.team.findIndex((p,i)=>i!==state.active&&p.hp>0);if(n<0)return log('교체할 수 있는 포켓몬이 없어요.');state.active=n;render();log(state.team[n].name+' 출전!')};
$('heal').onclick=()=>{if(!state.foe)return log('배틀 중에만 사용할 수 있어요.');if(state.bp<10)return log('BP가 부족합니다.');state.bp-=10;const p=state.team[state.active];p.hp=Math.min(p.maxHp,p.hp+35);save();render();log(p.name+'의 HP를 회복했어요!')};
$('dexSearch').addEventListener('input',renderDex);
loadData();