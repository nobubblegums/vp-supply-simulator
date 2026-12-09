/* Named supply sources, pinned to upstream 30c62b9. All values are before modifiers.
   Scope: city = all cities, coastal = coastal cities, capital = once in the capital,
   policy = player-wide flat or population bonus. Replacements supersede their base building. */
const BONUS_GROUPS=[
 ["Common buildings","city",[
  {"id":"barracks","name":"Barracks","flat":1,"db":"BUILDINGCLASS_BARRACKS"},
  {"id":"armory","name":"Armory","flat":1,"db":"BUILDINGCLASS_ARMORY"},
  {"id":"academy","name":"Military Academy","flat":1,"db":"BUILDINGCLASS_MILITARY_ACADEMY"},
  {"id":"stable","name":"Stable","flat":1,"db":"BUILDINGCLASS_STABLE"}
 ]],
 ["Coastal buildings","coastal",[
  {"id":"lighthouse","name":"Lighthouse","flat":1,"db":"BUILDINGCLASS_LIGHTHOUSE"},
  {"id":"harbor","name":"Harbor","flat":1,"db":"BUILDINGCLASS_HARBOR"},
  {"id":"seaport","name":"Seaport","flat":1,"db":"BUILDINGCLASS_SEAPORT"}
 ]],
 ["Policies","policy",[
  {"id":"dominance","name":"Dominance (Authority)","flat":5,"db":"POLICY_MILITARY_CASTE"},
  {"id":"unitedFront","name":"United Front (Autocracy)","flat":10,"db":"POLICY_UNITED_FRONT"},
  {"id":"guardhouse","name":"Royal Guardhouse (Justice)","rate":25,"db":"BUILDING_ROYAL_GUARDHOUSE","scope":"capital"}
 ]],
 ["Wonders (one per player)","capital",[
  {"id":"heroicEpic","name":"Heroic Epic","flat":3,"db":"BUILDINGCLASS_HEROIC_EPIC"},
  {"id":"terracotta","name":"Terracotta Army","flat":5,"db":"BUILDING_TERRACOTTA_ARMY"},
  {"id":"greatWall","name":"Great Wall","flat":3,"db":"BUILDING_GREAT_WALL"},
  {"id":"himeji","name":"Himeji Castle","flat":5,"db":"BUILDING_HIMEJI_CASTLE"},
  {"id":"redFort","name":"Red Fort","flat":5,"db":"BUILDING_RED_FORT"},
  {"id":"brandenburg","name":"Brandenburg Gate","flat":10,"db":"BUILDING_BRANDENBURG_GATE"},
  {"id":"pentagon","name":"Pentagon","flat":10,"db":"BUILDING_PENTAGON"},
  {"id":"motherland","name":"Motherland Calls","rate":50,"db":"BUILDING_MOTHERLAND_CALLS"}
 ]],
 ["Faith buildings / beliefs","city",[
  {"id":"teocalli","name":"Teocalli (Teocallis belief)","flat":1,"db":"BUILDING_TEOCALLI"}
 ]],
 ["Unique buildings (optional)","city",[
  {"id":"ikanda","name":"Ikanda (Zulu)","flat":2,"replaces":"barracks","db":"BUILDING_IKANDA"},
  {"id":"barbican","name":"Barbican (Poland)","flat":2,"replaces":"armory","db":"BUILDING_BARBICAN"},
  {"id":"mughal","name":"Mughal Fort (India)","flat":1,"db":"BUILDING_MUGHAL_FORT"},
  {"id":"lamassu","name":"Lamassu Gate (Assyria)","flat":1,"db":"BUILDING_LAMASSU_GATE"},
  {"id":"krepost","name":"Krepost (Russia)","flat":1,"db":"BUILDING_KREPOST"},
  {"id":"arsenale","name":"Arsenale di Venezia (Venice)","flat":10,"db":"BUILDING_ARSENALE_DI_VENEZIA","scope":"capital"},
  {"id":"piazza","name":"Piazza San Marco (Venice)","flat":5,"db":"BUILDING_PIAZZA_SAN_MARCO","scope":"capital"}
 ]]
];
const BONUS_CATALOG=Object.fromEntries(BONUS_GROUPS.flatMap(([group,scope,items])=>items.map(item=>[item.id,{group,scope,...item}])));
function capitalIndex(s){const i=s.cities.findIndex(c=>!c.puppet);return i<0?(s.cities.length?0:-1):i;}
const BARRACKS_LINE=new Set(['barracks','armory','academy']);
function finisherActive(r,g,p,s){return !!(g&&p&&policyEnabled(r,p.preset)&&s.turn>=finisherTurn(r,g,p.preset));}
function scenarioBonus(b,r,g,p,s){
 if(r?.navalSplit&&b.scope==='coastal')return b.id==='harbor'?{...b,flat:0,navalRate:r.navalHarborRate??10}:{...b,flat:0,naval:r.navalBuilding};
 if(b.id==='guardhouse'&&policyEnabled(r,'Tradition'))return {...b,rate:r.guardhouseRate};
 if(p?.preset==='Authority'&&finisherActive(r,g,p,s)&&BARRACKS_LINE.has(b.replaces||b.id))return {...b,flat:(b.flat||0)+r.authorityFinisherFlat,policyFlat:r.authorityFinisherFlat};
 return b;
}
function resolveBonuses(s,r,g,p){
 const active=new Set((s.bonuses||[]).filter(id=>Object.hasOwn(BONUS_CATALOG,id)));
 // A replacement may be checked together with its generic building; count only the replacement.
 const replaced=new Set([...active].map(id=>BONUS_CATALOG[id].replaces).filter(Boolean));
 const cap=capitalIndex(s),cities=s.cities.map(()=>({flat:0,rate:0,naval:0,navalPop:0,policyFlat:0})),details=[];
 let policyFlat=0,policyPop=0;
 for(const id of active){
  const b=scenarioBonus(BONUS_CATALOG[id],r,g,p,s);if(replaced.has(id))continue;
  if(b.scope==='policy'){policyFlat+=b.flat||0;policyPop+=b.rate||0;details.push({id,count:1,flat:b.flat||0,rate:b.rate||0});continue;}
  let count=0,flat=0,pop=0,naval=0,navalPop=0;
  for(let i=0;i<s.cities.length;i++){
   const c=s.cities[i];if(b.scope==='capital'&&i!==cap||b.scope==='coastal'&&!c.coastal)continue;
   cities[i].flat+=b.flat||0;cities[i].policyFlat+=b.policyFlat||0;cities[i].rate+=b.rate||0;cities[i].naval+=b.naval||0;cities[i].navalPop+=c.pop*(b.navalRate||0);navalPop+=c.pop*(b.navalRate||0);count++;flat+=b.flat||0;naval+=b.naval||0;pop+=c.pop*(b.rate||0)/100;
  }
  details.push({id,count,flat,pop,naval,navalPop:navalPop/100});
 }
 const finished=finisherActive(r,g,p,s);
 let progressFlat=0;
 if(finished&&p.preset==='Tradition'){
  policyPop+=r.traditionFinisherRate;
  details.push({id:'traditionFinisher',name:'Tradition finisher',scope:'policy',count:1,flat:0,rate:r.traditionFinisherRate});
 }
 if(finished&&p.preset==='Progress'){
  progressFlat=r.progressFinisherFlat;
  for(const c of cities){c.flat+=progressFlat;c.policyFlat+=progressFlat;}
  details.push({id:'progressFinisher',name:'Progress finisher',scope:'city',count:cities.length,flat:progressFlat*cities.length});
 }
 return {cities,policyFlat,policyPop,details,progressFlat,finished};
}
function v03PresetBonuses(preset,i){
 const ids=[];
 if(i>=1)ids.push('barracks','lighthouse');
 if(i>=3)ids.push('armory','stable','harbor','heroicEpic');
 if(i>=5)ids.push('academy','seaport');
 if(preset==='Authority'&&i>=2)ids.push('dominance');
 return ids;
}
// Verified unlock techs, approximated by era rather than simulated research order.
// Barracks (Military Strategy) is added at the midpoint of Ancient by makePlayer.
const COMMON_UNLOCK_ERAS={barracks:0,lighthouse:1,armory:2,stable:2,harbor:2,seaport:4,academy:4};
function presetBonuses(preset,era,ancientBarracks=false,classicalDominance=false,schedule='current'){
 const ids=Object.keys(COMMON_UNLOCK_ERAS).filter(id=>id==='barracks'?(era>0||ancientBarracks):era>=COMMON_UNLOCK_ERAS[id]);
 if(schedule!=='v04'){
  const stable=ids.indexOf('stable');if(stable>=0)ids.splice(stable,1);
  if(era>=1)ids.push('heroicEpic');
  if(preset==='Tradition'&&(schedule==='v041'?era>=1:era>=2||era===1&&classicalDominance))ids.push('guardhouse');
 }
 if(preset==='Authority'&&(era>=2||era===1&&classicalDominance))ids.push('dominance');
 if(preset==='Authority'&&era>=6)ids.push('unitedFront');
 return ids;
}
function toggleBonusFrom(points,turn,id,checked,onlyCheckpoint=false){
 if(!Object.hasOwn(BONUS_CATALOG,id))throw Error('Unknown bonus.');
 for(const s of points){
  if(s.turn<turn||(onlyCheckpoint&&s.turn!==turn))continue;
  const ids=new Set(s.bonuses||[]);if(checked)ids.add(id);else ids.delete(id);
  s.bonuses=[...ids];
 }
}
function migrateBonusPlayers(x){
 // Unedited legacy presets can be regenerated with the new named infrastructure schedule.
 // Edited/imported legacy projects retain every manual amount; no guessing or double counting.
 const canonical=o=>Array.isArray(o)?o.map(canonical):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canonical(o[k])])):o;
 for(const p of x.players){
  // These fields no longer participate in simulation, including imported templates.
  for(const s of p.points){delete s.units;delete s.free;}
  if(p.points.every(s=>Array.isArray(s.bonuses))){
   // Update only stock v0.3–v0.6.1 timelines. Edited named schedules remain untouched.
   const original=JSON.stringify(canonical(p.points));
   if(!p.savedPresetId&&['v03','v04','v041','v043','v061'].some(v=>original===JSON.stringify(canonical(makePlayer(p.preset,p.id,x.game,x.rules,false,v).points))))p.points=makePlayer(p.preset,p.id,x.game,x.rules).points;
   continue;
  }
  const legacy=makePlayer(p.preset,p.id,x.game,x.rules,true);
  const isOriginal=JSON.stringify(canonical(p.points))===JSON.stringify(canonical(legacy.points));
  if(isOriginal){p.points=makePlayer(p.preset,p.id,x.game,x.rules).points;continue;}
  for(const s of p.points){
   if(!Array.isArray(s.bonuses)){s.bonuses=[];s.legacyBonuses=true;}
   for(const c of s.cities)if(typeof c.coastal!=='boolean')c.coastal=false;
  }
 }
}
