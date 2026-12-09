/* One shared pool of player trajectories; rulesets are independent. */
const SCENARIO_COLORS=['#aeb9ca','#66cfc1','#e9b46b','#c79af1','#ed8496'];
const PROPOSAL_DESCRIPTION='Remove era decay, reduce starting supply and tech penalties, replace the empire-wide divisor with a population recruitment penalty of 0.5 percentage points per city beyond the first, remove automatic per-city supply. No new policy or naval mechanics. Base and tech coefficients are provisional.';
const SIMPLIFIED_RULES={...DEFAULT_RULES,baseOffset:-5,baseEraReduction:0,flatTechMultiplier:50,popTechMultiplier:50,basePerCity:0,aiPerCity:0,cityPenaltyMode:1,cityPenalty:0,popCityPenaltyBps:50,popCityExemptCount:1,harborLandRate:10,protectPolicyTech:1,protectTraitTech:1};
function makeScenario(id,name,rules,description='',url=''){return {id,name,description,url,rules:{...rules},color:SCENARIO_COLORS[(id-1)%SCENARIO_COLORS.length]};}
const BOOSTED_DESCRIPTION='Simplified supply plus experimental Tradition, Progress and Authority finisher bonuses. Timing and amounts are editable.';
function boostedScenario(id){return makeScenario(id,'Simplified + policy boosts',{...SIMPLIFIED_RULES,policyBoosts:1},BOOSTED_DESCRIPTION);}
const NAVAL_DESCRIPTION='Simplified supply plus independent naval supply, with coastal building transfers and a 60/40 land/naval Great Person allocation.';
function navalScenario(id){return makeScenario(id,'Simplified + naval split',{...SIMPLIFIED_RULES,navalSplit:1},NAVAL_DESCRIPTION);}
function seedScenarios(x){x.scenarios=[makeScenario(1,'Current VP',DEFAULT_RULES,'Pinned upstream reference.'),makeScenario(2,'Simplified supply',SIMPLIFIED_RULES,PROPOSAL_DESCRIPTION),navalScenario(4),boostedScenario(3)];x.activeScenarioId=1;x.nextScenarioId=5;x.navalPresetIntroduced=true;return x;}
function scenarioLabel(s){const label=s.rules.policyBoosts?(s.name.toLowerCase().includes('policy boosts')?s.name:s.name+' + policy boosts'):(s.name.toLowerCase().includes('policy boosts')?s.name+' (off)':s.name);return s.rules.navalSplit?(label.toLowerCase().includes('naval split')?label:label+' + naval split'):(label.toLowerCase().includes('naval split')?label+' (off)':label);}
function currentScenario(x){return x.scenarios.find(s=>s.id===x.activeScenarioId)||x.scenarios[0];}
function scenarioRules(x,s=currentScenario(x)){return {...(s.id===1?{...DEFAULT_RULES,...policyRules(s.rules),...navalRules(s.rules),...protectionRules(s.rules)}:s.rules),totalTechs:x.rules.totalTechs};}
function freshProject(){return seedScenarios(initialState());}
function normalizeScenarios(x){
 const needsBoostedScenario=Array.isArray(x.scenarios)&&x.scenarios[0]?.rules?.policyBoosts===undefined;
 if(!x.scenarios){
  const legacy=stripLegacyRuleFields({...DEFAULT_RULES,...x.rules}),different=RULE_FIELDS.some(([k])=>k!=='totalTechs'&&legacy[k]!==DEFAULT_RULES[k]);
  x.rules={...DEFAULT_RULES,totalTechs:legacy.totalTechs};seedScenarios(x);
  if(different){x.scenarios.push(makeScenario(5,'Imported rules',legacy,'Migrated from v0.1.'));x.activeScenarioId=5;x.nextScenarioId=6;}
 }
 if(!Array.isArray(x.scenarios)||x.scenarios.length<1||x.scenarios.length>5||x.scenarios[0].id!==1)throw Error('Invalid scenario count or missing baseline.');
 const ids=new Set();
 for(const s of x.scenarios){
  if(!Number.isInteger(s.id)||s.id<1||s.id>1e9||ids.has(s.id)||typeof s.name!=='string'||s.name.length>100||typeof s.description!=='string'||s.description.length>3000||typeof s.url!=='string'||s.url.length>1000||!/^#[0-9a-f]{6}$/i.test(s.color)||!s.rules)throw Error('Invalid scenario.');
  ids.add(s.id);
  if(s.id===1){Object.assign(s,makeScenario(1,'Current VP',{...DEFAULT_RULES,...validatePolicyRules(s.rules),...validateNavalRules(s.rules),...protectionRules(s.rules)},'Pinned upstream reference.'));continue;}
  if(s.rules.harborLandRate===undefined)s.rules.harborLandRate=['Simplified supply','Simplified + naval split','Simplified + policy boosts'].includes(s.name)?10:0;
  stripLegacyRuleFields(s.rules);Object.assign(s.rules,validatePolicyRules(s.rules),validateNavalRules(s.rules),protectionRules(s.rules,['Simplified supply','Simplified + naval split','Simplified + policy boosts'].includes(s.name)?1:0));
  if(s.rules.popCityExemptCount===undefined){
   // Migrate the original named proposal, not unrelated custom rulesets.
   const originalProposal=s.id===2&&(s.name==='Simplified supply'||s.description==="Remove era decay, reduce starting supply and tech penalties, replace the empire-wide divisor with a population recruitment penalty, remove automatic per-city supply. No new policy or naval mechanics. Base and tech coefficients are provisional.");
   s.rules.popCityExemptCount=originalProposal?1:0;
   if(originalProposal&&s.description==="Remove era decay, reduce starting supply and tech penalties, replace the empire-wide divisor with a population recruitment penalty, remove automatic per-city supply. No new policy or naval mechanics. Base and tech coefficients are provisional.")s.description=PROPOSAL_DESCRIPTION;
  }
  for(const [k,,min,max] of RULE_FIELDS){if(k==='totalTechs')continue;const v=s.rules[k];if(!Number.isInteger(v)||v<min||v>max)throw Error('Invalid scenario rule: '+k);}
  s.rules.totalTechs=x.rules.totalTechs;
 }
 if(needsBoostedScenario&&x.scenarios.length<5){
  const q=boostedScenario(Math.max(...ids)+1);
  q.color=SCENARIO_COLORS.find(c=>!x.scenarios.some(s=>s.color===c))||q.color;
  x.scenarios.push(q);ids.add(q.id);
 }
 // Insert the new built-in once without changing existing IDs or overwriting custom scenarios.
 if(x.navalPresetIntroduced!==true){
  if(x.scenarios.length<5&&!x.scenarios.some(s=>s.name==='Simplified + naval split')){
   const q=navalScenario(Math.max(...ids)+1);
   q.color=SCENARIO_COLORS.find(c=>!x.scenarios.some(s=>s.color===c))||q.color;
   const policyIndex=x.scenarios.findIndex(s=>s.name==='Simplified + policy boosts');
   const simplifiedIndex=x.scenarios.findIndex(s=>s.name==='Simplified supply');
   x.scenarios.splice(policyIndex>=0?policyIndex:simplifiedIndex>=0?simplifiedIndex+1:x.scenarios.length,0,q);
   ids.add(q.id);x.navalPresetIntroduced=true;
  }else if(x.scenarios.some(s=>s.name==='Simplified + naval split'))x.navalPresetIntroduced=true;
 }
 x.nextScenarioId=Math.max(...ids)+1;if(!ids.has(x.activeScenarioId))x.activeScenarioId=1;return x;
}
function scenarioResult(x,s,p,t){return supply(scenarioRules(x,s),x.game,p,snapshot(p,t),gameEra(x.game,t));}
function average(a){return a.length?a.reduce((s,v)=>s+v,0)/a.length:null;}
function relativeValue(v,b,mode){if(v===null||v===undefined||mode!=='absolute'&&(b===null||b===undefined))return null;return mode==='delta'?v-b:mode==='percent'?(b===0?null:(v-b)*100/Math.abs(b)):v;}
function scenarioReport(series){
 const all=series.flat(),endCaps=series.map(a=>a.at(-1).total);
 return {mean:average(all.map(a=>a.total)),end:average(endCaps),endLand:all[0]?.split?average(series.map(a=>a.at(-1).landTotal)):null,endNaval:all[0]?.split?average(series.map(a=>a.at(-1).navalTotal)):null,peak:Math.max(...all.map(a=>a.total)),gap:Math.max(...endCaps)-Math.min(...endCaps),warLoss:average(all.map(a=>a.beforeWar-a.total))};
}
