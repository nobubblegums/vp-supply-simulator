/* Synthetic trajectories; independently editable player objects, not a Civ AI simulation. */
const copy=x=>JSON.parse(JSON.stringify(x));
const PRESETS_V041={
 Tradition:{counts:[1,3,4,4,5,5,5,5,5],pops:[3,17,37,61,100,135,170,205,225],tech:[1,10,22,34,46,58,70,78,82]},
 Progress:{counts:[1,4,7,9,10,11,12,12,12],pops:[3,18,42,72,100,143,184,228,252],tech:[1,11,23,35,47,59,71,79,82]},
 Authority:{counts:[1,4,6,9,12,14,15,16,16],pops:[3,16,36,63,96,126,165,208,235],tech:[1,9,20,31,43,55,67,76,82]}
};
// Provisional 400-turn city-count targets, with individual acquisitions staggered within eras.
const FOUNDING_TURNS={
 Tradition:[0,26,47,72,94,186],
 Progress:[0,27,42,52,64,74,84,94,103,120,136,149,178,197,240,290],
 Authority:[0,28,40,52,73,91,102,116,128,140,151,174,189,201,245,290]
};
const FOUNDING_TURNS_V043={...FOUNDING_TURNS,Authority:[0,28,40,52,76,98,140,188]};
const PRESETS=Object.fromEntries(Object.entries(PRESETS_V041).map(([name,data])=>[name,{...data,counts:START_TURNS.map(t=>FOUNDING_TURNS[name].filter(v=>v<=t).length)}]));
const evenGpSupply=v=>Math.floor(v/2)*2;
const PLAYER_FIELDS=[['traitBase','Trait base supply'],['traitCity','Trait flat per city'],['traitPop','Trait population rate (%)'],['traitPuppet','Trait puppet modifier (pp)'],['handicapBase','Extra handicap base'],['handicapCity','Extra handicap per city'],['handicapPop','Extra handicap population rate (pp)'],['handicapEraFlat','Handicap flat per global era'],['handicapPct','Handicap final modifier (pp)'],['handicapEraPct','Handicap modifier per global era (pp)']];
const SNAP_FIELDS=[['tech','Technologies known',0,500],['era','Player era',0,7],['policyFlat','Other policy flat supply (manual)',-100,200],['policyPop','Other policy population rate (pp, manual)',-100,200],['globalFlat','Other global flat per city (manual)',-100,200],['globalPop','Other non-policy population rate per city (pp, manual)',-100,200],['puppetChange','Other puppet modifier (pp)',-100,200],['gp','Accumulated GP supply (2 per Great Person)',0,200],['weariness','Highest war weariness (%)',0,100]];
function makePlayer(preset,id,game,rules,legacy=false,schedule='current'){
 const p={id,name:preset,preset,color:COLORS[(id-1)%COLORS.length],ai:false,difficulty:-1,points:[]};
 PLAYER_FIELDS.forEach(([k])=>p[k]=0);
 const current=!legacy&&(schedule==='current'||schedule==='v043'||schedule==='v061');
 const founding=schedule==='v043'?FOUNDING_TURNS_V043:FOUNDING_TURNS;
 const table=current?Object.fromEntries(Object.entries(PRESETS_V041).map(([name,data])=>[name,{...data,counts:START_TURNS.map(t=>founding[name].filter(v=>v<=t).length)}])):PRESETS_V041;
 const data=table[preset]||table.Tradition;
 for(let i=0;i<9;i++){
  const n=data.counts[i],pop=data.pops[i],cities=[];
  // Capital slightly larger; remaining citizens apportioned to cities deterministically.
  const cap=n===1?pop:Math.min(pop-n+1,Math.round(pop/n*1.6));
  const remaining=pop-cap;
  for(let j=0;j<n;j++){
   const cp=j===0?cap:Math.floor(remaining/(n-1))+(j<=remaining%(n-1)?1:0);
   const coast=legacy||schedule==='v03'?j%3===0:j%2===0; const age=i-(p.points.findIndex(q=>q.cities.some(c=>c.id===j+1))<0?i:p.points.findIndex(q=>q.cities.some(c=>c.id===j+1)));
   // Approximate acquisition schedule for +1 Barracks, Armory, Academy, Lighthouse, Harbor, Seaport, Stable.
   const flat=(i>=1&&age>=0?1:0)+(i>=3&&age>=1?1:0)+(i>=5&&age>=1?1:0)+(coast&&i>=1?1:0)+(coast&&i>=3&&age>=1?1:0)+(coast&&i>=5&&age>=1?1:0)+(j%2===0&&i>=3&&age>=1?1:0)+(j===0&&i>=3?3:0);
   cities.push({id:j+1,name:j===0?'Capital':`City ${j+1}`,pop:Math.max(1,cp),flat:legacy?flat:0,rate:0,...(legacy?{}:{coastal:coast}),puppet:preset==='Authority'&&i>=3&&j>=n-2,ignore:false});
  }
  p.points.push({turn:Math.round(START_TURNS[i]/400*game.turns),era:Math.max(game.startEra,Math.min(i,7)),tech:Math.max(0,Math.round(data.tech[i]/82*rules.totalTechs)),policyFlat:legacy&&preset==='Authority'&&i>=2?5:0,policyPop:0,globalFlat:0,globalPop:0,puppetChange:0,gp:current?evenGpSupply(Math.max(0,i-2)*(preset==='Authority'?2:1)):Math.max(0,i-2)*(preset==='Authority'?2:1),weariness:preset==='Authority'&&schedule!=='current'||preset==='Authority'&&legacy?[0,5,20,35,0,45,10,25,0][i]:0,cities,...(legacy?{}:{bonuses:schedule==='v03'?v03PresetBonuses(preset,i):presetBonuses(preset,Math.max(game.startEra,Math.min(i,7)),false,false,schedule)})});
 }
 if(current){
  // Keep the existing era population, tech and other state anchors; add only city acquisition
  // and synthetic unlock/policy checkpoints. New cities start at one population.
  const scale=t=>Math.round(t/400*game.turns);
  const arrivals=(founding[preset]||founding.Tradition).map(scale);
  const barracksAt=scale((START_TURNS[0]+START_TURNS[1])/2);
  const policyAt=scale((START_TURNS[1]+START_TURNS[2])/2);
  const anchors=p.points.slice(),anchorPlayer={...p,points:anchors};
  const times=new Set([...arrivals,...(game.startEra===0?[barracksAt]:[]),...((preset==='Authority'||preset==='Tradition')&&game.startEra<=1?[policyAt]:[])]);
  for(const t of [...times].sort((a,b)=>a-b)){
   if(anchors.some(s=>s.turn===t))continue;
   const next=anchors.find(s=>s.turn>t);if(!next)continue;
   const s=snapshot(anchorPlayer,t);
   for(const c of next.cities){
    if(s.cities.some(q=>q.id===c.id))continue;
    const founded=arrivals[c.id-1];
    if(founded<=t)s.cities.push({...c,pop:Math.max(1,Math.round(1+(c.pop-1)*(t-founded)/Math.max(1,next.turn-founded)))});
   }
   s.bonuses=presetBonuses(preset,s.era,t>=barracksAt,t>=policyAt);
   p.points.push(s);
  }
  // Also handle advanced starts and scaled timelines where an event coincides with an anchor.
  for(const s of anchors)s.bonuses=presetBonuses(preset,s.era,s.turn>=barracksAt,s.turn>=policyAt);
  p.points.sort((a,b)=>a.turn-b.turn);
  return p;
 }
 // Research and policy choices are not simulated: represent Ancient Barracks
 // and Classical Dominance with extra, synthetic mid-era checkpoints.
 if(!legacy&&schedule!=='v03'){
  const midpoints=[[0,1,game.startEra===0],[1,2,preset==='Authority'&&game.startEra<=1]];
  for(const [a,b,enabled] of midpoints){
   if(!enabled)continue;
   const t=Math.round((START_TURNS[a]+START_TURNS[b])/2/400*game.turns);
   if(p.points.some(s=>s.turn===t))continue;
   const s=snapshot(p,t);s.bonuses=presetBonuses(preset,s.era,a===0,a===1,schedule);
   p.points.push(s);p.points.sort((x,y)=>x.turn-y.turn);
  }
  // With a Classical advanced start, Dominance should persist across any
  // subsequent Classical checkpoints once its synthetic adoption occurs.
  if(preset==='Authority'&&game.startEra===1){
   const t=Math.round((START_TURNS[1]+START_TURNS[2])/2/400*game.turns);
   for(const s of p.points)if(s.turn>=t&&s.era===1&&!s.bonuses.includes('dominance'))s.bonuses.push('dominance');
  }
 }
 return p;
}
function snapshot(p,t){
 const points=p.points;let a=points[0],b=points[0];
 for(const q of points){if(q.turn<=t)a=q; if(q.turn>=t){b=q;break;} b=q;}
 if(a.turn===b.turn||t<=a.turn)return {...copy(a),turn:t};
 const f=(t-a.turn)/(b.turn-a.turn), mix=(x,y)=>Math.round(x+(y-x)*f);
 const s=copy(a);s.turn=t;
 for(const key of ['tech','weariness'])s[key]=mix(a[key],b[key]);
 s.cities=s.cities.map(c=>{const next=b.cities.find(x=>x.id===c.id);return next?{...c,pop:mix(c.pop,next.pop)}:c;});
 return s;
}
function gameEra(g,t){return g.eraPoints.reduce((e,x)=>x.turn<=t?x.era:e,g.startEra);}
function initialState(){const x=defaults();return {...x,players:Object.keys(PRESETS).map((k,i)=>makePlayer(k,i+1,x.game,x.rules)),nextId:4,customPresets:[]};}
