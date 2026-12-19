const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),storage=new Map();
const ctx=new Proxy({}, {get(o,k){if(k==='createLinearGradient'||k==='createRadialGradient')return ()=>({addColorStop(){}});return o[k]||(()=>{})},set(o,k,v){o[k]=v;return true}});
function boot(){
 const map={},docEvents={},winEvents={},buttons={};function el(id){return map[id]??=({classList:{toggle(){},remove(){}},style:{},textContent:'',innerHTML:'',clientWidth:1440,clientHeight:900,getContext:()=>ctx,addEventListener(){}})}
 const touchKeys=['left','right','gas','brake','hitL','hitR','nitro'];
 const surface={closest:s=>s==='#game'?surface:null};
 for(const [i,key] of touchKeys.entries()){let button={dataset:{key},active:false,classList:{toggle(k,v){button.active=v}},addEventListener(){},closest:s=>s==='[data-key]'?button:s==='#game'?surface:null};buttons[i+1]=button}
 const selection={rangeCount:1,isCollapsed:false,removeAllRanges(){this.rangeCount=0;this.isCollapsed=true}};
 const sandbox={console,Math,performance:{now:()=>0},innerWidth:1440,innerHeight:900,devicePixelRatio:1,document:{getElementById:el,querySelectorAll:s=>s==='[data-key]'?Object.values(buttons):[],elementFromPoint:x=>buttons[x]||surface,addEventListener(name,fn){docEvents[name]=fn}},window:{getSelection:()=>selection},localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},addEventListener(name,fn){winEvents[name]=fn},requestAnimationFrame(){},docEvents,winEvents,buttons,surface,selection};
 vm.createContext(sandbox);
 for(const file of ['career.js','game.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),sandbox);
 return code=>vm.runInContext(code,sandbox);
}
let run=boot();
assert.equal(run('RF.profile.cash'),750);assert.equal(run("RF.selectRoute('copper')"),false);assert.equal(run("RF.purchase('spectre').ok"),false);assert.equal(run("RF.profile.cash"),750);
assert.equal(run("RF.upgrade('drifter','engine').ok"),true);assert.equal(run('RF.profile.cash'),300);assert.equal(run('RF.stats().speed'),196);
run("openGarage();render();openCareer();render();home();start();for(let i=0;i<190;i++)update(1/60);keys.gas=true;for(let i=0;i<240;i++)update(1/60);hud();render()");
assert(run('state.speed')>100);assert(run('state.z')>50);assert.equal(run('state.machine.speed'),196);
run("let pre=state.x; keys.right=true;for(let i=0;i<20;i++)update(1/60);delete keys.right");assert(run('state.x>pre'));
run("state.rivals[0].z=state.z+8;state.rivals[0].x=state.x-1;state.rivals[0].health=100;state.attackCooldown=0;strike(-1)");assert.equal(run('state.rivals[0].health'),63);
run("state.attackCooldown=0;state.rivals[0].health=30;strike(-1)");assert.equal(run('state.takedowns'),1);
run("state.collision=0;let orig=state.hp;hurt(10,20,.5,'TEST')");assert(run('state.hp===orig-10'));
run("state.heat=60;update(.01)");assert(run('!!state.police'));
run("state.nitro=100;state.speed=150;keys.nitro=true;update(.05)");assert(run('state.nitro<100'));
run("togglePause()");assert.equal(run('mode'),'paused');run("togglePause()");assert.equal(run('mode'),'race');
run("state.z=state.route.length;state.rank=1;state.time=80;state.bike=95;finish(false)");assert.equal(run('mode'),'result');assert.equal(run('RF.profile.unlocked'),1);assert.equal(run('RF.profile.wins'),1);assert(run('RF.profile.cash>1800'));
const count=run('RF.profile.races');run('finish(false)');assert.equal(run('RF.profile.races'),count);
assert.equal(run("RF.purchase('viper').ok"),true);assert.equal(run('RF.profile.bike'),'viper');const cash=run('RF.profile.cash');run("RF.purchase('viper')");assert.equal(run('RF.profile.cash'),cash);
assert.equal(run("RF.selectRoute('copper')"),true);run("start();render()");assert.equal(run('state.machine.speed'),207);assert.equal(run('state.route.length'),4200);assert.equal(run('state.cars.length'),15);
run("state.countdown=0;state.hp=0;update(.01)");assert.equal(run('mode'),'result');assert.equal(run('RF.profile.cash'),cash);
run("RF.complete({routeId:'copper',rank:2,time:120,takedowns:2,condition:90,failed:false})");assert.equal(run('RF.profile.unlocked'),2);assert.equal(run("RF.selectRoute('nightfall')"),true);
const bonus=run("RF.complete({routeId:'copper',rank:3,time:125,takedowns:0,condition:90,failed:false}).bonus");assert.equal(bonus,0);
run("home();render();start();state.z=state.route.length-35;render()");assert.equal(run('state.route.theme'),'night');
const finalCash=run('RF.profile.cash');run=boot();assert.equal(run('RF.profile.cash'),finalCash);assert.equal(run('RF.profile.bike'),'viper');assert.equal(run('RF.profile.route'),'nightfall');
assert.equal(run("RF.levels('drifter').engine"),1);assert.equal(run('RF.profile.unlocked'),2);
// Camera follows the road and remains directly behind the rider across the three routes.
run("home();render()");
assert(run("Math.abs(roadPoint(cameraZ+CHASE_DISTANCE,2.45)[0]-W/2)<1e-7"));
run("start(); state.countdown=0");
for(const z of [0,85,200,720,1440,2500,4200]){
 for(const x of [-5,0,4.7]){
  run("state.z="+z+";state.x="+x+";state.vx=3;render()");
  assert(run("Math.abs(roadPoint(state.z+CHASE_DISTANCE,state.x)[0]-W/2)<1e-7"));
  assert(run("Math.abs(cameraSlope-(roadCenter(state.z+CHASE_DISTANCE+1)-roadCenter(state.z+CHASE_DISTANCE-1))/2)<1e-7"));
 }
}
run("W=390;H=844;render()");
assert(run("Math.abs(roadPoint(state.z+CHASE_DISTANCE,state.x)[0]-W/2)<1e-7"));
console.log('PASS: centered rear camera on road curves, lane changes, and narrow viewports.');
// Mobile event regression: simultaneous touch inputs, drag outside, lift/cancel,
 // target changes, selection prevention and clearing stale state on pagehide.
run("home();start(); const touch=(id,x)=>({identifier:id,clientX:x,clientY:1,target:buttons[x]||surface});const event=(changed,all,target=surface)=>({changedTouches:changed,touches:all,target,cancelable:true,prevented:false,preventDefault(){this.prevented=true}});let a=touch(11,1),b=touch(22,3),c=touch(33,7);let ev=event([a,b,c],[a,b,c],buttons[1]);docEvents.touchstart(ev)");
assert(run("ev.prevented&&input('left')&&input('gas')&&input('nitro')&&buttons[1].active&&buttons[3].active&&buttons[7].active"));
run("a=touch(11,0);docEvents.touchmove(event([a],[a,b,c]));");
assert(run("!input('left')&&input('gas')&&input('nitro')&&!buttons[1].active"));
run("docEvents.touchend(event([b],[a,c],buttons[3]));");
assert(run("!input('gas')&&input('nitro')"));
run("docEvents.touchcancel(event([c],[a],buttons[7]));");
assert(run("!input('nitro')&&touches.size===0"));
run("a=touch(11,2);docEvents.touchmove(event([a],[a]));");
assert(run("input('right')"));
run("winEvents.pagehide();");
assert(run("touches.size===0&&!buttons[2].active&&touchOwners.size===0"));
run("let sel=event([],[],surface);docEvents.selectstart(sel);");
assert(run("sel.prevented&&selection.rangeCount===0"));
run("let log=[];let originalRock=mountainProp,originalBike=bikeDraw;mountainProp=(...args)=>{log.push('rock');originalRock(...args)};bikeDraw=(o,p)=>{log.push(p?'player':'rival');originalBike(o,p)};state.x=-6.7;state.z=20;render()");
assert(run("log.includes('rock')&&log.at(-1)==='player'"));
console.log('PASS: iOS-style multi-touch, release/cancel, drag off buttons, selection blocking, pagehide cleanup and rider rendering order.');
console.log('PASS: garage, purchases, upgrades, affordability, race physics, combat, pursuit, pause, rewards, qualification, one-time bonus, three routes, DNF, persistence and render calls.');
// V3 combat and recovery: isolate actors to remove random traffic interference.
run("home();start();state.countdown=0;state.cars=[];state.rivals.forEach((r,i)=>r.z=500+i*50);state.x=0;state.rivals[0].z=state.z+8;state.rivals[0].x=2.3;state.rivals[0].health=100;strike(1,'punch')");
assert.equal(run('state.rivals[0].health'),100);assert.equal(run('state.combo'),0);
run("state.attackCooldown=0;strike(1,'kick')");
assert.equal(run('state.rivals[0].health'),46);assert.equal(run('state.hits'),1);assert(run("state.attackCooldown===MOVES.kick.cooldown&&state.particles.length>0"));
run("state.rivals[0].x=1;strike(1,'punch')");assert.equal(run('state.rivals[0].health'),46);
run("state.attackCooldown=0;strike(1,'punch');state.rivals[0].x=1;state.attackCooldown=0;strike(1,'punch')");
assert.equal(run('state.bestCombo'),3);assert.equal(run('state.takedowns'),1);
run("hud();render();state.attackCooldown=0;strike(-1,'kick')");assert(run('state.combo===0&&state.bestCombo===3'));
run("state.speed=150;state.collision=0;hurt(30,37,.28,'HEAD-ON CRASH!');let crashHp=state.hp, crashX=state.x;keys.gas=true;keys.right=true;keys.kickR=true;update(.1);hurt(30,37,.28,'REPEAT')");
assert(run('state.crashes===1&&state.crashTimer>0&&state.hp===crashHp&&state.x===crashX&&state.attack===0'));run("render();for(let i=0;i<65;i++)update(.025)");
assert(run('state.crashTimer===0&&state.hp===crashHp&&state.speed>0'));run("clearInput();toggleTechnique()");assert.equal(run('state.technique'),'kick');assert.equal(run("$('strikeLLabel').textContent"),'KICK');
run("toggleTechnique()");assert.equal(run('state.technique'),'punch');
run("let ai=state.rivals[1];ai.x=4.05;ai.z=100;state.cars=[{x:4.05,z:113,width:1.9,speed:70}];state.rivals.filter(r=>r!==ai).forEach(r=>r.z=500);state.z=0");
assert(run('Math.abs(chooseRivalLane(ai,state)-4.05)>1'));
run("state.cars=[];state.x=0;state.z=0;state.collision=0;ai.z=8;ai.x=1.4;ai.speed=0;ai.target=0;ai.aiTimer=2;ai.targetX=1.4;ai.windup=.02;ai.hit=0;let beforeHit=state.hp;updateRival(ai,state,.025)");
assert(run('state.hp<beforeHit&&ai.swing>0&&ai.attackWait>0'));
const cr=run("RF.complete({routeId:'redline',rank:3,time:87,takedowns:1,condition:85,failed:false,bestCombo:6}).combo");assert.equal(cr,160);assert.equal(run('RF.profile.bestCombo'),6);
run=boot();assert.equal(run('RF.profile.bestCombo'),6);assert.equal(run('RF.profile.bike'),'viper');
const save=JSON.parse(storage.get('roadFuryCareerV2'));delete save.bestCombo;storage.set('roadFuryCareerV2',JSON.stringify(save));run=boot();assert.equal(run('RF.profile.bestCombo'),0);assert.equal(run('RF.profile.bike'),'viper');assert.equal(run('RF.profile.unlocked'),2);
console.log('PASS: punch/kick reach, distinct damage and cooldowns, combos, recovery, technique switch, traffic-aware rival lanes, telegraphed strikes, rewards and V2 save migration.');

// V3.1 automatic healing/repair: no actor randomness, deterministic simulation time.
run("home();start();state.countdown=0;state.cars=[];state.rivals=[];state.police=null;state.x=0;hurt(10,20,.8,'RECOVERY TEST');let hpAfter=state.hp,bikeAfter=state.bike;hud()");
assert.equal(run("$('autoRecovery').textContent"),'AUTO HEAL IN 3s');
run("for(let i=0;i<116;i++)update(.025)");
assert(run('state.hp===hpAfter&&state.bike===bikeAfter&&!state.healing&&!state.repairing'));
run("for(let i=0;i<44;i++)update(.025);hud()");
assert(run('Math.abs(state.hp-hpAfter-8)<1e-6&&Math.abs(state.bike-bikeAfter-6)<1e-6'));
assert.equal(run("$('autoRecovery').textContent"),'HEALING + REPAIRING');
run("state.collision=0;hurt(5,5,.9,'NEW DAMAGE');let hpAgain=state.hp,bikeAgain=state.bike;update(.025);hud()");
assert(run('state.hp===hpAgain&&state.bike===bikeAgain&&!state.healing&&!state.repairing'));
assert.equal(run("$('autoRecovery').textContent"),'AUTO HEAL IN 3s');
run("togglePause();let pausedTime=state.time;frame(last+250);frame(last+250)");
assert(run('state.time===pausedTime&&state.hp===hpAgain&&state.bike===bikeAgain'));
run("togglePause();for(let i=0;i<500;i++)update(.025);hud()");
assert(run('state.hp===100&&state.bike===100&&state.healedHP>0&&state.repairedBike>0'));
assert.equal(run("$('autoRecovery').textContent"),'');
run("state.x=6.2;state.speed=100;keys.gas=true;update(.025);clearInput();hud()");
assert(run('state.bike<100&&state.lastDamage===state.time&&!state.repairing'));
run("state.x=0;state.collision=0;state.hp=5;hurt(30,0,.25,'FATAL');update(.025)");
assert(run("mode==='result'&&state.hp===0"));
run("start();let assertReset=state.hp===100&&state.bike===100&&state.healedHP===0&&state.repairedBike===0&&state.lastDamage===-Infinity");
assert(run('assertReset'));
console.log('PASS: delayed healing and repair, exact rates, damage reset, pause, 100% caps, soft shoulder damage, fatal damage, and fresh-race reset.');

// V3.2 radar: distinguish nearby actors, use closing speed and lane position.
run("home();start();state.countdown=0;state.z=100;state.x=1.35;state.speed=108;state.rivals=[];state.cars=[{type:'car',x:1.35,z:148,speed:-72,width:1.8},{type:'car',x:-4.05,z:130,speed:-90,width:1.8},{type:'car',x:1.35,z:250,speed:60,width:1.8}];state.police=null");
assert.equal(run('radarContacts(state).length'),2);
assert.equal(run('radarThreat(state).label'),'ONCOMING CAR');
run("state.x=4.05");assert.equal(run('radarThreat(state)'),null);
run("state.x=1.35;state.cars=[];state.rivals=[{type:'rival',x:1.4,z:98,speed:160,health:100},{type:'rival',x:1.4,z:95,speed:170,health:0},{type:'rival',x:1.4,z:60,speed:170,health:100}]");
assert.equal(run('radarContacts(state).length'),1);
assert.equal(run('radarThreat(state).label'),'RIVAL BEHIND');
run("state.rivals[0].speed=90");assert.equal(run('radarThreat(state)'),null);
run("state.rivals=[];state.police={type:'police',x:1.35,z:100,speed:175,health:100};hud();drawRadar(state,radarContacts(state))");
assert.equal(run("$('radarWarning').textContent"),'POLICE BEHIND');

// Rotating goals use race statistics; no payout on failure or mismatched goals.
run("RF.profile.races=0;RF.profile.challengeWins=0;home();start()");
assert.equal(run('state.challenge.id'),'speed');
run("state.peakSpeed=166;hud()");assert.equal(run("$('challengeProgress').textContent"),'166 / 170 km/h');
run("state.peakSpeed=180;hud()");assert.equal(run("$('challengeProgress').textContent"),'170 / 170 km/h');
run("state.rank=3;state.time=100;finish(false)");assert.equal(run('RF.profile.challengeWins'),1);
assert.equal(run("$('challengeReport').textContent"),'CHALLENGE COMPLETE · +120 CR');
const afterSpeed=run('RF.profile.cash');run("finish(false)");assert.equal(run('RF.profile.cash'),afterSpeed);
run("start()");assert.equal(run('state.challenge.id'),'combat');
run("state.hits=3;state.rank=3;state.time=100;finish(false)");assert.equal(run('RF.profile.challengeWins'),2);
assert.equal(run("$('challengeReport').textContent"),'CHALLENGE COMPLETE · +160 CR');
run("start()");assert.equal(run('state.challenge.id'),'clean');
run("state.crashes=1;hud()");assert.equal(run("$('challengeProgress').textContent"),'CRASH DETECTED');
run("state.rank=3;state.time=100;finish(false)");assert.equal(run('RF.profile.challengeWins'),2);
assert.equal(run("$('challengeReport').textContent"),'CHALLENGE MISSED · FINISH CRASH-FREE');
run("start();state.peakSpeed=200;state.time=100;finish(true)");assert.equal(run('RF.profile.challengeWins'),2);
assert.equal(run("$('challengeReport').textContent"),'CHALLENGE NOT AWARDED · DNF');
assert.equal(run("RF.complete({routeId:'redline',rank:3,time:100,takedowns:0,condition:100,failed:false,challengeId:'speed',peakSpeed:220}).challenge"),0);
assert.equal(run("RF.complete({routeId:'redline',rank:3,time:100,takedowns:0,condition:100,failed:false,challengeId:'clean',crashes:0}).challenge"),180);
run=boot();assert.equal(run('RF.profile.challengeWins'),3);run("openCareer()");assert.equal(run("$('careerChallenges').textContent"),3);
const oldSave=JSON.parse(storage.get('roadFuryCareerV2'));delete oldSave.challengeWins;storage.set('roadFuryCareerV2',JSON.stringify(oldSave));run=boot();assert.equal(run('RF.profile.challengeWins'),0);assert.equal(run('RF.profile.bike'),'viper');
console.log('PASS: radar range and threat detection, rear approach, rotating challenges, progress, correct rewards, DNF, duplicate-award prevention and save migration.');
