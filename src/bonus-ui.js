/* Player-level supply toggles are attached to a timeline checkpoint, not a city. */
function renderBonuses(s,r,g,p,resolved=resolveBonuses(s,r,g,p)){
 const active=new Set(s.bonuses||[]),replaced=new Set([...active].map(id=>BONUS_CATALOG[id]?.replaces).filter(Boolean));
 const raw=new Map(resolved.details.map(d=>[d.id,d]));
 const cap=capitalIndex(s),capital=cap>=0?s.cities[cap].name:'No cities';
 $('bonus-summary').textContent=active.size+' active · '+s.cities.filter(c=>c.coastal).length+' coastal / '+s.cities.length+' cities · wonder host: '+capital;
 $('legacy-bonus-note').hidden=!s.legacyBonuses;
 $('finisher-status').textContent=policyEnabled(r,p.preset)?p.preset+' finisher: '+(resolved.finished?'active':'not yet active')+' · estimated turn '+finisherTurn(r,g,p.preset):'';
 $('bonus-groups').innerHTML=BONUS_GROUPS.map(([group,scope,items],i)=>{
  const body=items.map(base=>{
   const b=scenarioBonus(BONUS_CATALOG[base.id],r,g,p,s);
   const d=raw.get(b.id),amount=(b.navalRate!==undefined?'+'+b.navalRate+'% population naval':b.naval!==undefined?'+'+b.naval+' naval':'')+(b.flat?'+'+b.flat+' flat':'')+(b.rate?'+'+b.rate+'% population':'');
   const suffix=b.scope==='policy'?'player-wide':b.scope==='capital'?'once, in capital':b.scope==='coastal'?'per coastal city':'per city';
   const effect=replaced.has(b.id)?'Replaced by unique building':d?(b.scope==='policy'?'Active':d.count+' eligible '+(d.count===1?'city':'cities')):'';
   return '<label class="bonus-option"><input type="checkbox" data-bonus="'+b.id+'" '+(active.has(b.id)?'checked':'')+'><span><b>'+esc(b.name)+'</b><small>'+esc(amount+' · '+suffix+(b.replaces?' · replaces '+BONUS_CATALOG[b.replaces].name:''))+'</small>'+(effect?'<small class="bonus-effect">'+esc(effect)+'</small>':'')+'</span></label>';
  }).join('');
  const protection=items.some(b=>b.id==='guardhouse')?'<label class="small muted" title="Population supply from policies, including Royal Guardhouse and the Tradition finisher, exempt from technology and city-count penalties"><input id="protect-guardhouse-tech" type="checkbox" data-pop-protection="protectGuardhouseTech" '+(r.protectGuardhouseTech?'checked':'')+'> Protect policy population supply from penalties (scenario)</label>':'';
  return '<section class="bonus-group"><h3>'+esc(group)+'</h3><div class="bonus-options">'+body+'</div>'+protection+'</section>';
 }).join('');
 const namedRows=items=>items.length?items.map(d=>{
  const b=BONUS_CATALOG[d.id]||d;
  const amount=r.navalSplit&&b.scope==='coastal'?(b.id==='harbor'?'+'+Number((d.navalPop||0).toFixed(2))+' from coastal population':'+'+(d.naval||0)+' naval'):b.scope==='policy'?(d.flat?'+'+d.flat+' flat':'+'+d.rate+'% rate'):(d.flat?'+'+d.flat+' flat':'+'+Number((d.pop||0).toFixed(2))+' from population');
  return row(b.name,amount);
 }).join(''):'<p class="small muted">No named bonuses at this checkpoint.</p>';
 $('named-source-detail').innerHTML=r.navalSplit?'<div class="detail-grid"><section class="detail-section"><h4>Named land bonuses</h4>'+namedRows(resolved.details.filter(d=>BONUS_CATALOG[d.id]?.scope!=='coastal'))+'</section><section class="detail-section"><h4>Named naval bonuses (before aggregate rounding)</h4>'+namedRows(resolved.details.filter(d=>BONUS_CATALOG[d.id]?.scope==='coastal'))+'</section></div>':'<section class="detail-section">'+namedRows(resolved.details)+'</section>';
}
