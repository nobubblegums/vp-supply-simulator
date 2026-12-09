/* One shared pool of player trajectories; rulesets are independent. */
const MAX_SCENARIOS=9;
const SCENARIO_COLORS=['#aeb9ca','#66cfc1','#e9b46b','#c79af1','#ed8496','#6aa9ff','#a3ce76','#f2a574','#e5dc77'];
const PROPOSAL_DESCRIPTION='Remove era decay, reduce starting supply and tech penalties, replace the empire-wide divisor with a population recruitment penalty of 0.5 percentage points per city beyond the first, remove automatic per-city supply. No new policy or naval mechanics. Base and tech coefficients are provisional.';
const SIMPLIFIED_RULES={...DEFAULT_RULES,reduceStartingSupply:1,baseEraReduction:0,flatTechMultiplier:50,popTechMultiplier:50,basePerCity:0,aiPerCity:0,cityPenaltyMode:1,cityPenalty:0,popCityPenaltyBps:50,popCityExemptCount:1,protectPolicyTech:1,protectTraitTech:1};
function makeScenario(id,name,rules,description='',url=''){return {id,name,description,url,rules:{...rules},color:SCENARIO_COLORS[(id-1)%SCENARIO_COLORS.length]};}
const REWORK_URL='https://discord.com/channels/707403015845576735/1580287586109497506/1580287586109497506';
const SANITY_RULES={...DEFAULT_RULES,reduceStartingSupply:1,protectBaseSupply:1,protectCityFlat:1};
const SANITY_DESCRIPTION='Immediate fixes to current VP: reduce starting supply by 5, protect base supply from era decay and the city divisor, and protect HandicapPerCitySupply from technology and city-count penalties. Policy and trait protections are off. All other current rules are retained.';
function sanityScenario(id){return makeScenario(id,'Current + Sanity Fixes',SANITY_RULES,SANITY_DESCRIPTION);}
const PROGRESS_SANITY_NAME='Current + Sanity Fixes + OnlyProgressFlatCitySupply';
const PROGRESS_SANITY_RULES={...SANITY_RULES,protectPolicyTech:1,basePerCity:0,aiPerCity:0,progressBoost:1,traditionBoost:0,authorityBoost:0};
function progressSanityScenario(id){const q=makeScenario(id,PROGRESS_SANITY_NAME,PROGRESS_SANITY_RULES,'Sanity Fixes with automatic flat supply per city removed for all players. Progress alone receives +1 flat supply per city upon completing its first policy tree.');q.color=SCENARIO_COLORS[2];return q;}
const BOOSTED_DESCRIPTION='Simplified supply plus experimental Tradition, Progress and Authority finisher bonuses. Timing and amounts are editable.';
function boostedScenario(id){return makeScenario(id,'Simplified + policy boosts',{...SIMPLIFIED_RULES,policyBoosts:1},BOOSTED_DESCRIPTION);}
const NAVAL_DESCRIPTION='Simplified supply plus independent naval supply, with coastal building transfers and a 60/40 land/naval Great Person allocation.';
function navalScenario(id){return makeScenario(id,'Simplified + naval split',{...SIMPLIFIED_RULES,navalSplit:1},NAVAL_DESCRIPTION);}
function seedScenarios(x){x.scenarios=[makeScenario(1,'Current VP',DEFAULT_RULES,'Pinned upstream reference.'),sanityScenario(5),makeScenario(2,'Simplification Rework',SIMPLIFIED_RULES,PROPOSAL_DESCRIPTION,REWORK_URL),navalScenario(4)];x.activeScenarioId=1;x.nextScenarioId=6;x.navalPresetIntroduced=true;x.sanityPresetIntroduced=true;x.stabilizationVersion=1;return x;}
// Compare effective rules, not key ordering or the legacy master policy flag.
function ruleSignature(r){
 const q={...DEFAULT_RULES,...r},keys=Object.keys(DEFAULT_RULES).filter(k=>k!=='totalTechs'&&k!=='policyBoosts');
 return JSON.stringify([...keys.map(k=>q[k]),...Object.keys(POLICY_BOOST_KEYS).map(k=>policyEnabled(q,k))]);
}
function sameRules(a,b){return ruleSignature(a)===ruleSignature(b);}
const MODIFIED_REFERENCE_NAME='Current VP (Modified)';
function scenarioLabel(s){
 if(s.id===1)return 'Current VP';
 if(s.name===MODIFIED_REFERENCE_NAME||s.name.startsWith(MODIFIED_REFERENCE_NAME+' '))return s.name;
 const stock=s.name==='Current + Sanity Fixes'?SANITY_RULES:s.name==='Simplification Rework'?SIMPLIFIED_RULES:s.name==='Simplified + naval split'?{...SIMPLIFIED_RULES,navalSplit:1}:s.name===PROGRESS_SANITY_NAME?PROGRESS_SANITY_RULES:null;
 if(stock)return s.name+(sameRules(s.rules,stock)?'':' (modified)');
 const label=anyPolicyBoost(s.rules)?(s.name.toLowerCase().includes('policy boosts')?s.name:s.name+' + '+(Object.keys(POLICY_BOOST_KEYS).every(p=>policyEnabled(s.rules,p))?'policy boosts':Object.keys(POLICY_BOOST_KEYS).filter(p=>policyEnabled(s.rules,p)).join(' / ')+' boost')):(s.name.toLowerCase().includes('policy boosts')?s.name+' (off)':s.name);
 return s.rules.navalSplit?(label.toLowerCase().includes('naval split')?label:label+' + naval split'):(label.toLowerCase().includes('naval split')?label+' (off)':label);
}
function currentScenario(x){return x.scenarios.find(s=>s.id===x.activeScenarioId)||x.scenarios[0];}
function scenarioRules(x,s=currentScenario(x)){return {...(s.id===1?DEFAULT_RULES:s.rules),totalTechs:x.rules.totalTechs};}
function forkReference(x,rules=DEFAULT_RULES){
 if(x.scenarios.length>=MAX_SCENARIOS)return null;
 const used=new Set(x.scenarios.map(s=>s.id));let id=Math.max(...used)+1;if(id>1e9){id=2;while(used.has(id))id++;}
 let name=MODIFIED_REFERENCE_NAME,n=2;while(x.scenarios.some(s=>s.name===name))name=MODIFIED_REFERENCE_NAME+' '+n++;
 const q=makeScenario(id,name,{...rules,totalTechs:x.rules.totalTechs},'Editable copy of the pinned Current VP reference.');
 q.color=SCENARIO_COLORS.find(c=>!x.scenarios.some(s=>s.color===c))||q.color;
 x.scenarios.push(q);x.activeScenarioId=id;x.nextScenarioId=id+1;return q;
}
function freshProject(){return seedScenarios(initialState());}
function normalizeScenarios(x){
 if(!x.scenarios){
  const legacy=stripLegacyRuleFields({...DEFAULT_RULES,...x.rules}),different=RULE_FIELDS.some(([k])=>k!=='totalTechs'&&legacy[k]!==DEFAULT_RULES[k]);
  x.rules={...DEFAULT_RULES,totalTechs:legacy.totalTechs};seedScenarios(x);
  if(different){x.scenarios.push(makeScenario(7,'Imported rules',legacy,'Migrated from v0.1.'));x.activeScenarioId=7;x.nextScenarioId=8;}
 }
 if(!Array.isArray(x.scenarios)||x.scenarios.length<1||x.scenarios.length>MAX_SCENARIOS||x.scenarios[0].id!==1)throw Error('Invalid scenario count or missing baseline.');
 const ids=new Set();let legacyReference=null;
 for(const s of x.scenarios){
  if(!Number.isInteger(s.id)||s.id<1||s.id>1e9||ids.has(s.id)||typeof s.name!=='string'||s.name.length>100||typeof s.description!=='string'||s.description.length>3000||typeof s.url!=='string'||s.url.length>1000||!/^#[0-9a-f]{6}$/i.test(s.color)||!s.rules)throw Error('Invalid scenario.');
  ids.add(s.id);
  if(s.id===1){const previous={...DEFAULT_RULES,...validatePolicyRules(s.rules),...validateNavalRules(s.rules),...protectionRules(s.rules)};if(!sameRules(previous,DEFAULT_RULES))legacyReference=previous;Object.assign(s,makeScenario(1,'Current VP',DEFAULT_RULES,'Pinned upstream reference.'));continue;}
  if(s.name==='Simplified supply'){s.name='Simplification Rework';if(!s.url)s.url=REWORK_URL;}
  // Migrate old stock coefficients without discarding custom offsets or explicit new choices.
  if(s.rules.reduceStartingSupply===undefined){
   if(['Simplification Rework','Simplified + naval split','Simplified + policy boosts'].includes(s.name)&&s.rules.baseOffset===-5){s.rules.baseOffset=0;s.rules.reduceStartingSupply=1;}
   if(['Current + Sanity Fixes',PROGRESS_SANITY_NAME].includes(s.name)){
    if(s.rules.baseOffset===0)s.rules.reduceStartingSupply=1;
    if(s.rules.baseEraReduction===0&&s.rules.protectBaseSupply===1)s.rules.baseEraReduction=DEFAULT_RULES.baseEraReduction;
    if(s.description.startsWith('Immediate fixes to current VP: remove era decay'))s.description=SANITY_DESCRIPTION;
   }
  }
  stripLegacyRuleFields(s.rules);Object.assign(s.rules,validatePolicyRules(s.rules),validateNavalRules(s.rules),protectionRules(s.rules,['Simplification Rework','Simplified + naval split','Simplified + policy boosts'].includes(s.name)?1:0));
  if(s.rules.popCityExemptCount===undefined){
   // Migrate the original named proposal, not unrelated custom rulesets.
   const originalProposal=s.id===2&&(s.name==='Simplification Rework'||s.description==="Remove era decay, reduce starting supply and tech penalties, replace the empire-wide divisor with a population recruitment penalty, remove automatic per-city supply. No new policy or naval mechanics. Base and tech coefficients are provisional.");
   s.rules.popCityExemptCount=originalProposal?1:0;
   if(originalProposal&&s.description==="Remove era decay, reduce starting supply and tech penalties, replace the empire-wide divisor with a population recruitment penalty, remove automatic per-city supply. No new policy or naval mechanics. Base and tech coefficients are provisional.")s.description=PROPOSAL_DESCRIPTION;
  }
  for(const [k,,min,max] of RULE_FIELDS){if(k==='totalTechs')continue;const v=s.rules[k];if(!Number.isInteger(v)||v<min||v>max)throw Error('Invalid scenario rule: '+k);}
  s.rules.totalTechs=x.rules.totalTechs;
 }
 // Retire only the unchanged fifth preset; retain user-edited versions.
 const retired=x.scenarios.find(s=>s.name===PROGRESS_SANITY_NAME&&sameRules(s.rules,PROGRESS_SANITY_RULES)&&s.description===progressSanityScenario(s.id).description&&!s.url);
 if(retired){x.scenarios=x.scenarios.filter(s=>s!==retired);ids.delete(retired.id);if(x.activeScenarioId===retired.id)x.activeScenarioId=x.scenarios.find(s=>s.name==='Current + Sanity Fixes')?.id??1;}
 if(x.stabilizationVersion!==1){
  const legacySanity=x.scenarios.find(s=>s.name==='Current + Sanity Fixes'&&sameRules(s.rules,{...SANITY_RULES,protectPolicyTech:1})&&s.description.startsWith('Immediate fixes to current VP:')&&!s.url);
  if(legacySanity){legacySanity.rules.protectPolicyTech=0;legacySanity.description=SANITY_DESCRIPTION;}
  x.stabilizationVersion=1;
 }
 if(legacyReference){
  const priorActive=x.activeScenarioId;
  const q=forkReference(x,legacyReference);
  if(!q)throw Error('This older project has a modified reference and '+MAX_SCENARIOS+' occupied scenario slots. Free a slot in the exported JSON before importing; no scenario has been overwritten.');
  ids.add(q.id);if(priorActive!==1)x.activeScenarioId=priorActive;
 }
 // Replace the retired, unedited stock policy proposal only. Keep customized versions.
 if(x.sanityPresetIntroduced!==true){
  const legacy=x.scenarios.find(s=>s.id===3&&s.name==='Simplified + policy boosts'&&s.description===BOOSTED_DESCRIPTION&&!s.url);
  const oldStock={...SIMPLIFIED_RULES,policyBoosts:1,totalTechs:x.rules.totalTechs};
  if(legacy&&Object.keys(oldStock).every(k=>legacy.rules[k]===oldStock[k])&&Object.keys(POLICY_BOOST_KEYS).every(p=>policyEnabled(legacy.rules,p))){
   x.scenarios=x.scenarios.filter(s=>s!==legacy);ids.delete(legacy.id);
  }
  if(x.scenarios.length<MAX_SCENARIOS&&!x.scenarios.some(s=>s.name==='Current + Sanity Fixes')){
   const q=sanityScenario(Math.max(...ids)+1);
   q.color=SCENARIO_COLORS.find(c=>!x.scenarios.some(s=>s.color===c))||q.color;
   x.scenarios.splice(1,0,q);ids.add(q.id);if(legacy&&x.activeScenarioId===legacy.id&&!ids.has(legacy.id))x.activeScenarioId=q.id;
   x.sanityPresetIntroduced=true;
  }else if(x.scenarios.some(s=>s.name==='Current + Sanity Fixes'))x.sanityPresetIntroduced=true;
 }
 // Insert the new built-in once without changing existing IDs or overwriting custom scenarios.
 if(x.navalPresetIntroduced!==true){
  if(x.scenarios.length<MAX_SCENARIOS&&!x.scenarios.some(s=>s.name==='Simplified + naval split')){
   const q=navalScenario(Math.max(...ids)+1);
   q.color=SCENARIO_COLORS.find(c=>!x.scenarios.some(s=>s.color===c))||q.color;
   const policyIndex=x.scenarios.findIndex(s=>s.name==='Simplified + policy boosts');
   const simplifiedIndex=x.scenarios.findIndex(s=>s.name==='Simplification Rework');
   x.scenarios.splice(policyIndex>=0?policyIndex:simplifiedIndex>=0?simplifiedIndex+1:x.scenarios.length,0,q);
   ids.add(q.id);x.navalPresetIntroduced=true;
  }else if(x.scenarios.some(s=>s.name==='Simplified + naval split'))x.navalPresetIntroduced=true;
 }
 delete x.progressSanityPresetIntroduced;
 x.nextScenarioId=Math.max(...ids)+1;if(!ids.has(x.activeScenarioId))x.activeScenarioId=1;return x;
}
function scenarioResult(x,s,p,t){return supply(scenarioRules(x,s),x.game,p,snapshot(p,t),gameEra(x.game,t));}
function average(a){return a.length?a.reduce((s,v)=>s+v,0)/a.length:null;}
function relativeValue(v,b,mode){if(v===null||v===undefined||mode!=='absolute'&&(b===null||b===undefined))return null;return mode==='delta'?v-b:mode==='percent'?(b===0?null:(v-b)*100/Math.abs(b)):v;}
function scenarioReport(series){
 const all=series.flat(),endCaps=series.map(a=>a.at(-1).total);
 return {mean:average(all.map(a=>a.total)),end:average(endCaps),endLand:all[0]?.split?average(series.map(a=>a.at(-1).landTotal)):null,endNaval:all[0]?.split?average(series.map(a=>a.at(-1).navalTotal)):null,peak:Math.max(...all.map(a=>a.total)),gap:Math.max(...endCaps)-Math.min(...endCaps),warLoss:average(all.map(a=>a.beforeWar-a.total))};
}
