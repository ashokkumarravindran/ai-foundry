document.getElementById('print-highlights').addEventListener('click',()=>window.print());
const tabList=document.getElementById('highlight-tabs');
const tabs=[...tabList.querySelectorAll('button')];
const panels=tabs.map(tab=>document.getElementById(tab.getAttribute('aria-controls')));
const carryVariants=[document.getElementById('carry-think'),document.getElementById('carry-design'),document.getElementById('carry-review')];
function select(index,focus=false){
 tabs.forEach((tab,i)=>{
  tab.setAttribute('aria-selected',String(i===index));tab.tabIndex=i===index?0:-1;
  panels[i].hidden=i!==index;
  carryVariants[i].hidden=i!==index;
 });
 if(focus)tabs[index].focus();
}
tabList.setAttribute('role','tablist');
tabs.forEach((tab,i)=>{
 tab.setAttribute('role','tab');
 panels[i].setAttribute('role','tabpanel');
 panels[i].setAttribute('aria-labelledby',tab.id);
 panels[i].tabIndex=0;
 tab.addEventListener('click',()=>select(i));
 tab.addEventListener('keydown',e=>{
  let next;
  if(e.key==='ArrowRight')next=(i+1)%tabs.length;
  if(e.key==='ArrowLeft')next=(i+tabs.length-1)%tabs.length;
  if(e.key==='Home')next=0;
  if(e.key==='End')next=tabs.length-1;
  if(next===undefined)return;
  e.preventDefault();select(next,true);
 });
});
select(0);tabList.hidden=false;
