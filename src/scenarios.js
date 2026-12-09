/* One shared pool of player trajectories; rulesets are independent. */
const SCENARIO_COLORS=['#aeb9ca','#66cfc1','#e9b46b','#c79af1','#ed8496'];
const PROPOSAL_DESCRIPTION='Remove era decay, reduce starting supply and tech penalties, replace the empire-wide divisor with a population recruitment penalty of 0.5 percentage points per city beyond the first, remove automatic per-city supply. No new policy or naval mechanics. Base and tech coefficients are provisional.';
const SIMPLIFIED_RULES={...DEFAULT_RULES,baseOffset:-5,baseEraReduction:0,flatTechMultiplier:50,popTechMultiplier:50,basePerCity:0,aiPerCity:0,cityPenaltyMode:1,cityPenalty:0,popCityPenaltyBps:50,popCityExemptCount:1};
function makeScenario(id,name,rules,description='',url=''){return {id,name,description,url,rules:{...rules},color:SCENARIO_COLORS[(id-1)%SCENARIO_COLORS.length]};}
function seedScenarios(x){x.scenarios=[makeScenario(1,'Current VP',DEFAULT_RULES,'Pinned upstream reference.'),makeScenario(2,'Simplified supply',SIMPLIFIED_RULES,PROPOSAL_DESCRIPTION)];x.activeScenarioId=1;x.nextScenarioId=3;return x;}
function currentScenario(x){return x.scenarios.find(s=>s.id===x.activeScenarioId)||x.scenarios[0];}
function scenarioRules(x,s=currentScenario(x)){return {...(s.id===1?DEFAULT_RULES:s.rules),totalTechs:x.rules.totalTechs};}
function freshProject(){return seedScenarios(initialState());}
function normalizeScenarios(x){
 if(!x.scenarios){
  const legacy=stripLegacyRuleFields({...DEFAULT_RULES,...x.rules}),different=RULE_FIELDS.some(([k])=>k!=='totalTechs'&&legacy[k]!==DEFAULT_RULES[k]);
  x.rules={...DEFAULT_RULES,totalTechs:legacy.totalTechs};seedScenarios(x);
  if(different){x.scenarios.push(makeScenario(3,'Imported rules',legacy,'Migrated from v0.1.'));x.activeScenarioId=3;x.nextScenarioId=4;}
 }
 if(!Array.isArray(x.scenarios)||x.scenarios.length<1||x.scenarios.length>5||x.scenarios[0].id!==1)throw Error('Invalid scenario count or missing baseline.');
 const ids=new Set();
 for(const s of x.scenarios){
  if(!Number.isInteger(s.id)||s.id<1||s.id>1e9||ids.has(s.id)||typeof s.name!=='string'||s.name.length>100||typeof s.description!=='string'||s.description.length>3000||typeof s.url!=='string'||s.url.length>1000||!/^#[0-9a-f]{6}$/i.test(s.color)||!s.rules)throw Error('Invalid scenario.');
  ids.add(s.id);
  if(s.id===1){Object.assign(s,makeScenario(1,'Current VP',DEFAULT_RULES,'Pinned upstream reference.'));continue;}
  stripLegacyRuleFields(s.rules);
  if(s.rules.popCityExemptCount===undefined){
   // Migrate the original named proposal, not unrelated custom rulesets.
   const originalProposal=s.id===2&&(s.name==='Simplified supply'||s.description==="Remove era decay, reduce starting supply and tech penalties, replace the empire-wide divisor with a population recruitment penalty, remove automatic per-city supply. No new policy or naval mechanics. Base and tech coefficients are provisional.");
   s.rules.popCityExemptCount=originalProposal?1:0;
   if(originalProposal&&s.description==="Remove era decay, reduce starting supply and tech penalties, replace the empire-wide divisor with a population recruitment penalty, remove automatic per-city supply. No new policy or naval mechanics. Base and tech coefficients are provisional.")s.description=PROPOSAL_DESCRIPTION;
  }
  for(const [k,,min,max] of RULE_FIELDS){if(k==='totalTechs')continue;const v=s.rules[k];if(!Number.isInteger(v)||v<min||v>max)throw Error('Invalid scenario rule: '+k);}
  s.rules.totalTechs=x.rules.totalTechs;
 }
 x.nextScenarioId=Math.max(...ids)+1;if(!ids.has(x.activeScenarioId))x.activeScenarioId=1;return x;
}
function scenarioResult(x,s,p,t){return supply(scenarioRules(x,s),x.game,p,snapshot(p,t),gameEra(x.game,t));}
function average(a){return a.length?a.reduce((s,v)=>s+v,0)/a.length:null;}
function relativeValue(v,b,mode){return mode==='delta'?v-b:mode==='percent'?(b===0?null:(v-b)*100/Math.abs(b)):v;}
function scenarioReport(series){
 const all=series.flat(),endCaps=series.map(a=>a.at(-1).total);
 return {mean:average(all.map(a=>a.total)),end:average(endCaps),peak:Math.max(...all.map(a=>a.total)),gap:Math.max(...endCaps)-Math.min(...endCaps),warLoss:average(all.map(a=>a.beforeWar-a.total))};
}
