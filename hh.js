(function(){
'use strict';
var saved={};
var H=window.HH,P=document.getElementById('hh-core');if(!H||!P)return;
var esc=function(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
var pc=function(x,d){return x==null?'n/a':(x*100).toFixed(d||0)+'%'};
var f3=function(x){return x==null?'n/a':x.toFixed(3)};
/* inputs: id, label, options [value,label]; skip = median imputation */
var Q=[
{f:'INCOME',l:'Household income, last year (before taxes)',o:[[8,'Under $25,000'],[7,'$25,000 to $34,999'],[6,'$35,000 to $49,999'],[5,'$50,000 to $74,999'],[4,'$75,000 to $99,999'],[3,'$100,000 to $149,999'],[2,'$150,000 to $199,999'],[1,'$200,000 and above']]},
{f:'EXPNS_DIF',l:'Difficulty paying usual household expenses, last 7 days',o:[[1,'Not at all difficult'],[2,'A little difficult'],[3,'Somewhat difficult'],[4,'Very difficult']]},
{f:'CURFOODSUF',l:'Food in the household, last 7 days',o:[[1,'Enough of the kinds wanted'],[2,'Enough, but not always the kinds wanted'],[3,'Sometimes not enough'],[4,'Often not enough']]},
{f:'ANYWORK',l:'Anyone in the household did paid work, last 7 days',o:[[0,'Yes'],[1,'No']]},
{f:'WRKLOSSRV',l:'Household lost employment income, last 4 weeks',o:[[0,'No'],[1,'Yes']]},
{f:'ENERGY',l:'Went without or cut back on necessities to pay energy bills, last 12 months',o:[[1,'Never'],[2,'1 or 2 months'],[3,'Some months'],[4,'Almost every month']]},
{f:'HSE_TEMP',l:'Kept home at an unsafe temperature, last 12 months',o:[[1,'Never'],[2,'1 or 2 months'],[3,'Some months'],[4,'Almost every month']]},
{f:'DISTRESS',l:'Anxiety or depressed mood, last 2 weeks (optional)',o:[[1,'Not at all'],[2,'Several days'],[3,'More than half the days'],[4,'Nearly every day']]},
{f:'THHLD_NUMPER',l:'People in the household',o:[[1,'1'],[2,'2'],[3,'3'],[4,'4'],[5,'5'],[6,'6'],[7,'7'],[8,'8 or more']]},
{f:'THHLD_NUMKID',l:'Children under 18 in the household',o:[[0,'0'],[1,'1'],[2,'2'],[3,'3'],[4,'4'],[5,'5 or more']]},
{f:'EEDUC',l:'Highest education of respondent',o:[[7,'Less than high school'],[6,'Some high school'],[5,'High school or GED'],[4,'Some college'],[3,'Associate degree'],[2,'Bachelor degree'],[1,'Graduate degree']]}
];
var PRE=[['Example A: stable renter',{INCOME:3,EXPNS_DIF:1,CURFOODSUF:1,ANYWORK:0,WRKLOSSRV:0,ENERGY:1,HSE_TEMP:1,DISTRESS:1,THHLD_NUMPER:2,THHLD_NUMKID:0,EEDUC:2}],['Example B: stretched renter',{INCOME:6,EXPNS_DIF:3,CURFOODSUF:2,ANYWORK:0,WRKLOSSRV:0,ENERGY:2,HSE_TEMP:1,DISTRESS:2,THHLD_NUMPER:3,THHLD_NUMKID:1,EEDUC:4}],['Example C: high-pressure renter',{INCOME:8,EXPNS_DIF:4,CURFOODSUF:3,ANYWORK:1,WRKLOSSRV:1,ENERGY:4,HSE_TEMP:2,DISTRESS:3,THHLD_NUMPER:4,THHLD_NUMKID:2,EEDUC:6}]];
var FI={};H.features.forEach(function(f,i){FI[f]=i});
function sel(q){var h='<label for="hh-'+q.f+'" style="display:block;font-weight:bold;font-size:13px;margin-top:9px">'+esc(q.l)+'</label><select id="hh-'+q.f+'" style="width:100%;padding:5px;font:inherit"><option value="">Skip (use typical answer)</option>';
 q.o.forEach(function(o){h+='<option value="'+o[0]+'"'+(String(saved[q.f])===String(o[0])?' selected':'')+'>'+esc(o[1])+'</option>'});return h+'</select>'}
function bandOf(p){for(var i=0;i<H.bands.length;i++){if(p<H.bands[i].hi||i===H.bands.length-1)return H.bands[i]}}
function pctile(s){var g=H.pctl_grid,i=0;while(i<100&&g[i+1]<=s)i++;if(s<=g[0])return 0;if(s>=g[100])return 100;
 return i+(s-g[i])/((g[i+1]-g[i])||1)}
function label(q,v){for(var i=0;i<q.o.length;i++)if(q.o[i][0]===v)return q.o[i][1];return ''}
function ord(n){var m=n%100,u=n%10;return n+((m>=11&&m<=13)?'th':u===1?'st':u===2?'nd':u===3?'rd':'th')}
function score(){
 var x=[],used=[],lin=H.intercept,ct=[];
 Q.forEach(function(q){var v=(saved[q.f]==null?'':String(saved[q.f])),i=FI[q.f],sk=(v==='');
  var val=sk?H.median[i]:parseFloat(v);x.push(val);used.push(!sk);
  var c=H.coef[i]*(val-H.mean[i])/H.scale[i];lin+=c;ct.push({q:q,c:c,sk:sk,v:val})});
 var s=1/(1+Math.exp(-lin));return {s:s,x:x,used:used,ct:ct}
}
function traits(r){var X=r.x,g=function(f){return X[FI[f]]};
 return [[H.profile[0].label,g('INCOME')>=7],[H.profile[1].label,g('EXPNS_DIF')>=3],[H.profile[2].label,g('CURFOODSUF')>=3],[H.profile[3].label,g('WRKLOSSRV')>=1],[H.profile[4].label,g('ANYWORK')>=1],[H.profile[5]?H.profile[5].label:'',g('ENERGY')>=3],[H.profile[6]?H.profile[6].label:'',g('THHLD_NUMKID')>=1]].filter(function(t){return t[0]})}
function render(){
 var r=score(),p=pctile(r.s),b=bandOf(p),n=r.used.filter(Boolean).length;
 window.HH_LAST={pct:Math.round(p),lo:b.lo,hi:b.hi,rate:b.rate,answered:n,total:Q.length,x:r.x.slice(),used:r.used.slice(),features:H.features.slice()};
 document.dispatchEvent(new CustomEvent('hh-render'));
 var col=p>=90?'#b91c1c':p>=80?'#b45309':p>=70?'#a16207':'#166534';
 var h='<h2>Household HSAN score (household level)</h2>';
 h+='<div class="warn"><b>Two HSAN scores, two levels.</b> The household HSAN score below is a household-level lookalike model trained on public Census Household Pulse Survey renter responses (2022 to 2024). The county or borough HSAN score (shown at the end of this page) is the STGNN + opinion-dynamics model on the county panel. They are different models at different levels, so their numbers are not comparable. Neither is Housing Agency data, a decision, or a casework tool. Race, ethnicity, gender, age, veteran status, language and place are not inputs to the household score.</div>';
 h+='<p class="lead">Idea: renters who are already behind on rent show a recognizable pattern of answers. The model checks how closely a household\'s answers resemble that pattern and reports where it ranks among Pennsylvania and New York renters.</p>';
 h+='<div class="grid g2" style="align-items:start"><div class="card"><h3 style="margin-top:0">Household answers</h3><p class="note">Every item is optional. Skipped items use the typical (median) answer. The result is more reliable when more items are answered.</p>';
 h+='<p style="margin:0 0 4px">';PRE.forEach(function(p,i){h+='<button class="act sec" type="button" data-pre="'+i+'" style="margin:0 6px 6px 0">'+esc(p[0])+'</button>'});h+='</p><p class="note">Examples are illustrative answer sets, not real households.</p>';
 Q.forEach(function(q){h+=sel(q)});
 h+='<p style="margin-top:12px"><button class="act sec" id="hh-reset" type="button">Reset</button></p></div>';
 h+='<div class="card green" aria-live="polite"><h3 style="margin-top:0">Result</h3>';
 h+='<div class="kpi"><div><b style="color:'+col+'">'+ord(Math.round(p))+'</b><span>household HSAN score: percentile among PA and NY renters (100 = most like renters behind on rent)</span></div><div><b>'+pc(b.rate,0)+'</b><span>of PA/NY renters in this score band were behind on rent ('+b.lo+'th to '+b.hi+'th)</span></div><div><b>'+n+' of '+Q.length+'</b><span>items answered</span></div></div>';
 h+='<p class="note">Reference: '+pc(H.pa_ny_rate,1)+' of PA and NY renters in the survey were behind on rent (weighted; n = '+H.pa_ny_n.toLocaleString('en-US')+', '+H.pa_ny_behind+' behind). The band rate is an observed share in the survey, not a probability for this household.</p>';
 h+='<h3>Band rates (observed, PA + NY renters)</h3><table><tr><th>Score band</th><th>Renters (n)</th><th>Behind on rent</th><th></th></tr>';
 H.bands.forEach(function(x){var on=x===b;h+='<tr'+(on?' style="background:#dcfce7;font-weight:bold"':'')+'><td>'+x.lo+'th to '+x.hi+'th</td><td>'+x.n.toLocaleString('en-US')+'</td><td>'+pc(x.rate,1)+'</td><td><span class="bar" style="width:'+Math.round(x.rate*220)+'px"></span></td></tr>'});
 h+='</table>';
 var tr=traits(r),m=tr.filter(function(t){return t[1]}).length;
 h+='<h3>Lookalike traits matched: '+m+' of '+tr.length+'</h3><ul class="flags" style="list-style:none;padding:0;margin:0">';
 tr.forEach(function(t){h+='<li><span>'+esc(t[0])+'</span><span class="pill'+(t[1]?' w':'')+'">'+(t[1]?'matches':'no')+'</span></li>'});
 h+='</ul></div></div>';
 var ct=r.ct.slice().sort(function(a,b){return Math.abs(b.c)-Math.abs(a.c)});
 var mx=Math.max.apply(null,ct.map(function(c){return Math.abs(c.c)}))||1;
 h+='<h3>What moves this result</h3><p class="note">Contribution of each answer relative to the average renter (logistic-regression coefficient times standardized difference). Positive pushes toward the behind-on-rent pattern.</p><table><tr><th>Item</th><th>Answer</th><th>Contribution</th><th></th></tr>';
 ct.forEach(function(c){h+='<tr><td>'+esc(c.q.l.replace(' (optional)',''))+'</td><td>'+(c.sk?'<i>skipped (typical)</i>':esc(label(c.q,c.v)))+'</td><td>'+(c.c>=0?'+':'')+c.c.toFixed(2)+'</td><td><span class="bar" style="width:'+Math.round(Math.abs(c.c)/mx*120)+'px;background:'+(c.c>=0?'#b45309':'#16a34a')+'"></span></td></tr>'});
 h+='</table>';
 
 P.innerHTML=h;
 Array.prototype.forEach.call(P.querySelectorAll('select'),function(s){s.addEventListener('change',function(){var id=s.id;saved[id.slice(3)]=s.value;render();var e=document.getElementById(id);if(e)e.focus()})});
 Array.prototype.forEach.call(P.querySelectorAll('button[data-pre]'),function(b){b.addEventListener('click',function(){var v=PRE[+b.getAttribute('data-pre')][1];saved={};Object.keys(v).forEach(function(k){saved[k]=String(v[k])});render()})});
 document.getElementById('hh-reset').addEventListener('click',function(){saved={};render()});
}
window.HH_END=function(){var h='';
 h+='<h3>Lookalike profile: renters behind on rent versus not (PA + NY, weighted)</h3><table><tr><th>Characteristic</th><th>Behind on rent</th><th>Not behind</th></tr>';
 H.profile.forEach(function(x){h+='<tr><td>'+esc(x.label)+'</td><td>'+pc(x.behind,0)+'</td><td>'+pc(x.notbehind,0)+'</td></tr>'});
 h+='</table>';
 h+=limits();
 return h};
window.HH_VALID=function(){return valid()};
function valid(){
 var h='<h3>Validation on held-out survey data</h3><p class="note">Weighted AUC (area under the ROC curve). S1 is the strict test: train on all states except PA and NY (2022 to 2023), test on PA and NY in 2024. S2: train outside PA/NY, test on PA and NY, all waves. S3: train 2022 to 2023, test 2024, all states. Deployed model = logistic regression. 95% bootstrap intervals are in the figure file.</p><div class="scroll"><table><tr><th>Split</th><th>Model</th><th>Test n</th><th>Behind</th><th>AUC</th><th>95% CI</th></tr>';
 H.results.forEach(function(x){h+='<tr><td>'+esc(x.split.split(':')[0])+'</td><td>'+esc(x.model)+'</td><td>'+x.n_test.toLocaleString('en-US')+'</td><td>'+x.pos.toLocaleString('en-US')+'</td><td>'+f3(x.auc)+'</td><td>'+(x.auc_lo==null?'':f3(x.auc_lo)+' to '+f3(x.auc_hi))+'</td></tr>'});
 h+='</table></div>';
 h+='<h3>Subgroup audit (S1 test, flag = top 20% of scores)</h3><p class="note">Race, ethnicity, gender, age and state are used only to audit the output, never as model inputs. Flag rate is the share flagged; TPR is the share of renters behind on rent who were flagged; FPR is the share flagged among those not behind.</p><div class="scroll"><table><tr><th>Attribute</th><th>Group</th><th>n</th><th>Base rate</th><th>Flag rate</th><th>TPR</th><th>FPR</th><th>AUC</th></tr>';
 H.audit.forEach(function(x){h+='<tr><td>'+esc(x.attribute)+'</td><td>'+esc(x.group)+'</td><td>'+x.n.toLocaleString('en-US')+'</td><td>'+pc(x.base_rate,1)+'</td><td>'+pc(x.flag_rate,1)+'</td><td>'+pc(x.tpr,1)+'</td><td>'+pc(x.fpr,1)+'</td><td>'+f3(x.auc)+'</td></tr>'});
 h+='</table></div><div class="warn">Error rates differ by group. Hispanic and Black renters are flagged more often than White renters, and AUC is lowest for Asian, Black and Hispanic renters. Any use beyond research would need a fairness review and threshold checks by group.</div>';
 return h}
function limits(){return '<h3>Limits</h3><ul><li><b>Outcome:</b> self-reported "not caught up on rent" in a household survey. It is a precursor of housing loss, not an eviction filing or a shelter entry.</li><li><b>Geography:</b> PA and NY state-level survey samples (about 7,000 renters across all waves). The survey does not identify counties, so this tab cannot feed the county HSAN score.</li><li><b>Data period:</b> the Household Pulse Survey ended in September 2024; the national successor survey (HTOPS) is not state-level. The model is trained on 2022 to 2024 waves and would need refreshing data.</li><li><b>Accuracy:</b> modest. Test AUC in PA and NY is 0.73 (logistic regression) to 0.75 (gradient boosting) against 0.69 for a single expense-difficulty question. Probabilities are not calibrated (the model under-predicts in PA and NY), so only the percentile and the observed band rates are shown.</li><li><b>Use:</b> research prototype for the dissertation. Not for eligibility, triage or any individual decision.</li></ul><p class="note">Source: U.S. Census Bureau. (2024). Household Pulse Survey public use files [Data set]. https://www.census.gov/programs-surveys/household-pulse-survey/data.html. Nine waves (Week 52 through Phase 4 Cycle 09), renter households with a rent-status answer (n = '+H.n_renters.toLocaleString('en-US')+'; '+H.n_behind.toLocaleString('en-US')+' behind on rent).</p>'}
render();
})();
