(function(){
'use strict';
var Z=window.HZ,HHP=document.getElementById('p-ag'),DVP=document.getElementById('p-dev');if(!Z||!HHP||!DVP)return;
var esc=function(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
var f3=function(x){return x==null?'n/a':x.toFixed(3)};
var MODELS=['Persistence (3-month mean filing rate)','Seasonal naive (same month last year)','Logistic regression','Gradient boosting','STGNN, filing history only','STGNN, five domains','HSAN configuration (STGNN + sentiment-OD)'];
function get(m,d){return Z.res.filter(function(r){return r.model===m&&r.days===d})[0]}
var hh='<hr style="margin:28px 0"><h2 id="sec-hz-hh">Housing insecurity forecast: 30, 60, 90, 180 and 365 days</h2>'+
'<div class="warn"><b>Proof of concept, not a validated forecast.</b> The target is a proxy: a county month with eviction filings at or above '+Z.cut+' per 100 renter households (the annual cutoff of 6.32 divided by 12). Scores come from the HSAN configuration (STGNN + opinion dynamics) fitted on all labeled months through September 2025. In the rolling-origin test, persistence is as good as or better than the HSAN configuration at every horizon (Developer tab, section 11). Human review is always required.</div>'+
'<p class="note">Horizons are 1, 2, 3, 6 and 12 months from the last observed month (September 2025). The score is the model probability of a high filing month. It is mildly over-predicted in testing (mean 0.37 to 0.39 versus 0.33 observed), so use it to rank counties, not as a calibrated risk. Race, ethnicity, gender, veteran status, language and age are not inputs.</p>'+
'<label for="hz-sel">Horizon </label><select id="hz-sel">'+Z.days.map(function(d,i){return '<option value="'+i+'">'+d+' days (target month '+Z.targets[i]+')</option>'}).join('')+'</select> '+
'<label for="hz-top">Show </label><select id="hz-top"><option value="15">Top 15 counties</option><option value="70">All 70 units</option></select>'+
'<div id="hz-out" class="card" style="margin-top:8px"></div>';
var dv='<h3 id="sec-hz-dev">11. Multi-horizon forecast of a high eviction-filing month (v9 run)</h3>'+
'<p class="lead">Rolling-origin test on 70 units (65 PA counties and 5 NYC boroughs), LSC monthly filings from January 2019 to September 2025. Three folds: train on months before 2023, 2024 or 2025 and test on origins in that year; for each horizon a training origin is used only if its target month falls inside the training window. Label: filing rate in the target month at or above '+Z.cut+' per 100 renter households. Intervals: county-cluster bootstrap, 250 draws. Ten seeds per neural model.</p>'+
'<h3>Pooled AUC by horizon</h3><table><thead><tr><th>Model</th>'+Z.days.map(function(d){return '<th>'+d+' days</th>'}).join('')+'</tr></thead><tbody>'+
MODELS.map(function(m){var hs=/^HSAN/.test(m),pe=/^Persistence/.test(m);return '<tr'+(hs?' style="background:#eef5ee;font-weight:bold"':'')+'><td>'+m+'</td>'+Z.days.map(function(d){var r=get(m,d);return '<td>'+f3(r.auc)+(pe?'':'')+'</td>'}).join('')+'</tr>'}).join('')+
'<tr><td><i>Test origins (n) / share high</i></td>'+Z.days.map(function(d){var r=get(MODELS[0],d);return '<td>'+r.n+' / '+(r.base*100).toFixed(0)+'%</td>'}).join('')+'</tr></tbody></table>'+
'<h3>Paired difference in AUC versus persistence (95% interval)</h3><table><thead><tr><th>Model</th>'+Z.days.map(function(d){return '<th>'+d+' days</th>'}).join('')+'</tr></thead><tbody>'+
MODELS.slice(1).map(function(m){var hs=/^HSAN/.test(m);return '<tr'+(hs?' style="background:#eef5ee;font-weight:bold"':'')+'><td>'+m+'</td>'+Z.days.map(function(d){var r=get(m,d);return '<td>'+(r.d>=0?'+':'')+r.d.toFixed(3)+' ('+r.dlo.toFixed(3)+' to '+r.dhi.toFixed(3)+')</td>'}).join('')+'</tr>'}).join('')+'</tbody></table>'+
'<h3>HSAN configuration by test year (AUC) and calibration</h3><table><thead><tr><th>Horizon</th><th>2023 origins</th><th>2024 origins</th><th>2025 origins</th><th>Mean score</th><th>Observed share</th><th>Brier (model / base rate)</th></tr></thead><tbody>'+
Z.days.map(function(d,i){var r=get(MODELS[6],d),c=Z.cal[i];return '<tr><td>'+d+' days</td><td>'+f3(r.f23)+'</td><td>'+f3(r.f24)+'</td><td>'+(r.f25==null?'no test months':f3(r.f25))+'</td><td>'+f3(c.mean_pred)+'</td><td>'+f3(c.obs)+'</td><td>'+f3(c.brier)+' / '+f3(c.brier_base)+'</td></tr>'}).join('')+'</tbody></table>'+
'<h3>Findings</h3><ul>'+
'<li><b>Persistence is hard to beat at every horizon.</b> Its AUC is 0.935 to 0.944. The HSAN configuration scores 0.927 to 0.945; its difference from persistence is -0.010 to +0.002, and every interval includes zero or ends at zero (180 days: -0.022 to -0.000).</li>'+
'<li><b>The five-domain STGNN is +0.003 to +0.008 over persistence</b> at all horizons, but no interval excludes zero. Logistic regression on lagged filings is higher at 30 to 90 days (+0.009 to +0.013, intervals above zero), so a simple model is as good as the neural models here.</li>'+
'<li><b>Accuracy barely decays with horizon.</b> This is consistent with a stable county ranking by filing level: the test shows the level is predictable, not that month-to-month surges are.</li>'+
'<li><b>Sentiment-informed OD adds nothing measurable</b> (HSAN configuration versus the five-domain STGNN: -0.004 to -0.017). Sentiment comes from three regions and one to four years.</li>'+
'<li><b>Year-ahead results are weaker for tabular models</b> (gradient boosting 0.861, logistic regression 0.918 at 365 days) because fewer training origins are available.</li></ul>'+
'<h3>Limits</h3><ul>'+
'<li>The label is eviction-filing activity, a proxy for housing insecurity, not homelessness, arrears or displacement. No outcome data on help-seeking are used.</li>'+
'<li>Pandemic months (2020-2021) are in the training window of the 2023 fold; the 2025 fold has 9 test months and no 365-day test months.</li>'+
'<li>The forward scores are model output on the latest data and cannot be checked until the target months are observed. Source: Civil Court Data Initiative (2022), LSC Eviction Tracker, https://civilcourtdata.lsc.gov/data/eviction. Reproduce: analysis/v9_horizons/.</li></ul>';
HHP.insertAdjacentHTML('beforeend','<div id="hz-hh">'+hh+'</div>');
DVP.insertAdjacentHTML('beforeend','<div id="hz-dev">'+dv+'</div>');
var sel=document.getElementById('hz-sel'),top=document.getElementById('hz-top'),out=document.getElementById('hz-out');
function show(){var i=+sel.value,n=+top.value;
 var rows=Z.counties.slice().sort(function(a,b){return b.p[i]-a.p[i]}),rk={};rows.forEach(function(c,k){rk[c.fips]=k+1});
 var t='<b>'+Z.days[i]+'-day horizon, target month '+Z.targets[i]+'</b><table><thead><tr><th>Rank</th><th>County</th><th>State</th><th>Sep 2025 filing rate</th><th>3-month mean rate</th><th>HSAN score (prob. of high month)</th><th>Watch list (top 20%)</th></tr></thead><tbody>';
 rows.slice(0,n).forEach(function(c){var w=rk[c.fips]<=14;t+='<tr'+(w?' style="background:#f7f3e6"':'')+'><td>'+rk[c.fips]+'</td><td>'+esc(c.name)+'</td><td>'+esc(c.st)+'</td><td>'+(c.last==null?'n/a':c.last.toFixed(2))+'</td><td>'+(c.r3==null?'n/a':c.r3.toFixed(2))+'</td><td>'+c.p[i].toFixed(2)+'</td><td>'+(w?'Yes':'')+'</td></tr>'});
 out.innerHTML=t+'</tbody></table><p class="note">Rates are filings per 100 renter households per month. Cutoff for a high month: '+Z.cut+'. The watch list is a ranking for human review, not a determination about any household.</p>'}
sel.addEventListener('change',show);top.addEventListener('change',show);show();
})();
