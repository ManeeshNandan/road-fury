'use strict';
const $=id=>document.getElementById(id), canvas=$('world'),g=canvas.getContext('2d');
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),lerp=(a,b,t)=>a+(b-a)*t,rand=(a,b)=>a+Math.random()*(b-a), choose=a=>a[Math.floor(Math.random()*a.length)];
let W=innerWidth,H=innerHeight,DPR=1;
function resize(){W=canvas.clientWidth;H=canvas.clientHeight;DPR=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(W*DPR);canvas.height=Math.round(H*DPR);g.setTransform(DPR,0,0,DPR,0,0)}
addEventListener('resize',resize);resize();
const keys={}, touches=new Map(), touchOwners=new Set(), input=k=>!!keys[k]||[...touches.values()].includes(k);
const bindings={ArrowUp:'gas',w:'gas',ArrowDown:'brake',s:'brake',ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right',q:'punchL',e:'punchR',z:'kickL',c:'kickR',Shift:'nitro',' ':'nitro'};
let mode='menu', muted=false, state, last=performance.now(), worldTime=0;
const gameRoot=$('game');
const controlFor=node=>node?.closest?.('[data-key]');
function paintInput(){document.querySelectorAll('[data-key]').forEach(b=>b.classList.toggle('active',[...touches.values()].includes(b.dataset.key)))}
function clearSelection(){const selection=window.getSelection?.();if(selection&&selection.rangeCount&&!selection.isCollapsed)selection.removeAllRanges()}
function clearInput(){for(const key of Object.keys(keys))delete keys[key];touches.clear();touchOwners.clear();paintInput();clearSelection()}
function removePointer(id){touches.delete('p:'+id);paintInput()}
function gameSurface(node){return !!node?.closest?.('#game')&&!node?.closest?.('.topbar button')&&!node?.closest?.('#moveToggle')}
function syncNativeTouches(list,followPosition=false){
 const live=new Set();
 for(const t of Array.from(list||[])){const id=t.identifier;live.add(id);if(!touchOwners.has(id))continue;
  // Resolve by finger position when available; sliding off a button releases it.
  const node=followPosition&&typeof document.elementFromPoint==='function'?document.elementFromPoint(t.clientX,t.clientY):t.target;
  const control=controlFor(node);if(control&&mode==='race')touches.set('t:'+id,control.dataset.key);else touches.delete('t:'+id);
 }
 for(const id of touchOwners)if(!live.has(id)){touchOwners.delete(id);touches.delete('t:'+id)}
 paintInput();
}
addEventListener('keydown',e=>{let k=bindings[e.key]||bindings[e.key.toLowerCase()];if(k&&mode==='race'){e.preventDefault();keys[k]=true}if(e.key==='Escape'&&!e.repeat){e.preventDefault();togglePause()}});
addEventListener('keyup',e=>{const k=bindings[e.key]||bindings[e.key.toLowerCase()];if(k)delete keys[k]});
addEventListener('blur',()=>{clearInput();if(mode==='race')togglePause()});
addEventListener('pagehide',clearInput);addEventListener('orientationchange',clearInput);
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearInput();if(mode==='race')togglePause()}});
document.addEventListener('selectstart',e=>{if(mode==='race'||e.target?.closest?.('#game'))e.preventDefault()});
document.addEventListener('contextmenu',e=>{if(e.target?.closest?.('#game'))e.preventDefault()});
document.addEventListener('dragstart',e=>{if(e.target?.closest?.('#game'))e.preventDefault()});
document.addEventListener('selectionchange',()=>{if(mode==='race')clearSelection()});
document.addEventListener('gesturestart',e=>{if(mode==='race'&&gameSurface(e.target))e.preventDefault()},{passive:false});
// Touch Events are authoritative on mobile Safari. Reconcile every active finger,
// including cancellations and fingers that slide off controls. Use Pointer Events
// only for a mouse or pen, so one finger can never create two held inputs.
document.addEventListener('touchstart',e=>{
 if(mode!=='race')return;
 let claimed=false;
 for(const t of Array.from(e.changedTouches||[])){if(controlFor(t.target)){touchOwners.add(t.identifier);claimed=true}}
 if(claimed||gameSurface(e.target)){if(e.cancelable)e.preventDefault();clearSelection()}
 syncNativeTouches(e.touches,true);if(claimed)audioInit();
},{passive:false,capture:true});
document.addEventListener('touchmove',e=>{
 if(mode!=='race')return;
 if(touchOwners.size||gameSurface(e.target)){if(e.cancelable)e.preventDefault();clearSelection()}
 syncNativeTouches(e.touches,true);
},{passive:false,capture:true});
const releaseNative=e=>{
 let released=false;for(const t of Array.from(e.changedTouches||[])){if(touchOwners.delete(t.identifier))released=true;touches.delete('t:'+t.identifier)}
 if(mode==='race'&&(released||gameSurface(e.target))&&e.cancelable)e.preventDefault();
 syncNativeTouches(e.touches,true);
};
document.addEventListener('touchend',releaseNative,{passive:false,capture:true});
document.addEventListener('touchcancel',releaseNative,{passive:false,capture:true});
document.querySelectorAll('[data-key]').forEach(b=>{
 b.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch'||mode!=='race')return;
  e.preventDefault();clearSelection();try{b.setPointerCapture(e.pointerId)}catch{}
  touches.set('p:'+e.pointerId,b.dataset.key);paintInput();audioInit();
 });
 b.addEventListener('lostpointercapture',e=>removePointer(e.pointerId));
});
addEventListener('pointerup',e=>removePointer(e.pointerId),true);
addEventListener('pointercancel',e=>removePointer(e.pointerId),true);
addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&e.buttons===0&&touches.has('p:'+e.pointerId))removePointer(e.pointerId)},true);
let audio,osc,volume,filter;
function audioInit(){if(muted)return;try{if(!audio){audio=new (window.AudioContext||window.webkitAudioContext)();osc=audio.createOscillator();filter=audio.createBiquadFilter();filter.type='lowpass';filter.frequency.value=180;volume=audio.createGain();volume.gain.value=0;osc.type='sawtooth';osc.connect(filter);filter.connect(volume);volume.connect(audio.destination);osc.start()}if(audio.state==='suspended')audio.resume().catch(()=>{})}catch{}}
function beep(freq=120,d=.16){if(!audio||muted)return;try{const o=audio.createOscillator(),a=audio.createGain(),t=audio.currentTime;o.type='triangle';o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(Math.max(35,freq/3),t+d);a.gain.setValueAtTime(.13,t);a.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(a);a.connect(audio.destination);o.start();o.stop(t+d)}catch{}}
$('sound').onclick=()=>{muted=!muted;$('sound').textContent=muted?'SOUND OFF':'SOUND ON';if(!muted)audioInit()};
$('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if($('game').requestFullscreen)await $('game').requestFullscreen();else flash('FULLSCREEN NOT SUPPORTED')}catch{flash('FULLSCREEN NOT AVAILABLE')}};
const colors=['#e16c51','#3eacbe','#b994d5','#d8a943','#9da7a9','#79b67a','#ce7d9f'];
const roadCenter=z=>(16*Math.sin(z/143)+11*Math.sin(z/69)+7*Math.sin(z/245))*(routeNow()?.curve||1);
const roadHill=z=>1.1*Math.sin(z/110)+1.8*Math.sin(z/260);
const lanes=[-4.05,-1.35,1.35,4.05];
let garageBike=RF.profile.bike;
const menuModes=['menu','garage','career'];
const isMenu=()=>menuModes.includes(mode);
const routeNow=()=>isMenu()?RF.route():state.route;
const MOVES={punch:{damage:37,cooldown:.55,duration:.33,reach:2,longitudinal:4.8,slow:.78,heat:13},kick:{damage:54,cooldown:.94,duration:.46,reach:2.55,longitudinal:4.4,slow:.61,heat:20}};
const RIVAL_PROFILES=[
 {name:'DUST',style:'Brawler',pace:.32,aggression:.96,lane:1.35,handling:1},
 {name:'VEX',style:'Sprinter',pace:.96,aggression:.24,lane:4.05,handling:1.3},
 {name:'EMBER',style:'Blocker',pace:.54,aggression:.78,lane:1.35,handling:1.05},
 {name:'MAVERICK',style:'All-rounder',pace:.68,aggression:.56,lane:4.05,handling:1.2},
 {name:'GHOST',style:'Evasive',pace:.82,aggression:.12,lane:1.35,handling:1.55},
 {name:'JINX',style:'Trickster',pace:.48,aggression:.72,lane:4.05,handling:1.35},
 {name:'ROOK',style:'Heavyweight',pace:.18,aggression:.88,lane:1.35,handling:.85}
];
function makeRival(i,route){const profile=RIVAL_PROFILES[i];return {type:'rival',x:i%2?3.7:.7,z:16+i*9,speed:0,target:lerp(route.rivalMin,route.rivalMax,profile.pace)+rand(-3,3),color:colors[i],name:profile.name,profile,health:100,phase:rand(0,7),hit:0,targetX:profile.lane,aiTimer:0,windup:0,swing:0,attackDir:0,attackWait:rand(.5,2)}}
function traffic(z){let lane=Math.floor(rand(0,4));return {type:'car',x:lanes[lane],z,speed:lane<2?-rand(58,102):rand(64,109),color:choose(['#d1d4ca','#607481','#a35842','#795f4d','#426e85','#9d9c83']),width:rand(1.65,2.05)}}
// Recover gradually after three seconds without taking any fresh damage.
const RECOVERY={delay:3,riderRate:8,bikeRate:6};
function newState(){const route=RF.route(),machine=RF.stats();return {route,machine,challenge:RF.challenge(),peakSpeed:0,radarLastDraw:-Infinity,z:0,x:2.4,vx:0,speed:0,hp:100,bike:100,lastDamage:-Infinity,healing:false,repairing:false,healedHP:0,repairedBike:0,nitro:100,heat:0,time:0,countdown:3,rank:8,takedowns:0,collision:0,attack:0,attackDir:0,attackCooldown:0,attackType:'punch',technique:'punch',hits:0,combo:0,comboTimer:0,bestCombo:0,crashTimer:0,crashDuration:1.45,crashDir:1,crashes:0,pulse:0,flash:0,shake:0,notice:'',noticeTime:0,enemyTimer:0,police:null,rivals:Array.from({length:7},(_,i)=>makeRival(i,route)),cars:Array.from({length:route.traffic},(_,i)=>traffic(140+i*51)),particles:[]}}
state=newState();
function section(name){gameRoot.classList.toggle('playing',mode==='race');$('pause').disabled=!['race','paused'].includes(mode);['menu','results','paused','garage','career'].forEach(n=>$(n).classList.toggle('hidden',n!==name));$('hud').classList.toggle('hidden',isMenu());$('touch').classList.toggle('hidden',mode!=='race');$('wallet').classList.toggle('hidden',mode==='race'||mode==='paused');refreshMenu()}
function start(){clearInput();state=newState();mode='race';section('');updateTechnique();audioInit();$('hudRoute').textContent=state.route.name.toUpperCase();flash(state.route.name.toUpperCase(),1.3);hud()}
function home(){clearInput();state=newState();mode='menu';section('menu')}
function togglePause(){if(mode==='garage'||mode==='career'){home();return}if(mode==='race'){mode='paused';clearInput();section('paused')}else if(mode==='paused'){mode='race';section('');audioInit()}}
$('start').onclick=start;$('retry').onclick=start;$('home').onclick=home;$('quit').onclick=home;$('pause').onclick=togglePause;$('resume').onclick=togglePause;
function updateTechnique(){const kick=state.technique==='kick';$('moveToggle').innerHTML=kick?'KICK <span>↔ PUNCH</span>':'PUNCH <span>↔ KICK</span>';$('moveToggle').setAttribute?.('aria-pressed',String(kick));$('moveToggle').setAttribute?.('aria-label',kick?'Switch to punch':'Switch to kick');$('strikeLLabel').textContent=$('strikeRLabel').textContent=kick?'KICK':'PUNCH'}
function toggleTechnique(){if(mode==='race'){state.technique=state.technique==='punch'?'kick':'punch';updateTechnique()}}
$('moveToggle').onclick=toggleTechnique;
$('moveToggle').addEventListener('touchstart',e=>{if(mode==='race'){e.preventDefault();toggleTechnique()}},{passive:false});
function flash(msg,d=1.6){state.notice=msg;state.noticeTime=d}
function finish(failed=false){if(mode!=='race')return;mode='result';clearInput();const reward=RF.complete({routeId:state.route.id,rank:state.rank,time:state.time,takedowns:state.takedowns,condition:state.bike,failed,bestCombo:state.bestCombo,challengeId:state.challenge.id,peakSpeed:state.peakSpeed,hits:state.hits,crashes:state.crashes});section('results');
 $('resultTitle').textContent=failed?'RIDE OVER':state.rank===1?'RACE WINNER':'RACE FINISHED';$('resultBody').textContent=failed?'Your rider or bike took too much damage. Try another run.':state.rank===1?'First across the finish line.':'You made it through '+state.route.name+'.';
 $('resultRank').textContent=state.rank+' / 8';$('resultTime').textContent=state.time.toFixed(1)+' s';$('resultHits').textContent=state.takedowns;
 $('combatReport').textContent=state.hits+' successful strikes · Best combo ×'+state.bestCombo+' · '+state.crashes+' crashes';
 $('challengeReport').textContent=reward.challenge?'CHALLENGE COMPLETE · +'+reward.challenge+' CR':failed?'CHALLENGE NOT AWARDED · DNF':'CHALLENGE MISSED · '+state.challenge.label.toUpperCase();$('challengeReport').classList.toggle('completed',!!reward.challenge);
 $('recoveryReport').textContent=state.healedHP>0||state.repairedBike>0?'Auto recovery: +'+Math.round(state.healedHP)+' rider / +'+Math.round(state.repairedBike)+' bike points':'';
 $('resultReward').textContent='+ '+reward.total.toLocaleString()+' CR';
 $('rewardBreakdown').textContent=failed?'No race rewards for a DNF.':'Prize '+reward.prize+' · Combat '+reward.combat+' · Condition '+reward.condition+(reward.bonus?' · Qualification '+reward.bonus:'')+(reward.combo?' · Combo '+reward.combo:'')+(reward.challenge?' · Challenge '+reward.challenge:'');
 $('rewardUnlock').textContent=reward.unlocked?'NEW ROUTE UNLOCKED — open Career to race it.':reward.qualified?'Route qualified.':failed?'':'Finish in the top '+state.route.qualify+' to qualify.';
 if(!RF.persistent)$('rewardUnlock').textContent+=' Progress is not saved in this browser.';
}
function burst(x,z,count=12,color='#ffd48b'){
 const s=state;for(let i=0;i<count&&s.particles.length<80;i++)s.particles.push({x,z,y:rand(.4,1.3),vx:rand(-3,3),vz:rand(-3,3),vy:rand(1,4),life:rand(.2,.5),color});
}
function registerDamage(s){s.lastDamage=s.time;s.healing=false;s.repairing=false}
function recoverVitals(s,dt){
 s.healing=false;s.repairing=false;
 if(s.crashTimer>0||s.hp<=0||s.bike<=0)return;
 // Credit only the part of this simulation step after the damage-free delay.
 const eligible=clamp(s.time-s.lastDamage-RECOVERY.delay,0,dt);
 if(eligible<=0)return;
 const hpBefore=s.hp,bikeBefore=s.bike;
 s.hp=Math.min(100,s.hp+RECOVERY.riderRate*eligible);
 s.bike=Math.min(100,s.bike+RECOVERY.bikeRate*eligible);
 s.healedHP+=s.hp-hpBefore;s.repairedBike+=s.bike-bikeBefore;
 s.healing=s.hp>hpBefore;s.repairing=s.bike>bikeBefore;
}
function hurt(h,b,slow,notice){
 const s=state;if(s.collision>0||s.crashTimer>0)return;registerDamage(s);
 s.hp=clamp(s.hp-h/Math.sqrt(s.machine.armor),0,100);s.bike=clamp(s.bike-b/s.machine.armor,0,100);s.speed*=slow;s.collision=.72;s.shake=.33;s.flash=.35;s.combo=0;s.comboTimer=0;flash(notice);beep(75,.25);burst(s.x,s.z+8);
 if(h>=22||b>=30){s.crashTimer=s.crashDuration;s.crashDir=s.vx<-.1?-1:s.vx>.1?1:(s.x<0?-1:1);s.crashes++;s.vx=0;s.attack=0;s.attackCooldown=0;s.speed=Math.min(s.speed,45);flash('CRASH — RECOVERING',s.crashDuration);burst(s.x,s.z+8,16,'#ffc5a0')}
}
function attackTarget(dir,kind){
 const s=state,m=MOVES[kind];return [...s.rivals,...(s.police?[s.police]:[])].filter(r=>r.health>0&&Math.abs(r.z-s.z-8)<m.longitudinal&&Math.sign(r.x-s.x)===dir&&Math.abs(r.x-s.x)<m.reach).sort((a,b)=>Math.hypot(a.x-s.x,(a.z-s.z-8)*.5)-Math.hypot(b.x-s.x,(b.z-s.z-8)*.5))[0];
}
function strike(dir,kind='punch'){
 const s=state,m=MOVES[kind];if(!m||s.attackCooldown>0||s.crashTimer>0||s.countdown>0)return;
 s.attack=m.duration;s.attackCooldown=m.cooldown;s.attackType=kind;s.attackDir=dir;beep(kind==='kick'?126:180,.1);
 const r=attackTarget(dir,kind);
 if(r){r.health=clamp(r.health-m.damage,0,100);r.speed*=m.slow;r.hit=.55;r.windup=0;r.swing=0;r.attackWait=1.25;r.x=clamp(r.x+dir*(kind==='kick'?.78:.42),-5,5);s.heat=clamp(s.heat+m.heat,0,100);s.nitro=clamp(s.nitro+9,0,100);s.pulse=.23;s.hits++;s.combo++;s.comboTimer=3;s.bestCombo=Math.max(s.bestCombo,s.combo);burst(r.x,r.z,kind==='kick'?18:9);beep(68,.21);
  if(r.health===0){s.takedowns++;flash(r.type==='police'?'PURSUER DOWN':r.name+' TAKEDOWN!')}else flash(kind==='kick'?'POWER KICK!':'CLEAN PUNCH!');
 }else{s.combo=0;s.comboTimer=0;flash('OUT OF RANGE',.55)}
}
function chooseRivalLane(r,s){
 const profile=r.profile,playerZ=s.z+8,near=Math.abs(playerZ-r.z)<18;
 const candidates=[...lanes];if(near&&profile.aggression>.5)candidates.push(clamp(s.x+(r.x>=s.x?1.5:-1.5),-4.7,4.7));
 let best=r.targetX,score=Infinity;
 for(const x of candidates){
  let cost=Math.abs(x-r.x)*.22+Math.abs(x-profile.lane)*.13+(x<0?.58:0);
  for(const c of s.cars){let dz=c.z-r.z;if(dz> -5&&dz<(c.speed<0?72:38)&&Math.abs(x-c.x)<c.width*.5+.48)cost+=12*(1-Math.max(0,dz)/(c.speed<0?80:48))}
  for(const other of s.rivals){if(other!==r&&other.health>0&&Math.abs(other.z-r.z)<12&&Math.abs(x-other.x)<1.25)cost+=3.5}
  if(near){const distance=Math.abs(x-s.x);if(r.name==='GHOST')cost+=distance<2.55?5:0;else if(profile.aggression>.5)cost+=Math.abs(distance-1.45)*profile.aggression*.8;else if(distance<1)cost+=2}
  if(cost<score){score=cost;best=x}
 }
 return best;
}
function updateRival(r,s,dt){
 r.hit=Math.max(0,r.hit-dt);r.swing=Math.max(0,r.swing-dt);r.attackWait=Math.max(0,r.attackWait-dt);r.aiTimer-=dt;
 if(r.health<=0){r.windup=0;r.speed=lerp(r.speed,0,Math.min(1,dt*1.9));r.x=lerp(r.x,r.x<0?-6.1:6.1,dt*.9);r.z+=r.speed/3.6*dt;return}
 if(r.aiTimer<=0){r.targetX=chooseRivalLane(r,s);r.aiTimer=.28+rand(0,.18)}
 const blocked=s.cars.some(c=>c.z-r.z>0&&c.z-r.z<19&&Math.abs(c.x-r.x)<c.width*.5+.45);
 const target=r.target*(blocked?.70:r.hit>0?.87:1);
 r.speed=lerp(r.speed,target,Math.min(1,dt*(r.hit>0?.55:.68)));r.z+=r.speed/3.6*dt;
 r.x=lerp(r.x,r.targetX,Math.min(1,dt*1.1*r.profile.handling));
 const dz=Math.abs(r.z-s.z-8),dx=Math.abs(r.x-s.x);
 if(dz<2.3&&dx<.72&&s.speed>14){hurt(6,6,.84,'RIDER CONTACT');r.x=clamp(r.x+(r.x>=s.x?.6:-.6),-4.9,4.9)}
 if(r.hit>0||s.crashTimer>0){r.windup=0;return}
 if(r.windup>0){r.windup-=dt;if(r.windup<=0){r.windup=0;r.swing=.33;r.attackWait=1.5+rand(0,1);if(dz<3.8&&dx<1.9&&dx>.3){hurt(9,3,.91,r.name+' STRIKE');burst(s.x,s.z+8,6)}}}
 else if(r.attackWait<=0&&dz<3.5&&dx>.5&&dx<1.85&&Math.random()<dt*(.6+r.profile.aggression*2.2)){r.windup=.39;r.attackDir=Math.sign(s.x-r.x);flash(r.name+' WINDING UP',.4)}
}
function update(dt){const s=state;
 if(s.countdown>0){const prev=Math.ceil(s.countdown);s.countdown=Math.max(0,s.countdown-dt);if(Math.ceil(s.countdown)!==prev)beep(s.countdown===0?460:300,.16);if(s.countdown===0)flash('GO!',.9);return}
 s.time+=dt;s.collision=Math.max(0,s.collision-dt);s.attack=Math.max(0,s.attack-dt);s.attackCooldown=Math.max(0,s.attackCooldown-dt);s.noticeTime=Math.max(0,s.noticeTime-dt);s.shake=Math.max(0,s.shake-dt);s.flash=Math.max(0,s.flash-dt);s.pulse=Math.max(0,s.pulse-dt);s.comboTimer=Math.max(0,s.comboTimer-dt);if(!s.comboTimer)s.combo=0;
 for(const p of s.particles){p.life-=dt;p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=p.vy*dt;p.vy-=12*dt} s.particles=s.particles.filter(p=>p.life>0&&p.y>=0);
 const recovering=s.crashTimer>0;if(recovering){s.crashTimer=Math.max(0,s.crashTimer-dt);s.collision=Math.max(s.collision,.3);s.speed=Math.max(0,s.speed-48*dt);s.vx=0;if(!s.crashTimer)flash('BACK ON THE BIKE',.9)}
 const boosting=!recovering&&input('nitro')&&s.nitro>0&&s.speed>28&&input('gas'),max=(s.machine.speed+(boosting?48:0))*(.72+.28*s.bike/100);
 if(recovering){}else if(input('brake'))s.speed-=118*dt;else if(input('gas'))s.speed+= (s.machine.accel+(boosting?27:0))*(1-.42*s.speed/(s.machine.speed+50))*dt;else s.speed-=18*dt;
 if(boosting)s.nitro-=24*dt;else s.nitro+=2.5*dt;s.nitro=clamp(s.nitro,0,100);s.speed=clamp(s.speed,0,s.machine.speed+48);if(s.speed>max)s.speed=Math.max(max,s.speed-80*dt);s.peakSpeed=Math.max(s.peakSpeed,s.speed);
 let steer=recovering?0:(input('right')?1:0)-(input('left')?1:0);let desired=steer*(1.4+3.8*s.speed/200)*s.machine.handling;
 s.vx=lerp(s.vx,desired,Math.min(1,dt*8));s.x=clamp(s.x+s.vx*dt,-6.7,6.7);
 if(Math.abs(s.x)>5.4){s.speed=Math.max(0,s.speed-49*dt);if(s.speed>40){s.bike=clamp(s.bike-2.8*dt,0,100);registerDamage(s);flash('SOFT SHOULDER',.25)}}
 s.z+=s.speed/3.6*dt;
 if(!recovering){if(input('punchL'))strike(-1,'punch');else if(input('punchR'))strike(1,'punch');else if(input('kickL'))strike(-1,'kick');else if(input('kickR'))strike(1,'kick');else if(input('hitL'))strike(-1,s.technique);else if(input('hitR'))strike(1,s.technique)}
 let police=s.police;
 for(const r of s.rivals)updateRival(r,s,dt);
 for(const car of s.cars){car.z+=car.speed/3.6*dt;if(car.z<s.z-35)Object.assign(car,traffic(s.z+rand(320,550)));if(car.z>s.z+700)Object.assign(car,traffic(s.z+rand(240,400)));if(Math.abs(car.z-s.z-8)<2.9&&Math.abs(car.x-s.x)<car.width*.5+.35&&s.speed>8)hurt(car.speed<0?30:12,car.speed<0?37:19,car.speed<0?.28:.53,car.speed<0?'HEAD-ON CRASH!':'TRAFFIC COLLISION')}
 s.heat=clamp(s.heat+(s.speed>162?3.2:-1)*dt,0,100);
 if(s.heat>=48&&!police){s.police=police={type:'police',x:3,z:s.z-13,speed:s.speed+12,target:198,color:'#41658a',health:100,hit:0};flash('POLICE PURSUIT!',2.5);beep(390,.35)}
 if(police){police.hit=Math.max(0,police.hit-dt);police.speed=lerp(police.speed,police.health>0?clamp((s.z+8-police.z)*4+s.speed,60,211):15,dt*1.5);police.z+=police.speed/3.6*dt;police.x=lerp(police.x,clamp(s.x+.95,-4.7,4.7),dt*.9);if(police.health>0&&Math.abs(police.z-s.z-8)<3&&Math.abs(police.x-s.x)<1.3&&Math.random()<dt*.8)hurt(8,4,.91,'POLICE RAM');if(police.health===0||police.z<s.z-85||s.heat<13){s.police=null;s.heat=12;flash('PURSUIT LOST')}}
 s.rank=1+s.rivals.filter(r=>r.health>0&&r.z>s.z+8).length;
 if(s.hp<=0||s.bike<=0){finish(true);return}
 recoverVitals(s,dt);
 if(s.z+8>=s.route.length)finish();
}
// Short-range road-relative radar: 100 m ahead, 42 m behind.
function radarContacts(s){
 const playerZ=s.z+8;
 return [...s.cars,...s.rivals,...(s.police?[s.police]:[])].filter(o=>(o.health===undefined||o.health>0)&&o.z-playerZ>=-42&&o.z-playerZ<=100).map(o=>({type:o.type,x:o.x,dz:o.z-playerZ,speed:o.speed,width:o.width||.8,name:o.name}));
}
function radarThreat(s,contacts=radarContacts(s)){
 const threats=[];
 for(const o of contacts){
  const ahead=o.dz>0,closing=(ahead?s.speed-o.speed:o.speed-s.speed)/3.6;
  if(closing<=0||Math.abs(o.x-s.x)>(o.type==='car'?o.width*.5+.65:1.65))continue;
  const time=Math.abs(o.dz)/closing;if(time>2.8)continue;
  const label=o.type==='police'?'POLICE '+(ahead?'AHEAD':'BEHIND'):o.type==='car'?(o.speed<0&&ahead?'ONCOMING CAR':ahead?'TRAFFIC AHEAD':'CAR BEHIND'):(ahead?'RIVAL AHEAD':'RIVAL BEHIND');
  threats.push({label,time});
 }
 threats.sort((a,b)=>a.time-b.time);return threats[0]||null;
}
function drawRadar(s,contacts){
 const cv=$('radarCanvas'),ctx=cv.getContext('2d'),w=160,h=100,px=x=>80+x*9.7,py=dz=>66-dz*(dz>=0?.57:.7);
 ctx.clearRect(0,0,w,h);ctx.fillStyle='#101c25';ctx.fillRect(0,0,w,h);ctx.fillStyle='#26343d';ctx.fillRect(px(-5.4),0,10.8*9.7,h);
 for(const lane of [-5.4,-2.7,0,2.7,5.4]){ctx.strokeStyle=lane===0?'#ad9361':'#7b8d944d';ctx.lineWidth=lane===0?1.5:1;ctx.setLineDash(lane===0||Math.abs(lane)===5.4?[]:[4,4]);ctx.beginPath();ctx.moveTo(px(lane),0);ctx.lineTo(px(lane),h);ctx.stroke()}ctx.setLineDash([]);
 ctx.fillStyle='#b8c1bf';ctx.font='8px Arial';ctx.textAlign='left';ctx.fillText('AHEAD',3,9);ctx.fillText('REAR',3,96);
 for(const o of contacts){const x=px(clamp(o.x,-6.7,6.7)),y=py(o.dz);if(o.type==='car'){
  ctx.fillStyle=o.speed<0?'#fa806b':'#ffbf75';ctx.fillRect(x-3,y-4,6,8);if(o.speed<0){ctx.fillStyle='#101c25';ctx.fillRect(x-2,y+2,4,1)}
 }else{ctx.fillStyle=o.type==='police'?'#b39bff':'#63c8e7';ctx.beginPath();ctx.arc(x,y,3.3,0,Math.PI*2);ctx.fill()}}
 // The player is white and stays at their actual lane, not at the center.
 let x=px(s.x),y=py(0);ctx.fillStyle='#fff3df';ctx.strokeStyle='#101c25';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(x,y-6);ctx.lineTo(x+5,y+5);ctx.lineTo(x,y+2);ctx.lineTo(x-5,y+5);ctx.closePath();ctx.fill();ctx.stroke();
}
function updateChallengeHUD(s){
 const c=s.challenge,met=RF.challengeMet(c,s),failed=c.id==='clean'&&s.crashes>0;
 $('challengeTitle').textContent=c.label;
 $('challengeReward').textContent='+'+c.reward+' CR';
 $('challengeProgress').textContent=c.id==='speed'?Math.min(c.target,Math.floor(s.peakSpeed))+' / '+c.target+' km/h':c.id==='combat'?Math.min(c.target,s.hits)+' / '+c.target+' hits':failed?'CRASH DETECTED':'NO MAJOR CRASHES';
 $('challengeProgress').classList.toggle('met',met&&c.id!=='clean');$('challengeProgress').classList.toggle('failed',failed);
}
function hud(){const s=state;$('rank').textContent=s.rank;$('distance').textContent=(Math.max(0,s.route.length-s.z-8)/1000).toFixed(2)+' KM LEFT';$('progress').style.width=clamp((s.z+8)/s.route.length*100,0,100)+'%';$('speed').textContent=Math.round(s.speed);$('speedbar').style.width=s.speed/(s.machine.speed+48)*100+'%';for(const [id,n] of [['hp',s.hp],['bike',s.bike],['nitro',s.nitro]]){$(id).style.width=n+'%';$(id+'Text').textContent=Math.round(n)+'%'}$('heat').textContent=s.police?'⚠ POLICE PURSUIT':s.heat>28?'HEAT '+Math.round(s.heat)+'%':'';$('countdown').textContent=s.countdown>0?Math.ceil(s.countdown):'';$('status').textContent=s.noticeTime>0?s.notice:s.countdown>0?'GET READY':s.route.name.toUpperCase();
 const damaged=s.hp<100||s.bike<100,wait=Math.max(0,RECOVERY.delay-(s.time-s.lastDamage));
 $('autoRecovery').textContent=!damaged||s.countdown>0?'':s.crashTimer>0?'RECOVERING FROM CRASH':wait>0?'AUTO HEAL IN '+Math.ceil(wait)+'s':s.healing&&s.repairing?'HEALING + REPAIRING':s.healing?'RIDER HEALING':s.repairing?'BIKE REPAIRING':'AUTO RECOVERY';
 $('autoRecovery').classList.toggle('active',s.healing||s.repairing);
 $('hp').classList.toggle('regenerating',s.healing);$('bike').classList.toggle('regenerating',s.repairing);
 const contacts=radarContacts(s),threat=s.countdown>0?null:radarThreat(s,contacts);
 $('radarWarning').textContent=threat?threat.label:'NO NEAR THREAT';
 $('radarWarning').classList.toggle('warning',!!threat);
 if(worldTime-s.radarLastDraw>=.09){drawRadar(s,contacts);s.radarLastDraw=worldTime}
 updateChallengeHUD(s);
 $('combatIndicator').classList.toggle('hidden',s.countdown>0);const move=MOVES[s.attackCooldown>0?s.attackType:s.technique],ready=clamp(1-s.attackCooldown/move.cooldown,0,1);
 $('combatReady').textContent=s.crashTimer>0?'RECOVERING':s.attackCooldown>0?s.attackType.toUpperCase()+' COOLDOWN':attackTarget(-1,s.technique)?'TARGET LEFT':attackTarget(1,s.technique)?'TARGET RIGHT':s.technique.toUpperCase()+' READY';
 $('combatIndicator').classList.toggle('target',s.crashTimer===0&&s.attackCooldown===0&&!!(attackTarget(-1,s.technique)||attackTarget(1,s.technique)));$('combatIndicator').classList.toggle('cooling',s.crashTimer>0||s.attackCooldown>0);
 $('combatFill').style.transform='scaleX('+(s.crashTimer>0?1-s.crashTimer/s.crashDuration:ready)+')';$('comboLabel').textContent=s.combo>=2?'COMBO ×'+s.combo:'';
}
function poly(points,fill,stroke=null,line=1){g.beginPath();for(let i=0;i<points.length;i++){const p=points[i];if(i)g.lineTo(p[0],p[1]);else g.moveTo(p[0],p[1])}g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=line;g.stroke()}}
function ellipse(x,y,rx,ry,c){g.beginPath();g.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,Math.PI*2);g.fillStyle=c;g.fill()}
function seg(x1,y1,x2,y2,c,w){g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke()}
function hash(n){let t=Math.sin(n*119.43+87.56)*43758.5453;return t-Math.floor(t)}
let cameraZ=0,cameraX=0,cameraSlope=0,horizon=0,focal=0;const HEIGHT=3.0,CHASE_DISTANCE=8;
// Road-relative perspective aims down the local road tangent, not along a fixed world axis.
// The rider is the optical target at all steering positions, including the menu preview.
function setChaseCamera(z,laneX,shake=0){
 cameraZ=z-CHASE_DISTANCE;
 cameraSlope=(roadCenter(z+1)-roadCenter(z-1))/2;
 cameraX=roadCenter(z)+laneX-cameraSlope*CHASE_DISTANCE;
 horizon=H*(W/H<.8?.43:.39)+shake;
 focal=H*(W/H<.8?.73:.92);
}
function point(x,y,z){const dz=Math.max(.15,z-cameraZ),k=focal/dz;return [W*.5+(x-cameraX-cameraSlope*dz)*k,horizon+(HEIGHT+roadHill(cameraZ)-y-roadHill(z))*k,k]}
function roadPoint(z,offset=0,y=0){return point(roadCenter(z)+offset,y,z)}
const themes={
 canyon:{sky:['#638991','#d3a786','#eec795','#d59d68'],mount:['#8d8f89','#ad8875','#bb8768'],sand:['#c29767','#c49b6d'],shoulder:['#b58351','#bb8b58'],rock:['#a96b4c','#d09264','#8f5746','#bc7f58'],road:['#353d40','#394244'],light:'#fff0b4'},
 ridge:{sky:['#6b738e','#ad8292','#ecad83','#b17e68'],mount:['#887a8e','#9d727e','#b18376'],sand:['#b17b69','#b58370'],shoulder:['#9c685b','#a86f60'],rock:['#8e5c65','#c28580','#714d58','#ad7673'],road:['#35383f','#3b4149'],light:'#ffd3a5'},
 night:{sky:['#111f36','#304460','#586580','#354853'],mount:['#2b3b56','#364955','#425460'],sand:['#41505a','#455560'],shoulder:['#293943','#30414b'],rock:['#334752','#4e6471','#293944','#536774'],road:['#222d36','#27323a'],light:'#e4edf1'}
};
const palette=()=>themes[routeNow().theme]||themes.canyon;
function sky(){const p=palette();const grad=g.createLinearGradient(0,0,0,H*.75);grad.addColorStop(0,p.sky[0]);grad.addColorStop(.39,p.sky[1]);grad.addColorStop(.73,p.sky[2]);grad.addColorStop(1,p.sky[3]);g.fillStyle=grad;g.fillRect(0,0,W,H);let sx=W*.78,sy=H*.21;const glow=g.createRadialGradient(sx,sy,4,sx,sy,H*.31);glow.addColorStop(0,p.light+'88');glow.addColorStop(1,p.light+'00');g.fillStyle=glow;g.fillRect(0,0,W,H*.65);ellipse(sx,sy,H*.048,H*.048,p.light);
 for(let layer=0;layer<3;layer++){let pts=[[0,H]];let base=horizon+H*(layer*.025-.005);for(let x=-W*.15;x<=W*1.2;x+=W*.045){let xx=x/W,shift=cameraZ*(.00018+layer*.00013);let v=Math.abs(Math.sin(xx*12+shift+layer*2))*0.07+Math.abs(Math.sin(xx*28+shift*1.8+layer))*.045;pts.push([x,base-H*v-H*(.02+layer*.026)])}pts.push([W*1.2,H]);poly(pts,p.mount[layer])}
}
function strip(a,b,l,r,color){b+=.07;let p=roadPoint(a,l),q=roadPoint(a,r),u=roadPoint(b,l),v=roadPoint(b,r);poly([p,q,v,u],color)}
function sceneRoad(){const p=palette(),step=3,start=Math.floor(cameraZ/step)*step,far=start+390;for(let z=far;z>cameraZ+2.5;z-=step){let a=Math.max(cameraZ+2.4,z-step),b=z;let n=Math.floor(z/step),alt=(Math.floor(n/4)%2===0);
 strip(a,b,-100,100,p.sand[alt?0:1]);strip(a,b,-6.5,6.5,p.shoulder[alt?0:1]);strip(a,b,-5.4,5.4,p.road[alt?0:1]);
 for(const edge of [-5.15,5.15])strip(a,b,edge-.045,edge+.045,'#e6caa0');
 for(const edge of [-2.7,2.7])if(Math.floor(n/2)%2===0)strip(a,b,edge-.034,edge+.034,'#d8d7c4');
 strip(a,b,-.095,-.025,'#e7ad60');strip(a,b,.025,.095,'#e7ad60');}
}
function finishLine(){const z=routeNow().length;if(z-cameraZ<3||z-cameraZ>250)return;for(let i=0;i<12;i++){const l=-5.4+i*.9;strip(z,z+.65,l,l+.9,i%2?'#252d30':'#f9ead7');strip(z+.65,z+1.3,l,l+.9,i%2?'#f9ead7':'#252d30')}const a=roadPoint(z,-5.6,0),b=roadPoint(z,5.6,0),c=roadPoint(z,-5.6,3.9),d=roadPoint(z,5.6,3.9);seg(a[0],a[1],c[0],c[1],'#d9cdb3',Math.max(1,c[2]*.09));seg(b[0],b[1],d[0],d[1],'#d9cdb3',Math.max(1,d[2]*.09));const e=roadPoint(z,-5.6,3.15),f=roadPoint(z,5.6,3.15);poly([c,d,f,e],'#17242b','#e7cfad',1);g.fillStyle='#fff2de';g.font='900 '+Math.max(6,c[2]*.48)+'px Arial';g.textAlign='center';g.fillText('FINISH',(c[0]+d[0])/2,(c[1]+e[1])/2+c[2]*.13)}
function mountainProp(z,side,i){const colors=palette().rock;const radius=1.7+hash(i+10)*3.5;let off=side*(8+radius+hash(i+59)*18),p=roadPoint(z,off),x=p[0],y=p[1],k=p[2],r=radius*k,h=(2+hash(i+43)*6)*k;if(x<-r*3||x>W+r*3)return;let a=[[x-r,y],[x-r*.7,y-h*.65],[x-r*.25,y-h],[x+r*.47,y-h*.9],[x+r*.9,y-h*.37],[x+r,y]];poly(a,colors[0]);poly([[x-r,y],[x-r*.7,y-h*.65],[x-r*.25,y-h],[x+r*.12,y-h*.43],[x+r*.2,y]],colors[1]);poly([[x+r*.12,y-h*.43],[x+r*.47,y-h*.9],[x+r*.9,y-h*.37],[x+r,y],[x+r*.2,y]],colors[2]);seg(x-r*.72,y-h*.48,x+r*.75,y-h*.37,colors[3],Math.max(.6,k*.05));}
function cactus(z,side,i){const p=roadPoint(z,side*(7+hash(i+19)*5)),x=p[0],y=p[1],k=p[2],h=k*(1.1+hash(i+17)*1.1);if(x<-40||x>W+40)return;ellipse(x,y,h*.29,h*.06,'#835e45');seg(x,y,x,y-h,'#416b53',Math.max(.8,h*.13));seg(x,y-h*.42,x-h*.24,y-h*.49,'#416b53',Math.max(.8,h*.1));seg(x-h*.24,y-h*.49,x-h*.24,y-h*.77,'#416b53',Math.max(.8,h*.1));seg(x,y-h*.55,x+h*.27,y-h*.66,'#507c5c',Math.max(.8,h*.09));seg(x+h*.27,y-h*.65,x+h*.27,y-h*.9,'#507c5c',Math.max(.8,h*.09))}
function post(z,side){let p=roadPoint(z,side*5.95),x=p[0],y=p[1],k=p[2];seg(x,y,x,y-k*.76,'#d7c9ae',Math.max(.9,k*.12));seg(x,y-k*.56,x,y-k*.72,'#b13d32',Math.max(.8,k*.13))}
function bikeDraw(obj,player=false){const p=roadPoint(obj.z,obj.x),x=p[0],y=p[1],k=p[2], lean=player?clamp(state.vx/6,-.55,.55)+(state.crashTimer>0?state.crashDir*.95*Math.sin(Math.PI*state.crashTimer/state.crashDuration):0):Math.sin(obj.z/50+(obj.phase||0))*.1;
 if(x<-k*3||x>W+k*3||k<.3)return;
 ellipse(x,y+2,k*.55,k*.12,'#15202370');
 g.save();g.translate(x,y);g.scale(k,k);g.rotate(lean);
 let col=obj.color,dead=obj.health===0,model=obj.model||'street';if(model==='cruiser')g.scale(1.12,.94);else if(model==='sport'||model==='super')g.scale(.97,1.02);if(dead)g.rotate(.6);
 // rear tyre, exhaust and alloy swingarm
 ellipse(0,-.28,model==='super'?.27:model==='cruiser'?.25:.22,.33,'#141b20');ellipse(0,-.28,.12,.21,'#5b6668');ellipse(0,-.28,.075,.18,'#222c32');poly([[-.3,-.44],[.3,-.44],[.21,-.78],[-.21,-.78]],'#252e34');seg(-.31,-.59,-.25,-.25,'#a8ada4',.105);seg(.31,-.58,.25,-.25,'#a8ada4',.105);
 poly([[-.38,-.83],[-.21,-1.02],[.21,-1.02],[.38,-.83],[.23,-.55],[-.23,-.55]],col,'#171f25',.025);
 if(model==='sport'||model==='super'){poly([[-.42,-.86],[-.23,-1.07],[.23,-1.07],[.42,-.86],[.22,-.56],[-.22,-.56]],col,'#172129',.02);poly([[-.37,-.83],[-.23,-.91],[-.19,-.69],[-.27,-.66]],'#d6dde0');poly([[.37,-.83],[.23,-.91],[.19,-.69],[.27,-.66]],'#d6dde0')}else if(model==='cruiser'){seg(-.37,-.76,-.38,-.36,'#c0c6c5',.15);seg(.37,-.76,.38,-.36,'#c0c6c5',.15)}
 poly([[-.29,-.79],[.29,-.79],[.21,-.63],[-.21,-.63]],'#141e26');poly([[-.23,-.78],[.23,-.78],[.18,-.68],[-.18,-.68]],'#ff493e');
 poly([[-.13,-.52],[.13,-.52],[.11,-.42],[-.11,-.42]],'#e5d7ae');
 // rider legs, boots, sculpted jacket and shoulders
 const attackKind=player?state.attackType:'punch',strikeDir=player&&state.attack>0?state.attackDir:obj.swing>0?obj.attackDir:0;
 const extension=player&&state.attack>0?Math.sin(Math.PI*clamp(state.attack/MOVES[attackKind].duration,0,1)):obj.swing>0?Math.sin(Math.PI*obj.swing/.33):0;
 for(const d of [-1,1]){const ext=attackKind==='kick'&&strikeDir===d?extension:0;seg(d*.2,-.96,d*(.36+.88*ext),-.53-.23*ext,'#30383b',.18);seg(d*(.36+.88*ext),-.55-.23*ext,d*(.29+1.08*ext),-.47-.27*ext,'#141a20',.17)}
 poly([[-.29,-1.28],[-.19,-1.5],[.19,-1.5],[.3,-1.28],[.18,-.9],[-.18,-.9]],player?'#eee6d6':'#273941','#111a20',.025);
 poly([[-.19,-1.46],[.19,-1.46],[.23,-1.3],[-.23,-1.3]],col);poly([[-.11,-1.3],[.11,-1.3],[.07,-1.04],[-.07,-1.04]],player?col:'#53666a');
 if(player){poly([[-.11,-1.18],[.02,-1.18],[-.03,-1.09],[.1,-1.09],[-.07,-.94],[-.02,-1.06],[-.13,-1.06]],'#faad55')}
 for(const d of [-1,1]){const ext=attackKind==='punch'&&strikeDir===d?extension:0,wind=!player&&obj.windup>0&&obj.attackDir===d?.17:0;const ax=d*(.47+.39*ext+wind),ay=-1.1-.19*ext-.15*wind;seg(d*.25,-1.35,ax,ay,player?'#ded5c1':'#26333a',.16);seg(ax,ay,d*(.36+.67*ext+wind),-1-.29*ext-.15*wind,'#1a2329',.13)}
 // Rear shell, crown stripe and exhaust vent; no front-facing visor in chase view.
 ellipse(0,-1.65,.235,.26,'#18232a');ellipse(0,-1.67,.207,.223,col);
 poly([[-.185,-1.76],[-.11,-1.88],[-.038,-1.884],[-.04,-1.48],[-.12,-1.49],[-.18,-1.57]],player?'#f4e7cf':col);
 poly([[.185,-1.76],[.11,-1.88],[.038,-1.884],[.04,-1.48],[.12,-1.49],[.18,-1.57]],player?'#f4e7cf':col);
 poly([[-.036,-1.88],[.036,-1.88],[.05,-1.49],[-.05,-1.49]],player?'#e69a44':'#263a42');
 poly([[-.13,-1.58],[.13,-1.58],[.1,-1.51],[-.1,-1.51]],'#202a32');
 seg(-.105,-1.57,.105,-1.57,'#78868a',.018);seg(-.05,-1.8,.05,-1.8,'#fff1c9',.017);
 if(obj.type==='police'){ellipse(-.26,-.86,.1,.07,Math.sin(worldTime*15)>0?'#f7494e':'#6d4242');ellipse(.26,-.86,.1,.07,Math.sin(worldTime*15)<0?'#46b4ff':'#3a6983')}
 if(player&&!state.crashTimer&&input('nitro')&&input('gas')&&state.nitro>0&&state.speed>28&&mode==='race'){poly([[-.33,-.35],[-.23,-.35],[-.28,.3+Math.random()*.2]],'#73eaff');poly([[.23,-.35],[.33,-.35],[.28,.3+Math.random()*.2]],'#73eaff')}
 g.restore();
 if(!player&&obj.health>0&&k>12&&obj.type!=='police'){g.fillStyle='#171e26c7';g.fillRect(x-k*.5,y-k*2.18,k,Math.max(3,k*.055));g.fillStyle='#e5b463';g.fillRect(x-k*.5,y-k*2.18,k*obj.health/100,Math.max(3,k*.055));if(obj.windup>0){ellipse(x,y-k*2.43,k*.1,k*.1,'#ffc15d')}if(k>23&&obj.name){g.font='700 '+Math.min(13,k*.21)+'px Arial';g.textAlign='center';g.fillStyle='#fff2db';g.fillText(obj.name,x,y-k*2.25)}}
}
function carDraw(obj){const p=roadPoint(obj.z,obj.x),x=p[0],y=p[1],k=p[2],w=obj.width*.5;if(x<-k*2||x>W+k*2)return;g.save();g.translate(x,y);g.scale(k,k);ellipse(0,.01,w*1.14,.17,'#151c2266');
 for(const d of [-1,1])ellipse(d*w*.8,-.26,.17,.28,'#172127');poly([[-w,-.71],[-w*.7,-.86],[w*.7,-.86],[w,-.71],[w,-.28],[-w,-.28]],obj.color,'#172129',.025);poly([[-w*.79,-.79],[-w*.55,-1.33],[w*.54,-1.33],[w*.79,-.79]],obj.color,'#29383a',.025);poly([[-w*.59,-.86],[-w*.42,-1.26],[w*.42,-1.26],[w*.6,-.86]],'#283d46');poly([[-w*.56,-.91],[-w*.41,-1.24],[-w*.23,-1.24],[-w*.43,-.91]],'#8ba0a3');poly([[-w,-.46],[w,-.46],[w,-.29],[-w,-.29]],'#2c3436');for(const d of [-1,1])poly([[d*w*.9,-.65],[d*w*.59,-.65],[d*w*.59,-.49],[d*w*.9,-.49]],obj.speed<0?'#fff0ba':'#f95b48');poly([[-.18,-.44],[.18,-.44],[.18,-.32],[-.18,-.32]],'#dfd6af');g.restore()}
