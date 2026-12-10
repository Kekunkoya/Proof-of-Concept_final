/* HSAN PoC v15: redesigned Agency case view (Intake, Result, Review).
   One shared form feeds both existing engines (the five-domain situation score in app.js and the Housing Agency XGBoost
   horizon model in ind-horizon.js). Existing nodes are moved, not copied, so every id, listener and calculation
   is unchanged. Nothing here changes a model or a number. Runs in the browser; nothing is stored or sent. */
(function(){
'use strict';
var host=document.getElementById('p-ind'),D=window.HSAN_IND,H7=window.HSAN7;
if(!host||!D||!H7||!document.getElementById('ih-out')||!document.getElementById('i-out'))return;
var XF=D.xgbf,H=[30,60,90,180,365];
var REG=['Southwest','Southeast','East','South Central','Northeast','Chester','Northwest','Lehigh-Schuylkill','Central','Out of State/Other'];
function $(id){return document.getElementById(id)}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function pc(x){return (100*x).toFixed(x<0.1?1:0)+'%'}

/* ---------- harvest existing nodes ---------- */
var oldH2=host.querySelector('h2'),oldLead=host.querySelector('p.lead'),ihWarn=$('ih-form').previousElementSibling.previousElementSibling,ihNote=$('ih-form').previousElementSibling;
var profCard=$('i-prof'),profLead=profCard.querySelector('p.lead'),profLeft=profCard.querySelector('.grid.g2').children[0];
var recWrap=$('p-recwrap'),pOut=$('p-out'),odCard=$('od-card'),ihOut=$('ih-out'),ihNoteBox=$('ih-hnote'),iOut=$('i-out');
function wrap(id){var e=$(id),l=e.closest('label');
 if(l&&l.contains(e)&&e.type==='checkbox')return l;
 var d=document.createElement('div');d.className='i14-f';
 var lab=host.querySelector('label[for="'+id+'"]');if(lab)d.appendChild(lab);d.appendChild(e);return d}
function relabel(id,t){var l=host.querySelector('label[for="'+id+'"]');if(l)l.textContent=t}
relabel('i-co','County');relabel('ih-hh','Household size (people)');relabel('i-inc','Monthly household income ($)');relabel('i-rent','Monthly rent ($)');
relabel('i-beh','Months behind on rent');relabel('ih-k','Earlier Housing Agency contacts (before this one)');
relabel('ih-nr','Referrals made at this contact (blank = auto)');relabel('ih-dsl','Days since the last earlier contact');
relabel('ih-dsf','Days since the first contact');relabel('ih-mo','Month of this contact');

/* shared defaults: one county, one income, one rent for both engines */
$('i-co').value='42003';$('i-inc').value='1800';$('i-rent').value='1100';$('ih-hh').value='2';$('ih-inc').value='1800';
var W={};['i-co','ih-hh','i-inc','i-rent','i-beh','i-not','i-sum','i-job','i-food','i-util','i-cond','i-prior','i-w',
 'ih-nh','ih-nu','ih-nf','ih-no','ih-hl','ih-ev','ih-us','ih-uc','ih-pr','ih-k','ih-nr','ih-dsl','ih-dsf','ih-mo','ih-use'].forEach(function(id){W[id]=wrap(id)});
['ih-inc','ih-cty','ih-reg'].forEach(function(id){W[id]=wrap(id)});

/* ---------- build layout ---------- */
function fs(title,hint){var f=document.createElement('fieldset');f.className='i14-fs';var l=document.createElement('legend');l.textContent=title;f.appendChild(l);
 if(hint){var p=document.createElement('p');p.className='note i14-hint';p.textContent=hint;f.appendChild(p)}return f}
function cols(ids,n){var d=document.createElement('div');d.className='i14-cols'+(n===3?' c3':'');ids.forEach(function(i){d.appendChild(W[i])});return d}
function grp(title,ids){var d=document.createElement('div');d.className='i14-grp';var b=document.createElement('div');b.className='i14-gt';b.textContent=title;d.appendChild(b);
 var w=document.createElement('div');w.className='i14-chks';ids.forEach(function(i){w.appendChild(W[i])});d.appendChild(w);return d}
function det(title,cls){var d=document.createElement('details');d.className='i14-det '+(cls||'');var s=document.createElement('summary');s.textContent=title;d.appendChild(s);var b=document.createElement('div');b.className='i14-detbody';d.appendChild(b);return d}

var host_html='<h2 class="i14-title">Agency case view: screening</h2>'+
'<ol class="i14-steps"><li><b>1. Intake</b><span>Enter what is known.</span></li><li><b>2. Result</b><span>Two separate scores, each labeled.</span></li><li><b>3. Review</b><span>Staff confirm the draft help.</span></li></ol>'+
'<div class="warn i14-warn"><b>Screening aid for staff, not a decision.</b> A trained person must review every result. Nothing you enter is stored or sent.</div>'+
'<details class="i14-read"><summary>Read before use: what the two scores are, and their limits</summary><div class="i14-readbody" id="i14-read"></div></details>'+
'<div id="i14-strip" role="status" aria-live="polite" aria-atomic="true"></div>'+
'<div class="i14-grid"><section id="i14-intake" class="card" aria-labelledby="i14-h-in"></section><div class="i14-right">'+
'<section id="i14-result" class="card" aria-labelledby="i14-h-res"></section><section id="i14-review" class="card" aria-labelledby="i14-h-rev"></section></div></div>';
host.textContent='';host.insertAdjacentHTML('beforeend',host_html);
var read=$('i14-read');[oldLead,ihWarn,ihNote,profLead].forEach(function(n){if(n)read.appendChild(n)});
var eng=document.createElement('div');eng.id='i14-engine';eng.hidden=true;host.appendChild(eng);
eng.appendChild(iOut);['ih-inc','ih-cty','ih-reg'].forEach(function(i){eng.appendChild(W[i])});

/* Intake */
var IN=$('i14-intake');
IN.insertAdjacentHTML('beforeend','<div class="i14-head"><h3 id="i14-h-in">1. Intake</h3><div class="i14-ex" role="group" aria-label="Quick fill"><button type="button" class="i14-qb" id="i14-b-first" data-v="first">First-time caller</button><button type="button" class="i14-qb" id="i14-b-ret" data-v="ret">Returning caller</button><button type="button" class="i14-qb" id="i14-b-reset" data-v="reset">Reset</button></div></div><p class="note">Skip what you do not know. The section "This Housing Agency contact" feeds the Housing Agency prediction; the other fields feed the situation score.</p>');
var f1=fs('About the household');f1.appendChild(cols(['i-co','ih-hh']));f1.appendChild(cols(['i-inc','i-rent']));IN.appendChild(f1);
var f2=fs('Housing situation now');f2.appendChild(W['i-beh']);f2.appendChild(grp('Eviction pathway',['i-not','i-sum']));
var d2=det('More about the situation (optional)');var b2=d2.querySelector('.i14-detbody');
b2.appendChild(grp('Other pressure',['i-job','i-food','i-util','i-cond','i-prior']));
b2.appendChild(W['i-w']);var wn=document.createElement('p');wn.className='note';wn.textContent='Moves how much the public county data versus the household answers drive the situation score.';b2.appendChild(wn);
f2.appendChild(d2);IN.appendChild(f2);
var f3=fs('This Housing Agency contact','These fields feed the Housing Agency prediction only.');
f3.appendChild(grp('Needs on this contact',['ih-nh','ih-nu','ih-nf','ih-no']));
f3.appendChild(grp('Crisis referral types on this contact',['ih-hl','ih-ev','ih-us','ih-uc','ih-pr']));
f3.appendChild(cols(['ih-k','ih-nr']));f3.appendChild(cols(['ih-dsl','ih-dsf']));f3.appendChild(cols(['ih-mo']));
f3.appendChild(W['ih-use']);var cn=document.createElement('p');cn.className='note';cn.id='i14-ctynote';f3.appendChild(cn);IN.appendChild(f3);
var d4=det('Housing history and well-being (optional pilot)','i14-pilot');
var b4=d4.querySelector('.i14-detbody');var pn=document.createElement('p');pn.className='note';pn.textContent='Pilot: these answers do not change either score. They appear in the History tab and can add draft help suggestions.';b4.appendChild(pn);b4.appendChild(profLeft);
IN.appendChild(d4);

/* Result */
var RES=$('i14-result');
RES.innerHTML='<h3 id="i14-h-res">2. Result</h3><p class="note i14-twoscores">Separate results. They use different data, have different scales and are not comparable. None is a decision.</p>'+
'<div class="i14-blocks"><div class="i14-blk" id="i14-a"></div><div class="i14-blk" id="i14-b"></div></div>'+
'<div id="i14-next" class="i14-next"></div>'+
'<h4 class="i14-why">Why this result</h4><div role="tablist" aria-label="Why this result" class="i14-tabs" id="i14-tabs"></div><div id="i14-panels"></div>';
var TABS=[['Situation score','Five-domain breakdown, tipping triggers and what moves the score'],['Housing Agency prediction','Why the Housing Agency score is what it is, and what-if sensitivity'],['County context','Tipping position of the county'],['History','Resilience and history profile (pilot)'],['Social what-if','Opinion-dynamics what-if (pilot)']];
var tabs=$('i14-tabs'),pans=$('i14-panels'),P=[];
TABS.forEach(function(t,i){
 var b=document.createElement('button');b.type='button';b.setAttribute('role','tab');b.id='i14-tab-'+i;b.setAttribute('aria-controls','i14-pan-'+i);b.setAttribute('aria-selected',i===0?'true':'false');b.tabIndex=i===0?0:-1;b.textContent=t[0];b.title=t[1];tabs.appendChild(b);
 var p=document.createElement('div');p.setAttribute('role','tabpanel');p.id='i14-pan-'+i;p.setAttribute('aria-labelledby','i14-tab-'+i);p.className='i14-pan';p.hidden=i!==0;pans.appendChild(p);P.push(p)});
function selTab(i,focus){tabs.querySelectorAll('[role=tab]').forEach(function(b,j){b.setAttribute('aria-selected',j===i?'true':'false');b.tabIndex=j===i?0:-1;P[j].hidden=j!==i;if(j===i&&focus)b.focus()})}
tabs.addEventListener('click',function(e){var b=e.target.closest('[role=tab]');if(b)selTab(parseInt(b.id.split('-')[2],10))});
tabs.addEventListener('keydown',function(e){var b=e.target.closest('[role=tab]');if(!b)return;var i=parseInt(b.id.split('-')[2],10),n=TABS.length;
 if(e.key==='ArrowRight'){selTab((i+1)%n,true);e.preventDefault()}else if(e.key==='ArrowLeft'){selTab((i+n-1)%n,true);e.preventDefault()}else if(e.key==='Home'){selTab(0,true);e.preventDefault()}else if(e.key==='End'){selTab(n-1,true);e.preventDefault()}});
/* persistent panels (moved nodes) */
P[1].innerHTML='<div id="i14-wi"></div>';
var fd=det('Full table: all horizons, base rate, intake-only comparison and observed 2025 rate');fd.querySelector('.i14-detbody').appendChild(ihOut);P[1].appendChild(fd);P[1].appendChild(ihNoteBox);
P[3].appendChild(pOut);P[4].appendChild(odCard);odCard.style.marginTop='0';

/* Review */
var RV=$('i14-review');
RV.innerHTML='<h3 id="i14-h-rev">3. Review</h3><p class="note">The tool only drafts suggestions from simple rules. A trained staff member confirms, edits or rejects them before anything is shared with the household.</p>';
RV.appendChild(recWrap);

/* ---------- sync shared fields into the Housing Agency engine ---------- */
var kmap={};Object.keys(XF.counties).forEach(function(k){kmap[k.toLowerCase()]=k});
function ctyKey(){var o=$('i-co').selectedOptions[0];if(!o)return '';var t=o.text;if(/\(NYC\)/.test(t))return '';return kmap[t.replace(/\s+County, PA$/,'').toLowerCase()]||''}
function syncInc(){$('ih-inc').value=$('i-inc').value}
function syncCty(){var k=ctyKey();$('ih-cty').value=k;var r=k?XF.counties[k].region:'Out of State/Other';if(REG.indexOf(r)<0)r='Out of State/Other';$('ih-reg').value=r}
host.addEventListener('input',function(e){var id=e.target&&e.target.id;if(id==='i-inc')syncInc();if(id==='i-co')syncCty()},true);
host.addEventListener('change',function(e){var id=e.target&&e.target.id;if(id==='i-inc')syncInc();if(id==='i-co')syncCty()},true);
syncInc();syncCty();

/* ---------- quick fill buttons and reset ---------- */
var DEF={};Object.keys(W).forEach(function(id){var e=$(id);if(e&&id!=='ih-inc'&&id!=='ih-cty'&&id!=='ih-reg')DEF[id]=e.type==='checkbox'?e.checked:e.value});
var PROF={};profLeft.querySelectorAll('input,select').forEach(function(e){PROF[e.id]=e.type==='checkbox'?e.checked:e.value});
function setAll(m){Object.keys(m).forEach(function(id){var e=$(id);if(!e)return;if(e.type==='checkbox')e.checked=!!m[id];else e.value=m[id]})}
var EX={first:{},ret:{'ih-hh':'2','i-inc':'1250','i-rent':'950','i-beh':'2','i-not':true,'ih-k':'4','ih-dsl':'14','ih-dsf':'200','ih-hl':true,'ih-pr':true}};
document.querySelectorAll('.i14-qb').forEach(function(btn){btn.addEventListener('click',function(e){e.stopPropagation();var v=btn.getAttribute('data-v');
 setAll(DEF);setAll(PROF);if(v==='ret')setAll(EX.ret);
 var rc=$('p-rc');if(rc)rc.checked=false;
 syncInc();syncCty();
 $('p-mv').dispatchEvent(new Event('input',{bubbles:true}));$('i-co').dispatchEvent(new Event('input',{bubbles:true}));
 var m=$('i14-note-ex');if(!m){m=document.createElement('p');m.id='i14-note-ex';m.className='note';m.setAttribute('role','status');IN.insertBefore(m,IN.children[2])}
 m.textContent=v==='reset'?'All fields reset.':(v==='ret'?'Returning caller loaded: eviction notice, earlier contacts (invented values for demonstration, not a real case).':'First-time caller loaded: no notice, no earlier contacts (default values for demonstration).');
},false)});

/* ---------- update the Result panel ---------- */
function zone(z){return z==='past'?'past the county tipping point':z==='zone'?'in the county tipping zone':'below the county tipping zone'}
function barRow(h,p,base,max){
 var w=Math.min(100,p/max*100),t=Math.min(100,base/max*100),r=base>0?p/base:null;
 return '<div class="i14-hr" role="img" aria-label="'+h+' days: '+pc(p)+(r?', '+r.toFixed(1)+' times the training average of '+pc(base):'')+'"><span class="i14-hl">'+h+' days</span><span class="i14-trk"><span class="i14-fill" style="width:'+w.toFixed(1)+'%"></span><span class="i14-tick" style="left:'+t.toFixed(1)+'%"></span></span><span class="i14-hv"><b>'+pc(p)+'</b>'+(r?' <span class="note">'+r.toFixed(1)+'x</span>':'')+'</span></div>'}
function whatIfHtml(L){
 var wi=L.whatif;if(!wi)return '';var rows=wi.rows.map(function(r){return {l:r[0],a:r[1],c:r[1]-wi.p0}});rows.sort(function(a,b){return Math.abs(b.c)-Math.abs(a.c)});
 var mx=Math.max.apply(null,rows.map(function(r){return Math.abs(r.c)}).concat([0.005]));
 var h='<h4>What-if sensitivity at 90 days</h4><p class="note">Current 90-day score '+pc(wi.p0)+' ('+esc(L.name)+'). Each row changes one group of inputs. Bars show the change in the score. This shows how sensitive the model is, not a cause, and not advice.</p><div class="i14-wi">';
 rows.forEach(function(r){var w=Math.abs(r.c)/mx*50,neg=r.c<0;
  h+='<div class="i14-wr"><div class="i14-wl">'+esc(r.l)+'</div><div class="i14-wt" role="img" aria-label="'+esc(r.l)+': '+(r.c>=0?'+':'-')+(Math.abs(r.c)*100).toFixed(1)+' percentage points"><span class="i14-wz"></span><span class="i14-wb '+(neg?'neg':'pos')+'" style="width:'+w.toFixed(1)+'%;'+(neg?'right':'left')+':50%"></span></div><div class="i14-wv">'+(r.c>=0?'+':'-')+(Math.abs(r.c)*100).toFixed(1)+' pts</div></div>'});
 return h+'</div><p class="note i14-wleg">Left of the line: score falls. Right: score rises.</p>'}
function update(){
 var S=window.HSAN_SIT,L=window.HSAN_IND_LAST;if(!S||!L)return;
 var full=L.model==='full',nm=L.name||(full?'Full-history XGBoost':'Intake-only XGBoost'),p90=L.active[90],b90=L.base[90],rv=H7.reviewed();
 /* strip */
 $('i14-strip').innerHTML='<div class="i14-s1"><span class="i14-sl">Situation score</span><span class="band b-'+S.band+'">'+S.band+'</span> <b>'+S.sc+'</b><span class="note"> / 100</span></div>'+
  '<div class="i14-s1"><span class="i14-sl">Housing Agency prediction, 90 days</span><b>'+pc(p90)+'</b> <span class="note">'+(p90/b90).toFixed(1)+'x training average, '+(full?'full-history':'intake-only')+' XGBoost</span></div>'+
  '<div class="i14-s1"><span class="i14-sl">Review</span>'+(rv.ok?'<b class="i14-ok">Signed off ('+esc(rv.initials)+', '+esc(rv.decision)+')</b>':'<span class="pill w">Not yet reviewed</span>')+'</div>';
 /* block A */
 $('i14-a').innerHTML='<h4>Situation today <span class="i14-tag">rules and county data</span></h4><div class="i14-big"><span class="band b-'+S.band+'">'+S.band+'</span><b>'+S.sc+'</b><span class="note">/ 100</span></div>'+
  '<div class="i14-meter" aria-hidden="true"><span style="width:'+Math.min(100,S.sc)+'%"></span><i style="left:30%"></i><i style="left:45%"></i><i style="left:60%"></i></div>'+
  '<p class="i14-pred">'+S.pred+'</p><ul class="i14-facts"><li>Tipping trigger: <b>'+(S.tipped?'reached':'none reached')+'</b></li><li>Pressure markers: <b>'+S.nPress+' of 5</b></li><li>'+esc(S.cty)+' is <b>'+zone(S.zone)+'</b></li></ul>'+
  '<p class="note">Bands: Low under 30, Moderate 30 to 44, High 45 to 59, Urgent 60 or more. Any reached trigger sets the band to at least High. Design assumptions, untuned.</p>';
 /* block B */
 var mx=0;H.forEach(function(h){mx=Math.max(mx,L.active[h],L.base[h])});mx=Math.max(0.02,mx*1.15);
 var bars='';H.forEach(function(h){bars+=barRow(h,L.active[h],L.base[h],mx)});
 var why=full?'Full-history XGBoost, because the contact-history fields are on and the county is in the Housing Agency data.':(L.why==='off'?'Intake-only XGBoost, because the contact-history fields are switched off.':'Intake-only XGBoost, because the county is not in the Housing Agency data (for example, NYC or out of state).');
 $('i14-b').innerHTML='<h4>Later Housing Agency contact with a housing-crisis flag <span class="i14-tag">model estimate</span></h4><p class="i14-pred"><b>'+pc(p90)+'</b> at 90 days, <b>'+(p90/b90).toFixed(1)+' times</b> the training average of '+pc(b90)+'.</p>'+
  '<div class="i14-hz">'+bars+'</div><p class="note i14-leg"><span class="i14-lg f"></span>this case <span class="i14-lg t"></span>training average. Bars use a 0 to '+pc(mx)+' scale. Chance of a recorded flag after this contact, by horizon.</p>'+
  '<p class="note"><b>Model:</b> '+esc(nm)+'. '+why+' A baseline, not the HSAN score.</p>'+
  '<p class="note"><b>Caution:</b> in the 2025 test, '+(full?'full-history scores ran about 9 to 27 percent':'intake-only scores ran about 23 to 32 percent')+' above the observed rate. Read the score as a ranking against the base rate, not as a calibrated risk.</p>';
 /* next step */
 var R=[];try{R=H7.recs(H7.S())||[]}catch(e){}
 $('i14-next').innerHTML='<h4>Suggested next step <span class="i14-tag">draft, pending review</span></h4>'+(R.length?'<ul>'+R.slice(0,3).map(function(r){return '<li>'+esc(r.t)+'</li>'}).join('')+'</ul>':'<p>No specific agency is suggested by these answers. Share general prevention information and a contact for later.</p>')+'<button type="button" class="act sec" id="i14-gorev">Go to review</button>';
 /* Housing Agency county note */
 var ck=ctyKey();$('i14-ctynote').textContent=ck?('Housing Agency county used: '+(ck==='Mckean'?'McKean':ck)+', region '+$('ih-reg').value+'. Set from the county above.'):'This county is not in the Housing Agency training data (NYC or no records), so the intake-only model is used. Region set to Out of State/Other.';
 /* tab panels from the situation engine */
 var ch=iOut.children,p0=P[0],p2=P[2];p0.textContent='';p2.textContent='';
 [1,2,3,5,6].forEach(function(i){if(ch[i]){var c=ch[i].cloneNode(true);if(c.classList.contains('card'))c.style.marginTop='10px';p0.appendChild(c)}});
 if(ch[4])p2.appendChild(ch[4].cloneNode(true));
 $('i14-wi').innerHTML=whatIfHtml(L);
}
RES.addEventListener('click',function(e){if(e.target.id==='i14-gorev'){RV.scrollIntoView({behavior:'smooth',block:'start'});var f=$('p-ri');if(f)f.focus({preventScroll:true})}});
host.addEventListener('input',update);host.addEventListener('change',update);
var sty=function(){var n=document.querySelector('nav');if(n)document.documentElement.style.setProperty('--i14-nav',n.offsetHeight+'px')};sty();window.addEventListener('resize',sty);
/* trigger every engine once with the shared defaults */
$('i-co').dispatchEvent(new Event('input',{bubbles:true}));update();
window.HSAN14={update:update,sync:function(){syncInc();syncCty()},ctyKey:ctyKey};
})();
