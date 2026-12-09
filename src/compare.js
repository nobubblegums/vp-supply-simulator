/* Scenario management and high-level comparison UI. */
let view='within',compareMode='absolute',compareMetric='total',matrixId=2;
function signed(v,digits=0){return v===null?'—':(v>0?'+':'')+v.toFixed(digits);}
function formatNum(v,digits=1){return v===null?'—':v.toFixed(digits);}
function renderScenarios(){
 const s=currentScenario(state),disabled=s.id===1?'disabled':'';
 $('scenario-list').innerHTML=state.scenarios.map(q=>'<div class="scenario-chip '+(q.id===s.id?'selected':'')+'"><button data-scenario="'+q.id+'" aria-label="Select '+esc(scenarioLabel(q))+'"><i style="background:'+q.color+'"></i>'+esc(scenarioLabel(q))+(q.id===1?' · reference':'')+'</button>'+(q.id===1?'':'<button data-remove-scenario="'+q.id+'" title="Remove proposal" aria-label="Remove '+esc(q.name)+'">×</button>')+'</div>').join('');
 $('scenario-add').disabled=$('scenario-copy').disabled=state.scenarios.length>=5;
 $('scenario-meta').innerHTML='<label class="field"><span>Scenario name</span><input id="scenario-name" maxlength="100" value="'+esc(s.name)+'" '+disabled+'></label><label class="field"><span>Specification / assumptions</span><textarea id="scenario-description" maxlength="3000" '+disabled+'>'+esc(s.description)+'</textarea></label><label class="field"><span>Proposal URL (optional)</span><input id="scenario-url" maxlength="1000" value="'+esc(s.url)+'" '+disabled+'></label><p class="small muted">Edit coefficients in the scenario sections above.</p>';
 for(const [preset,k] of Object.entries(POLICY_BOOST_KEYS))$('boost-'+preset.toLowerCase()).checked=policyEnabled(s.rules,preset);
 $('protect-base-supply').checked=!!s.rules.protectBaseSupply;
 $('protect-city-flat').checked=!!s.rules.protectCityFlat;
 $('reduce-starting-supply').checked=!!s.rules.reduceStartingSupply;
 for(const [id,k1,k2] of [['protect-flat-group','protectPolicyTech','protectTraitTech'],['protect-pop-group','protectGuardhouseTech','protectTraitPopTech']]){const el=$(id);el.checked=!!s.rules[k1]&&!!s.rules[k2];el.indeterminate=!!s.rules[k1]!==!!s.rules[k2];}
 $('policy-fields').innerHTML=POLICY_FIELDS.map(([k,l,min,max])=>number(l,s.rules[k],min,max,'data-policy-rule="'+k+'" '+(policyEnabled(s.rules,k==='guardhouseRate'?'Tradition':Object.keys(POLICY_BOOST_KEYS).find(p=>k.startsWith(p.toLowerCase())))?'':'disabled'))).join('');
 $('naval-split').checked=!!s.rules.navalSplit;
 $('protect-policy-tech').checked=!!s.rules.protectPolicyTech;
 $('protect-trait-tech').checked=!!s.rules.protectTraitTech;
 $('naval-fields').innerHTML=NAVAL_FIELDS.map(([k,l,min,max])=>number(l,k==='gpLandPercent'?100-s.rules[k]:s.rules[k],min,max,'data-naval-rule="'+k+'" '+(s.rules.navalSplit?'':'disabled'))).join('');
 $('reference-note').textContent=anyPolicyBoost(state.scenarios[0].rules)||state.scenarios[0].rules.reduceStartingSupply||state.scenarios[0].rules.protectBaseSupply||state.scenarios[0].rules.protectCityFlat||state.scenarios[0].rules.navalSplit||state.scenarios[0].rules.protectPolicyTech||state.scenarios[0].rules.protectTraitTech||state.scenarios[0].rules.protectGuardhouseTech||state.scenarios[0].rules.protectTraitPopTech?'Comparisons use '+scenarioLabel(state.scenarios[0])+' as the reference.'+(state.scenarios[0].rules.reduceStartingSupply?' Starting supply reduced by 5.':'')+(state.scenarios[0].rules.protectBaseSupply?' Base supply protection on.':'')+(state.scenarios[0].rules.protectCityFlat?' HandicapPerCitySupply protection on.':'')+(state.scenarios[0].rules.protectPolicyTech?' Flat policy penalty protection on.':'')+(state.scenarios[0].rules.protectTraitTech?' Flat trait penalty protection on.':'')+(state.scenarios[0].rules.protectGuardhouseTech?' Population policy penalty protection on.':'')+(state.scenarios[0].rules.protectTraitPopTech?' Population trait penalty protection on.':''):'Base VP coefficients remain protected. The policy boost proposal and naval separation are independent optional overlays.';
 $('within-view').hidden=view!=='within';$('comparison-view').hidden=view!=='compare';
 $('view-within').classList.toggle('primary',view==='within');$('view-compare').classList.toggle('primary',view==='compare');
}
function newScenario(duplicate){
 if(state.scenarios.length>=5)return;
 const s=duplicate?currentScenario(state):state.scenarios[0],id=state.nextScenarioId++;
 const q=makeScenario(id,duplicate?(s.name+' copy').slice(0,100):'Proposal '+id,scenarioRules(state,s),duplicate?s.description:'',duplicate?s.url:'');
 q.color=SCENARIO_COLORS.find(c=>!state.scenarios.some(x=>x.color===c))||SCENARIO_COLORS[0];
 state.scenarios.push(q);state.activeScenarioId=id;matrixId=id;refresh();
}
function comparisonData(){return state.scenarios.map(s=>({s,players:state.players.map(p=>Array.from({length:state.game.turns+1},(_,t)=>scenarioResult(state,s,p,t)))}));}
function comparisonCharts(data,baseline,turns,key,mode){
 const values=data.map(x=>x.players.map((a,i)=>a.map((v,t)=>relativeValue(v[key],baseline.players[i][t][key],mode))));
 let lo=0,hi=0;for(const a of values)for(const b of a)for(const v of b)if(v!==null){lo=Math.min(lo,v);hi=Math.max(hi,v);}
 const step=Math.max(1,Math.ceil((hi-lo)/25)*5),min=Math.floor(lo/step)*step,max=Math.max(min+step,Math.ceil(hi/step)*step);
 const w=460,h=195,L=44,R=12,T=16,B=28,x=t=>L+(w-L-R)*t/turns,y=v=>T+(h-T-B)*(1-(v-min)/(max-min));
 return state.players.map((p,i)=>{
  let svg='';
  state.game.eraPoints.forEach((q,j)=>{const end=state.game.eraPoints[j+1]?.turn??turns;if(end>q.turn)svg+='<rect x="'+x(q.turn)+'" y="'+T+'" width="'+(x(end)-x(q.turn))+'" height="'+(h-T-B)+'" fill="'+(j%2?'#253348':'#1c2736')+'" opacity=".55"/>';});
  for(let v=min;v<=max;v+=step)svg+='<line x1="'+L+'" x2="'+(w-R)+'" y1="'+y(v)+'" y2="'+y(v)+'" class="gridline"/><text x="'+(L-5)+'" y="'+(y(v)+4)+'" text-anchor="end">'+v+(mode==='percent'?'%':'')+'</text>';
  for(let t=0;t<=turns;t+=Math.max(1,Math.round(turns/4)))svg+='<text x="'+x(t)+'" y="'+(h-8)+'" text-anchor="middle">'+t+'</text>';
  data.forEach(({s},j)=>{let pen=false,path='';values[j][i].forEach((v,t)=>{if(v===null){pen=false;return;}path+=(pen?'L':'M')+x(t).toFixed(2)+','+y(v).toFixed(2)+' ';pen=true;});if(path)svg+='<path d="'+path+'" stroke="'+s.color+'" stroke-width="2" fill="none" vector-effect="non-scaling-stroke"/>';});
  svg+='<line x1="'+x(turn)+'" x2="'+x(turn)+'" y1="'+T+'" y2="'+(h-B)+'" stroke="#fff" opacity=".6" stroke-dasharray="3 4"/>';
  return '<article class="comparison-chart"><b>'+esc(p.name)+'</b><svg data-compare-player="'+p.id+'" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="Scenario comparison for '+esc(p.name)+'">'+svg+'</svg></article>';
 }).join('');
}
function renderComparison(){
 const data=comparisonData(),baseline=data[0],turns=state.game.turns;
 const hasSplit=data.some(x=>x.s.rules.navalSplit),hasUnsplit=data.some(x=>!x.s.rules.navalSplit);
 $('compare-legend').innerHTML=data.map(({s})=>'<span><i style="background:'+s.color+'"></i>'+esc(scenarioLabel(s))+'</span>').join('');
 const group=(title,subset,key,mode)=>'<section class="compare-pool"><h3>'+esc(title)+'</h3><div class="comparison-grid">'+comparisonCharts(subset,baseline,turns,key,mode)+'</div></section>';
 if(compareMetric==='total'&&hasSplit){
  const split=data.filter(x=>x.s.rules.navalSplit),unsplit=data.filter(x=>!x.s.rules.navalSplit);
  const splitMode=baseline.s.rules.navalSplit?compareMode:'absolute',unsplitMode=baseline.s.rules.navalSplit?'absolute':compareMode;
  $('compare-charts').innerHTML=(hasUnsplit?group('Unsplit military supply'+(unsplitMode!==compareMode?' (absolute)':''),unsplit,'total',unsplitMode):'')+group('Land supply'+(splitMode!==compareMode?' (absolute)':''),split,'landTotal',splitMode)+group('Naval supply'+(splitMode!==compareMode?' (absolute)':''),split,'navalTotal',splitMode);
  $('compare-split-note').textContent='Separate pools are never compared against an unsplit cap. A pool without a matching reference uses absolute values. Choose Combined capacity for an arithmetic cross-pool comparison.';
 }else{
  const key=compareMetric==='combined'?'total':compareMetric;
  $('compare-charts').innerHTML='<div class="comparison-grid">'+comparisonCharts(data,baseline,turns,key,compareMode)+'</div>';
  $('compare-split-note').textContent=hasSplit&&key==='total'?'Combined capacity is an arithmetic sum, not an interchangeable pool.':key==='beforeWar'&&hasSplit?'Peacetime capacity is combined in this optional comparison.':'';
 }
 const reports=data.map(x=>scenarioReport(x.players));
 $('scenario-report').innerHTML='<table><thead><tr><th>Scenario</th><th>Mean capacity (combined)</th><th>Δ mean</th><th>Endgame (combined)</th><th>Endgame land</th><th>Endgame naval</th><th>Peak (combined)</th><th>Endgame gap (combined)</th><th>Mean war loss</th></tr></thead><tbody>'+data.map(({s},j)=>{const r=reports[j];return '<tr><td>'+esc(scenarioLabel(s))+'</td><td>'+formatNum(r.mean)+'</td><td>'+signed(r.mean-reports[0].mean,1)+'</td><td>' +formatNum(r.end)+'</td><td>'+formatNum(r.endLand)+'</td><td>'+formatNum(r.endNaval)+'</td><td>'+r.peak+'</td><td>'+r.gap+'</td><td>'+formatNum(r.warLoss)+'</td></tr>';}).join('')+'</tbody></table>';
 if(!data.some(x=>x.s.id===matrixId))matrixId=data[1]?.s.id??1;
 $('matrix-scenario').innerHTML=data.map(({s})=>option(s.id,scenarioLabel(s),matrixId)).join('');
 const j=data.findIndex(x=>x.s.id===matrixId),groups=ERAS.map((_,e)=>Array.from({length:turns+1},(_,t)=>t).filter(t=>gameEra(state.game,t)===e));
 const deltas=state.players.map((p,i)=>groups.map(ts=>average(ts.map(t=>data[j].players[i][t].total-baseline.players[i][t].total))));
 const maxAbs=Math.max(1,...deltas.flat().filter(v=>v!==null).map(Math.abs));
 const bg=v=>v===null||v===0?'transparent':(v>0?'rgba(89,196,184,':'rgba(225,125,145,')+(0.10+0.35*Math.abs(v)/maxAbs)+')';
 $('era-matrix').innerHTML='<table class="matrix"><thead><tr><th>Player</th>'+ERAS.map(e=>'<th>'+e+'</th>').join('')+'</tr></thead><tbody>'+state.players.map((p,i)=>'<tr><td>'+esc(p.name)+'</td>'+deltas[i].map(v=>'<td style="background:'+bg(v)+'">'+signed(v,1)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
}
function exportReport(){
 const data=comparisonData(),quote=x=>'"'+String(x).replace(/"/g,'""')+'"';
 const out=[['scenario','player','turn','global era','supply','reference supply','difference','tech supply lost','war weariness supply lost','city-derived supply per city','land supply','naval supply','naval base','naval coastal cities','naval buildings','land GP supply','naval GP supply'].join(',')];
 for(const d of data)for(let i=0;i<state.players.length;i++)d.players[i].forEach((a,t)=>out.push([quote(scenarioLabel(d.s)),quote(state.players[i].name),t,ERAS[gameEra(state.game,t)],a.total,data[0].players[i][t].total,a.total-data[0].players[i][t].total,a.techReduction,a.beforeWar-a.total,a.citySupplyPerCity,a.landTotal,a.navalTotal,a.split?a.navalBase:null,a.split?a.navalCities:null,a.split?a.navalBuildings:null,a.split?a.gpLand:null,a.split?a.gpNaval:null].join(',')));
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([out.join('\n')],{type:'text/csv'}));a.download='vp-supply-comparison.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
function initComparison(){
 $('protect-policy-tech').addEventListener('change',e=>{currentScenario(state).rules.protectPolicyTech=e.target.checked?1:0;refresh();});
 $('protect-trait-tech').addEventListener('change',e=>{currentScenario(state).rules.protectTraitTech=e.target.checked?1:0;refresh();});
 $('naval-split').addEventListener('change',e=>{currentScenario(state).rules.navalSplit=e.target.checked?1:0;refresh();});
 for(const [preset,k] of Object.entries(POLICY_BOOST_KEYS))$('boost-'+preset.toLowerCase()).addEventListener('change',e=>{const r=currentScenario(state).rules;for(const [p,key] of Object.entries(POLICY_BOOST_KEYS))r[key]=policyEnabled(r,p)?1:0;r.policyBoosts=0;r[k]=e.target.checked?1:0;refresh();});
 $('protect-base-supply').addEventListener('change',e=>{currentScenario(state).rules.protectBaseSupply=e.target.checked?1:0;refresh();});
 $('protect-city-flat').addEventListener('change',e=>{currentScenario(state).rules.protectCityFlat=e.target.checked?1:0;refresh();});
 $('reduce-starting-supply').addEventListener('change',e=>{currentScenario(state).rules.reduceStartingSupply=e.target.checked?1:0;refresh();});
 for(const [id,k1,k2] of [['protect-flat-group','protectPolicyTech','protectTraitTech'],['protect-pop-group','protectGuardhouseTech','protectTraitPopTech']])$(id).addEventListener('change',e=>{const r=currentScenario(state).rules;r[k1]=r[k2]=e.target.checked?1:0;refresh();});
 $('view-within').addEventListener('click',()=>{view='within';render();});
 $('view-compare').addEventListener('click',()=>{view='compare';render();});
 $('scenario-add').addEventListener('click',()=>newScenario(false));$('scenario-copy').addEventListener('click',()=>newScenario(true));
 $('compare-mode').addEventListener('change',e=>{compareMode=e.target.value;renderComparison();});
 $('compare-metric').addEventListener('change',e=>{compareMetric=e.target.value;renderComparison();});
 $('matrix-scenario').addEventListener('change',e=>{matrixId=Number(e.target.value);renderComparison();});
 $('report-csv').addEventListener('click',exportReport);
 document.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(b?.dataset.scenario){state.activeScenarioId=Number(b.dataset.scenario);matrixId=state.activeScenarioId;refresh();}
  else if(b?.dataset.removeScenario){const id=Number(b.dataset.removeScenario);if(id===1)return;state.scenarios=state.scenarios.filter(s=>s.id!==id);if(state.activeScenarioId===id)state.activeScenarioId=1;refresh();}
  const svg=e.target.closest('svg[data-compare-player]');if(svg){const pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;const pos=pt.matrixTransform(svg.getScreenCTM().inverse());selected=Number(svg.dataset.comparePlayer);view='within';goto((pos.x-44)/404*state.game.turns);}
 });
 document.addEventListener('change',e=>{
  const s=currentScenario(state);if(s.id===1)return;
  if(e.target.id==='scenario-name')s.name=e.target.value.trim().slice(0,100)||'Proposal';
  else if(e.target.id==='scenario-description')s.description=e.target.value.slice(0,3000);
  else if(e.target.id==='scenario-url')s.url=e.target.value.slice(0,1000);
  else return;
  refresh();
 });
}
