import {filterPrograms,programs,estimate} from './portal-logic.mjs';
const $=id=>document.getElementById(id);
let selected=null,last=null;
function render(){
 const found=filterPrograms($('category').value);$('program-count').textContent=found.length+' '+(found.length===1?'program':'programs');
 $('programs').innerHTML=found.map(p=>`<li class="usa-card grid-col-12 tablet:grid-col-4"><div class="usa-card__container"><div class="usa-card__header"><h3 class="usa-card__heading">${p.name}</h3></div><div class="usa-card__body"><p>${p.description}</p></div><div class="usa-card__footer"><button type="button" class="usa-button" data-key="${p.key}" aria-label="Check ${p.name}">Quick check</button></div></div></li>`).join('');
}
$('category').onchange=()=>{clear(false);render();};
$('programs').onclick=e=>{const button=e.target.closest('button[data-key]');if(!button)return;selected=programs.find(x=>x.key===button.dataset.key);if(!selected)return;last=button;$('result').hidden=true;$('questions').reset();$('check').hidden=false;$('selected').textContent='Program selected: '+selected.name;$('check-title').focus();};
$('questions').onsubmit=e=>{e.preventDefault();if(!selected)return;const r=estimate($('residency').value,$('need').value);$('result-title').textContent=r.title;$('result-body').textContent=r.body;$('check').hidden=true;$('result').hidden=false;$('result-title').focus();};
function clear(focus=true){$('check').hidden=true;$('result').hidden=true;$('questions').reset();selected=null;if(focus)(last?.isConnected?last:$('category')).focus();}
$('cancel').onclick=()=>clear();$('restart').onclick=()=>clear();render();
