/* HSAN PoC v16: (1) county HSAN card, shown apart from the person-level results; (2) homelessness-flag baseline for the Agency case view. */
(function(){
var HL=window.HSAN_HL,host=document.getElementById('p-ind'),DV=document.getElementById('p-dev'),RES=document.getElementById('i14-result');
if(!HL||!host||!RES||typeof window.HSAN_IND_FEATS!=='function'){return}
var HZ=[30,60,90,180,365];
function $(id){return document.getElementById(id)}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function pc(x){return (100*x).toFixed(x<0.1?1:0)+'%'}
function pc1(x){return (100*x).toFixed(1)+'%'}
function scoreHL(M,F,h,x){
 var m=M[h],v=F.map(function(f){return Math.fround(x[f]||0)}),z=Math.log(m.bs/(1-m.bs));
 for(var t=0;t<m.trees.length;t++){var T=m.trees[t],i=0;
  while(T[0][i]>=0){i=(v[T[0][i]]<Math.fround(T[1][i]))?T[2][i]:T[3][i]}
  z+=T[1][i]}
 return 1/(1+Math.exp(-z));
}
/* ---------- containers ---------- */
var wrap=document.createElement('div');wrap.id='v16-wrap';
wrap.innerHTML='<div id="v16-cty" class="v16-cty"></div><div id="v16-hl" class="v16-hl"></div>';
var nxt=$('i14-next');if(nxt&&nxt.parentNode===RES){RES.insertBefore(wrap,nxt)}else{RES.appendChild(wrap)}
/* ---------- county HSAN card ---------- */
function ctyCard(){
 var S=window.HSAN_SIT;if(!S||S.stod==null||isNaN(S.stod)){$('v16-cty').innerHTML='';return}
 var z=S.zone==='past'?'past the county tipping point':S.zone==='zone'?'in the county tipping zone':'below the county tipping zone';
 $('v16-cty').innerHTML='<h4>County HSAN score: '+esc(S.cty)+' <span class="i14-tag">county level, not this person</span></h4>'+
 '<div class="v16-big"><b>'+S.stod.toFixed(3)+'</b><span class="note"> county probability of being a high eviction-filing county in 2025 (0 to 1)</span></div>'+
 '<ul class="i14-facts"><li>Rank: <b>#'+S.rk+' of '+S.n+'</b> counties (1 = highest)</li><li>Tipping zone: <b>'+z+'</b></li></ul>'+
 '<p class="note"><b>What it is:</b> the HSAN score for this county, from the STGNN (spatio-temporal graph neural network) combined with opinion dynamics. It is the same for every person in this county and does not change with the intake answers. It is not a score for this person, and it is not combined with the person-level results above.</p>';
}
/* ---------- homelessness-flag block ---------- */
function curve(p,avg){
 var W=420,Hh=170,L=38,R=10,T=10,B=28,pw=W-L-R,ph=Hh-T-B,days=HL.days,av=avg.v;
 var mx=0.02;HZ.forEach(function(h){mx=Math.max(mx,p[h])});av.forEach(function(v){mx=Math.max(mx,v/100)});mx=Math.min(1,mx*1.12);
 function X(d){return L+d/365*pw}function Y(v){return T+ph-(v/mx)*ph}
 var pa=days.map(function(d,i){return X(d).toFixed(1)+','+Y(av[i]/100).toFixed(1)}).join(' ');
 var pts=[[0,0]].concat(HZ.map(function(h){return [h,p[h]]}));
 var pp=pts.map(function(q){return X(q[0]).toFixed(1)+','+Y(q[1]).toFixed(1)}).join(' ');
 var g='';for(var k=0;k<=4;k++){var v=mx*k/4;g+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+Y(v).toFixed(1)+'" y2="'+Y(v).toFixed(1)+'" stroke="#dbe7db"/><text x="'+(L-4)+'" y="'+(Y(v)+4).toFixed(1)+'" font-size="10" text-anchor="end" fill="#555">'+(100*v).toFixed(v*100<10?1:0)+'%</text>'}
 [0,90,180,270,365].forEach(function(d){g+='<text x="'+X(d).toFixed(1)+'" y="'+(Hh-10)+'" font-size="10" text-anchor="middle" fill="#555">'+d+'</text>'});
 var dots=HZ.map(function(h){return '<circle cx="'+X(h).toFixed(1)+'" cy="'+Y(p[h]).toFixed(1)+'" r="3.5" fill="#14532d"/>'}).join('');
 return '<svg viewBox="0 0 '+W+' '+Hh+'" class="v16-svg" role="img" aria-label="Chance of a later homeless-services referral flag by days since this contact: this case compared with the average of all contacts">'+g+
 '<polyline points="'+pa+'" fill="none" stroke="#b45309" stroke-width="2" stroke-dasharray="5 3"/><polyline points="'+pp+'" fill="none" stroke="#14532d" stroke-width="2.2"/>'+dots+
 '<text x="'+(L+pw/2)+'" y="'+(Hh-0)+'" font-size="10" text-anchor="middle" fill="#555">days after this contact</text></svg>';
}
function hlBlock(){
 var el=$('v16-hl'),x=window.HSAN_IND_FEATS(),full=!!x._full,key=full?'full':'intake',F=HL.features[key],M=HL.models[key];
 var p={},raw={},base={},thr={};
 HZ.forEach(function(h){raw[h]=scoreHL(M,F,h,x);base[h]=M[h].base;thr[h]=M[h].thr});
 var run=0;HZ.forEach(function(h){run=Math.max(run,raw[h]);p[h]=run});
 var mx=0;HZ.forEach(function(h){mx=Math.max(mx,p[h],base[h])});mx=Math.max(0.02,mx*1.15);
 var bars='';HZ.forEach(function(h){var w=Math.min(100,p[h]/mx*100),t=Math.min(100,base[h]/mx*100),hi=p[h]>=thr[h];
  bars+='<div class="i14-hr" role="img" aria-label="'+h+' days: '+pc(p[h])+(hi?', higher than usual':', not higher than usual')+'"><span class="i14-hl">'+h+' days</span><span class="i14-trk"><span class="i14-fill" style="width:'+w.toFixed(1)+'%"></span><span class="i14-tick" style="left:'+t.toFixed(1)+'%"></span></span><span class="i14-hv"><b>'+pc(p[h])+'</b> <span class="note">'+(p[h]/base[h]).toFixed(1)+'x</span></span></div>'});
 var rows='';HZ.forEach(function(h){var hi=p[h]>=thr[h];rows+='<tr><td>'+h+' days</td><td>'+pc(p[h])+'</td><td>'+pc(thr[h])+'</td><td>'+(hi?'<b class="v16-yes">Higher than usual</b>':'Not higher than usual')+'</td></tr>'});
 var r90=HL.res.filter(function(r){return r.h===90&&r.model===(full?'XGB_full':'XGB_intake')})[0]||{};
 var avg=HL.cif['All contacts'];
 var i90=Math.round(90/5),cum90=avg.v[i90]/100;
 el.innerHTML='<h4>Later contact with a homeless-services referral flag <span class="i14-tag">model estimate, baseline</span></h4>'+
 '<p class="i14-pred"><b>'+pc(p[90])+'</b> at 90 days, <b>'+(p[90]/base[90]).toFixed(1)+' times</b> the training average of '+pc(base[90])+'. This is '+(p[90]>=thr[90]?'<b class="v16-yes">higher than usual</b>':'<b>not higher than usual</b>')+' (cutoff '+pc(thr[90])+').</p>'+
 '<div class="v16-two"><div><div class="i14-hz">'+bars+'</div><p class="note i14-leg"><span class="i14-lg f"></span>this case <span class="i14-lg t"></span>training average. Bars use a 0 to '+pc(mx)+' scale.</p></div>'+
 '<div>'+curve(p,avg)+'<p class="note i14-leg"><span class="i14-lg f"></span>this case (between horizons the line is straight, not measured) <span class="i14-lg t"></span>average of all contacts, observed</p></div></div>'+
 '<table class="v16-tab"><thead><tr><th>Horizon</th><th>Chance</th><th>Cutoff</th><th>Result</th></tr></thead><tbody>'+rows+'</tbody></table>'+
 '<p class="note"><b>When:</b> among contacts that were flagged again within 365 days, the middle (median) wait was about '+HL.med['All contacts']+' days. On average '+pc1(cum90)+' of all contacts were flagged again within 90 days.</p>'+
 '<p class="note"><b>Model:</b> '+(full?'Full-history':'Intake-only')+' XGBoost, same inputs as the prediction above. A baseline, not the HSAN score. In the 2025 to 2026 test at 90 days: AUC '+(r90.auc!=null?r90.auc.toFixed(3):'n/a')+', and "higher than usual" caught about '+(r90.recall!=null?Math.round(r90.recall*100):'n/a')+'% of flagged contacts, but only about '+(r90.precision!=null?Math.round(r90.precision*100):'n/a')+'% of those marked were flagged.</p>'+
 '<p class="note"><b>Caution:</b> the label is a later Housing Agency contact with a homeless-services referral flag. It is not confirmed homelessness, and people who never return are not seen. "Higher than usual" is a ranking cutoff, not a yes or no on becoming homeless. Scores ran above the observed rate in the test, and the flag rate differs a lot between regions (recording practice), so use this for planning only, with human review.</p>';
}
function upd(){try{ctyCard()}catch(e){console.error(e)}try{hlBlock()}catch(e){console.error(e)}}
host.addEventListener('input',upd);host.addEventListener('change',upd);
upd();setTimeout(upd,0);
/* ---------- Developer tab section 13 ---------- */
if(DV){
 var nm={persistence:'Persistence (ever flagged)',LR:'Logistic regression',XGB_intake:'Intake-only XGBoost',XGB_full:'Full-history XGBoost'};
 var t1='<table class="v16-tab"><thead><tr><th>Model</th>'+HZ.map(function(h){return '<th>'+h+' d</th>'}).join('')+'</tr></thead><tbody>';
 ['persistence','LR','XGB_intake','XGB_full'].forEach(function(m){t1+='<tr><td>'+nm[m]+'</td>'+HZ.map(function(h){var r=HL.res.filter(function(q){return q.h===h&&q.model===m})[0];return '<td>'+(r?r.auc.toFixed(3)+' <span class="note">('+r.lo.toFixed(3)+' to '+r.hi.toFixed(3)+')</span>':'')+'</td>'}).join('')+'</tr>'});
 t1+='</tbody></table>';
 var t2='<table class="v16-tab"><thead><tr><th>Horizon</th><th>Observed rate</th><th>Mean predicted (full)</th><th>Cutoff (test)</th><th>Share marked</th><th>Precision</th><th>Recall</th><th>Lift</th></tr></thead><tbody>';
 HZ.forEach(function(h){var r=HL.res.filter(function(q){return q.h===h&&q.model==='XGB_full'})[0];if(r)t2+='<tr><td>'+h+' d</td><td>'+pc1(r.base)+'</td><td>'+pc1(r.mean_p)+'</td><td>'+pc1(r.thr)+'</td><td>'+pc1(r.flag_share)+'</td><td>'+pc1(r.precision)+'</td><td>'+pc1(r.recall)+'</td><td>'+r.lift.toFixed(1)+'x</td></tr>'});
 t2+='</tbody></table>';
 var gs=Object.keys(HL.cif),t3='<table class="v16-tab"><thead><tr><th>Group</th><th>Contacts</th><th>30 d</th><th>90 d</th><th>180 d</th><th>365 d</th><th>Median wait (d)</th></tr></thead><tbody>';
 gs.forEach(function(g){var c=HL.cif[g],ix=function(d){return d/5};t3+='<tr><td>'+esc(g)+'</td><td>'+c.n.toLocaleString('en-US')+'</td><td>'+c.v[ix(30)].toFixed(1)+'%</td><td>'+c.v[ix(90)].toFixed(1)+'%</td><td>'+c.v[ix(180)].toFixed(1)+'%</td><td>'+c.v[ix(365)].toFixed(1)+'%</td><td>'+(HL.med[g]!=null?HL.med[g]:'')+'</td></tr>'});
 t3+='</tbody></table>';
 var t4='<table class="v16-tab"><thead><tr><th>Audit group</th><th>Level</th><th>n</th><th>Base rate</th><th>AUC</th><th>Share marked</th><th>Recall</th><th>Precision</th></tr></thead><tbody>';
 HL.fair.forEach(function(f){t4+='<tr><td>'+esc(f.attr)+'</td><td>'+esc(f.level)+'</td><td>'+f.n.toLocaleString('en-US')+'</td><td>'+pc1(f.base)+'</td><td>'+(f.auc!=null?f.auc.toFixed(3):'')+'</td><td>'+pc1(f.flag_share)+'</td><td>'+(f.recall!=null?pc1(f.recall):'')+'</td><td>'+(f.precision!=null?pc1(f.precision):'')+'</td></tr>'});
 t4+='</tbody></table>';
 var dv='<hr style="margin:28px 0"><h3 id="sec-hl-dev">13. Homelessness-flag baseline and time curve (v16, PA Housing Agency data)</h3>'+
 '<p class="note"><b>Label:</b> a later Housing Agency contact (within 30, 60, 90, 180 or 365 days) that carries a homeless-services referral flag. This is a referral flag in the agency file, not confirmed homelessness. It is a baseline, not the HSAN score, and it is not combined with the county HSAN score. Split as in section 12: train to 2023, validate 2024, test 2025 to 2026.</p>'+
 '<h4>Test AUC (95% interval from a client-level bootstrap, 100 draws)</h4>'+t1+
 '<h4>Calibration and "higher than usual" cutoff, full-history XGBoost, test period</h4>'+t2+
 '<h4>Observed time to a later flagged contact (365-day follow-up complete, cumulative share)</h4>'+t3+
 '<h4>Audit only (age, gender, veteran status, region are not model inputs), 90 days, full-history XGBoost</h4>'+t4+
 '<ul><li>About 90 percent of contacts with the any-crisis flag also carry the homeless flag, and every homeless-flag contact has the any-crisis flag, so these results largely mirror the any-crisis model. They are not independent evidence.</li>'+
 '<li>The flag rate differs strongly by region (for example about 16 percent in Central against about 0.2 percent in the Southeast), so the model partly learns local referral-recording practice. Region-level AUC and share marked differ widely.</li>'+
 '<li>The time curve counts a contact as flagged again only if the person comes back. People who never return are counted as not flagged, so the curve understates true homelessness.</li>'+
 '<li>Precision is about 25 percent at 90 days: most contacts marked "higher than usual" are not flagged later. A true homelessness prediction needs outcome linkage (shelter entry, agency follow-up). See the outcome-linkage plan.</li>'+
 '<li>Final models are trained on all contacts with complete follow-up; the tables above come from the train-to-2023 models scored on the 2025 to 2026 test. Human review is always required.</li></ul>';
 DV.insertAdjacentHTML('beforeend',dv);
}
})();
