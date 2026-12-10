/* HSAN PoC v18: (1) Yes/No answer for later housing-crisis flag at 30, 60, 90, 180, 365 days (best model: XGBoost baseline); (2) county HSAN card moved below the person-level results. */
(function(){
var YN=window.HSAN_YN,RES=document.getElementById('i14-result'),BLK=document.getElementById('i14-b');
if(!YN||!RES||!BLK){return}
var HZ=[30,60,90,180,365];
function $(id){return document.getElementById(id)}
function pc(x){return (100*x).toFixed(x<0.1?1:0)+'%'}
function pw(x){return Math.round(100*x)+'%'}
/* container for the Yes/No block: right after the two top blocks */
var blocks=BLK.parentNode,yn=document.createElement('div');yn.id='v18-yn';yn.className='v18-yn';
blocks.parentNode.insertBefore(yn,blocks.nextSibling);
/* move the county card to the very end of the Agency case view page (request 184) */
function placeCounty(){
 var c=$('v16-cty'),w=$('v16-wrap'),host=$('p-ind');if(!c||!host)return;
 if(c.parentNode!==host||c.nextElementSibling){host.appendChild(c);c.classList.add('v18-cty');c.style.marginTop='16px'}
 if(w&&!w.children.length&&w.parentNode)w.parentNode.removeChild(w);
}
function answers(L){
 var key=L.model==='full'?'full':'intake',M=YN.models[key],p={},ans={},any=false,first=null;
 HZ.forEach(function(h){p[h]=L.active[h];var hit=p[h]>=M[h].thr;if(hit&&!any){first=h}any=any||hit;ans[h]=any});
 return {key:key,M:M,p:p,ans:ans,first:first};
}
function render(){
 var L=window.HSAN_IND_LAST;if(!L||!L.active)return;
 var A=answers(L),full=A.key==='full',M=A.M,rows='',chips='';
 HZ.forEach(function(h){var y=A.ans[h],m=M[h];
  rows+='<tr><td>'+h+' days</td><td>'+pc(A.p[h])+'</td><td>'+pc(m.thr)+'</td><td><b class="'+(y?'v18-y':'v18-n')+'">'+(y?'Yes':'No')+'</b></td><td>'+pw(m.te_recall)+'</td><td>'+pw(m.te_precision)+'</td><td>'+(100*m.te_npv).toFixed(1)+'%</td></tr>';
  chips+='<div class="v18-chip '+(y?'y':'n')+'" role="img" aria-label="'+h+' days: '+(y?'Yes':'No')+'"><span>'+h+' days</span><b>'+(y?'Yes':'No')+'</b></div>'});
 var head=A.first==null?'<b class="v18-n">No</b> at every horizon (30 to 365 days). The chance stays under the cutoff each time.':'<b class="v18-y">Yes</b> from <b>'+A.first+' days</b> onward. The chance reaches the cutoff at '+A.first+' days, so the answer is Yes at '+A.first+' days and every longer horizon.';
 yn.innerHTML='<h4>Could this person face housing insecurity? Yes or No <span class="i14-tag">baseline model, not the HSAN score</span></h4>'+
 '<p class="i14-pred">'+head+'</p><div class="v18-chips">'+chips+'</div>'+
 '<table class="v16-tab"><thead><tr><th>Horizon</th><th>Chance</th><th>Cutoff</th><th>Answer</th><th>Caught</th><th>Yes right</th><th>No right</th></tr></thead><tbody>'+rows+'</tbody></table>'+
 '<p class="note"><b>Test columns (2025 to 2026):</b> Caught = share of later flagged contacts that got Yes. Yes right = share of Yes answers followed by a flag. No right = share of No answers not followed by a flag.</p>'+
 '<p class="note"><b>What Yes means:</b> the best model (XGBoost; '+(full?'full-history, because the contact-history fields are on and the county is in the Housing Agency data':'intake-only, because the contact-history fields are off or the county is not in the Housing Agency data')+') puts the chance of a later Housing Agency contact with a housing-crisis referral flag (homeless services, eviction prevention, unstable housing or utility crisis) at or above a cutoff. Yes is a flag for staff follow-up, not a diagnosis.</p>'+
 '<p class="note"><b>How the cutoff was set:</b> on the 2024 validation period, the lowest chance that still catches at least 65 percent of later flagged contacts. The right-hand columns show how it performed on the 2025 to 2026 test. Once a horizon says Yes, longer horizons also say Yes.</p>'+
 '<p class="note"><b>Limits:</b> in the test, only about '+pw(M[90].te_precision)+' of Yes answers at 90 days were followed by a recorded flag (flag rate '+pc(M[90].base_te)+'), so most Yes answers are not followed by a flag. A No at 90 days was right '+(100*M[90].te_npv).toFixed(1)+'% of the time. The label is a recorded referral flag, not confirmed homelessness, and people who never return are not seen. Human review is always required.</p>';
 /* strip chip */
 var st=$('i14-strip');if(st&&!$('v18-s')){var d=document.createElement('div');d.id='v18-s';d.className='i14-s1';
  d.innerHTML='<span class="i14-sl">Housing insecurity flag, Yes or No</span>'+HZ.map(function(h){return '<span class="v18-mini '+(A.ans[h]?'y':'n')+'">'+h+'d '+(A.ans[h]?'Yes':'No')+'</span>'}).join(' ');st.appendChild(d)}
 else if(st&&$('v18-s')){$('v18-s').innerHTML='<span class="i14-sl">Housing insecurity flag, Yes or No</span>'+HZ.map(function(h){return '<span class="v18-mini '+(A.ans[h]?'y':'n')+'">'+h+'d '+(A.ans[h]?'Yes':'No')+'</span>'}).join(' ')}
 placeCounty();
}
var busy=false;
function run(){if(busy)return;busy=true;try{render()}catch(e){console.error(e)}busy=false}
new MutationObserver(run).observe(BLK,{childList:true,subtree:true,characterData:true});
var st0=$('i14-strip');if(st0)new MutationObserver(function(){if(!$('v18-s'))run()}).observe(st0,{childList:true});
run();setTimeout(run,0);setTimeout(run,300);
/* Developer tab section 14 */
var DV=$('p-dev');
if(DV){
 var t='<table class="v16-tab"><thead><tr><th>Model</th>'+HZ.map(function(h){return '<th>'+h+' d cutoff</th><th>'+h+' d share Yes</th><th>'+h+' d recall</th><th>'+h+' d precision</th>'}).join('')+'</tr></thead><tbody>';
 var nm={full:'Full-history XGBoost',intake:'Intake-only XGBoost'};
 ['full','intake'].forEach(function(k){t+='<tr><td>'+nm[k]+'</td>'+HZ.map(function(h){var m=YN.models[k][h];return '<td>'+pc(m.thr)+'</td><td>'+(100*m.te_share).toFixed(1)+'%</td><td>'+pw(m.te_recall)+'</td><td>'+pw(m.te_precision)+'</td>'}).join('')+'</tr>'});
 t+='</tbody></table>';
 var t2='<table class="v16-tab"><thead><tr><th>Horizon</th><th>Test flag rate</th><th>Test AUC full</th><th>Test AUC intake</th><th>Specificity full</th><th>NPV full</th></tr></thead><tbody>';
 HZ.forEach(function(h){var f=YN.models.full[h],i=YN.models.intake[h];t2+='<tr><td>'+h+' d</td><td>'+pc(f.base_te)+'</td><td>'+f.test_auc.toFixed(3)+'</td><td>'+i.test_auc.toFixed(3)+'</td><td>'+(100*f.te_specificity).toFixed(1)+'%</td><td>'+(100*f.te_npv).toFixed(1)+'%</td></tr>'});
 t2+='</tbody></table>';
 DV.insertAdjacentHTML('beforeend','<hr style="margin:28px 0"><h3 id="sec-yn-dev">14. Yes or No answer at 30, 60, 90, 180 and 365 days (v18)</h3>'+
 '<p class="note"><b>Outcome:</b> a later Housing Agency contact with any housing-crisis referral flag (homeless services, eviction prevention, unstable housing, utility crisis) within the horizon. This is the any-crisis label of section 12, a recorded flag and not confirmed housing insecurity.</p>'+
 '<p class="note"><b>Best model:</b> XGBoost was the best of the baselines tested in section 12 (full-history AUC 0.916, 0.913, 0.910, 0.900, 0.873 at 30, 60, 90, 180, 365 days). It is a baseline, not the HSAN score. The person-level STGNN + opinion-dynamics model is not built.</p>'+
 '<p class="note"><b>Cutoff rule:</b> '+YN.rule+' The same rule is used for both models and all horizons. Yes at a shorter horizon carries forward to longer horizons.</p>'+
 '<h4>Cutoff and test performance of the Yes rule (2025 to 2026 test)</h4>'+t+
 '<h4>Test flag rate and discrimination</h4>'+t2+
 '<ul><li>The Yes rule trades precision for recall: it catches about 64 to 81 percent of later flagged contacts (full-history) but only about 18 to 23 percent of Yes answers are followed by a flag. The proposal target of precision above 0.60 is not met by this rule.</li>'+
 '<li>The cutoff comes from the train-to-2023 model. The deployed trees were refit on all contacts with complete follow-up, so the share marked Yes can differ slightly from the test table.</li>'+
 '<li>Age, gender, race and ethnicity, veteran status and language are never model inputs. Region differences in recording practice carry into the answer (see section 13).</li>'+
 '<li>Human review is always required. The Yes or No is for planning follow-up, not for eligibility or case decisions.</li></ul>')}
})();

