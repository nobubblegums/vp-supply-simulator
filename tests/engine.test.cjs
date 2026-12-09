const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const dir=path.join(__dirname,'../src');const ctx={assert};vm.createContext(ctx);
vm.runInContext(['rules.js','bonuses.js','supply.js','players.js'].map(x=>fs.readFileSync(path.join(dir,x),'utf8')).join('\n')+`
const {rules:r,game:g}=defaults();
const p=makePlayer('Tradition',1,g,r);
const s={era:0,tech:0,policyFlat:0,policyPop:0,globalFlat:0,globalPop:0,puppetChange:0,gp:0,weariness:0,cities:[{id:1,pop:10,flat:0,rate:0,puppet:false,ignore:false}]};
let a=supply(r,g,p,s,0);assert.equal(a.base,15);assert.equal(a.flat,1);assert.equal(a.population,2);assert.equal(a.subtotal,18);assert.equal(a.total,17);
a=supply(r,g,p,{...s,tech:82,era:7,weariness:100},7);assert.equal(a.tech,100);assert.equal(a.flat,0);assert.equal(a.population,1);assert.equal(a.base,8);assert.equal(a.beforeWar,8);assert.equal(a.total,5);
a=supply(r,g,p,{...s,tech:41,cities:[{id:1,pop:8,flat:0,rate:0,puppet:false,ignore:false}]},0);assert.equal(a.popGross,1);assert.equal(a.population,1); // Must not round gross pop before dividing.
a=supply(r,g,p,{...s,cities:[{id:1,pop:10,flat:2,rate:0,puppet:true,ignore:false},{id:2,pop:10,flat:2,rate:0,puppet:true,ignore:false}]},0);assert.equal(a.effective,1);assert.equal(a.flatGross,1);assert.equal(a.popGross,1);
a=supply(r,g,{...p,ai:true},s,0);assert.equal(a.hBase,15);assert.equal(a.hCity,1);assert.equal(a.hPop,20);
a=supply(r,{...g,difficulty:7},{...p,ai:true},s,0);assert.equal(a.hBase,18);
a=supply(r,{...g,startEra:4},{...p,handicapEraFlat:2,handicapEraPct:5},{...s,era:3},5);assert.equal(a.base,26);assert.equal(a.difficultyPct,125);
a=supply({...r,cityPenalty:0},g,p,s,0);assert.equal(a.citySupplyPerCity,3);assert.equal(supply({...r,cityPenalty:0,basePerCity:0},g,p,s,0).citySupplyPerCity,2);
assert.equal(supply(r,g,p,s,0).citySupplyPerCity,3); // VP base is excluded under the same rounding and city divisor.
assert.ok(!('used' in a)&&!('production' in a)&&!('growth' in a));
const players=initialState().players;assert.equal(players.length,3);assert.equal(resolveBonuses(snapshot(players[2],105)).policyFlat,5);assert.equal(snapshot(players[0],0).cities.length,1);assert.equal(snapshot(players[0],25).cities.length,1);assert.equal(snapshot(players[0],26).cities.length,2);assert.equal(snapshot(players[0],54).cities.length,3);assert.equal(snapshot(players[0],55).cities.length,3);assert.equal(snapshot(players[0],400).tech,82);
for(const q of players){for(let t=0;t<=400;t++){const x=snapshot(q,t),a=supply(r,g,q,x,gameEra(g,t));assert.ok(Number.isInteger(a.total)&&a.total>=0);assert.ok(a.flatDiv>=100);assert.ok(!('units' in x)&&!('free' in x));assert.equal(x.gp%2,0);assert.equal(a.techReduction,supply({...r,flatTechMultiplier:0,popTechMultiplier:0},g,q,x,gameEra(g,t)).total-a.total);assert.ok(Number.isFinite(a.citySupplyPerCity));}}
`,ctx);
console.log('PASS: formula stage, rounding, puppet, era, AI, supply reductions, and 1,203 timeline cases.');
