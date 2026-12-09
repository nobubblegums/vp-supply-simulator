const $=id=>document.getElementById(id);
let state=freshProject(), selected=1, turn=155, hidden=new Set(), metric='total';
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const integer=(v,min,max)=>clamp(Math.round(Number(v)||0),min,max);
const player=()=>state.players.find(p=>p.id===selected)||state.players[0];
const sNow=()=>snapshot(player(),turn);
const activeRules=()=>scenarioRules(state);
const result=(p,t)=>scenarioResult(state,currentScenario(state),p,t);
const option=(v,label,sel)=>`<option value="${esc(v)}" ${String(v)===String(sel)?'selected':''}>${esc(label)}</option>`;
const number=(label,value,min,max,attr,step=1)=>`<label class="field"><span>${esc(label)}</span><input type="number" min="${min}" max="${max}" step="${step}" value="${value}" ${attr}></label>`;
const select=(label,items,sel,attr)=>`<label class="field"><span>${esc(label)}</span><select ${attr}>${items.map(([v,l])=>option(v,l,sel)).join('')}</select></label>`;
const row=(label,value,cls='')=>`<div class="break-row ${cls}"><span>${esc(label)}</span><strong>${esc(value)}</strong></div>`;
function checkpoint(){const p=player();let s=p.points.find(q=>q.turn===turn);if(!s){s=sNow();p.points.push(s);p.points.sort((a,b)=>a.turn-b.turn);}return s;}
let storageBlocked=false;
function storageWarning(message){const el=$('storage-warning');el.textContent=message;el.hidden=!message;}
function save(){if(storageBlocked)return;try{localStorage.setItem('vp-supply-v1',JSON.stringify(state));storageWarning('');}catch{storageWarning('Browser storage could not save this project. Export a JSON backup to keep your changes.');}}
function refresh(){save();render();}
function capacityLabel(a){return a.split?a.landTotal+' | '+a.navalTotal:String(a.total);}
function renderPlayers(){
 const split=!!activeRules().navalSplit;
 $('roster-supply-key').hidden=!split;
 $('player-list').classList.toggle('split-roster',split);
 $('player-list').innerHTML=state.players.map(p=>`<div class="player ${p.id===selected?'selected':''}"><button class="player-main" data-select="${p.id}"><i style="background:${p.color}"></i><span><b>${esc(p.name)}</b><small>${esc(p.preset)} · ${p.ai?'AI':'Human'}</small></span><strong class="roster-cap" title="${split?'Land | Naval supply':'Military supply'}">${capacityLabel(result(p,turn))}</strong></button><button class="icon-btn" data-visibility="${p.id}" title="Toggle chart visibility" aria-label="Toggle ${esc(p.name)} visibility">${hidden.has(p.id)?'○':'●'}</button><button class="icon-btn" data-duplicate="${p.id}" title="Duplicate" aria-label="Duplicate ${esc(p.name)}" ${state.players.length>=10?'disabled':''}>⧉</button><button class="icon-btn" data-remove="${p.id}" title="Remove" aria-label="Remove ${esc(p.name)}" ${state.players.length<=1?'disabled':''}>×</button></div>`).join('');
 $('player-count').textContent=`${state.players.length} / 10`;$('add').disabled=state.players.length>=10;
}
function renderChart(){
 const players=state.players.filter(p=>!hidden.has(p.id)),turns=state.game.turns,split=!!activeRules().navalSplit;
 const data=players.map(p=>({p,results:Array.from({length:turns+1},(_,t)=>result(p,t))}));
 const showPeace=$('peace').checked&&metric==='total';
 const value=(a,p,t)=>metric==='perCity'?(split?a.landCityDerived/Math.max(1,snapshot(p,t).cities.length):a.citySupplyPerCity):metric==='perPop'?(split?a.landTotal:a.total)/Math.max(1,a.pop)*100:metric==='techReduction'?a.techReduction:split?a.landTotal:a.total;
 $('land-chart-title').hidden=!split;
 $('land-chart-title').textContent=metric==='total'?'Land supply':metric==='perCity'?'Land supply per city':metric==='perPop'?'Land supply per 100 citizens':'Land supply lost to technology';
 $('naval-chart-section').hidden=!split;
 $('metric-note').textContent=metric==='perCity'?'Net city-derived supply per owned city; includes handicap per-city supply, excludes starting, GP and global flat policy supply. Negative manual modifiers can make this net contribution negative.':metric==='techReduction'?'Final supply lost to technology penalties, with other inputs fixed.':split?'Land and naval pools are separate, with independent vertical scales.':'';
 const series=data.flatMap(({p,results})=>[{p,kind:'main',vals:results.map((a,t)=>value(a,p,t))},...(showPeace?[{p,kind:'peace',vals:results.map(a=>split?a.landBeforeWar:a.beforeWar)}]:[])]);
 drawSupplyChart($('chart'),series,turns);
 if(split)drawSupplyChart($('naval-chart'),data.map(({p,results})=>({p,kind:'main',vals:results.map(a=>a.navalTotal)})),turns);
 $('chart-legend').innerHTML=data.map(({p,results})=>{const n=snapshot(p,turn).cities.length;return `<span><i style="background:${p.color}"></i><b>${esc(p.name)}</b><small>${n} ${n===1?'city':'cities'}, ${results[turn].pop} pop</small></span>`;}).join('')+(showPeace?'<span>– – Peacetime cap</span>':'');
}
function drawSupplyChart(svg,series,turns){
 const w=900,h=310,L=55,R=22,T=34,B=38,iw=w-L-R,ih=h-T-B;
 const all=series.flatMap(x=>x.vals), lo=Math.min(0,...all),hi=Math.max(1,...all),step=Math.max(1,Math.ceil((hi-lo)/5/5)*5),min=Math.floor(lo/step)*step,max=Math.ceil(hi/step)*step||step;
 const x=t=>L+iw*t/turns,y=v=>T+ih*(1-(v-min)/(max-min));
 let out=`<rect x="${L}" y="${T}" width="${iw}" height="${ih}" fill="#151d29"/>`;
 state.game.eraPoints.forEach((q,i)=>{const end=state.game.eraPoints[i+1]?.turn??turns;if(end<=q.turn)return;const start=x(q.turn),width=x(end)-start;out+=`<rect x="${start}" y="${T}" width="${width}" height="${ih}" fill="${i%2?'#253348':'#1c2736'}" opacity=".55"/><text x="${start+width/2}" y="20" text-anchor="middle" class="era-label">${width>82?ERAS[q.era]:ERAS[q.era].slice(0,3)}</text>`;});
 for(let i=min;i<=max;i+=step){out+=`<line x1="${L}" x2="${w-R}" y1="${y(i)}" y2="${y(i)}" class="gridline"/><text x="${L-10}" y="${y(i)+4}" text-anchor="end">${i}</text>`;}
 for(let t=0;t<=turns;t+=Math.max(1,Math.round(turns/8))){out+=`<text x="${x(t)}" y="${h-13}" text-anchor="middle">${t}</text>`;}
 for(const a of series){const path=a.vals.map((v,t)=>`${t?'L':'M'}${x(t).toFixed(2)},${y(v).toFixed(2)}`).join(' ');out+=`<path d="${path}" fill="none" stroke="${a.p.color}" stroke-width="${a.kind==='main'?(a.p.id===selected?3:2):1.6}" ${a.kind==='peace'?'stroke-dasharray="9 5" opacity=".7"':''} vector-effect="non-scaling-stroke"/>`;}
 out+=`<line x1="${x(turn)}" x2="${x(turn)}" y1="${T}" y2="${h-B}" stroke="#eef1f7" stroke-dasharray="4 4"/>`;
 for(const a of series.filter(a=>a.kind==='main'))out+=`<circle cx="${x(turn)}" cy="${y(a.vals[turn])}" r="5" fill="${a.p.color}" stroke="#151d29" stroke-width="2"><title>${esc(a.p.name)}: ${Math.round(a.vals[turn]*100)/100}</title></circle>`;
 svg.innerHTML=out;svg.setAttribute('viewBox',`0 0 ${w} ${h}`);
}
function sourceBars(items,subtotal){
 return items.map(([k,v,g,c,losses])=>{
  const active=losses.filter(([,loss])=>loss!==0);
  const breakdown=active.length?'<div class="source-losses"><span>Gross: '+g+'</span>'+active.map(([label,loss])=>'<span class="'+(loss>0?'source-loss':'source-gain')+'">'+esc(label)+': '+(loss>0?'−':'+')+Math.abs(loss)+'</span>').join('')+'</div>':'';
  return `<div class="source"><div><b>${esc(k)}</b><strong>${v}</strong></div>${breakdown}<div class="bar"><i style="width:${100*v/Math.max(1,subtotal)}%;background:${c}"></i></div></div>`;
 }).join('');
}
function renderBreakdown(){
 const p=player(),s=sNow(),a=result(p,turn);
 $('focus-name').textContent=p.name;$('focus-name').style.color=p.color;
 $('kpis').innerHTML=[...(a.split?[['Land supply',a.landTotal],['Naval supply',a.navalTotal]]:[['Supply cap',a.total]]),['Population',a.pop],['Tech progress',a.tech+'%'],['Cities',s.cities.length]].map(([k,v])=>`<div><small>${k}</small><strong>${v}</strong></div>`).join('');
 // Source losses are successive differences at the exact integer calculation stages.
 const sources=[
  ['Base supply',a.base,a.baseGross,'#8fa2b8',[['Era progression',a.baseGross-a.base]]],
  ...(a.cityFlatGross?[['HandicapPerCitySupply',a.cityFlatNet,a.cityFlatGross,'#e9b46b',[['Technology',a.cityFlatGross-a.cityFlatNet]]]]:[]),
  ['Other flat supply',a.flat-a.policyNet-a.cityFlatNet,a.flatGross-a.policyGross-a.cityFlatGross,'#e9b46b',[['Technology',(a.flatGross-a.policyGross-a.cityFlatGross)-(a.flat-a.policyNet-a.cityFlatNet)]]],
  ...(a.policyGross?[['Policy supply',a.policyNet,a.policyGross,'#91aaff',[['Technology',a.policyGross-a.policyNet]]]]:[]),
  ['Population supply',a.population,a.popGross,'#59c4b8',[['City count',a.popGross-a.popAfterCity],['Technology',a.popAfterCity-a.population]]],
  [a.split?'Great People (land)':'Great People',a.gpLand,a.gpLand,'#c79af1',[]]];
 const navalSources=a.split?[
  ['Starting naval supply',a.navalBase,a.navalBase,'#91aaff',[]],
  ['Coastal cities',a.navalCities,a.navalCities,'#91aaff',[]],
  ['Coastal buildings (flat)',a.navalFlatBuildings,a.navalFlatBuildings,'#91aaff',[]],
  ['Harbor population supply',a.navalPopulation,a.navalPopulation,'#59c4b8',[]],
  ['Great People (naval)',a.gpNaval,a.gpNaval,'#c79af1',[]]]:[];
 $('sources').innerHTML=(a.split?'<h4>Land sources</h4>':'')+sourceBars(sources,a.subtotal)+(a.split?'<h4>Naval sources</h4>'+sourceBars(navalSources,a.navalTotal):'');
 const otherFlatParts={...a.flatParts,Policies:a.flatParts.Policies-a.policyGross};delete otherFlatParts.CityCount;
 const parts=(o,gross)=>Object.entries(o).map(([k,v])=>row(k,v.toFixed(2))).join('')+row('Integer / clamp adjustment',(gross-Object.values(o).reduce((a,b)=>a+b,0)).toFixed(2));
 const lossRow=(label,loss,context='')=>{const amount=loss>0?(context?'-':'−')+loss:loss<0?'+'+Math.abs(loss):'0';return row(label,context?context+' ( '+amount+' )':amount,loss>0?'negative':'');};
 const otherFlatGross=a.flatGross-a.policyGross-a.cityFlatGross,otherFlatNet=a.flat-a.policyNet-a.cityFlatNet;
 const flatLoss=otherFlatGross-otherFlatNet;
 const detailSection=(title,body)=>'<section class="detail-section"><h4>'+title+'</h4>'+body+'</section>';
 const baseDetail=detailSection('Base supply',row('Base before era loss',a.baseGross)+lossRow('Player era reduction',a.baseGross-a.base)+lossRow('City count reduction',a.base-a.baseAfterCity)+(a.protectedBase?row('Base supply exempt from city divisor',a.protectedBase):'')+row('After city divisor',a.baseAfterCity));
 const cityDetail=detailSection('HandicapPerCitySupply',row('Gross',a.cityFlatGross)+lossRow('Tech divisor',a.cityFlatGross-a.cityFlatNet,'÷ '+(a.flatDiv/100).toFixed(2))+lossRow('City count reduction',a.cityFlatNet-a.cityFlatAfterCity)+(a.protectedCityFlat?row('Exempt from penalties',a.protectedCityFlat):'')+row('After city divisor',a.cityFlatAfterCity));
 const flatDetail=detailSection('Other flat sources (before tech)',parts(otherFlatParts,otherFlatGross)+lossRow('Tech divisor',flatLoss,'÷ '+(a.flatDiv/100).toFixed(2))+(a.protectedTraitFlat?row('Trait flat contributions exempt from penalties',a.protectedTraitFlat):''));
 const policyDetail=a.policyGross?detailSection('Flat policy supply',row('Gross',a.policyGross)+lossRow('Technology reduction',a.policyGross-a.policyNet)+row('Net',a.policyNet)+(activeRules().protectPolicyTech?row('Penalty protection','On'):'')):'';
 const populationDetail=detailSection('Population sources (before tech)',parts(a.popParts,a.popGross)+row('Population city penalty',a.populationPenaltyBps?'−'+(a.populationPenaltyBps/100).toFixed(2)+' pp ( '+a.popGross+' → '+a.popAfterCity+' )':'None',a.popGross>a.popAfterCity?'negative':'')+lossRow('Tech divisor',a.popAfterCity-a.population,'÷ '+(a.popDiv/100).toFixed(2))+(a.protectedPopulation100?row('Population supply exempt from penalties',(a.protectedPopulation100/100).toFixed(2)):''));
 const gpDetail=detailSection('Great People',row('Great Person supply',a.gpLand));
 const navalDetail=a.split?'<h3 class="detail-pool-heading">Naval supply</h3><div class="detail-grid">'+detailSection('Flat naval sources',row('Starting naval supply',a.navalBase)+row('Coastal cities',a.navalCities)+row('Lighthouse / Seaport',a.navalFlatBuildings))+detailSection('Population and Great People',row('Harbor population supply',a.navalPopulation)+row('Great Person supply',a.gpNaval)+row('Final naval supply',a.navalTotal,'total'))+'</div>':'';
 $('detail').innerHTML=(a.split?'<h3 class="detail-pool-heading">Land supply</h3>':'')+'<div class="detail-grid"><div class="detail-column">' +baseDetail+cityDetail+flatDetail+policyDetail+'</div><div class="detail-column">'+populationDetail+gpDetail+'</div></div>'+navalDetail;
 $('modifiers').innerHTML=row(a.split?'Land supply subtotal':'Supply subtotal',a.subtotal,'total')+row(`City count ÷${(a.cityDiv/100).toFixed(2)} (${a.effective} effective cities)`,a.afterCity-a.subtotal,a.afterCity<a.subtotal?'negative':'')+(a.cityDiv>100&&a.cityProtected?row('Exempt from city divisor',a.cityProtected):'')+row(`Difficulty ×${(a.difficultyPct/100).toFixed(2)}`,a.landBeforeWar-a.afterCity)+row(`War weariness ×${((100-a.weariness)/100).toFixed(2)}`,a.total-a.beforeWar,a.total<a.beforeWar?'negative':'')+row(a.split?'Final land cap':'Final supply cap',a.split?a.landTotal:a.total,'total')+(a.split?row('Final naval cap',a.navalTotal,'total'):'');
 const added=copy(s);added.cities.push({id:-1,name:'New city',pop:1,flat:0,rate:0,coastal:false,puppet:false,ignore:false});const tech=copy(s);tech.tech++;const citizen=copy(s);if(citizen.cities[0])citizen.cities[0].pop++;
 const calc=x=>supply(activeRules(),state.game,p,x,gameEra(state.game,turn)).total-a.total;const fmt=x=>(x>=0?'+':'')+x;
 const coastal=copy(added);coastal.cities.at(-1).coastal=true;
 $('marginal').innerHTML=row('+1 new inland city (1 citizen, shared buildings)',fmt(calc(added)))+(a.split?row('+1 new coastal city (1 citizen, shared buildings)',fmt(calc(coastal))):'')+row('+1 capital citizen',fmt(calc(citizen)))+row('+1 technology',fmt(calc(tech)))+row('Without tech reduction',fmt(supply({...activeRules(),flatTechMultiplier:0,popTechMultiplier:0},state.game,p,s,gameEra(state.game,turn)).total-a.total))+row('Without city count penalty',fmt(supply({...activeRules(),cityPenalty:0,popCityPenaltyBps:0},state.game,p,s,gameEra(state.game,turn)).total-a.total));
}
function renderEditor(){
 const p=player(),s=sNow();
 renderPresetChoices(p);
 $('name').value=p.name;$('ai').checked=p.ai;$('difficulty-player').innerHTML=[[-1,'Use game / AI default'],...DIFFICULTIES.map((x,i)=>[i,x])].map(([i,n])=>option(i,n,p.difficulty)).join('');
 const traitLabels={traitPop:' (France: +15 pp)',traitPuppet:' (Venice: +20 pp)'};
 const playerField=([k,l])=>k==='traitPop'?'<div>'+number(l+traitLabels[k],p[k],-200,500,'data-player="traitPop"')+'<label class="small muted" title="Protect population trait bonuses, including incremental puppet population supply, independently of flat traits"><input id="protect-trait-pop-tech" type="checkbox" data-pop-protection="protectTraitPopTech" '+(activeRules().protectTraitPopTech?'checked':'')+'> Protect trait population supply from penalties (scenario)</label></div>':number(l+(traitLabels[k]||''),p[k],-200,500,`data-player="${k}"`);
 $('player-advanced').innerHTML=PLAYER_FIELDS.filter(([k])=>k.startsWith('trait')).map(playerField).join('');
 $('player-handicap').innerHTML=PLAYER_FIELDS.filter(([k])=>k.startsWith('handicap')).map(playerField).join('');
 $('checkpoint-status').textContent=p.points.some(q=>q.turn===turn)?'Saved checkpoint':'Interpolated snapshot · editing creates a checkpoint';
 const extra=new Set(['policyFlat','policyPop','globalFlat','globalPop','puppetChange']);
 const snapshotField=([k,l,min,max])=>k==='era'?select(l,ERAS.map((e,i)=>[i,e]),s[k],'data-snapshot="'+k+'"'):number(l,s[k],min,k==='tech'?state.rules.totalTechs:max,'data-snapshot="'+k+'"',k==='gp'?2:1);
 $('snapshot-fields').innerHTML=SNAP_FIELDS.filter(([k])=>!extra.has(k)).map(snapshotField).join('');
 $('snapshot-extra-fields').innerHTML=SNAP_FIELDS.filter(([k])=>extra.has(k)).map(snapshotField).join('');
 const named=resolveBonuses(s,activeRules(),state.game,p);
 renderBonuses(s,activeRules(),state.game,p,named);
 $('city-count').textContent=`${s.cities.length} cities`;
 const namedCityBonuses=named.cities.map(c=>({...c,rate:c.rate+named.policyPop}));
 $('cities').innerHTML=s.cities.map((c,i)=>`<tr><td><input aria-label="City name" value="${esc(c.name)}" data-city="${i}" data-field="name"></td><td><input aria-label="Population" type="number" min="1" max="1000" value="${c.pop}" data-city="${i}" data-field="pop"></td><td><input aria-label="Coastal city" type="checkbox" ${c.coastal?'checked':''} data-city="${i}" data-field="coastal"></td><td title="Named local and player-wide population supply bonuses, before reductions">${namedCityBonuses[i].rate?`+${namedCityBonuses[i].rate} pp`:"—"}</td><td class="custom-city"><input aria-label="Other local flat supply" type="number" min="-100" max="200" value="${c.flat}" data-city="${i}" data-field="flat"></td><td class="custom-city"><input aria-label="Other local population rate" type="number" min="-100" max="200" value="${c.rate}" data-city="${i}" data-field="rate"></td><td><input aria-label="Puppet" type="checkbox" ${c.puppet?'checked':''} data-city="${i}" data-field="puppet"></td><td><input aria-label="Excluded from effective count" type="checkbox" ${c.ignore?'checked':''} data-city="${i}" data-field="ignore"></td><td><button class="icon-btn" data-delete-city="${i}" title="Remove city">×</button></td></tr>`).join('');
 $('checkpoint-supply-heading').textContent=activeRules().navalSplit?'Land | Naval':'Supply';
 $('points').innerHTML=p.points.map(q=>{const a=result(p,q.turn);return `<tr class="${q.turn===turn?'current':''}"><td><button class="link" data-turn="${q.turn}">${q.turn}</button></td><td>${ERAS[q.era]}</td><td>${q.tech}</td><td>${q.cities.length}</td><td>${a.pop}</td><td>${q.policyFlat+a.named.policyFlat}</td><td>${q.gp}</td><td>${q.weariness}%</td><td><strong>${capacityLabel(a)}</strong></td><td><button class="icon-btn" data-delete-point="${q.turn}" ${q.turn===0||q.turn===state.game.turns?'disabled':''} title="Delete checkpoint">×</button></td></tr>`;}).join('');
}
function renderGame(){
 $('game-difficulty').innerHTML=DIFFICULTIES.map((x,i)=>option(i,x,state.game.difficulty)).join('');$('start-era').innerHTML=ERAS.map((x,i)=>option(i,x,state.game.startEra)).join('');$('game-era').innerHTML=ERAS.map((x,i)=>option(i,x,gameEra(state.game,turn))).join('');
 $('total-techs').value=state.rules.totalTechs;
 const s=currentScenario(state),r=activeRules(),disabled='';
 $('rule-fields').innerHTML=RULE_FIELDS.filter(([k])=>k!=='totalTechs').map(([k,l,min,max])=>k==='cityPenaltyMode'?select(l,[[0,'All supply (divisor)'],[1,'Population rate (percentage points)']],r[k],'data-rule="'+k+'" '+disabled):k==='techStartEra'?select(l,ERAS.map((e,i)=>[i,e]),r[k],'data-rule="'+k+'" '+disabled):k==='countAllCities'?select(l,[[0,'Effective cities'],[1,'All cities']],r[k],'data-rule="'+k+'" '+disabled):number(l,r[k],min,max,'data-rule="'+k+'" '+disabled)).join('');
 $('reset-rules').disabled=s.id===1;
}
function render(){
 turn=clamp(turn,0,state.game.turns);$('timeline').max=state.game.turns;$('timeline').value=turn;$('turn-number').max=state.game.turns;$('turn-number').value=turn;$('turn-label').textContent=`Turn ${turn} · ${ERAS[gameEra(state.game,turn)]}`;
 renderScenarios();renderPlayers();renderChart();renderBreakdown();renderEditor();renderGame();if(view==='compare')renderComparison();
}
function addPlayer(preset,duplicate){if(state.players.length>=10)return;const id=state.nextId++;let p=duplicate?{...copy(duplicate),id,name:(duplicate.name+' copy').slice(0,100)}:makePlayerFromChoice(state,preset,id);const used=new Set(state.players.map(x=>x.color));p.color=COLORS.find(x=>!used.has(x))||COLORS[0];state.players.push(p);selected=id;refresh();}
function goto(t){turn=integer(t,0,state.game.turns);render();}
function validate(x){
 // Validate imported state against the supported schema and numeric ranges.
 if(!x||!x.rules||!x.game||!Array.isArray(x.players)||x.players.length<1||x.players.length>10)throw Error('Invalid project format or player count.');
 const int=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
 x.rules=stripLegacyRuleFields({...DEFAULT_RULES,...x.rules});
 for(const [k,,min,max] of RULE_FIELDS)if(!int(x.rules[k],min,max))throw Error('Invalid rule: '+k);
 normalizeScenarios(x);
 const g=x.game;if(!int(g.turns,8,800)||!int(g.difficulty,0,7)||!int(g.startEra,0,7)||!Array.isArray(g.eraPoints)||!g.eraPoints.length||g.eraPoints[0].turn!==0)throw Error('Invalid game settings.');
 let last=-1;for(const q of g.eraPoints){if(!int(q.turn,0,g.turns)||q.turn<=last||!int(q.era,0,7))throw Error('Invalid global era point.');last=q.turn;}
 const ids=new Set();for(const p of x.players){if(!int(p.id,1,1e9)||ids.has(p.id)||typeof p.name!=='string'||p.name.length>100||!Object.hasOwn(PRESETS,p.preset)||!/^#[0-9a-f]{6}$/i.test(p.color)||typeof p.ai!=='boolean'||!int(p.difficulty,-1,7))throw Error('Invalid player.');ids.add(p.id);for(const [k] of PLAYER_FIELDS)if(!int(p[k],-200,500))throw Error('Invalid player modifier.');if(!Array.isArray(p.points)||p.points.length<2||p.points[0].turn!==0||p.points.at(-1).turn!==g.turns)throw Error('Missing endpoint.');last=-1;for(const s of p.points){if(!int(s.turn,0,g.turns)||s.turn<=last||!Array.isArray(s.cities)||s.cities.length>100)throw Error('Invalid checkpoint.');last=s.turn;for(const [k,,min,max] of SNAP_FIELDS)if(!int(s[k],min,k==='tech'?x.rules.totalTechs:max))throw Error('Invalid checkpoint field: '+k);const ci=new Set();for(const c of s.cities){if(!int(c.id,1,1e9)||ci.has(c.id)||typeof c.name!=='string'||c.name.length>100||!int(c.pop,1,1000)||!int(c.flat,-100,200)||!int(c.rate,-100,200)||typeof c.puppet!=='boolean'||typeof c.ignore!=='boolean')throw Error('Invalid city.');ci.add(c.id);}}}
 migrateBonusPlayers(x);
 // Old odd amounts represented fractional GP events. Round down, including saved templates via validation.
 for(const p of x.players)for(const s of p.points)s.gp=evenGpSupply(s.gp);
 for(const p of x.players)for(const s of p.points){if(!Array.isArray(s.bonuses)||s.bonuses.length>Object.keys(BONUS_CATALOG).length||new Set(s.bonuses).size!==s.bonuses.length||s.bonuses.some(id=>!Object.hasOwn(BONUS_CATALOG,id)))throw Error('Invalid named bonus.');for(const c of s.cities)if(typeof c.coastal!=='boolean')throw Error('Invalid coastal flag.');}
 validateCustomPresets(x,validate);
 x.nextId=Math.max(...ids)+1;return x;
}
function load(x){state=validate(x);storageBlocked=false;selected=state.players[0].id;hidden.clear();turn=clamp(turn,0,state.game.turns);refresh();}
$('timeline').addEventListener('input',e=>goto(e.target.value));$('turn-number').addEventListener('change',e=>goto(e.target.value));for(const id of ['chart','naval-chart'])$(id).addEventListener('click',e=>{const svg=$(id),pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;const p=pt.matrixTransform(svg.getScreenCTM().inverse());goto((p.x-55)/823*state.game.turns);});
$('metric').addEventListener('change',e=>{metric=e.target.value;renderChart();});$('peace').addEventListener('change',renderChart);
$('add').addEventListener('click',()=>addPlayer($('add-preset').value));$('name').addEventListener('change',e=>{player().name=e.target.value.trim().slice(0,100)||'Player';refresh();});$('ai').addEventListener('change',e=>{player().ai=e.target.checked;refresh();});$('difficulty-player').addEventListener('change',e=>{player().difficulty=Number(e.target.value);refresh();});
$('apply-preset').addEventListener('click',()=>{if(!confirm('Replace this player’s timeline and modifiers with the selected preset?'))return;const p=player(),key=$('preset').value,q=makePlayerFromChoice(state,key,p.id);q.name=p.name;q.color=p.color;if(Object.hasOwn(PRESETS,key)){q.ai=p.ai;q.difficulty=p.difficulty;}state.players[state.players.indexOf(p)]=q;refresh();});
$('save-point').addEventListener('click',()=>{checkpoint();refresh();});$('add-city').addEventListener('click',()=>{const s=checkpoint();if(s.cities.length>=100)return;const id=Math.max(0,...player().points.flatMap(q=>q.cities.map(c=>c.id)))+1;s.cities.push({id,name:`City ${id}`,pop:1,flat:0,rate:0,coastal:s.cities.filter(c=>c.coastal).length<Math.ceil((s.cities.length+1)/2),puppet:false,ignore:false});refresh();});
$('game-difficulty').addEventListener('change',e=>{state.game.difficulty=Number(e.target.value);refresh();});$('start-era').addEventListener('change',e=>{state.game.startEra=Number(e.target.value);refresh();});$('game-era').addEventListener('change',e=>{const g=state.game;g.eraPoints=g.eraPoints.filter(q=>q.turn!==turn);g.eraPoints.push({turn,era:Number(e.target.value)});g.eraPoints.sort((a,b)=>a.turn-b.turn);refresh();});
$('reset-rules').addEventListener('click',()=>{const s=currentScenario(state);if(s.id!==1){s.rules={...DEFAULT_RULES};refresh();}});
$('total-techs').addEventListener('change',e=>{state.rules.totalTechs=integer(e.target.value,1,500);for(const p of state.players)for(const q of p.points)q.tech=Math.min(q.tech,state.rules.totalTechs);refresh();});
$('reset').addEventListener('click',()=>{if(confirm('Reset all players and rules to defaults? Saved player presets will be retained.')){const custom=state.customPresets;storageBlocked=false;state=freshProject();state.customPresets=custom||[];selected=1;turn=155;hidden.clear();refresh();}});
$('export').addEventListener('click',()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));a.download='vp-supply-project.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);});$('import').addEventListener('change',async e=>{try{if(e.target.files[0])load(JSON.parse(await e.target.files[0].text()));}catch(err){alert(err.message);}e.target.value='';});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.select){selected=Number(d.select);render();}else if(d.visibility){const id=Number(d.visibility);hidden.has(id)?hidden.delete(id):hidden.add(id);render();}else if(d.duplicate){const p=state.players.find(p=>p.id===Number(d.duplicate));addPlayer(p.preset,p);}else if(d.remove){if(state.players.length<=1)return;state.players=state.players.filter(p=>p.id!==Number(d.remove));if(!state.players.some(p=>p.id===selected))selected=state.players[0].id;refresh();}else if(d.turn!==undefined)goto(d.turn);else if(d.deletePoint!==undefined){const t=Number(d.deletePoint);player().points=player().points.filter(q=>q.turn!==t);refresh();}else if(d.deleteCity!==undefined){checkpoint().cities.splice(Number(d.deleteCity),1);refresh();}
});
document.addEventListener('change',e=>{const el=e.target,d=el.dataset;
 if(['protectGuardhouseTech','protectTraitPopTech'].includes(d.popProtection)){editScenarioRules(r=>{r[d.popProtection]=el.checked?1:0;});}
 else if(d.navalRule){const field=NAVAL_FIELDS.find(([k])=>k===d.navalRule);if(field)editScenarioRules(r=>{const value=integer(el.value,field[2],field[3]);r[field[0]]=d.navalRule==='gpLandPercent'?100-value:value;});}
 else if(d.policyRule){const field=POLICY_FIELDS.find(([k])=>k===d.policyRule);if(field)editScenarioRules(r=>{r[field[0]]=integer(el.value,field[2],field[3]);});}
 else if(d.rule){const field=RULE_FIELDS.find(([k])=>k===d.rule);if(field)editScenarioRules(r=>{r[d.rule]=integer(el.value,field[2],field[3]);});}
 else if(d.bonus){const s=checkpoint();toggleBonusFrom(player().points,s.turn,d.bonus,el.checked,$('bonus-checkpoint-only').checked);refresh();}
 else if(d.player){player()[d.player]=integer(el.value,-200,500);refresh();}
 else if(d.snapshot){const s=checkpoint();s[d.snapshot]=integer(el.value,el.type==='select-one'?0:Number(el.min),el.type==='select-one'?7:Number(el.max));if(d.snapshot==='gp')s.gp=evenGpSupply(s.gp);refresh();}
 else if(d.city!==undefined){const c=checkpoint().cities[Number(d.city)];c[d.field]=el.type==='checkbox'?el.checked:el.type==='number'?integer(el.value,Number(el.min),Number(el.max)):el.value.slice(0,100);refresh();}
});
try{const v=localStorage.getItem('vp-supply-v1');if(v){state=validate(JSON.parse(v));selected=state.players[0].id;}}catch(err){storageBlocked=true;storageWarning('Could not load browser storage: '+err.message+'. The previous data has not been overwritten. Automatic saving is paused until you import a valid project or reset. Export JSON to retain new work.');}
initComparison();initPresetControls();$('show-custom-city').addEventListener('change',e=>$('city-table').classList.toggle('show-custom',e.target.checked));render();
