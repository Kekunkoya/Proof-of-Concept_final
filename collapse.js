/* HSAN PoC: collapsible sections on every tab. Wraps each heading and the content under it in a details element.
   Moves existing nodes (no cloning), so ids, events and data bindings are unchanged. Runs last. */
(function(){
'use strict';
var PANELS=['p-ag','hh-core','p-dev'],SKIP=/(^|\s)(card|grid|scroll|kpi|warn|row2|g2)(\s|$)/;
function isH(e,l){return e.nodeType===1&&(l?e.tagName===l:/^H[23]$/.test(e.tagName))}
function build(container,top,openFirstOnly){
 var kids=Array.prototype.slice.call(container.children);
 // recurse into plain wrapper divs that hold their own headings
 kids.forEach(function(k){if(k.tagName==='DIV'&&!SKIP.test(k.className||'')&&Array.prototype.some.call(k.children,function(c){return isH(c)}))build(k,false,false)});
 kids=Array.prototype.slice.call(container.children);
 var hasH3=kids.some(function(k){return isH(k,'H3')});
 var level=(top&&hasH3)?'H3':null; // panel title H2 stays a plain title when H3 sections exist
 var n=0,cur=null;
 kids.forEach(function(k){
  if(k.tagName==='HR'&&k.nextElementSibling&&isH(k.nextElementSibling)){k.style.display='none';return}
  var starts=level?isH(k,level):isH(k);
  if(starts){
   var d=document.createElement('details');d.className='sec';
   if(!openFirstOnly||n===0)d.open=true;
   var s=document.createElement('summary');container.insertBefore(d,k);d.appendChild(s);s.appendChild(k);
   var b=document.createElement('div');b.className='sec-body';d.appendChild(b);cur=b;n++;return}
  if(cur)cur.appendChild(k);
 });
}
function toolbar(P){
 var t=document.createElement('div');t.className='sec-tools';
 t.innerHTML='<button type="button" class="act sec" data-a="open">Expand all sections</button> <button type="button" class="act sec" data-a="close">Collapse all sections</button>';
 t.addEventListener('click',function(e){var a=e.target.getAttribute&&e.target.getAttribute('data-a');if(!a)return;
  Array.prototype.forEach.call(P.querySelectorAll('details.sec'),function(d){d.open=(a==='open')})});
 P.insertBefore(t,P.firstChild);
}
PANELS.forEach(function(id){var P=document.getElementById(id);if(!P)return;
 build(P,true,id==='hh-core'||id==='p-dev');
 if(P.querySelectorAll('details.sec').length>1)toolbar(P);
});
function openFor(el){for(var p=el&&el.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true}
var go=document.getElementById('go-model');
if(go)go.addEventListener('click',function(){setTimeout(function(){var e=document.getElementById('sec-stgnn');if(e){openFor(e);e.scrollIntoView()}},0)});
// open the section if a link targets an id inside it
window.addEventListener('hashchange',function(){var e=document.getElementById(location.hash.slice(1));if(e){openFor(e);e.scrollIntoView()}});
})();
