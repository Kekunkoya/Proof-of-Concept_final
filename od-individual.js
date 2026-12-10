/* HSAN PoC v7: individual opinion-dynamics what-if (illustration, not an estimate).
   Friedkin-Johnsen update with fixed outside views, optional bounded confidence and an action threshold.
   Not an input to the HSAN score. Parameters are set by the user, not fitted to data. */
(function(){
'use strict';
function q(s){return document.querySelector(s)}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
var host=q('#p-ind');if(!host)return;
var T=8,THR=4,SELFW=2,WL=['None','A little','Some','A lot'];
var SRC=[['fam','Family and friends',2,2],['ll','Landlord or property manager',1,1],['cw','Caseworker or agency staff',5,0]];
function opts(a,sel){return a.map(function(l,i){return '<option value="'+i+'"'+(i===sel?' selected':'')+'>'+l+'</option>'}).join('')}
function lik(id,sel){return '<select id="'+id+'">'+[1,2,3,4,5].map(function(n){return '<option value="'+n+'"'+(n===sel?' selected':'')+'>'+n+'</option>'}).join('')+'</select>'}
var card=document.createElement('div');card.className='card';card.style.marginTop='16px';card.id='od-card';
card.innerHTML='<h3 style="margin-top:0">Social influence what-if (opinion dynamics, individual level; pilot, new in v7)</h3>'+
'<p>How might one person\'s intention to seek help shift after repeated contact with people around them? This uses the same family of models as the county HSAN score (opinion dynamics), applied to one person. It is a <b>what-if for a conversation</b>, not a prediction.</p>'+
'<div class="warn"><b>Illustration only.</b> Every number here is set by the person using the tool; none is fitted to data. No study I found has tested these models against housing help-seeking in housing cohorts. It does not change the HSAN score, and it should never be used to pressure, rank or label a person. A trained staff member must review any use with a household.</div>'+
'<div class="grid g2"><div>'+
'<label for="od-x0">Starting intention to seek help (1 = very unlikely, 5 = very likely)</label>'+lik('od-x0',3)+
'<label for="od-st">How firmly the person holds the starting view</label><select id="od-st"><option value="0.2">Open to others (low stubbornness)</option><option value="0.5" selected>Moderate</option><option value="0.8">Holds firmly (high stubbornness)</option></select>'+
'<label for="od-bc">Only listens to views within this many points of their own</label><select id="od-bc"><option value="9" selected>Any view (no limit)</option><option value="2">Within 2 points</option><option value="1">Within 1 point</option></select>'+
'</div><div>'+
SRC.map(function(s,i){return '<div style="margin-bottom:8px"><b>'+s[1]+'</b><div class="row2"><div><label for="od-s'+i+'">Their view: help is worthwhile (1 to 5)</label>'+lik('od-s'+i,s[2])+'</div><div><label for="od-w'+i+'">How much weight the person gives them</label><select id="od-w'+i+'">'+opts(WL,s[3])+'</select></div></div></div>'}).join('')+
'</div></div>'+
'<div id="od-out"></div>'+
'<div class="note" style="margin-top:8px">Model: x(t+1) = L * [ w_self * x(t) + sum of w_j * s_j ] + (1 - L) * x(0), where L = 1 - stubbornness, weights are normalized (the person\'s own view counts as 2 units; a little = 1, some = 2, a lot = 3), and with a limit set, views farther away than the limit are skipped and their weight stays with the person. Action threshold: 4 or higher is labeled "leans toward seeking help" (design choice, untuned). It models the intention a person would report, not private feelings.</div>'+
'<details style="margin-top:8px"><summary><b>Evidence for the model form</b> (what it supports and what it does not)</summary><ul>'+
'<li>Anderson & Ye (2019): review of opinion models on influence networks, including DeGroot and Friedkin-Johnsen updating and stubborn agents. Supports the update form only. doi 10.1007/S11633-019-1169-8</li>'+
'<li>Anderson & Ye (2021) and Ye & Anderson (2019): self-appraisal dynamics, where a person\'s weight on their own view changes. Not used here; the self-weight is fixed. doi 10.1007/S11424-021-1193-Y; doi 10.23919/ECC.2019.8795783</li>'+
'<li>Social-judgment-based bounded confidence model (IEEE Systems Journal, 2023): maps an acceptance range to persuasion. Supports the "within N points" option. doi 10.1109/jsyst.2022.3205724</li>'+
'<li>Garulli & Giannitrapani (2016): threshold models on social networks. Supports using a threshold to link a belief to an action. arXiv</li>'+
'<li>Wang, Huang & Sun (2014): self-perception agents, separating private from expressed opinion. Motivates the caveat that stated intention may differ from private views. doi 10.1177/0037549713515029</li>'+
'<li><b>Gap:</b> none of these tests the model against stress appraisal or help-seeking in housing cohorts. The values here are therefore assumptions.</li></ul></details>';
host.appendChild(card);

function run(x0,lam,srcs,bc){
 var x=x0,tr=[x];
 for(var t=0;t<T;t++){
  var wsum=SELFW,acc=SELFW*x;
  srcs.forEach(function(s){
   if(s.w>0&&Math.abs(s.v-x)<=bc){wsum+=s.w;acc+=s.w*s.v}
   else if(s.w>0){acc+=s.w*x;wsum+=s.w}   /* skipped view: its weight stays with the person */
  });
  x=lam*(acc/wsum)+(1-lam)*x0;tr.push(x)}
 return tr}
function read(bump){
 var x0=+q('#od-x0').value,lam=1-(+q('#od-st').value),bc=+q('#od-bc').value;
 var srcs=SRC.map(function(s,i){var wi=+q('#od-w'+i).value;if(bump&&i===2)wi=Math.min(3,wi+1);return{v:+q('#od-s'+i).value,w:wi}});
 return run(x0,lam,srcs,bc)}
function chart(a,b){
 var W=560,H=230,L=40,R=14,Tp=14,B=34,pw=W-L-R,ph=H-Tp-B;
 function X(t){return L+pw*t/T}function Y(v){return Tp+ph*(5-v)/4}
 function pl(tr,c,dash){return '<polyline fill="none" stroke="'+c+'" stroke-width="3" '+(dash?'stroke-dasharray="6 4" ':'')+'points="'+tr.map(function(v,t){return X(t).toFixed(1)+','+Y(v).toFixed(1)}).join(' ')+'"/>'}
 var g='';for(var v=1;v<=5;v++){g+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+Y(v)+'" y2="'+Y(v)+'" stroke="#e5e7eb"/><text x="'+(L-8)+'" y="'+(Y(v)+4)+'" text-anchor="end" font-size="11" fill="#6b7280">'+v+'</text>'}
 for(var t=0;t<=T;t+=2){g+='<text x="'+X(t)+'" y="'+(H-14)+'" text-anchor="middle" font-size="11" fill="#6b7280">'+t+'</text>'}
 return '<svg viewBox="0 0 '+W+' '+H+'" width="100%" style="max-width:640px" role="img" aria-label="Line chart of intention to seek help over contacts, as entered and with more caseworker weight">'+g+
 '<line x1="'+L+'" x2="'+(W-R)+'" y1="'+Y(THR)+'" y2="'+Y(THR)+'" stroke="#b45309" stroke-dasharray="3 3"/><text x="'+(W-R)+'" y="'+(Y(THR)-4)+'" text-anchor="end" font-size="11" fill="#b45309">threshold 4</text>'+
 pl(a,'#0f766e')+pl(b,'#be185d',true)+'<text x="'+(L+pw/2)+'" y="'+(H-1)+'" text-anchor="middle" font-size="11" fill="#6b7280">Contacts (rounds of influence)</text>'+
 '<text x="12" y="'+(Tp+ph/2)+'" font-size="11" fill="#6b7280" transform="rotate(-90 12 '+(Tp+ph/2)+')" text-anchor="middle">Intention (1 to 5)</text></svg>'}
function lbl(v){return v>=THR?'leans toward seeking help':'below the threshold'}
function render(){
 var a=read(false),b=read(true),eA=a[T],eB=b[T];
 q('#od-out').innerHTML='<h4 style="margin:10px 0 4px">What-if result after '+T+' rounds of contact</h4>'+chart(a,b)+
 '<p style="margin:4px 0"><span style="color:#0f766e"><b>Solid line:</b></span> as entered, from '+a[0].toFixed(1)+' to <b>'+eA.toFixed(2)+'</b> ('+lbl(eA)+'). '+
 '<span style="color:#be185d"><b>Dashed line:</b></span> same, with the caseworker given one level more weight, to <b>'+eB.toFixed(2)+'</b> ('+lbl(eB)+').</p>'+
 '<p class="note">Reading it: a person who holds the starting view firmly moves little whatever the others say. A view outside the acceptance limit is ignored. The gap between the two lines shows only how sensitive this made-up setup is to caseworker weight; it does not show that contact would change what this person does.</p>'}
card.addEventListener('input',render);card.addEventListener('change',render);render();

/* Developer page: section 9 */
var dv=q('#p-dev');
if(dv){var s=document.createElement('div');s.id='sec-v7od';
 s.innerHTML='<h3>9. Individual opinion-dynamics what-if (v7)</h3>'+
 '<div class="card green"><b>Does it change the HSAN score? No.</b> The county HSAN score is still the STGNN plus opinion-dynamics output on the county graph. This module applies the same model family to one person as a what-if. It uses no fitted parameters and feeds nothing else.</div>'+
 '<h4>Model</h4><p><code>x(t+1) = L * [ w_self * x(t) + sum_j w_j * s_j ] + (1 - L) * x(0)</code>, normalized weights, L = 1 - stubbornness, fixed outside views s_j. Fixed point with no limit: <code>x* = [(1 - L) x(0) + L * sum_j w_j s_j / W] / (1 - L * w_self / W)</code>. Bounded confidence: views farther than the chosen limit from the current value are skipped. Action threshold: 4 or higher.</p>'+
 '<table><thead><tr><th>Part</th><th>Psychological reading</th><th>Status</th></tr></thead><tbody>'+
 '<tr><td>x: intention to seek help (1 to 5)</td><td>Reported intention, one scalar</td><td>User-entered</td></tr>'+
 '<tr><td>L: susceptibility (1 - stubbornness)</td><td>Openness vs attachment to the starting view</td><td>Three preset levels, assumed</td></tr>'+
 '<tr><td>w_j: weights (none, little, some, a lot)</td><td>How much the person weighs family, landlord, caseworker</td><td>User-entered</td></tr>'+
 '<tr><td>Limit (any, 2, 1)</td><td>Latitude of acceptance</td><td>Assumed</td></tr>'+
 '<tr><td>Threshold 4</td><td>Intention is high enough to lean toward acting</td><td>Design choice, untuned</td></tr></tbody></table>'+
 '<h4>What is needed to estimate this from data</h4><p>The same intention item at several time points for the same person, a record of who they were in contact with between points (and how much weight they gave each), and later help-seeking events. A private-versus-stated item is also needed to separate what people say from what they hold. Until then this is a teaching and conversation aid. Family, landlord and caseworker weights must never be used to label or pressure people.</p>';
 var a=q('#sec-v7');if(a&&a.nextSibling)dv.insertBefore(s,a.nextSibling);else dv.appendChild(s)}
})();
