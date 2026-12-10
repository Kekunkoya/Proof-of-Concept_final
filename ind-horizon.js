/* HSAN PoC v15: individual 30, 60, 90, 180 and 365-day prediction from Housing Agency interaction data.
   Best model overall: full-history XGBoost (used when the contact-history fields are filled and the county is listed); intake-only XGBoost is the fallback. Neither is the HSAN score. Runs in the browser; nothing is stored or sent. */
(function(){
'use strict';
var D=window.HSAN_IND,IP=document.getElementById('p-ind'),DV=document.getElementById('p-dev');
if(!D||!IP||!DV)return;
var H=[30,60,90,180,365];
var REG=['Southwest','Southeast','East','South Central','Northeast','Chester','Northwest','Lehigh-Schuylkill','Central','Out of State/Other'];
var esc=function(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
var f3=function(x){return x==null||isNaN(x)?'n/a':Number(x).toFixed(3)};
var pc=function(x){return (100*x).toFixed(x<0.1?1:0)+'%'};
var sg=function(x){return (x>=0?'+':'-')+Math.abs(x).toFixed(3)};
function R(h,m){return D.res.filter(function(r){return r.h===h&&r.model===m})[0]}
function regOpts(){return REG.map(function(r,i){return '<option value="'+esc(r)+'"'+(i===0?' selected':'')+'>'+esc(r)+'</option>'}).join('')}
var XF=D.xgbf,MONTHS=["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function ctyName(n){return n==='Mckean'?'McKean':n}
function ctyOpts(){var o='<option value="">Not listed / out of state (intake-only model)</option>';Object.keys(XF.counties).sort().forEach(function(c){o+='<option value="'+esc(c)+'"'+(c==='Allegheny'?' selected':'')+'>'+esc(ctyName(c))+'</option>'});return o}
function moOpts(){var m=new Date().getMonth();return MONTHS.map(function(n,i){return '<option value="'+(i+1)+'"'+(i===m?' selected':'')+'>'+n+'</option>'}).join('')}
function chk(id,l,on){return '<label style="display:inline-block;margin:2px 14px 2px 0"><input type="checkbox" id="'+id+'"'+(on?' checked':'')+'> '+l+'</label>'}
var ih='<hr style="margin:28px 0"><h2 id="sec-ih">Individual housing-crisis prediction: 30, 60, 90, 180 and 365 days</h2>'+
'<div class="warn"><b>Proof of concept, not a validated screening tool. This is a baseline model, not the HSAN score.</b> Five models were compared on Pennsylvania Housing Agency interaction records (1.36 million referral rows, 165,925 clients, September 2023 to June 2026): logistic regression, gradient boosting, random forest, XGBoost and an STGNN with county-graph context. The tool below uses <b>full-history XGBoost</b>, the best model overall, when the contact-history fields are filled and the county is listed; otherwise it falls back to <b>intake-only XGBoost</b> (selection rule and all results are in Developer tab section 12). The target is a recorded service signal: the person calls the Housing Agency again and a later contact carries a homeless, eviction-risk, unstable-housing or utility-crisis referral flag within the horizon. It is not measured homelessness or eviction, and a person who never calls again counts as no event. Regional recording practices differ widely, so part of the signal reflects the region and the type of call. Human review is always required.</div>'+
'<p class="note">Enter what a Housing Agency specialist knows at intake, plus the contact-history fields (referrals at this contact, days since the last and first earlier contact, month and county). Age, gender, veteran status, race and ethnicity are not inputs (they are used only for the audit in the Developer tab, section 12). In the 2025 test the full-history scores ran about 9 to 27 percent above the observed rate and the intake-only scores 23 to 32 percent above, so read them as a ranking against the base rate, not as a calibrated risk.</p>'+
'<div class="card green" id="ih-form" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px 18px">'+
'<div><label for="ih-hh">Household size</label><select id="ih-hh">'+[1,2,3,4,5,6,7,8,9,10].map(function(n){return '<option value="'+n+'"'+(n===2?' selected':'')+'>'+n+(n===10?' or more':'')+'</option>'}).join('')+'</select></div>'+
'<div><label for="ih-inc">Monthly household income, upper bound (USD)</label><input id="ih-inc" type="number" min="0" max="20000" step="50" value="1250" style="width:100%"></div>'+
'<div><label for="ih-reg">Housing Agency region</label><select id="ih-reg">'+regOpts()+'</select></div>'+
'<div><label for="ih-k">Prior Housing Agency contacts (before this one)</label><input id="ih-k" type="number" min="0" max="50" step="1" value="0" style="width:100%"></div>'+
'<div style="grid-column:1/-1"><b>Needs on this contact</b><br>'+chk('ih-nh','Housing & shelter',true)+chk('ih-nu','Utilities',false)+chk('ih-nf','Food',false)+chk('ih-no','Other',false)+'</div>'+
'<div style="grid-column:1/-1"><b>Crisis referral types on this contact</b><br>'+chk('ih-hl','Homeless services',false)+chk('ih-ev','Eviction prevention',false)+chk('ih-us','Unstable housing',false)+chk('ih-uc','Utility crisis',false)+chk('ih-pr','Any crisis referral on an earlier contact',false)+'</div>'+
'<div style="grid-column:1/-1"><hr style="margin:4px 0 8px"><b>Contact history and place</b> (used by the full-history XGBoost, the best model overall)<br>'+chk('ih-use','Use contact-history fields',true)+'</div>'+
'<div><label for="ih-cty">County</label><select id="ih-cty">'+ctyOpts()+'</select></div>'+
'<div><label for="ih-mo">Month of this contact</label><select id="ih-mo">'+moOpts()+'</select></div>'+
'<div><label for="ih-nr">Referrals made at this contact (blank = number of needs ticked, at least 1)</label><input id="ih-nr" type="number" min="1" max="30" step="1" placeholder="auto" style="width:100%"></div>'+
'<div><label for="ih-dsl">Days since the last earlier contact</label><input id="ih-dsl" type="number" min="0" max="1000" step="1" value="30" style="width:100%"></div>'+
'<div><label for="ih-dsf">Days since the first contact</label><input id="ih-dsf" type="number" min="0" max="1000" step="1" value="90" style="width:100%"></div>'+
'<div style="grid-column:1/-1" class="note" id="ih-hnote"></div>'+
'</div><div id="ih-out" aria-live="polite" style="margin-top:14px"></div>';
/* Place the section directly after the first Individual section ("Individual view"), before the pilot cards.
   The pilot cards (resilience profile, social influence what-if) get their own heading so they stay collapsible and are not absorbed into this section. */
(function(){
 var anchor=document.getElementById('i-prof')||document.getElementById('od-card');
 if(anchor){anchor.insertAdjacentHTML('beforebegin',ih+'<hr style="margin:28px 0"><h2 id="sec-pilot">Individual pilot cards: resilience profile and social influence what-if</h2>')}
 else IP.insertAdjacentHTML('beforeend',ih);
})();
function val(id){return document.getElementById(id)}
function feats(){
 var hh=Math.max(1,Math.min(10,parseInt(val('ih-hh').value,10)||2));
 var inc=Math.max(0,Math.min(20000,parseFloat(val('ih-inc').value)||0));
 var reg=val('ih-reg').value;
 var k=Math.max(0,Math.min(50,parseInt(val('ih-k').value,10)||0));
 var pl=D.pov[hh-1],al=(D.alice[reg]||D.alice._all)[hh-1]||D.alice._all[hh-1];
 var x={hh_c:hh,log_inc:Math.log(1+inc),log_incpov:Math.log(1+Math.min(inc/pl,10)),log_incalice:Math.log(1+Math.min(inc/al,10)),pov:(inc/pl<=1)?1:0,
  n_housing:+val('ih-nh').checked,n_util:+val('ih-nu').checked,n_food:+val('ih-nf').checked,n_other:+val('ih-no').checked,
  homeless:+val('ih-hl').checked,evict:+val('ih-ev').checked,unstable:+val('ih-us').checked,utilc:+val('ih-uc').checked,log_k:Math.log(1+k),prior_any:+val('ih-pr').checked};
 x.lab=(x.homeless||x.evict||x.unstable||x.utilc)?1:0;
 REG.slice(0,9).forEach(function(r){x['r_'+r]=(r===reg)?1:0});
 /* contact-history fields (full-history model) */
 var cty=val('ih-cty').value,ci=cty?XF.counties[cty]:null,nneed=x.n_housing+x.n_util+x.n_food+x.n_other;
 var nrRaw=parseInt(val('ih-nr').value,10),nr=isNaN(nrRaw)?Math.max(1,nneed):nrRaw;nr=Math.max(1,Math.min(30,Math.max(nr,nneed)));
 var dsl=0,dsf=0,note='';
 if(k>0){dsl=Math.max(0,Math.min(1000,parseFloat(val('ih-dsl').value)||0));dsf=Math.max(0,Math.min(1000,parseFloat(val('ih-dsf').value)||0));if(dsf<dsl){dsf=dsl;note='Days since the first contact was raised to match days since the last contact. '}}
 var mo=Math.max(1,Math.min(12,parseInt(val('ih-mo').value,10)||1));
 x.log_nref=Math.log(1+nr);x.log_dsl=Math.log(1+dsl);x.log_dsf=Math.log(1+dsf);x.sin_m=Math.sin(2*Math.PI*mo/12);x.cos_m=Math.cos(2*Math.PI*mo/12);
 x.county_c=ci?ci.code:0;
 x._full=!!(val('ih-use').checked&&ci);x._k=k;x._note=note;x._mo=mo;
 return x;
}
/* XGBoost scoring: float32 comparisons, go left if x < threshold, margin = logit(base score) + sum of leaf values */
function scoreWith(X,h,x){
 var M=X.models[h],F=X.features,v=F.map(function(f){return Math.fround(x[f]||0)}),z=Math.log(M.bs/(1-M.bs));
 for(var t=0;t<M.trees.length;t++){var T=M.trees[t],i=0;
  while(T[0][i]>=0){i=(v[T[0][i]]<Math.fround(T[1][i]))?T[2][i]:T[3][i]}
  z+=T[1][i]}
 return 1/(1+Math.exp(-z));
}
function xgbP(h,x){return scoreWith(D.xgb,h,x)}
function xgbF(h,x){return scoreWith(XF,h,x)}
function actP(h,x){return x._full?xgbF(h,x):xgbP(h,x)}
window.HSAN_IND_XGB=xgbP;window.HSAN_IND_XGBF=xgbF;window.HSAN_IND_FEATS=feats;
function withReg(x,r){var y=Object.assign({},x);REG.slice(0,9).forEach(function(q){y['r_'+q]=(q===r)?1:0});return y}
function whatIf(x,reg){
 var h=90,p0=actP(h,x),rows=[],AM=x._full?XF:D.xgb;
 /* region: versus the training-share-weighted average over regions (including out-of-state/other); county held fixed */
 var M=D.xgb.models[h],avg=0,tot=0;
 REG.slice(0,9).forEach(function(r){var s=M.regshare[r]||0;avg+=s*actP(h,withReg(x,r));tot+=s});
 avg+=(1-tot)*actP(h,withReg(x,'Out of State/Other'));
 rows.push(['Region ('+reg+') versus the share-weighted average region'+(x._full?' (county held fixed)':''),avg,p0-avg]);
 var y=Object.assign({},x);y.n_housing=0;y.n_util=0;y.n_food=0;y.n_other=0;rows.push(['Needs ticked on this contact (all removed)',actP(h,y),0]);
 y=Object.assign({},x);y.homeless=0;y.evict=0;y.unstable=0;y.utilc=0;y.lab=0;rows.push(['Crisis referral types on this contact (all removed)',actP(h,y),0]);
 y=Object.assign({},x);y.log_k=0;y.prior_any=0;if(x._full){y.log_dsl=0;y.log_dsf=0}rows.push(['Prior contacts and prior crisis referral (set to none)'+(x._full?', with the contact-history days':''),actP(h,y),0]);
 if(x._full){
  var a=0;for(var m=1;m<=12;m++){y=Object.assign({},x);y.sin_m=Math.sin(2*Math.PI*m/12);y.cos_m=Math.cos(2*Math.PI*m/12);a+=xgbF(h,y)/12}
  rows.push(['Month of contact ('+MONTHS[x._mo-1]+') versus the average over all 12 months',a,0]);
  if(x._k>0){y=Object.assign({},x);y.log_dsl=Math.log(8);y.log_dsf=Math.max(x.log_dsf,Math.log(8));rows.push(['Days since the last earlier contact set to 7',xgbF(h,y),0])}
 }
 for(var i=1;i<rows.length;i++)rows[i][2]=p0-rows[i][1];
 return {p0:p0,rows:rows};
}
function sync(){
 var use=val('ih-use').checked,k=Math.max(0,parseInt(val('ih-k').value,10)||0);
 ['ih-cty','ih-mo','ih-nr'].forEach(function(id){val(id).disabled=!use});
 ['ih-dsl','ih-dsf'].forEach(function(id){val(id).disabled=!use||k===0});
}
function render(){
 sync();
 var x=feats(),reg=val('ih-reg').value,rows='',full=x._full,last={model:full?'full':'intake',active:{},intake:{}};
 H.forEach(function(h){var p=actP(h,x),pi=xgbP(h,x),m=(full?XF:D.xgb).models[h],b=R(h,'LR').base_te;
  last.active[h]=p;last.intake[h]=pi;last.base=last.base||{};last.base[h]=m.base;last.obs=last.obs||{};last.obs[h]=b;
  rows+='<tr><td><b>'+h+' days</b></td><td><b>'+pc(p)+'</b></td><td>'+pc(m.base)+'</td><td>'+(p/m.base).toFixed(1)+'x</td><td>'+(full?pc(pi):'same')+'</td><td>'+pc(b)+'</td></tr>'});
 window.HSAN_IND_LAST=last;
 var wi=whatIf(x,reg),wr='',nm=full?'Full-history XGBoost':'Intake-only XGBoost';last.whatif=wi;last.name=nm;last.why=full?'full':(val('ih-use').checked?'county':'off');
 wi.rows.forEach(function(r){wr+='<tr><td>'+esc(r[0])+'</td><td>'+pc(r[1])+'</td><td>'+(r[2]>=0?'+':'-')+(Math.abs(r[2])*100).toFixed(1)+' pts</td></tr>'});
 var why=full?'Model in use: full-history XGBoost (best overall by validation AUC), because the contact-history fields are on and a county is chosen.':(val('ih-use').checked?'Model in use: intake-only XGBoost, because the county is not listed (for example, out of state), so the history model cannot be used.':'Model in use: intake-only XGBoost, because the contact-history fields are switched off.');
 val('ih-hnote').textContent=why+' '+x._note+(x._k===0?'No earlier contact: days since the last and first contact are treated as 0, as in the training data.':'')+' Small counties (Cameron, Sullivan, Forest, Potter and similar) had few training records, so their county effect is unreliable.';
 val('ih-out').innerHTML='<table><caption style="text-align:left;font-weight:bold;padding:4px 0">'+nm+' probability of a later housing-crisis referral flag, by horizon</caption><thead><tr><th>Horizon</th><th>Score</th><th>Training base rate</th><th>Score vs. base rate</th><th>Intake-only XGBoost score</th><th>2025+ observed rate</th></tr></thead><tbody>'+rows+'</tbody></table>'+
 '<table style="margin-top:10px"><caption style="text-align:left;font-weight:bold;padding:4px 0">What-if sensitivity at 90 days ('+nm+', current score '+pc(wi.p0)+')</caption><thead><tr><th>Change</th><th>Score after the change</th><th>Current score minus changed score</th></tr></thead><tbody>'+wr+'</tbody></table>'+
 '<p class="note">The what-if table recomputes the 90-day score with one group of inputs changed. It shows how sensitive the model is to that group; it is not a causal effect and not a recommendation. A person with no later Housing Agency contact is counted as no event, so the score is also about who returns to the Housing Agency. Month and county pick up local recording practices, not a cause of housing crisis. Do not use it to deny or prioritize services without human review.</p>';
}
val('ih-cty').addEventListener('change',function(){var c=XF.counties[val('ih-cty').value];if(c&&REG.indexOf(c.region)>=0)val('ih-reg').value=c.region});
function onAny(e){var id=(e.target&&e.target.id)||'';if(/^(p-|od-)/.test(id))return;render()}
IP.addEventListener('input',onAny);IP.addEventListener('change',onAny);render();

/* Developer tab section 12 */
var FORM=[['persistence','Persistence (any crisis flag so far)'],['LR','Logistic regression (v10 and v11 tool)'],['GB','Gradient boosting'],['RF','Random forest'],['XGB','XGBoost (used in this tab)'],['STGNN','STGNN with county-graph context']];
var FULL=[['XGB_full','XGBoost, full history'],['RF_full','Random forest, full history'],['GB_full','Gradient boosting, full history']];
function aucRow(m,lab,ci){return '<tr><td>'+lab+'</td>'+H.map(function(h){var r=R(h,m);return '<td>'+f3(r.auc)+(ci&&r.lo!=null?' ('+f3(r.lo)+' to '+f3(r.hi)+')':'')+'</td>'}).join('')+'</tr>'}
function valRow(m,lab){var s=0;H.forEach(function(h){s+=R(h,m).val});return '<tr><td>'+lab+'</td>'+H.map(function(h){return '<td>'+f3(R(h,m).val)+'</td>'}).join('')+'<td><b>'+f3(s/H.length)+'</b></td></tr>'}
var tt='',vt='',ft2='';
FORM.forEach(function(a){tt+=aucRow(a[0],a[1],true);if(a[0]!=='persistence')vt+=valRow(a[0],a[1])});
FULL.forEach(function(a){ft2+=aucRow(a[0],a[1],true);vt+=valRow(a[0],a[1])});
var dr='<tr><td>XGBoost minus logistic regression</td>'+H.map(function(h){var r=R(h,'XGB');return '<td>'+sg(r.dLR)+' ('+sg(r.dLRlo)+' to '+sg(r.dLRhi)+')</td>'}).join('')+'</tr>'+
 '<tr><td>XGBoost minus persistence</td>'+H.map(function(h){var r=R(h,'XGB');return '<td>'+sg(r.d)+' ('+sg(r.dlo)+' to '+sg(r.dhi)+')</td>'}).join('')+'</tr>';
var cal='';H.forEach(function(h){cal+='<tr><td>'+h+' days</td><td>'+R(h,'XGB').n_te.toLocaleString('en-US')+'</td><td>'+pc(R(h,'XGB').base_te)+'</td><td>'+pc(R(h,'LR').meanp)+'</td><td>'+pc(R(h,'XGB').meanp)+'</td><td>'+pc(R(h,'STGNN').meanp)+'</td><td>'+f3(R(h,'persistence').ap)+'</td><td>'+f3(R(h,'LR').ap)+'</td><td>'+f3(R(h,'XGB').ap)+'</td><td>'+f3(R(h,'STGNN').ap)+'</td><td>'+f3(R(h,'XGB').brier)+'</td></tr>'});
function sb(h,kind,m){var r=D.sub.concat(D.subf).filter(function(s){return s.h===h&&s.kind===kind&&s.model===m})[0];return r?f3(r.auc):'n/a'}
var sbt='';
[['LR','Logistic regression'],['GB','Gradient boosting'],['XGB','XGBoost, intake only'],['STGNN','STGNN'],['XGB_full','XGBoost, full history']].forEach(function(a){sbt+='<tr><td>'+a[1]+'</td>'+[30,90,365].map(function(h){return '<td>'+sb(h,'new_clients',a[0])+'</td>'}).join('')+[30,90,365].map(function(h){return '<td>'+sb(h,'within_region_weighted',a[0])+'</td>'}).join('')+'</tr>'});
var dcf='';for(var d=1;d<=10;d++){dcf+='<tr><td>'+d+'</td>'+[90,365].map(function(h){var r=D.calf.filter(function(c){return c.h===h&&c.decile===d})[0];return '<td>'+pc(r.pred)+'</td><td>'+pc(r.obs)+'</td>'}).join('')+'</tr>'}
var dc='';for(var d=1;d<=10;d++){dc+='<tr><td>'+d+'</td>'+[90,365].map(function(h){var r=D.cal.filter(function(c){return c.h===h&&c.decile===d})[0];return '<td>'+pc(r.pred)+'</td><td>'+pc(r.obs)+'</td>'}).join('')+'</tr>'}
function ft(h,attr,names,src){var out='';src.filter(function(r){return r.h===h&&r.attr===attr}).forEach(function(r){out+='<tr><td>'+esc(names[r.group]||r.group)+'</td><td>'+r.n.toLocaleString('en-US')+'</td><td>'+pc(r.obs)+'</td><td>'+pc(r.pred)+'</td><td>'+f3(r.auc)+'</td><td>'+pc(r.flag_top10)+'</td></tr>'});return out}
function fairTab(h,src,nm){return '<h4 style="margin:12px 0 4px">'+nm+' audit at '+h+' days (test origins from January 2025)</h4><table><thead><tr><th>Group</th><th>n</th><th>Observed rate</th><th>Mean score</th><th>AUC</th><th>Share in top-10% flagged</th></tr></thead><tbody>'+ft(h,'gen',{},src)+ft(h,'vet',{'Not veteran/unknown':'Not veteran or unknown','Veteran':'Veteran'},src)+ft(h,'ageg',{},src)+'</tbody></table>'}
var dfr='<tr><td>Full-history XGBoost minus intake-only XGBoost</td>'+H.map(function(h){var r=D.diff.filter(function(z){return z.h===h})[0];return '<td>'+sg(r.dX)+' ('+sg(r.dXlo)+' to '+sg(r.dXhi)+')</td>'}).join('')+'</tr>'+
 '<tr><td>Full-history XGBoost minus logistic regression</td>'+H.map(function(h){var r=D.diff.filter(function(z){return z.h===h})[0];return '<td>'+sg(r.dL)+' ('+sg(r.dLlo)+' to '+sg(r.dLhi)+')</td>'}).join('')+'</tr>';
var hd='<tr><th>Model</th>'+H.map(function(h){return '<th>'+h+' d</th>'}).join('')+'</tr>';
var dv='<hr style="margin:28px 0"><h3 id="sec-ih-dev">12. Individual 30, 60, 90, 180 and 365-day prediction: five models compared, with and without contact history (v13, PA Housing Agency interaction data)</h3>'+
'<div class="warn"><b>Data-use flag.</b> This analysis uses Pennsylvania Housing Agency interaction records supplied by the researcher. The proposal had treated PA Housing Agency data as not used, so the supervisor should confirm data-use approval and de-identification before any wider sharing. No rows from the dataset are in this tool; only fitted tree thresholds and aggregate results are shipped.</div>'+
'<ul><li><b>Design.</b> Each Housing Agency interaction is a prediction origin. Label: the client has a later interaction, strictly after the origin, with a housing-crisis flag within h days. Origins are kept only if origin + h is on or before 2026-06-06 (right-censoring). Train on origins with origin + h before 2025-01-01; test on origins from 2025-01-01. The last 20 percent of training origins by time are held out as a validation set. The same client can appear in both periods (new-client results are below). The 365-day test covers only January to June 2025 origins.</li>'+
'<li><b>Models.</b> The five models in the first table use the same 25 intake features that the form collects: household size, income, income relative to poverty and ALICE levels, poverty flag, region, needs and crisis referral types on the contact, prior contact count and prior crisis referral. Logistic regression, gradient boosting (depth 4), random forest (300 trees, depth 12) and XGBoost (200 trees, depth 4, learning rate 0.05) are tabular models. The STGNN has two graph-convolution layers over the 65 Pennsylvania county graph (county-month features from the Housing Agency file: contact volume, crisis share, housing-need share, income-to-poverty, poverty share, observed flag; six lagged months before the origin month), a GRU over those months, and a 16-dimensional county context that is joined to the intake features in a small neural network. It is a spatio-temporal graph model for individuals; it has no opinion-dynamics layer, so it is not the HSAN score. Three full-history models (XGBoost, random forest, gradient boosting) add six history and place features, which the v13 form now collects: referrals made at this contact (log), days since the last earlier contact (log), days since the first contact (log), calendar month (sine and cosine) and county (an integer code of the alphabetical county list, so the trees split it arbitrarily). All history features come from the current contact and earlier contacts only, never from later contacts.</li>'+
'<li><b>Label is rule-derived.</b> The crisis label is 1 when any of four flags is present (homeless, eviction risk, unstable housing, utility crisis), and the flags come from the type of service referred. It is a recorded referral signal, not an observed outcome.</li></ul>'+
'<table><caption style="text-align:left;font-weight:bold">Test AUC, models that run on the intake form (95% client-cluster bootstrap interval, 100 draws)</caption><thead>'+hd+'</thead><tbody>'+tt+dr+'</tbody></table>'+
'<table><caption style="text-align:left;font-weight:bold;margin-top:12px">Full-history models (use the contact-history fields added to the form in v13)</caption><thead>'+hd+'</thead><tbody>'+ft2+'</tbody></table>'+
'<table><caption style="text-align:left;font-weight:bold;margin-top:12px">Validation AUC (last 20% of training origins) used to choose the tool model; the last three rows are the full-history models</caption><thead><tr><th>Model</th>'+H.map(function(h){return '<th>'+h+' d</th>'}).join('')+'<th>Mean over horizons</th></tr></thead><tbody>'+vt+'</tbody></table>'+
'<ul><li><b>Best model used in the Agency case view (v13): full-history XGBoost, with intake-only XGBoost as the fallback.</b> Selection rule: highest mean validation AUC across the five horizons among all models. Full-history XGBoost scores '+f3((function(){var s=0;H.forEach(function(h){s+=R(h,'XGB_full').val});return s/5})())+', against '+f3((function(){var s=0;H.forEach(function(h){s+=R(h,'XGB').val});return s/5})())+' for intake-only XGBoost, which was the tool model in v12. The tool uses the history model when the contact-history fields are on and the county is on the list of '+Object.keys(XF.counties).length+' Pennsylvania counties with enough records; for an unlisted or out-of-state county, or when the user switches the history fields off, it falls back to intake-only XGBoost. The tool models are refit on all resolved origins (train plus test) with the same settings, so their calibration was not tested separately. At 365 days the validation windows overlap the label window, so validation is optimistic there.</li>'+
'<li><b>Gain from contact history.</b> Full-history XGBoost has the highest test AUC at every horizon (0.916 at 30 days to 0.873 at 365 days), above intake-only XGBoost (0.895 to 0.861) and the STGNN (0.886 to 0.863). The paired difference table below gives the intervals. Full-history random forest (0.911 to 0.872) and gradient boosting (0.900 to 0.855) are below full-history XGBoost.</li>'+
'<li><b>Intake-only result (unchanged from v12).</b> XGBoost beats persistence by 0.22 to 0.24 AUC at every horizon and beats logistic regression by 0.019 at 30 days, 0.017 at 60, 0.015 at 90 and 0.011 at 180 days (intervals above zero). At 365 days the gain over logistic regression is 0.005 and its interval includes zero. Random forest (0.888 to 0.853) sits between logistic regression and XGBoost. The STGNN (0.886 to 0.863) is 0.008 to 0.011 below intake-only XGBoost at 30 to 180 days and nominally above it at 365 days (0.863 vs. 0.861), a difference well inside the intervals.</li></ul>'+
'<table><caption style="text-align:left;font-weight:bold;margin-top:12px">Paired AUC differences on the test set (95% client-cluster bootstrap interval, 100 draws)</caption><thead>'+hd+'</thead><tbody>'+dfr+'</tbody></table>'+
'<table><caption style="text-align:left;font-weight:bold;margin-top:12px">Calibration and precision (test origins from 2025-01; mean score = average predicted probability)</caption><thead><tr><th>Horizon</th><th>n origins</th><th>Observed rate</th><th>Mean score, LR</th><th>Mean score, XGBoost</th><th>Mean score, STGNN</th><th>AP, persistence</th><th>AP, LR</th><th>AP, XGBoost</th><th>AP, STGNN</th><th>Brier, XGBoost</th></tr></thead><tbody>'+cal+'</tbody></table>'+
'<table><caption style="text-align:left;font-weight:bold;margin-top:12px">Intake-only XGBoost mean score vs. observed rate by score decile (test origins from 2025-01)</caption><thead><tr><th>Decile (1 = lowest)</th><th>90 d score</th><th>90 d observed</th><th>365 d score</th><th>365 d observed</th></tr></thead><tbody>'+dc+'</tbody></table>'+
'<table><caption style="text-align:left;font-weight:bold;margin-top:12px">Full-history XGBoost mean score vs. observed rate by score decile (test origins from 2025-01)</caption><thead><tr><th>Decile (1 = lowest)</th><th>90 d score</th><th>90 d observed</th><th>365 d score</th><th>365 d observed</th></tr></thead><tbody>'+dcf+'</tbody></table>'+
'<table><caption style="text-align:left;font-weight:bold;margin-top:12px">Subgroup AUC: first-time callers, and within region (weighted by origins)</caption><thead><tr><th>Model</th><th>New clients 30 d</th><th>New clients 90 d</th><th>New clients 365 d</th><th>Within region 30 d</th><th>Within region 90 d</th><th>Within region 365 d</th></tr></thead><tbody>'+sbt+'</tbody></table>'+
'<ul><li><b>History model on subgroups.</b> Full-history XGBoost lifts AUC for first-time callers (0.923 vs. 0.896 at 30 days; 0.879 vs. 0.851 at 365 days) and within region (0.880 vs. 0.836 at 30 days; 0.810 vs. 0.801 at 365 days). First-time callers have no earlier contact, so their gain comes from referrals at this contact, month and county. County is nested in region, so part of the within-region gain is local recording practice rather than client risk.</li><li><b>New clients (intake-only models).</b> For first-time callers (no prior contact) the observed rates are 1.6%, 1.95% and 2.9% at 30, 90 and 365 days. Gradient boosting and XGBoost are within 0.003 of each other (0.897 and 0.896 at 30 days); logistic regression is about 0.02 lower. Prior-contact count alone gives about 0.66.</li>'+
'<li><b>Regional heterogeneity limits the claim.</b> Among new clients at 90 days the observed rate ranges from 0.1% (Southeast, Chester) and 0.4 to 0.6% (Northwest, Southwest) to 9.2% (Central), and much of the AUC comes from region and from whether the call carried a housing and shelter need. Within region the AUCs are lower (0.80 to 0.85). The STGNN is nominally highest within region (0.846 at 30 days vs. 0.836 for XGBoost), which suggests that the county context adds a little when region is held fixed; this was not tested for significance and the STGNN was not chosen because it needs the county graph and under-predicts.</li>'+
'<li><b>Calibration.</b> Intake-only XGBoost mean scores run 23 to 32 percent above the observed rate (for example 7.3% vs. 5.5% at 365 days) because crisis-flag rates fell over time. Full-history XGBoost runs closer: mean scores of 3.2%, 3.8%, 4.3%, 5.8% and 6.3% against observed 3.0%, 3.4%, 3.8%, 4.6% and 5.5% (9 to 27 percent above). In the decile table the top decile is close to the observed rate (23.4% vs. 23.3% at 90 days) and the lower deciles are over-predicted in relative terms. The STGNN under-predicts (for example 2.5% vs. 3.0% at 30 days). Treat scores as rankings.</li>'+
'<li><b>Fairness audit (audit only; these attributes are not inputs).</b> For full-history XGBoost at 90 days AUC is lowest for ages under 25 (0.856) and highest for 65 and over (0.932); at 365 days the lowest are 0.812 (under 25) and 0.828 (65 and over). It over-predicts in every group (for example, veterans: 4.9% mean score vs. 2.6% observed at 365 days), and the top-10% flag share is 13.8% for under 25 and 4.1% for 65 and over at 90 days. For intake-only XGBoost, AUC is lowest for ages under 25 (about 0.82 at 90 days) and highest for ages 65 and over (0.92 at 90 days). The model over-predicts in every group, and top-10% flag shares differ by group. This is a descriptive audit, not a counterfactual fairness test.</li>'+
'<li><b>Not combined with the county HSAN score.</b> The HSAN score remains the STGNN + opinion-dynamics model at county level. The individual models here are separate baselines; AUCs at the individual level are not comparable with county-level AUCs. Linking the two would need a county-level feature merge and a new test, which has not been done.</li>'+
'<li><b>Caveats specific to the history fields.</b> The label is rule-derived, so a history model partly learns how referrals are recorded. Month and county pick up recording practices and seasonal call mix, not causes of housing crisis. The smallest counties (Cameron, Sullivan, Forest, Potter and similar) had 34 to 400 training origins, so their county effect is unreliable. Some counties span more than one Housing Agency region in the file, so choosing a county sets the most common region for it and the user can change it. No earlier contact means days since the last and first contact are 0, as in training. Not the HSAN score.</li>'+
'<li>Reproduce: analysis/v13_individual/ (scripts and result tables; the raw Housing Agency file is not included).</li></ul>'+fairTab(90,D.fair,'Intake-only XGBoost')+fairTab(365,D.fair,'Intake-only XGBoost')+fairTab(90,D.fairf,'Full-history XGBoost')+fairTab(365,D.fairf,'Full-history XGBoost');
DV.insertAdjacentHTML('beforeend',dv);
})();