/* ---------- v18: Household app top card = household score + Yes/No answer (replaces the county card at the top) ---------- */
(function(){
var top=document.getElementById('v17-app-top');if(!top||!top.firstElementChild)return;
var box=document.createElement('div');box.id='v18-hh';box.className='v18-hh';box.setAttribute('aria-live','polite');top.firstElementChild.appendChild(box);
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
/* Cutoff: 70th percentile (set before testing; also used for the rental-help suggestion). Counts from the PA + NY renter bands in the app (n = 7,047; 771 behind): 70th and above holds 541 of 771 behind (recall 70%), 2,114 renters (precision 26%); below the 70th, 4,933 renters with 230 behind (95% not behind). */
var CUT=70,REC=70,PRE=26,NPV=95;
function lik(p){return p>=90?['High','#b91c1c']:p>=70?['Elevated','#b45309']:p>=50?['Moderate','#a16207']:['Lower','#166534']}
function draw(){
 var L=window.HH_LAST;if(!L){box.innerHTML='';return}
 var p=L.pct,yes=p>=CUT,lk=lik(p),few=L.answered<6;
 box.innerHTML='<div class="v18-hhcard"><h3 style="margin:0 0 6px">Your household result <span class="i14-tag">household level, public survey data</span></h3>'+
 '<div class="v18-hhgrid"><div><span class="v18-lab">Household HSAN score</span><div class="v18-bigs" style="color:'+lk[1]+'">'+p+' <span>/ 100</span></div><span class="note">Percentile among Pennsylvania and New York renters. 100 = most like renters who are behind on rent.</span></div>'+
 '<div><span class="v18-lab">Likelihood of facing housing insecurity</span><div class="v18-bigs" style="color:'+lk[1]+'">'+lk[0]+'</div><span class="note">'+Math.round(100*L.rate)+'% of PA and NY renters in the '+L.lo+'th to '+L.hi+'th band were behind on rent.</span></div>'+
 '<div><span class="v18-lab">Could your household face housing insecurity?</span><div class="v18-bigs '+(yes?'v18-y':'v18-n')+'">'+(yes?'Yes':'No')+'</div><span class="note">Yes = score at or above the '+CUT+'th percentile.</span></div></div>'+
 (few?'<p class="note"><b>Few answers:</b> only '+L.answered+' of '+L.total+' items are answered, so skipped items use the typical answer and this result is less reliable.</p>':'')+
 '<p class="note"><b>What this is:</b> a household-level lookalike score from public Census Household Pulse Survey answers. "Housing insecurity" here means being behind on rent, as reported in the survey. It is a snapshot, not a 30-day, 60-day or 90-day forecast: the survey has no follow-up, so a chance within a set number of days cannot be given. The percentage shown is the observed share in the score band, not a probability for this household.</p>'+
 '<p class="note"><b>Limits:</b> the '+CUT+'th-percentile cutoff caught about '+REC+'% of renters who were behind on rent, but only about '+PRE+'% of Yes answers were behind, and about '+NPV+'% of No answers were not. Error rates differ by group. Not a diagnosis or a decision. A trained person should review any result. Nothing you enter is stored or sent.</p></div>'}
document.addEventListener('hh-render',draw);draw();setTimeout(draw,0);
})();


