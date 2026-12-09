/* Source-pinned balance data. Technology count is inferred from TechTreeSweeps, not a loaded DB. */
const UPSTREAM = '30c62b947f67a827efc4a6dcce5d3f60f10a5018';
const ERAS = ['Ancient','Classical','Medieval','Renaissance','Industrial','Modern','Atomic','Information'];
const DIFFICULTIES = ['Settler','Chieftain','Warlord','Prince','King','Emperor','Immortal','Deity'];
const RULE_FIELDS = [
 ['totalTechs','Total technologies',1,500],['baseEraReduction','Base era reduction (×100)',0,1000],
 ['flatTechMultiplier','Flat tech divisor multiplier (%)',0,1000],['popTechMultiplier','Population tech divisor multiplier (%)',0,1000],
 ['cityPenalty','Empire-wide city divisor penalty (%)',0,100],['baseOffset','Adjustment to handicap base supply',-50,50],['techStartEra','Tech reduction starts at era',0,7],['cityPenaltyMode','City penalty target',0,1],['popCityPenaltyBps','Population penalty per city (basis points; 50 = 0.5 pp)',0,2000],['countAllCities','Population penalty city count',0,1],['puppetPercent','Puppet supply (%)',0,200],
 ['wearinessCap','Max weariness supply reduction (%)',0,100],['wearinessCost','Max weariness unit cost increase (%)',0,500],
 ['productionPerUnit','Production loss per excess unit (%)',0,100],['growthPerUnit','Growth loss per excess unit (%)',0,100],
 ['productionCap','Maximum production loss (%)',0,100],['growthCap','Maximum growth loss (%)',0,100],
 ['basePerCity','Handicap flat supply per city',0,50],['basePopRate','Handicap population supply (%)',0,200],
 ['aiPerCity','AI bonus flat supply per city',0,50],['aiPopRate','AI bonus population supply (%)',0,200]
];
const DEFAULT_RULES = {totalTechs:82,baseEraReduction:100,flatTechMultiplier:100,popTechMultiplier:100,cityPenalty:5,puppetPercent:30,wearinessCap:34,wearinessCost:75,productionPerUnit:5,growthPerUnit:5,productionCap:70,growthCap:70,basePerCity:1,basePopRate:20,aiPerCity:1,aiPopRate:20,baseOffset:0,techStartEra:0,cityPenaltyMode:0,popCityPenaltyBps:0,countAllCities:0};
const BASES=[17,16,15,15,15,14,14,13], AI_BASES=[15,15,15,15,15,17,18,18];
const START_TURNS=[0,55,105,155,205,255,305,355,400];
const COLORS=['#e9b46b','#59c4b8','#e17d91','#91aaff','#b5d17b','#c79af1','#f28f64','#65bddc','#d6cf77','#e8aada'];
function defaults(){return {rules:{...DEFAULT_RULES},game:{difficulty:3,startEra:0,turns:400,eraPoints:START_TURNS.map((turn,i)=>({turn,era:Math.min(i,7)}))}};}
