/* Reusable custom player templates. Store complete trajectories, not just active checkboxes. */
const MAX_CUSTOM_PRESETS=30;
function presetChoices(x){return [...Object.keys(PRESETS).map(k=>[k,k]),...(x.customPresets||[]).map(q=>['saved:'+q.id,'Saved: '+q.name])];}
function storePlayerPreset(x,p,name){
 name=String(name).trim().slice(0,100);
 if(!name)throw Error('Enter a preset name.');
 x.customPresets??=[];
 const found=x.customPresets.find(q=>q.name.toLowerCase()===name.toLowerCase());
 if(!found&&x.customPresets.length>=MAX_CUSTOM_PRESETS)throw Error('Maximum '+MAX_CUSTOM_PRESETS+' saved presets.');
 const id=found?.id??Math.max(0,...x.customPresets.map(q=>q.id))+1;
 const player=copy(p);delete player.savedPresetId;
 const entry={id,name,player,turns:x.game.turns,totalTechs:x.rules.totalTechs};
 if(found)x.customPresets[x.customPresets.indexOf(found)]=entry;else x.customPresets.push(entry);
 return entry;
}
function removePlayerPreset(x,id){
 x.customPresets=(x.customPresets||[]).filter(q=>q.id!==id);
 for(const p of x.players)if(p.savedPresetId===id)delete p.savedPresetId;
}
function makePlayerFromChoice(x,key,id){
 if(Object.hasOwn(PRESETS,key))return makePlayer(key,id,x.game,x.rules);
 const q=(x.customPresets||[]).find(q=>'saved:'+q.id===key);
 if(!q)throw Error('Unknown player preset.');
 const p=copy(q.player);p.id=id;p.name=q.name;p.savedPresetId=q.id;
 // Preserve relative timeline if a saved template is used after changing game length.
 const byTurn=new Map();
 for(const s of p.points){
  s.turn=Math.round(s.turn*x.game.turns/q.turns);
  s.tech=clamp(Math.round(s.tech*x.rules.totalTechs/q.totalTechs),0,x.rules.totalTechs);
  byTurn.set(s.turn,s);
 }
 p.points=[...byTurn.values()].sort((a,b)=>a.turn-b.turn);
 return p;
}
function validateCustomPresets(x,validateProject){
 if(x.customPresets===undefined)x.customPresets=[];
 if(!Array.isArray(x.customPresets)||x.customPresets.length>MAX_CUSTOM_PRESETS)throw Error('Invalid saved presets.');
 const ids=new Set(),names=new Set(),int=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
 for(const q of x.customPresets){
  if(!q||!int(q.id,1,1e9)||ids.has(q.id)||typeof q.name!=='string'||!q.name.trim()||q.name.length>100||names.has(q.name.toLowerCase())||!int(q.turns,8,800)||!int(q.totalTechs,1,500)||!q.player)throw Error('Invalid saved preset.');
  ids.add(q.id);names.add(q.name.toLowerCase());
  // Reuse the player/project schema validator with an empty preset collection.
  const test={rules:{...DEFAULT_RULES,totalTechs:q.totalTechs},game:{...x.game,turns:q.turns,eraPoints:[{turn:0,era:0}]},players:[{...copy(q.player),savedPresetId:q.id}],customPresets:[]};
  const p=validateProject(test).players[0];delete p.savedPresetId;q.player=p;
 }
 for(const p of x.players)if(!ids.has(p.savedPresetId))delete p.savedPresetId;
}
