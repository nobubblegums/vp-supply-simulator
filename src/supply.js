/* Pure major-civilization supply calculation. Math.trunc matches signed C++ integer division. */
const div=(a,b)=>Math.trunc(a/b), clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function supply(r,g,p,s,globalEra){
 // Named bonuses are resolved once per snapshot; manual values remain additive residuals.
 const named=resolveBonuses(s,r,g,p);
 s={...s,policyFlat:s.policyFlat+named.policyFlat,policyPop:s.policyPop+named.policyPop,cities:s.cities.map((c,i)=>({...c,flat:c.flat+named.cities[i].flat,rate:c.rate+named.cities[i].rate}))};
 const d=p.difficulty===-1?g.difficulty:p.difficulty;
 const ai=p.ai; const normal=!(ai&&p.difficulty===-1);
 const hBase=(normal?BASES[d]:0)+(ai?AI_BASES[g.difficulty]:0)+p.handicapBase+(r.baseOffset||0)-(r.reduceStartingSupply?5:0);
 const hCity=(normal?r.basePerCity:0)+(ai?r.aiPerCity:0)+p.handicapCity;
 const hPop=(normal?r.basePopRate:0)+(ai?r.aiPopRate:0)+p.handicapPop;
 const tech=clamp(div(s.tech*100,r.totalTechs),0,100);
 const techForPenalty=s.era>=(r.techStartEra||0)?tech:0;
 const flatDiv=Math.max(1,100+div(techForPenalty*r.flatTechMultiplier,100));
 const popDiv=Math.max(1,100+div(techForPenalty*r.popTechMultiplier,100));
 const baseRaw=hBase+g.startEra+p.traitBase+p.handicapEraFlat*globalEra;
 const baseGross=Math.max(0,baseRaw),base=Math.max(0,baseRaw-(r.protectBaseSupply?0:div(s.era*r.baseEraReduction,100)));
 const effective=s.cities.length?Math.max(1,s.cities.length-s.cities.filter(c=>c.puppet).length-s.cities.filter(c=>c.ignore).length):0;
 const penalizedCities=Math.max(0,(r.countAllCities?s.cities.length:effective)-(r.popCityExemptCount||0));
 const populationPenaltyBps=r.cityPenaltyMode===1?penalizedCities*r.popCityPenaltyBps:0;
 let flat100=s.policyFlat*100,policyFlat100=Math.max(0,s.policyFlat)*100,pop100=0,popAfterCity100=0,traitFlat100=0,cityFlat100=0,protectedPop100=0;
 const guardhouseIndex=capitalIndex(s),guardhouseRate=r.protectGuardhouseTech&&named.details.some(d=>d.id==='guardhouse'&&d.count>0)?Math.max(0,scenarioBonus(BONUS_CATALOG.guardhouse,r,g,p,s).rate||0):0;
 let flatParts={CityCount:0,Traits:0,Buildings:0,Policies:s.policyFlat,Puppets:0};
 let popParts={Base:0,Traits:0,Buildings:0,Policies:0,Puppets:0};
 for(const [i,c] of s.cities.entries()){
  const weight=c.puppet?Math.max(0,r.puppetPercent+p.traitPuppet+s.puppetChange):100;
  const flatRate=hCity+p.traitCity+s.globalFlat+c.flat;
  const f=flatRate*weight;
  // The trait's extra puppet weighting is a marginal contribution, not the whole puppet's supply.
  const ordinaryFlatWeight=Math.max(0,weight-(c.puppet&&r.protectTraitTech?Math.max(0,p.traitPuppet):0));
  const ordinaryWeight=Math.max(0,weight-(c.puppet&&r.protectTraitPopTech?Math.max(0,p.traitPuppet):0));
  const policyCityFlat=named.cities[i].policyFlat*(r.protectPolicyTech?weight:ordinaryFlatWeight);
  const handicapCityFlat=hCity*(r.protectCityFlat?weight:ordinaryFlatWeight);
  policyFlat100+=policyCityFlat;
  cityFlat100+=handicapCityFlat;
  flatParts.CityCount+=handicapCityFlat/100;
  const rate=hPop+p.traitPop+s.policyPop+s.globalPop+c.rate;
  const pop=div(c.pop*weight*rate,100);
  // Protect positive selected population contributions before the city-rate penalty.
  const exemptRate=(r.protectTraitPopTech?Math.max(0,p.traitPop):0)+(r.protectGuardhouseTech?Math.max(0,s.policyPop):0)+(i===guardhouseIndex?guardhouseRate:0);
  const ordinaryRate=rate-exemptRate;
  const exempt100=exemptRate||ordinaryWeight!==weight?Math.min(Math.max(0,pop),Math.max(0,pop-div(c.pop*ordinaryWeight*ordinaryRate,100))):0;
  const ordinary100=pop-exempt100;
  // Retain signed residuals: a penalty must never turn them into a gain.
  const adjusted=r.cityPenaltyMode===1?exempt100+(ordinary100<=0?ordinary100:Math.min(ordinary100,div(c.pop*ordinaryWeight*Math.max(0,ordinaryRate*100-populationPenaltyBps),10000))):pop;
  flat100+=f;pop100+=pop;popAfterCity100+=adjusted;protectedPop100+=exempt100;
  // Remove both trait effects in one counterfactual to avoid counting their interaction twice.
  if(r.protectTraitTech){
   // Already protected policy/handicap contributions keep their full weight.
   const direct=Math.max(0,p.traitCity);
   const residual=flatRate-direct-(r.protectPolicyTech?Math.max(0,named.cities[i].policyFlat):0)-(r.protectCityFlat?Math.max(0,hCity):0);
   traitFlat100+=direct*weight+Math.max(0,residual)*(weight-ordinaryFlatWeight);
  }
  if(c.puppet){flatParts.Puppets+=(f-policyCityFlat-handicapCityFlat)/100;flatParts.Policies+=policyCityFlat/100;popParts.Puppets+=pop/100;}
  else{flatParts.Traits+=p.traitCity;flatParts.Buildings+=s.globalFlat+c.flat-named.cities[i].policyFlat;flatParts.Policies+=named.cities[i].policyFlat;
   popParts.Base+=c.pop*hPop/100;popParts.Traits+=c.pop*p.traitPop/100;popParts.Policies+=c.pop*s.policyPop/100;popParts.Buildings+=c.pop*(s.globalPop+c.rate)/100;}
 }
 // Preserve VP's integer stages and aggregate clamping. Allocate protected positive
 // contributions out of the existing gross amount, not on top of it.
 const flatGross=Math.max(0,div(flat100,100));
 // Allocate protected supply cumulatively before truncating, including overlapping puppet weighting.
 let protected100=0,allocated=0;
 const allocateProtected=(enabled,raw)=>{if(!enabled)return 0;protected100+=Math.max(0,raw);const next=Math.min(flatGross,div(protected100,100)),amount=next-allocated;allocated=next;return amount;};
 const protectedPolicy=allocateProtected(r.protectPolicyTech,policyFlat100);
 const protectedTraitFlat=allocateProtected(r.protectTraitTech,traitFlat100);
 const protectedCityFlat=allocateProtected(r.protectCityFlat,cityFlat100);
 const protectedFlat=allocated;
 let remaining=flatGross-protectedFlat;
 const policyGross=r.protectPolicyTech?protectedPolicy:Math.min(remaining,Math.max(0,div(policyFlat100,100)));
 if(!r.protectPolicyTech)remaining-=policyGross;
 const cityFlatGross=r.protectCityFlat?protectedCityFlat:Math.min(remaining,Math.max(0,div(cityFlat100,100)));
 const flat=protectedFlat+div((flatGross-protectedFlat)*100,flatDiv);
 const flatWithoutPolicy=protectedTraitFlat+protectedCityFlat+div((flatGross-policyGross-protectedTraitFlat-protectedCityFlat)*100,flatDiv);
 const policyNet=flat-flatWithoutPolicy;
 const cityFlatNet=flatWithoutPolicy-(protectedTraitFlat+div((flatGross-policyGross-cityFlatGross-protectedTraitFlat)*100,flatDiv));
 const popGross=Math.max(0,div(pop100,100)),popAfterCity=Math.max(0,div(popAfterCity100,100));
 const protectedPopulation100=Math.min(Math.max(0,popAfterCity100),protectedPop100);
 const population=Math.max(0,div(protectedPopulation100+div((popAfterCity100-protectedPopulation100)*100,popDiv),100));
 const split=!!r.navalSplit;
 // Allocate the accumulated GP supply once, conservatively: no supply is lost to rounding.
 const gpNaval=split?Math.round(s.gp*(100-r.gpLandPercent)/100):0,gpLand=s.gp-gpNaval;
 const coastalCount=s.cities.filter(c=>c.coastal).length;
 const navalBase=split?r.navalBase:0,navalCities=split?coastalCount*r.navalCity:0;
 const navalFlatBuildings=split?named.cities.reduce((v,c)=>v+c.naval,0):0;
 const navalPopulation=split?div(named.cities.reduce((v,c)=>v+c.navalPop,0),100):0;
 const navalBuildings=navalFlatBuildings+navalPopulation;
 const naval=navalBase+navalCities+navalBuildings+gpNaval;
 const subtotal=base+flat+population+gpLand;
 const cityDiv=r.cityPenaltyMode===1?100:100+Math.max(0,effective*r.cityPenalty);
 // Direct trait base is already tech-exempt; protect its remaining positive contribution from the empire city divisor, not era decay.
 const protectedBase=r.protectBaseSupply?base:r.protectTraitTech?Math.min(base,Math.max(0,p.traitBase)):0;
 const cityProtected=protectedBase+protectedFlat+div(protectedPopulation100,100);
 const afterCityFor=(value,exempt)=>{const held=Math.min(Math.max(0,value),Math.max(0,exempt));return held+div((value-held)*100,cityDiv);};
 const afterCity=afterCityFor(subtotal,cityProtected);
 // Attribute integer city-divisor rounding in cumulative base, then handicap-city order.
 const baseAfterCity=afterCityFor(base,protectedBase);
 const cityFlatAfterCity=afterCityFor(base+cityFlatNet,protectedBase+protectedCityFlat)-baseAfterCity;
 const difficultyPct=100+p.handicapPct+p.handicapEraPct*globalEra;
 const landBeforeWar=Math.max(0,div(afterCity*difficultyPct,100));
 const weariness=div(clamp(s.weariness,0,100)*clamp(r.wearinessCap,0,100),100);
 const land=Math.max(0,div(landBeforeWar*(100-weariness),100));
 // Naval rules are deliberately additive for this first proposal; no land modifiers leak into them.
 const beforeWar=landBeforeWar+naval,total=land+naval;
 // Counterfactuals use identical empire-wide modifiers and integer rounding.
 const finalFor=(value,exempt=cityProtected)=>Math.max(0,div(Math.max(0,div(afterCityFor(value,exempt)*difficultyPct,100))*(100-weariness),100));
 const techReduction=finalFor(base+flatGross+popAfterCity+gpLand)-land;
 // The handicap +1 per city (hCity) is already in flat; only empire-wide sources are excluded.
 const nonCityGross=Math.max(0,s.policyFlat),nonCityProtected=r.protectPolicyTech?Math.min(nonCityGross,policyGross):0;
 const nonCityFlat=nonCityProtected+div((nonCityGross-nonCityProtected)*100,flatDiv);
 const landCityDerived=land-finalFor(base+nonCityFlat+gpLand,protectedBase+nonCityProtected);
 const cityDerived=landCityDerived+navalCities+navalBuildings;
 const citySupplyPerCity=s.cities.length?cityDerived/s.cities.length:0;
 return {named,cityFlatGross,cityFlatNet,baseAfterCity,cityFlatAfterCity,protectedCityFlat,protectedBase,cityProtected,protectedPopulation100,navalFlatBuildings,navalPopulation,policyGross,policyNet,protectedPolicy,protectedTraitFlat,split,landTotal:split?land:null,navalTotal:split?naval:null,landBeforeWar,gpLand,gpNaval,navalBase,navalCities,navalBuildings,coastalCount,landCityDerived,tech,techForPenalty,flatDiv,popDiv,baseGross,base,flatGross,flat,popGross,popAfterCity,penalizedCities,populationPenaltyBps,population,flatParts,popParts,subtotal,effective,cityDiv,afterCity,difficultyPct,beforeWar,weariness,total,techReduction,cityDerived,citySupplyPerCity,pop:s.cities.reduce((a,c)=>a+c.pop,0),hBase,hCity,hPop};
}