/* ---- request 183: lookalike profile and limits moved to the end of the Household page ---- */
(function(){
 var bot=document.getElementById('v17-app-bottom');if(!bot||!window.HH_END)return;
 var box=document.getElementById('v18-hh-end');
 if(!box){box=document.createElement('div');box.id='v18-hh-end';box.className='card';box.style.marginTop='16px';bot.appendChild(box)}
 function fill(){box.innerHTML=window.HH_END()}
 document.addEventListener('hh-render',fill);fill();
})();

/* ---- request 186: household timing (2-month eviction expectation, renters already behind on rent) ---- */
(function(){
 var E=window.HH_EVICT,hh=document.getElementById('v18-hh');if(!E||!hh)return;
 var st='';/* '', 'yes', 'no' */
 var box=document.getElementById('v18-when');
 if(!box){box=document.createElement('div');box.id='v18-when';box.className='v18-when';hh.parentNode.insertBefore(box,hh.nextSibling)}
 function chance(L){var lin=E.intercept;for(var i=0;i<E.features.length;i++){var v=(L.used&&L.used[i])?L.x[i]:E.median[i];lin+=E.coef[i]*(v-E.mean[i])/E.scale[i]}return 1/(1+Math.exp(-lin))}
 function pc(x){return Math.round(100*x)+'%'}
 function tab(){var m={LR:'Logistic regression (used)',XGBoost:'XGBoost',RF:'Random forest',HistGB:'Gradient boosting (HistGB)'},sp={S1:'A: train other states 2022-2023, test PA+NY 2024',S2:'B: train other states, test PA+NY all waves',S3:'C: train 2022-2023, test 2024, all states'};
  var h='<table class="v18-vt"><tr><th>Test</th><th>Model</th><th>AUC (95% CI)</th></tr>';
  E.results.forEach(function(r){h+='<tr'+(r.model==='LR'?' class="v18-best"':'')+'><td>'+(r.model==='LR'?sp[r.split]+' (n='+r.n_test+')':'')+'</td><td>'+m[r.model]+'</td><td>'+r.auc.toFixed(3)+' ('+r.lo.toFixed(3)+' to '+r.hi.toFixed(3)+')</td></tr>'});
  return h+'</table>'}
 function draw(){
  var L=window.HH_LAST,V=E.val,h='<div class="v18-hhcard"><h3 style="margin:0 0 6px">When? Two-month eviction expectation <span class="i14-tag">only for renters already behind on rent</span></h3>'+
  '<p class="note" style="margin-top:0">The survey has no follow-up, so it cannot say on which day a household will fall behind. It does ask renters who are behind on rent how likely they think eviction is within the next two months. This model predicts that answer.</p>'+
  '<label for="v18-behind" style="font-weight:bold;font-size:13px">Is the household currently behind on rent?</label> <select id="v18-behind" style="padding:5px;font:inherit"><option value="">Choose</option><option value="yes"'+(st==='yes'?' selected':'')+'>Yes, behind on rent</option><option value="no"'+(st==='no'?' selected':'')+'>No, not behind</option></select>';
  if(st==='no'){h+='<p class="note"><b>No timing is available.</b> The survey asked the eviction question only of renters who were behind on rent, so there is no basis to estimate timing for a household that is current. See the household score above for risk of falling behind.</p>'}
  else if(st==='yes'&&L&&L.x){
   var p=chance(L),yes=p>=E.cutoff,v=V.S3,v2=V.S2;
   h+='<div class="v18-hhgrid" style="margin-top:8px"><div><span class="v18-lab">Chance of expecting eviction within 2 months (about 60 days)</span><div class="v18-bigs" style="color:'+(yes?'#b91c1c':'#166534')+'">'+pc(p)+'</div><span class="note">Share of renters behind on rent with these answers who said eviction was very or somewhat likely.</span></div>'+
   '<div><span class="v18-lab">Expects eviction within 2 months?</span><div class="v18-bigs '+(yes?'v18-y':'v18-n')+'">'+(yes?'Yes':'No')+'</div><span class="note">Yes = chance at or above '+pc(E.cutoff)+' (the overall share who expected eviction).</span></div>'+
   '<div><span class="v18-lab">Window</span><div class="v18-bigs" style="font-size:22px">2 months</div><span class="note">Fixed by the survey question. Not 30, 90, 180 or 365 days.</span></div></div>'+
   (L.answered<6?'<p class="note"><b>Few answers:</b> only '+L.answered+' of '+L.total+' household items are answered, so this result is less reliable.</p>':'')+
   '<p class="note"><b>How well it works (held-out tests):</b> AUC '+E.results.filter(function(r){return r.model==="LR"}).map(function(r){return r.auc.toFixed(2)}).join(', ')+' (target above 0.70). At the cutoff, about '+pc(v.precision)+' of Yes answers expected eviction (test C; '+pc(v2.precision)+' in test B) and '+pc(v.recall)+' of those who expected it were caught (test C; '+pc(v2.recall)+' in test B). About '+pc(v.npv)+' of No answers did not expect eviction. Calibration error '+v.ece.toFixed(2)+' (target below 0.10). Precision is below the 0.60 target in all three tests.</p>'}
  else{h+='<p class="note">Choose Yes to see the model result using the household answers above.</p>'}
  h+='<p class="note"><b>What this is not:</b> not the HSAN score, not an observed eviction, and not a 30-, 60-, 90-, 180- or 365-day forecast. It is a self-reported expectation from a snapshot survey, trained on '+E.n.toLocaleString()+' renters behind on rent ('+E.pa_ny_n+' in PA and NY). Race, gender, age and other audit items are not inputs. A trained person should review any result. Nothing you enter is stored or sent.</p>'+
  '<details><summary><b>Model comparison: why logistic regression, not XGBoost</b></summary><p class="note">XGBoost, random forest and gradient boosting were fitted on the same 11 household items and tested on data they had not seen. Logistic regression had the best or tied-best AUC in tests A and C and was within 0.01 of the best in test B, so it was kept. Weighted AUC with bootstrap 95% intervals.</p>'+tab()+'</details></div>';
  box.innerHTML=h;
  var s=document.getElementById('v18-behind');if(s)s.onchange=function(){st=s.value;draw()}}
 document.addEventListener('hh-render',draw);draw();setTimeout(draw,0);
})();

