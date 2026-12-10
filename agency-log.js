/* HSAN PoC v7: agency case data-collection point (pilot) and Developer-page documentation.
   Browser memory only: nothing is stored or sent. No names, addresses or free text are collected. */
(function(){
'use strict';
var H=window.HSAN7;if(!H)return;
function q(s){return document.querySelector(s)}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
var TEN=['<1 year','1-2 years','3-5 years','>5 years'];
var SRC={walkin:'Walk-in',phone:'Phone',partner:'Partner referral',outreach:'Outreach event'};
var SVC=[['legal','Legal help'],['counsel','Housing counseling'],['rent','Rental assistance'],['well','Well-being support'],['other','Other']];
var OUT={'':'Not recorded',same:'Housed at same address',moved:'Moved voluntarily',filed:'Eviction filed',evicted:'Evicted',unk:'Unknown'};
var COLS=['case_code','logged_date','county_fips','county_name','region','intake_source','rent','income','months_behind','notice','summons','job_loss','food_bank','utility','poor_condition','prior_eviction_or_shelter','moves_24m','tenure_band','hist_notice','hist_evicted','hist_shelter','history_markers','process_familiarity','resilience_mean','stress_mean','purpose_mean','happiness','suggested_help','services_referred','reviewer_initials','review_decision','review_date','outcome_90d','outcome_date','audit_age_band','audit_race_ethnicity','audit_gender','audit_language','audit_veteran','hsan_version'];
var log=[];
function yn(b){return b?1:0}
function code(){var c;do{c='HSAN-'+Math.random().toString(36).slice(2,8).toUpperCase()}while(log.some(function(r){return r.case_code===c}));return c}

var ag=q('#p-ag');
var card=document.createElement('div');card.className='card';card.style.marginTop='16px';card.id='lg-card';
var svc=SVC.map(function(s){return '<label class="chk"><input type="checkbox" class="lg-svc" value="'+s[0]+'"><span>'+s[1]+'</span></label>'}).join('');
card.innerHTML='<h3 style="margin-top:0">Case data-collection point (pilot)</h3>'+
'<p>Use this to log what the agency did for each case so a program can see who it serves and what happened afterward. <b>Steps:</b> (1) enter the case in the Agency case view; (2) a staff member reviews the suggested help and signs off there; (3) log the case here.</p>'+
'<div class="warn"><b>Human final review is required.</b> A case can only be logged after a reviewer has signed off in the Agency case view (a rejected draft can be logged as rejected). Do not enter names, addresses, phone numbers or free text. Entries stay in this browser tab only, are not sent anywhere, and are lost on reload unless exported.</div>'+
'<div class="grid g2"><div><label for="lg-src">How did the household reach the agency?</label><select id="lg-src">'+Object.keys(SRC).map(function(k){return '<option value="'+k+'">'+SRC[k]+'</option>'}).join('')+'</select></div>'+
'<div><label>Services the agency actually referred or provided</label><div>'+svc+'</div></div></div>'+
'<details style="margin:8px 0"><summary><b>Optional audit-only fields</b> (never used in the score, the suggestions or any decision)</summary>'+
'<p class="note">These exist only to check later whether help and outcomes differ across groups. Leave as "Prefer not to say" if the person declines.</p><div class="grid g2">'+
['lg-age|Age band|18-24,25-34,35-44,45-54,55-64,65+','lg-race|Race and ethnicity|American Indian or Alaska Native,Asian,Black or African American,Hispanic or Latino,Multiracial,Native Hawaiian or Pacific Islander,White,Other','lg-gen|Gender|Woman,Man,Nonbinary or other','lg-lang|Primary language|English,Spanish,Other','lg-vet|Veteran status|Yes,No'].map(function(x){var p=x.split('|');return '<div><label for="'+p[0]+'">'+p[1]+'</label><select id="'+p[0]+'"><option value="">Prefer not to say</option>'+p[2].split(',').map(function(o){return '<option>'+o+'</option>'}).join('')+'</select></div>'}).join('')+
'</div></details>'+
'<p><button class="act" id="lg-add" type="button" disabled>Log this reviewed case</button> <span id="lg-msg" class="note">Complete the reviewer sign-off in the Agency case view first.</span></p>'+
'<h3>Logged cases (<span id="lg-n">0</span>)</h3><div class="scroll" id="lg-tab"></div>'+
'<h3>Record the 90-day outcome</h3><div class="grid g2"><div><label for="lg-fc">Case code</label><select id="lg-fc"></select></div>'+
'<div><label for="lg-fo">Outcome about 90 days later</label><select id="lg-fo">'+Object.keys(OUT).filter(Boolean).map(function(k){return '<option value="'+k+'">'+OUT[k]+'</option>'}).join('')+'</select></div></div>'+
'<p><button class="act" id="lg-fadd" type="button">Save outcome</button> <button class="act" id="lg-csv" type="button">Download log (CSV)</button> <button class="act" id="lg-clr" type="button">Clear log</button></p>'+
'<h3>Program summary and draft recommendations</h3><div id="lg-sum"></div>'+
'<p class="note">Pilot tool. Summaries describe only the cases entered here; they are not a prediction, a score, or evidence of effectiveness. Thresholds below are design choices, not tuned or validated.</p>';
ag.appendChild(card);

function gate(){
 var r=H.reviewed(),b=q('#lg-add');
 b.disabled=!r.ok;
 q('#lg-msg').textContent=r.ok?'Reviewed by '+r.initials+' ('+r.decision+'). Ready to log.':'Complete the reviewer sign-off in the Agency case view first.'}
document.addEventListener('input',gate);document.addEventListener('change',gate);
document.addEventListener('click',function(e){if(e.target&&(e.target.id==='t-ag'||e.target.closest&&e.target.closest('#t-ag')))gate()});

q('#lg-add').addEventListener('click',function(){
 var rv=H.reviewed();if(!rv.ok)return;
 var o=H.S(),s=H.suggested();
 var sv=[].slice.call(document.querySelectorAll('.lg-svc:checked')).map(function(x){return x.value});
 var row={case_code:code(),logged_date:new Date().toISOString().slice(0,10),county_fips:o.fips,county_name:o.county,region:o.region,intake_source:q('#lg-src').value,
  rent:o.rent,income:o.inc,months_behind:o.beh,notice:yn(o.not),summons:yn(o.sum),job_loss:yn(o.job),food_bank:yn(o.food),utility:yn(o.util),poor_condition:yn(o.cond),prior_eviction_or_shelter:yn(o.prior),
  moves_24m:o.mv,tenure_band:TEN[o.len],hist_notice:yn(o.hn),hist_evicted:yn(o.he),hist_shelter:yn(o.hsh),history_markers:o.hc,process_familiarity:o.fam,
  resilience_mean:o.res.toFixed(1),stress_mean:o.str.toFixed(1),purpose_mean:o.pur.toFixed(1),happiness:o.hap,
  suggested_help:s.join('|'),services_referred:sv.join('|'),reviewer_initials:rv.initials,review_decision:rv.decision,review_date:new Date().toISOString().slice(0,10),
  outcome_90d:'',outcome_date:'',audit_age_band:q('#lg-age').value,audit_race_ethnicity:q('#lg-race').value,audit_gender:q('#lg-gen').value,audit_language:q('#lg-lang').value,audit_veteran:q('#lg-vet').value,hsan_version:'PoC v7'};
 log.push(row);q('#lg-msg').textContent='Logged as '+row.case_code+'. Start the next case by changing the inputs, which resets the review.';
 var c=q('#p-rc');if(c){c.checked=false;c.dispatchEvent(new Event('change',{bubbles:true}))}
 render()});
q('#lg-fadd').addEventListener('click',function(){
 var c=q('#lg-fc').value;if(!c)return;
 log.forEach(function(r){if(r.case_code===c){r.outcome_90d=q('#lg-fo').value;r.outcome_date=new Date().toISOString().slice(0,10)}});render()});
q('#lg-clr').addEventListener('click',function(){if(!log.length)return;if(window.confirm('Remove all logged cases from this page? Export first if you need them.')){log=[];render()}});
q('#lg-csv').addEventListener('click',function(){
 if(!log.length)return;
 function cell(v){v=v==null?'':String(v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}
 var t=[COLS.join(',')].concat(log.map(function(r){return COLS.map(function(c){return cell(r[c])}).join(',')})).join('\n');
 var b=new Blob([t],{type:'text/csv'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='hsan_agency_log_pilot.csv';document.body.appendChild(a);a.click();document.body.removeChild(a)});

function pct(n,d){return d?Math.round(100*n/d):0}
function render(){
 q('#lg-n').textContent=log.length;
 q('#lg-fc').innerHTML=log.map(function(r){return '<option>'+esc(r.case_code)+'</option>'}).join('');
 q('#lg-tab').innerHTML=log.length?'<table><thead><tr><th>Case</th><th>County</th><th>Source</th><th>History</th><th>Suggested</th><th>Referred</th><th>Review</th><th>90-day outcome</th></tr></thead><tbody>'+
  log.map(function(r){return '<tr><td>'+esc(r.case_code)+'</td><td>'+esc(r.county_name)+'</td><td>'+esc(SRC[r.intake_source])+'</td><td>'+r.history_markers+'/4</td><td>'+esc(r.suggested_help||'none')+'</td><td>'+esc(r.services_referred||'none')+'</td><td>'+esc(r.reviewer_initials)+' '+esc(r.review_decision)+'</td><td>'+esc(OUT[r.outcome_90d])+'</td></tr>'}).join('')+'</tbody></table>':'<p class="note">No cases logged yet.</p>';
 var n=log.length;
 if(!n){q('#lg-sum').innerHTML='<p class="note">Log cases to see a summary.</p>';return}
 var newp=log.filter(function(r){return +r.process_familiarity<=2&&r.history_markers===0}).length,
  hi=log.filter(function(r){return +r.stress_mean>=4}).length,
  rep=log.filter(function(r){return r.history_markers>=2}).length,
  mod=log.filter(function(r){return r.review_decision!=='accepted'}).length,
  wo=log.filter(function(r){return r.outcome_90d}).length,
  noref=log.filter(function(r){return !r.services_referred}).length;
 var kp='<div class="grid g2"><div class="kpi" style="display:block"><b style="display:block;font-size:22px">'+n+'</b><span>cases logged</span></div><div class="kpi" style="display:block"><b style="display:block;font-size:22px">'+pct(wo,n)+'%</b><span>with a 90-day outcome</span></div><div class="kpi" style="display:block"><b style="display:block;font-size:22px">'+pct(rep,n)+'%</b><span>repeated instability (2+ markers)</span></div><div class="kpi" style="display:block"><b style="display:block;font-size:22px">'+pct(mod,n)+'%</b><span>modified or rejected by reviewers</span></div></div>';
 var R=[];
 if(n<20)R.push('Only '+n+(n===1?' case is':' cases are')+' logged: too few to act on. Treat everything below as a prompt for discussion.');
 if(pct(newp,n)>=30)R.push(pct(newp,n)+'% are new to the eviction process (low understanding, no prior history): consider a short tenant-rights information session at intake.');
 if(pct(hi,n)>=30)R.push(pct(hi,n)+'% report high stress: consider a standing well-being referral path (for example a crisis line and a local counseling partner).');
 if(pct(rep,n)>=30)R.push(pct(rep,n)+'% show repeated instability: consider reserving counselor time for longer-term housing planning.');
 if(pct(mod,n)>=20)R.push(pct(mod,n)+'% of drafts were modified or rejected: the suggestion rules may not fit this program; review them with staff.');
 if(pct(wo,n)<50)R.push('Fewer than half of cases have a 90-day outcome: record outcomes, otherwise nothing can be learned about what helped.');
 if(noref>0)R.push(noref+(noref===1?' case has':' cases have')+' no service recorded: check whether the referral was missed or just not entered.');
 if(R.length===0||(R.length===1&&n<20))R.push('No threshold was crossed in the cases entered.');
 q('#lg-sum').innerHTML=kp+'<ul>'+R.map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul><div class="warn"><b>Draft recommendations for program staff.</b> A human must review them before they change any practice. They describe only the cases entered here.</div>'}
render();gate();

/* ---------- Developer page: documentation section (appended once) ---------- */
var dv=q('#p-dev');
if(dv){
 var org=Object.keys(H.ORG).map(function(k){var g=H.ORG[k];return '<tr><td>'+esc(g.n)+'</td><td><a href="'+g.u+'" target="_blank" rel="noopener noreferrer">'+esc(g.u)+'</a></td></tr>'}).join('');
 var dd=[['case_code','Random code made in the browser; not linked to a person'],['county_fips, county_name, region','Selected county; region is NYC when FIPS starts with 36, otherwise PA'],['intake_source','Walk-in, phone, partner referral, outreach event'],['rent ... prior_eviction_or_shelter','The Agency case view household inputs, as entered'],['moves_24m, tenure_band, hist_*, history_markers','History inputs; markers = 2+ moves, past notice or filing, past eviction or forced move, past shelter or doubling up (0 to 4)'],['process_familiarity','1 to 5 self-rating of understanding the eviction process'],['resilience_mean, stress_mean, purpose_mean, happiness','Means of the 1 to 5 items; descriptive only'],['suggested_help, services_referred','Rule-based draft categories and what staff actually referred'],['reviewer_initials, review_decision, review_date','Human sign-off: accepted, modified or rejected'],['outcome_90d, outcome_date','Filled in later by staff'],['audit_*','Optional, for fairness checks only; never an input to anything']].map(function(r){return '<tr><td><code>'+r[0]+'</code></td><td>'+r[1]+'</td></tr>'}).join('');
 var sec=document.createElement('div');sec.id='sec-v7';
 sec.innerHTML='<h3>8. Individual profile, suggested help and agency log (v7)</h3>'+
 '<div class="card green"><b>Does this change the models or the HSAN score? No.</b> The county HSAN score is still the STGNN plus opinion-dynamics output. The individual profile, the suggested help and the agency log sit beside it. They do not feed the score, the baselines, the bias audit or any number on this page. The household tab and the state results are also unchanged.</div>'+
 '<h4>What it does</h4><ul><li>Agency case view: optional history, process-familiarity, resilience, stress, purpose and happiness items, shown as descriptive means and support flags.</li><li>Suggested help: a draft list of agencies from simple rules (below), always labeled pending human review.</li><li>County dashboard: a case data-collection point and a program summary with draft recommendations.</li></ul>'+
 '<h4>Rules (design choices, untuned, not validated)</h4><table><thead><tr><th>Suggestion</th><th>Shown when</th></tr></thead><tbody>'+
 '<tr><td>Legal help</td><td>court summons or eviction notice reported</td></tr>'+
 '<tr><td>Housing counseling and rental assistance</td><td>1+ months behind, job loss, utility notice or food bank use</td></tr>'+
 '<tr><td>Plain-language process guidance</td><td>process understanding 2 or lower (labeled "new to the process" only when there are no history markers)</td></tr>'+
 '<tr><td>Counselor review of history</td><td>2 or more history markers</td></tr>'+
 '<tr><td>Well-being support (988)</td><td>stress mean 4 or higher, or purpose mean 2 or lower, or happiness 2 or lower</td></tr></tbody></table>'+
 '<p class="note">Agency choice depends on region (NYC vs Pennsylvania, with a Philadelphia-only hotline). The evidence for history, stress and purpose as correlates of instability is in the Agency case view panel; the cutoffs themselves are not from a study.</p>'+
 '<h4>Human final review</h4><p>Copying a referral summary and logging a case are disabled until a reviewer enters initials, picks a decision and confirms. Any change to the case resets the confirmation. A rejected draft cannot be copied. The tool does not decide eligibility, urgency or services.</p>'+
 '<h4>Referral directory (checked '+esc(H.dirDate)+')</h4><table><thead><tr><th>Resource</th><th>Official page</th></tr></thead><tbody>'+org+'</tbody></table>'+
 '<p class="note">Hours, numbers and eligibility change; confirm before referring. The Housing Agency source is not included in this resource list because it was not verified. No verified Pennsylvania rental-assistance program was found, so the tool asks the housing counselor about local assistance.</p>'+
 '<h4>Agency log data dictionary</h4><div class="scroll"><table><thead><tr><th>Field</th><th>Meaning</th></tr></thead><tbody>'+dd+'</tbody></table></div>'+
 '<h4>Privacy</h4><p>No names, addresses, contact details or free text. Log lives in browser memory only: nothing is stored or sent, and it is lost on reload unless exported as CSV. A real deployment needs a governance review, secure storage and a data-sharing agreement.</p>'+
 '<h4>What is needed before any of this can be fitted or validated</h4><p>Repeated individual records with the same items at intake and a later follow-up, plus eviction, move and shelter outcomes, with consent. Until then the profile is descriptive and the log is for program learning, not for model training.</p>';
 dv.appendChild(sec)}
})();
