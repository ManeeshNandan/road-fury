'use strict';
const RF = (() => {
 const SAVE='roadFuryCareerV2';
 const bikes=[
  {id:'drifter',name:'Drifter 400',type:'Street',cost:0,color:'#ef9e45',tag:'Balanced street machine',speed:190,accel:45,handling:1,armor:1,style:'street'},
  {id:'viper',name:'Viper 650',type:'Sport',cost:1800,color:'#e36555',tag:'Sharp acceleration and high top speed',speed:207,accel:53,handling:1.08,armor:.92,style:'sport'},
  {id:'iron',name:'Ironclad 900',type:'Cruiser',cost:3200,color:'#7eadad',tag:'Heavy frame built for contact',speed:197,accel:43,handling:.92,armor:1.4,style:'cruiser'},
  {id:'spectre',name:'Spectre XR',type:'Superbike',cost:5200,color:'#d4c5ed',tag:'Precision engineering for the final circuit',speed:225,accel:61,handling:1.22,armor:1.07,style:'super'}
 ];
 const routes=[
  {id:'redline',name:'Redline Pass',region:'Sunset Canyon',length:3000,difficulty:0,qualify:4,bonus:250,theme:'canyon',rivalMin:125,rivalMax:169,traffic:12,curve:1},
  {id:'copper',name:'Copper Ridge',region:'High Desert',length:4200,difficulty:1,qualify:3,bonus:500,theme:'ridge',rivalMin:142,rivalMax:184,traffic:15,curve:1.24},
  {id:'nightfall',name:'Nightfall Highway',region:'Midnight Run',length:5500,difficulty:2,qualify:3,bonus:900,theme:'night',rivalMin:157,rivalMax:205,traffic:18,curve:.7}
 ];
 const challenges=[
  {id:'speed',label:'Reach 170 km/h',target:170,reward:120},
  {id:'combat',label:'Land 3 strikes',target:3,reward:160},
  {id:'clean',label:'Finish crash-free',target:0,reward:180}
 ];
 function challenge(){return challenges[profile.races%challenges.length]}
 function challengeMet(c,{peakSpeed=0,hits=0,crashes=Infinity}={}){return !!c&&(c.id==='speed'?peakSpeed>=c.target:c.id==='combat'?hits>=c.target:c.id==='clean'&&crashes===0)}
 const upgrades=[{id:'engine',name:'Engine',desc:'Top speed & acceleration',base:450},{id:'tires',name:'Tyres',desc:'Quicker steering response',base:350},{id:'armor',name:'Frame',desc:'Reduce collision damage',base:400}];
 const initial=()=>({cash:750,owned:['drifter'],bike:'drifter',route:'redline',unlocked:0,upgrades:{},records:{},races:0,wins:0,takedowns:0,bestCombo:0,challengeWins:0});
 const integer=(n,max=1e7)=>Number.isFinite(n)?Math.min(max,Math.max(0,Math.floor(n))):0;
 function sanitize(raw){
  const s=initial();if(!raw||typeof raw!=='object')return s;
  s.cash=Number.isFinite(raw.cash)?integer(raw.cash):s.cash;
  s.owned=bikes.filter(b=>b.id==='drifter'||Array.isArray(raw.owned)&&raw.owned.includes(b.id)).map(b=>b.id);
  s.bike=s.owned.includes(raw.bike)?raw.bike:'drifter';
  s.unlocked=integer(raw.unlocked,routes.length-1);s.route=routes.slice(0,s.unlocked+1).some(r=>r.id===raw.route)?raw.route:'redline';
  for(const b of bikes){if(!s.owned.includes(b.id))continue;const values=raw.upgrades?.[b.id];s.upgrades[b.id]=Object.fromEntries(upgrades.map(u=>[u.id,integer(values?.[u.id],3)]))}
  for(const r of routes){const rec=raw.records?.[r.id];if(rec&&Number.isFinite(rec.time)&&rec.time>0&&Number.isFinite(rec.rank)&&rec.rank>=1&&rec.rank<=8)s.records[r.id]={time:rec.time,rank:integer(rec.rank,8),qualified:!!rec.qualified}}
  s.races=integer(raw.races);s.wins=integer(raw.wins);s.takedowns=integer(raw.takedowns);s.bestCombo=integer(raw.bestCombo,100);s.challengeWins=integer(raw.challengeWins);return s;
 }
 function load(){try{return sanitize(JSON.parse(localStorage.getItem(SAVE)||'null'))}catch{return initial()}}
 let profile=load(),persistent=true;
 function save(){try{localStorage.setItem(SAVE,JSON.stringify(profile));persistent=true}catch{persistent=false}return persistent}
 function bike(id=profile.bike){return bikes.find(b=>b.id===id)||bikes[0]}
 function route(id=profile.route){return routes.find(r=>r.id===id)||routes[0]}
 function levels(id){return {engine:0,tires:0,armor:0,...profile.upgrades[id]}}
 function stats(id=profile.bike){const b=bike(id),u=levels(b.id);return {...b,speed:b.speed+u.engine*6,accel:b.accel+u.engine*3.5,handling:b.handling+u.tires*.105,armor:b.armor+u.armor*.14}}
 function purchase(id){const b=bikes.find(x=>x.id===id);if(!b)return {ok:false,message:'Unknown bike'};if(profile.owned.includes(id)){profile.bike=id;save();return {ok:true,message:b.name+' equipped'}}if(profile.cash<b.cost)return {ok:false,message:'Not enough credits'};profile.cash-=b.cost;profile.owned.push(id);profile.bike=id;save();return {ok:true,message:b.name+' purchased and equipped'}}
 function selectRoute(id){const i=routes.findIndex(x=>x.id===id);if(i<0||i>profile.unlocked)return false;profile.route=id;save();return true}
 function upgradeCost(id,key){const u=upgrades.find(x=>x.id===key);return u?u.base*(levels(id)[key]+1):Infinity}
 function upgrade(id,key){if(!profile.owned.includes(id)||!upgrades.some(x=>x.id===key))return {ok:false,message:'Buy this bike first'};const u=levels(id);if(u[key]>=3)return {ok:false,message:'Already fully upgraded'};const cost=upgradeCost(id,key);if(profile.cash<cost)return {ok:false,message:'Not enough credits'};profile.cash-=cost;u[key]++;profile.upgrades[id]=u;save();return {ok:true,message:upgrades.find(x=>x.id===key).name+' upgraded to level '+u[key]}}
 function complete({routeId,rank,time,takedowns,condition,failed,bestCombo=0,challengeId=null,peakSpeed=0,hits=0,crashes=Infinity}){
  const r=route(routeId),i=routes.indexOf(r),position=Math.min(8,Math.max(1,Math.floor(rank))),before=profile.unlocked;
  const activeChallenge=challenge(),challengePrize=!failed&&activeChallenge.id===challengeId&&challengeMet(activeChallenge,{peakSpeed,hits,crashes})?activeChallenge.reward:0;
  profile.races++;profile.takedowns+=integer(takedowns,50);profile.bestCombo=Math.max(profile.bestCombo,integer(bestCombo,100));
  if(failed){save();return {total:0,prize:0,combat:0,condition:0,bonus:0,combo:0,challenge:0,unlocked:false,qualified:false}}
  const prize=[1200,900,700,550,430,350,280,220][position-1]+i*120;
  const combat=integer(takedowns,50)*100,clean=condition>=85?150:condition>=60?70:0;
  const old=profile.records[r.id],qualified=position<=r.qualify;
  const bonus=qualified&&!old?.qualified?r.bonus:0;
  const combo=Math.min(200,Math.max(0,integer(bestCombo,100)-2)*40);const total=prize+combat+clean+bonus+combo+challengePrize;profile.cash+=total;if(challengePrize)profile.challengeWins++;if(position===1)profile.wins++;
  profile.records[r.id]={rank:Math.min(old?.rank??8,position),time:Math.min(old?.time??Infinity,time),qualified:!!old?.qualified||qualified};
  if(qualified&&i<routes.length-1)profile.unlocked=Math.max(profile.unlocked,i+1);
  save();return {total,prize,combat,condition:clean,bonus,combo,challenge:challengePrize,unlocked:profile.unlocked>before,qualified};
 }
 return {bikes,routes,upgrades,challenges,challenge,challengeMet,load,save,bike,route,stats,levels,upgradeCost,purchase,selectRoute,upgrade,complete,get profile(){return profile},get persistent(){return persistent}};
})();
