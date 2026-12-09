/* Source-pinned balance data. Technology count is inferred from TechTreeSweeps, not a loaded DB. */
const UPSTREAM = '30c62b947f67a827efc4a6dcce5d3f60f10a5018';
const ERAS = ['Ancient','Classical','Medieval','Renaissance','Industrial','Modern','Atomic','Information'];
const DIFFICULTIES = ['Settler','Chieftain','Warlord','Prince','King','Emperor','Immortal','Deity'];
const RULE_FIELDS = [
 ['totalTechs','Total technologies',1,500],['baseEraReduction','Base era reduction (×100)',0,1000],
 ['flatTechMultiplier','Flat tech divisor multiplier (%)',0,1000],['popTechMultiplier','Population tech divisor multiplier (%)',0,1000],
 ['cityPenalty','Empire-wide city divisor penalty (%)',0,100],['baseOffset','Additional adjustment to handicap base supply',-50,50],['techStartEra','Tech reduction starts at era',0,7],['cityPenaltyMode','City penalty target',0,1],['popCityPenaltyBps','Population penalty per city (basis points; 50 = 0.5 pp)',0,2000],['countAllCities','Population penalty city count',0,1],['popCityExemptCount','Cities exempt from population penalty count',0,100],['puppetPercent','Puppet supply (%)',0,200],
 ['wearinessCap','Max weariness supply reduction (%)',0,100],
 ['basePerCity','Handicap flat supply per city',0,50],['basePopRate','Handicap population supply (%)',0,200],
 ['aiPerCity','AI bonus flat supply per city',0,50],['aiPopRate','AI bonus population supply (%)',0,200]
];
// Experimental policy overlay, independent of the pinned core supply rules.
const POLICY_FIELDS=[
 ['traditionFinisherTurn','Tradition finisher turn',0,400],
 ['progressFinisherTurn','Progress finisher turn',0,400],
 ['authorityFinisherTurn','Authority finisher turn',0,400],
 ['traditionFinisherRate','Tradition: population supply bonus (pp)',0,200],
 ['guardhouseRate','Royal Guardhouse: capital population bonus (pp)',0,200],
 ['progressFinisherFlat','Progress: flat supply per city',0,50],
 ['authorityFinisherFlat','Authority: extra flat per barracks-line building',0,50]
];
const DEFAULT_POLICY_RULES={policyBoosts:0,traditionFinisherTurn:105,progressFinisherTurn:105,authorityFinisherTurn:105,traditionFinisherRate:10,guardhouseRate:20,progressFinisherFlat:1,authorityFinisherFlat:1};
const POLICY_BOOST_KEYS={Tradition:'traditionBoost',Progress:'progressBoost',Authority:'authorityBoost'};
function policyEnabled(r,preset){return !!(r?.[POLICY_BOOST_KEYS[preset]]??r?.policyBoosts);}
function anyPolicyBoost(r){return Object.keys(POLICY_BOOST_KEYS).some(p=>policyEnabled(r,p));}
function policyRules(r){const q=Object.fromEntries(Object.keys(DEFAULT_POLICY_RULES).map(k=>[k,r?.[k]??DEFAULT_POLICY_RULES[k]]));for(const k of Object.values(POLICY_BOOST_KEYS))if(r?.[k]!==undefined)q[k]=r[k];return q;}
function validatePolicyRules(r){
 const q=policyRules(r);
 if(![0,1].includes(q.policyBoosts)||Object.values(POLICY_BOOST_KEYS).some(k=>q[k]!==undefined&&![0,1].includes(q[k])))throw Error('Invalid policy boosts toggle.');
 for(const [k,,min,max] of POLICY_FIELDS)if(!Number.isInteger(q[k])||q[k]<min||q[k]>max)throw Error('Invalid policy coefficient: '+k);
 return q;
}
function finisherTurn(r,g,preset){return Math.round((r[preset.toLowerCase()+'FinisherTurn']??105)*g.turns/400);}
// Naval separation is independent of the policy overlay and core land coefficients.
const NAVAL_FIELDS=[
 ['navalBase','Starting naval supply',0,100],
 ['navalCity','Naval supply per coastal city',0,50],
 ['navalBuilding','Lighthouse / Seaport flat naval supply (each)',0,50],['navalHarborRate','Harbor naval supply from population (%)',0,200],
 ['gpLandPercent','Great Person supply allocated to naval (%)',0,100]
];
const DEFAULT_NAVAL_RULES={navalSplit:0,navalBase:2,navalCity:1,navalBuilding:1,navalHarborRate:10,gpLandPercent:60};
function navalRules(r){return Object.fromEntries(Object.keys(DEFAULT_NAVAL_RULES).map(k=>[k,r?.[k]??DEFAULT_NAVAL_RULES[k]]));}
function validateNavalRules(r){
 const q=navalRules(r);
 if(![0,1].includes(q.navalSplit))throw Error('Invalid naval split toggle.');
 for(const [k,,min,max] of NAVAL_FIELDS)if(!Number.isInteger(q[k])||q[k]<min||q[k]>max)throw Error('Invalid naval coefficient: '+k);
 return q;
}
const DEFAULT_PROTECTION_RULES={protectPolicyTech:0,protectTraitTech:0,protectGuardhouseTech:0,protectTraitPopTech:0,protectBaseSupply:0,protectCityFlat:0,reduceStartingSupply:0};
function protectionRules(r,defaultValue=0){
 const q={};
 for(const k of Object.keys(DEFAULT_PROTECTION_RULES)){q[k]=r?.[k]??(['protectPolicyTech','protectTraitTech'].includes(k)?defaultValue:0);if(![0,1].includes(q[k]))throw Error('Invalid technology protection: '+k);}
 return q;
}
const DEFAULT_RULES = {totalTechs:82,baseEraReduction:100,flatTechMultiplier:100,popTechMultiplier:100,cityPenalty:5,puppetPercent:30,wearinessCap:34,basePerCity:1,basePopRate:20,aiPerCity:1,aiPopRate:20,baseOffset:0,techStartEra:0,cityPenaltyMode:0,popCityPenaltyBps:0,countAllCities:0,popCityExemptCount:0,...DEFAULT_POLICY_RULES,...DEFAULT_NAVAL_RULES,...DEFAULT_PROTECTION_RULES};
// Drop obsolete non-supply settings during import (also for scenario rules).
function stripLegacyRuleFields(r){
 for(const k of ['harborLandRate','wearinessCost','productionPerUnit','growthPerUnit','productionCap','growthCap'])delete r[k];
 return r;
}
const BASES=[17,16,15,15,15,14,14,13], AI_BASES=[15,15,15,15,15,17,18,18];
const START_TURNS=[0,55,105,155,205,255,305,355,400];
const COLORS=['#e9b46b','#59c4b8','#e17d91','#91aaff','#b5d17b','#c79af1','#f28f64','#65bddc','#d6cf77','#e8aada'];
function defaults(){return {rules:{...DEFAULT_RULES},game:{difficulty:3,startEra:0,turns:400,eraPoints:START_TURNS.map((turn,i)=>({turn,era:Math.min(i,7)}))}};}