/* ---- request 188: household timing from Housing Agency contact data (30/60/90/180/365 days) ---- */
(function(){
 var A=window.HH_AGENCY,anchor=document.getElementById('v18-when')||document.getElementById('v18-hh');if(!A||!anchor)return;
 var HZ=['30','60','90','180','365'],REG=['Southwest','Southeast','East','South Central','Northeast','Chester','Northwest','Lehigh-Schuylkill','Central'];
 var INC=['$0 to $1,250','$1,251 to $2,000','$2,001 to $3,250','$3,251 to $4,500','$4,501 to $5,750','$5,751 or more'];
 var S={hh:'',inc:'',reg:'',zip:'',n_housing:0,n_util:0,n_food:0,n_other:0,homeless:0,evict:0,unstable:0};
 var box=document.getElementById('v18-agencytime');
 if(!box){box=document.createElement('div');box.id='v18-agencytime';box.className='v18-when';anchor.parentNode.insertBefore(box,document.getElementById('v18-when')?document.getElementById('v18-when').nextSibling:anchor.nextSibling)}
 function zrate(z){var t=(A.zip&&A.zip[z])||{},k=(S.zip||'').slice(0,3);return (/^\d{3}$/.test(k)&&t[k]!==undefined)?t[k]:A.models[z].zip_prior}
 function vec(z){var x=[];A.features.forEach(function(f){var v=0;
  if(f==='zip_rate')v=zrate(z);else if(f==='hh_c')v=+S.hh;else if(f==='inc_band')v=+S.inc;else if(f.indexOf('r_')===0)v=(f.slice(2)===S.reg)?1:0;else v=S[f]||0;x.push(v)});return x}
 function pred(M,x){var bs=M.base_score,lin=Math.log(bs/(1-bs));
  for(var t=0;t<M.trees.length;t++){var T=M.trees[t],i=0;while(T[i][0]>=0){i=(x[T[i][0]]<T[i][1])?T[i][2]:T[i][3]}lin+=T[i][1]}
  return 1/(1+Math.exp(-lin))}
 window.HH_AGENCY_PRED=function(x,zip3){var o={};HZ.forEach(function(h){var t=(A.zip&&A.zip[h])||{},r=(zip3!==undefined&&t[zip3]!==undefined)?t[zip3]:A.models[h].zip_prior;o[h]=pred(A.models[h],x.concat([r]))});return o};
 function pc(v){return (100*v).toFixed(v<0.1?1:0)+'%'}
 function opt(a,sel,ph){var h='<option value="">'+ph+'</option>';a.forEach(function(t,i){h+='<option value="'+i+'"'+(String(sel)===String(i)&&sel!==''?' selected':'')+'>'+t+'</option>'});return h}
 function cb(id,lab,on){return '<label style="display:inline-block;margin:2px 12px 2px 0;font-size:13px"><input type="checkbox" id="'+id+'"'+(on?' checked':'')+'> '+lab+'</label>'}
 function cmpTab(){var M=['XGBoost without zip (v18 inputs)','XGBoost with 3-digit zip (v19)'],h='<table class="v18-vt"><tr><th>Window</th><th>Without zip (the v18 inputs)</th><th>With 3-digit zip (used)</th><th>Gain</th></tr>';
  HZ.forEach(function(z){var a=A.comparison.filter(function(c){return c.h==+z&&c.model===M[0]})[0].test_auc,b=A.comparison.filter(function(c){return c.h==+z&&c.model===M[1]})[0].test_auc;h+='<tr><td>'+z+' days</td><td>'+a.toFixed(3)+'</td><td style="font-weight:bold">'+b.toFixed(3)+'</td><td>+'+(b-a).toFixed(3)+'</td></tr>'});
  return h+'</table>'}
 function metTab(){var h='<table class="v18-vt"><tr><th>Window</th><th>AUC (test)</th><th>Cutoff</th><th>Precision</th><th>Recall</th><th>No answers correct (NPV)</th><th>Calibration error</th><th>Base rate: 2025-26 test / training</th></tr>';
  HZ.forEach(function(z){var m=A.models[z];h+='<tr><td>'+z+' days</td><td>'+m.test_auc.toFixed(3)+'</td><td>'+pc(m.thr)+'</td><td>'+pc(m.precision)+'</td><td>'+pc(m.recall)+'</td><td>'+pc(m.npv)+'</td><td>'+m.ece.toFixed(3)+'</td><td>'+pc(m.base_te)+' / '+pc(m.base_tr)+'</td></tr>'});
  return h+'</table>'}
 function results(){
  if(S.hh===''||S.inc===''||S.reg==='')return '<p class="note">Choose household size, monthly income and region to see the result.</p>';
  var h='<table class="v18-vt" style="font-size:13px"><tr><th>Window</th><th>Chance of a later crisis referral</th><th>Yes or No</th><th>Compared with the average contact</th></tr>';
  HZ.forEach(function(z){var m=A.models[z],p=pred(m,vec(z)),y=p>=m.thr;
   h+='<tr><td><b>'+z+' days</b></td><td style="font-size:16px;font-weight:bold;color:'+(y?'#b91c1c':'#166534')+'">'+pc(p)+'</td><td><span class="v18-bigs '+(y?'v18-y':'v18-n')+'" style="font-size:16px">'+(y?'Yes':'No')+'</span></td><td>'+(p/m.base_tr).toFixed(1)+' times the training average ('+pc(m.base_tr)+')</td></tr>'});
  return h+'</table><p class="note">Yes = chance at or above that window\'s cutoff, chosen so that at least 65% of later crisis referrals in the validation year are caught. Each window is a separate model trained on a different set of contacts, so the chances need not rise steadily from 30 to 365 days. Region and the first three digits of the zip code both have a large effect (for example, among people needing housing help, later crisis referrals were recorded for about 22% of contacts in Central but 1% or less in Southeast and Chester, 90-day window). Part of that may reflect how each area records referrals rather than true risk, so compare areas with care. The zip code is turned into the past referral rate for that 3-digit area (only 48 areas appear in the data); it adds information about place only, not about the household.</p>'}
 function draw(){
  var h='<div class="v18-hhcard"><h3 style="margin:0 0 6px">When? Timing from Housing Agency contact data <span class="i14-tag">30, 60, 90, 180 and 365 days</span></h3>'+
  '<p class="note" style="margin-top:0">The household survey has no dates, so it cannot say when. The Housing Agency contact records do: they show when each person contacted the agency and what happened at later contacts. This model uses only answers a household can give itself and estimates the chance that a later agency contact within the window records a housing, utility or other crisis referral.</p>'+
  '<div class="v18-hhgrid" style="margin-top:6px"><div><label style="font-weight:bold;font-size:13px">Household size</label><br><select id="v18a-hh" style="padding:5px;font:inherit">'+opt(['1','2','3','4','5','6','7','8','9','10 or more'].map(function(t){return t}).map(function(t,i){return t}),S.hh===''?'':(+S.hh-1),'Choose').replace(/value="(\d)"/g,function(m,a){return 'value="'+(+a+1)+'"'})+'</select></div>'+
  '<div><label style="font-weight:bold;font-size:13px">Monthly household income</label><br><select id="v18a-inc" style="padding:5px;font:inherit">'+opt(INC,S.inc,'Choose')+'</select></div>'+
  '<div><label style="font-weight:bold;font-size:13px">Housing Agency region</label><br><select id="v18a-reg" style="padding:5px;font:inherit">'+(function(){var s='<option value="">Choose</option>';REG.forEach(function(r){s+='<option value="'+r+'"'+(S.reg===r?' selected':'')+'>'+r+'</option>'});return s})()+'</select></div>'+
  '<div><label style="font-weight:bold;font-size:13px">Zip code (optional)</label><br><input id="v18a-zip" type="text" inputmode="numeric" maxlength="5" placeholder="e.g. 15213" value="'+S.zip+'" style="padding:5px;font:inherit;width:90px"><div class="note" style="margin:2px 0 0">Only the first 3 digits are used. Blank or unknown uses the average.</div></div></div>'+
  '<div style="margin-top:8px"><b style="font-size:13px">What help is needed?</b><br>'+cb('v18a-n_housing','Housing',S.n_housing)+cb('v18a-n_util','Utilities',S.n_util)+cb('v18a-n_food','Food',S.n_food)+cb('v18a-n_other','Other',S.n_other)+'</div>'+
  '<div style="margin-top:4px"><b style="font-size:13px">Current situation</b><br>'+cb('v18a-homeless','Currently homeless',S.homeless)+cb('v18a-evict','Eviction notice received',S.evict)+cb('v18a-unstable','Housing is unstable',S.unstable)+'</div>'+
  '<div id="v18a-res" style="margin-top:10px">'+results()+'</div>'+
  '<p class="note"><b>How well it works (held-out 2025 contacts, through December 3, 2025):</b> AUC '+HZ.map(function(z){return A.models[z].test_auc.toFixed(2)}).join(', ')+' for 30, 60, 90, 180 and 365 days (target above 0.70). Precision is low ('+pc(A.models['30'].precision)+' to '+pc(A.models['365'].precision)+'; target 0.60): most Yes answers do not have a later crisis referral, so Yes means "worth a closer look", not "will happen". Recall is '+pc(A.models['365'].recall)+' to '+pc(A.models['180'].recall)+' (target 0.65; the '+HZ.filter(function(z){return A.models[z].recall<0.65}).map(function(z){return z+'-day'}).join(' and ')+' window'+(HZ.filter(function(z){return A.models[z].recall<0.65}).length>1?'s fall':' falls')+' slightly short). Calibration error is below 0.01 (target below 0.10). The model was trained on part 1 of the Housing Agency file only (contacts through December 3, 2025); it will be retrained on the full file.</p>'+
  '<p class="note"><b>What this is not:</b> not the HSAN score, not eviction or housing loss, and not for the general public. The outcome is a crisis referral recorded at a later Housing Agency contact. The people are those who contacted the agency ('+A.models['30'].n_tr.toLocaleString()+' to '+A.models['365'].n_tr.toLocaleString()+' training contacts per window). Chances run higher than the 2025 test rates because referral rates were higher in 2023-2024; the ranking holds up, so read the chance as relative, not exact. Agency history, such as earlier referrals, is not an input. Race, gender, age, veteran status and language are not inputs. A trained person should review any result. Nothing you enter is stored or sent.</p>'+
  '<details><summary><b>Details: model comparison and held-out results</b></summary><p class="note">In v18 the same 18 household-reportable inputs were used with four model types, and test AUC was within about 0.01 across them, so XGBoost was kept for all five windows. v19 adds one input, the 3-digit zip area (as its past referral rate, computed without using each contact\'s own outcome). Train: contacts through 2024; test: contacts from 2025 through December 3, 2025. Two other candidate inputs from the new file were tested and left out: the ALICE income ratio (the gain disappears when it is calculated from household size and region only, because the file\'s own threshold carries information a household cannot enter) and mental-health need (no gain). The file\'s housing_insecurity_score and label are not used because they are built from the same flags as the outcome.</p>'+cmpTab()+metTab()+'</details></div>';
  box.innerHTML=h;
  function bind(id,k,num){var e=document.getElementById(id);if(e)e.onchange=function(){S[k]=num?(e.value===''?'':+e.value):e.value;res()}}
  function res(){var r=document.getElementById('v18a-res');if(r)r.innerHTML=results()}
  bind('v18a-hh','hh',1);bind('v18a-inc','inc',1);bind('v18a-reg','reg',0);var ze=document.getElementById('v18a-zip');if(ze)ze.oninput=function(){S.zip=ze.value.replace(/\D/g,'').slice(0,5);res()};
  ['n_housing','n_util','n_food','n_other','homeless','evict','unstable'].forEach(function(k){var e=document.getElementById('v18a-'+k);if(e)e.onchange=function(){S[k]=e.checked?1:0;res()}})}
 draw();
})();