function render(){const s=state,menu=isMenu(),playerZ=(menu?worldTime*13:s.z)+CHASE_DISTANCE,playerX=menu?2.45:s.x;let shake=!menu&&s.shake>0?Math.sin(worldTime*105)*s.shake*8:0;setChaseCamera(playerZ,playerX,shake);sky();sceneRoad();if(!menu)finishLine();
 const drawables=[];for(let i=Math.floor(cameraZ/13);i<Math.floor((cameraZ+360)/13);i++){let z=i*13;if(z-cameraZ<3)continue;for(const side of [-1,1]){if(hash(i+side*30)>.37)drawables.push({z,draw:()=>mountainProp(z,side,i+side*400)});if(hash(i+side*14)>.46)drawables.push({z:z+1,draw:()=>cactus(z+1,side,i+side*120)});if(i%2===0)drawables.push({z:z+2,draw:()=>post(z+2,side)})}}
 let objects=menu?[{type:'rival',x:2.8,z:cameraZ+20,color:'#cf7958',health:100,phase:1,name:'DUST'},{type:'rival',x:-1.3,z:cameraZ+36,color:'#7eacbd',health:100,phase:3,name:'VEX'},{type:'car',x:-4,z:cameraZ+63,color:'#a8a59a',speed:-80,width:1.8}]:[...s.rivals,...s.cars,...(s.police?[s.police]:[])];
 for(const obj of objects){if(obj.z-cameraZ>3&&obj.z-cameraZ<340)drawables.push({z:obj.z,draw:()=>obj.type==='car'?carDraw(obj):bikeDraw(obj)})}
 const player={x:playerX,z:playerZ,color:(mode==='garage'?RF.bike(garageBike):menu?RF.bike():s.machine).color,model:(mode==='garage'?RF.bike(garageBike):menu?RF.bike():s.machine).style,health:s.hp};// Foreground roadside props must never occlude the rider, including on the soft shoulder.
 drawables.sort((a,b)=>b.z-a.z).forEach(o=>o.draw());
 if(!menu)for(const spark of s.particles){if(spark.z-cameraZ<3)continue;const a=roadPoint(spark.z,spark.x,spark.y),b=roadPoint(spark.z-spark.vz*.025,spark.x-spark.vx*.04,spark.y-spark.vy*.025);g.globalAlpha=clamp(spark.life/.22,0,1);seg(a[0],a[1],b[0],b[1],spark.color,Math.max(1,a[2]*.047));g.globalAlpha=1}
 bikeDraw(player,true);
 if(s.flash>0&&!menu){g.fillStyle='rgba(255,63,35,'+(s.flash*.45)+')';g.fillRect(0,0,W,H)}
 if(!menu&&s.pulse>0){const grad=g.createRadialGradient(W/2,H/2,0,W/2,H/2,W*.65);grad.addColorStop(0,'#fff0');grad.addColorStop(1,'#ffbd6b55');g.fillStyle=grad;g.fillRect(0,0,W,H)}
 if(!menu&&s.speed>205){for(let i=0;i<16;i++){let x=hash(i+Math.floor(worldTime*35))*W,y=H*.55+hash(i+44)*H*.45;seg(x,y,x+(x-W*.5)*.08,y+H*.06,'#f9e7bb55',1.2)}}
}
function frame(now){const dt=clamp((now-last)/1000,0,.5);last=now;worldTime+=dt;if(mode==='race'){let remaining=dt;while(remaining>0&&mode==='race'){const step=Math.min(remaining,1/40);update(step);remaining-=step}hud()}render();if(audio&&osc&&volume){const t=audio.currentTime;osc.frequency.setTargetAtTime(28+state.speed*.55,t,.14);filter.frequency.setTargetAtTime(100+state.speed*2.7,t,.12);volume.gain.setTargetAtTime(!muted&&mode==='race'&&state.countdown===0?(input('gas')?.055:.027):0,t,.08)}requestAnimationFrame(frame)}
const creditsFmt=n=>n.toLocaleString('en-US');
function refreshMenu(){
 const p=RF.profile,r=RF.route(),b=RF.bike();
 $('credits').textContent=creditsFmt(p.cash);$('menuRoute').textContent=r.name;$('menuDistance').textContent=(r.length/1000).toFixed(1)+' km';$('menuBike').textContent=b.name;$('menuCareer').textContent=(p.unlocked+1)+' / '+RF.routes.length+' routes';
}
function openGarage(){clearInput();mode='garage';garageBike=RF.profile.bike;section('garage');renderGarage()}
function openCareer(){clearInput();mode='career';section('career');renderCareer()}
function bikeMark(b){return '<div class="bike-swatch"><div class="mini-bike '+b.style+'" style="--paint:'+b.color+'" aria-hidden="true"><i></i><b></b><em></em></div></div>'}
function renderGarage(message=''){
 refreshMenu();const p=RF.profile;
 $('bikeList').innerHTML=RF.bikes.map(b=>'<button class="bike-card '+(garageBike===b.id?'selected':'')+'" data-bike="'+b.id+'" aria-pressed="'+(garageBike===b.id)+'">'+bikeMark(b)+'<small>'+b.type+'</small><strong>'+b.name+'</strong><span class="price">'+(p.bike===b.id?'✓ EQUIPPED':p.owned.includes(b.id)?'OWNED':creditsFmt(b.cost)+' CR')+'</span></button>').join('');
 const b=RF.bike(garageBike),s=RF.stats(b.id),owned=p.owned.includes(b.id),equipped=p.bike===b.id;
 const stat=(label,value,pct)=>'<div class="stat">'+label+'<b>'+value+'</b><div class="statbar"><i style="width:'+clamp(pct,0,100)+'%"></i></div></div>';
 $('bikeDetail').innerHTML='<p class="eyebrow">'+b.type.toUpperCase()+' CLASS</p><h3>'+b.name+'</h3><p class="desc">'+b.tag+'</p><div class="bike-stats">'+stat('TOP SPEED',s.speed+' km/h',s.speed/250*100)+stat('ACCELERATION',s.accel.toFixed(1),s.accel/75*100)+stat('HANDLING',Math.round(s.handling*100)+' pts',s.handling/1.6*100)+stat('DURABILITY',Math.round(s.armor*100)+' pts',s.armor/1.85*100)+'</div><button id="equipBike" class="primary" '+(equipped||(!owned&&p.cash<b.cost)?'disabled':'')+'>'+(equipped?'CURRENT RIDE':owned?'EQUIP BIKE':p.cash<b.cost?'NEED '+creditsFmt(b.cost-p.cash)+' MORE CR':'BUY & EQUIP · '+creditsFmt(b.cost)+' CR')+'<span>→</span></button>'+(owned?'<div class="upgrade-list"><h4>PERFORMANCE UPGRADES</h4>'+RF.upgrades.map(u=>{const lv=RF.levels(b.id)[u.id],price=RF.upgradeCost(b.id,u.id);return '<div class="upgrade-row"><div><strong>'+u.name+' · LV '+lv+'/3</strong><small>'+u.desc+'</small></div><button class="upgrade-btn" data-upgrade="'+u.id+'" '+(lv>=3||price>p.cash?'disabled':'')+'>'+(lv>=3?'MAX':creditsFmt(price)+' CR')+'</button></div>'}).join('')+'</div>':'<p class="notice">Purchase this motorcycle to unlock its upgrades.</p>');
 $('garageNotice').textContent=message||(!RF.persistent?'Browser storage is unavailable. Progress will last only for this session.':'');
}
function renderCareer(){
 refreshMenu();const p=RF.profile;
 $('careerCombo').textContent=p.bestCombo?'×'+p.bestCombo:'—';$('careerChallenges').textContent=p.challengeWins;$('rivalRoster').innerHTML=RIVAL_PROFILES.map((r,i)=>'<div class="rival-card"><i style="background:'+colors[i]+'"></i><div><strong>'+r.name+'</strong><small>'+r.style+'</small></div></div>').join('');
 $('careerRaces').textContent=p.races;$('careerWins').textContent=p.wins;$('careerHits').textContent=p.takedowns;$('careerSector').textContent=(p.unlocked+1)+' / '+RF.routes.length;
 $('routeList').innerHTML=RF.routes.map((r,i)=>{const locked=i>p.unlocked,record=p.records[r.id],selected=p.route===r.id;return '<article class="route-card '+(locked?'locked':'')+' '+(selected?'active-route':'')+'"><div class="route-scenery '+r.theme+'" aria-hidden="true"></div><div class="route-card-content"><small>ROUTE 0'+(i+1)+' · '+(locked?'LOCKED':record?.qualified?'QUALIFIED':selected?'SELECTED':'OPEN')+'</small><h3>'+r.name+'</h3><p>'+r.region+' · '+(r.length/1000).toFixed(1)+' km<br>Qualify: top '+r.qualify+' · '+r.bonus+' CR first qualification</p><p>'+(record?'Best position '+record.rank+' / 8 · Best time '+record.time.toFixed(1)+' s':locked?'Qualify on the previous route to unlock.':'No race record yet.')+'</p><button class="primary" data-route="'+r.id+'" '+(locked?'disabled':'')+'>'+(locked?'LOCKED':'RACE THIS ROUTE')+'<span>'+(locked?'•':'→')+'</span></button></div></article>'}).join('');
 $('storageNotice').textContent=RF.persistent?'Progress is saved on this device.':'Storage unavailable. Progress will reset when you close the game.';
}
$('openGarage').onclick=openGarage;$('resultGarage').onclick=openGarage;$('openCareer').onclick=openCareer;$('resultCareer').onclick=openCareer;$('garageBack').onclick=home;$('careerBack').onclick=home;
$('bikeList').addEventListener('click',e=>{const b=e.target.closest('[data-bike]');if(b){garageBike=b.dataset.bike;renderGarage()}});
$('bikeDetail').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;let result;if(b.id==='equipBike')result=RF.purchase(garageBike);else if(b.dataset.upgrade)result=RF.upgrade(garageBike,b.dataset.upgrade);if(result)renderGarage(result.message)});
$('routeList').addEventListener('click',e=>{const b=e.target.closest('[data-route]');if(b&&!b.disabled&&RF.selectRoute(b.dataset.route))start()});
RF.save();section('menu');requestAnimationFrame(frame);
