/* UI for saving, applying and removing reusable player templates. */
function renderPresetChoices(p){
 const choices=presetChoices(state),add=$('add-preset'),selectedAdd=add.value;
 add.innerHTML=choices.map(([v,n])=>option(v,n,selectedAdd)).join('');
 if(!choices.some(([v])=>v===selectedAdd))add.value='Tradition';
 const selectedKey=p.savedPresetId?'saved:'+p.savedPresetId:p.preset;
 $('preset').innerHTML=choices.map(([v,n])=>option(v,n,selectedKey)).join('');
 const list=$('saved-preset-delete'),previous=list.value;
 list.innerHTML=option('','Choose saved preset',previous)+(state.customPresets||[]).map(q=>option(q.id,q.name,previous)).join('');
 if(!(state.customPresets||[]).some(q=>String(q.id)===previous))list.value='';
 $('delete-player-preset').disabled=!list.value;
 $('saved-preset-count').textContent=(state.customPresets||[]).length+' / '+MAX_CUSTOM_PRESETS+' saved';
}
function initPresetControls(){
 $('save-player-preset').addEventListener('click',()=>{
  const name=$('custom-preset-name').value.trim();
  if(!name){$('custom-preset-name').focus();return;}
  if((state.customPresets||[]).some(q=>q.name.toLowerCase()===name.toLowerCase())&&!confirm('Replace the saved preset with this name?'))return;
  try{const entry=storePlayerPreset(state,player(),name);player().savedPresetId=entry.id;$('custom-preset-name').value='';refresh();$('preset-feedback').textContent='Saved '+entry.name+'.';}catch(e){$('preset-feedback').textContent=e.message;}
 });
 $('saved-preset-delete').addEventListener('change',e=>$('delete-player-preset').disabled=!e.target.value);
 $('delete-player-preset').addEventListener('click',()=>{
  const id=Number($('saved-preset-delete').value);
  if(!id||!confirm('Delete this saved preset? Existing players will not change.'))return;
  removePlayerPreset(state,id);refresh();$('preset-feedback').textContent='Preset deleted.';
 });
}
