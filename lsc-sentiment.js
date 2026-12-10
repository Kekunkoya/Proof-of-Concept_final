(function(){
'use strict';
var L=window.LSC,HHP=document.getElementById('p-ag'),DVP=document.getElementById('p-dev');if(!L||!HHP||!DVP)return;
var esc=function(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
var f3=function(x){return x==null?'n/a':x.toFixed(3)};
var f0=function(x){return x==null?'n/a':x.toFixed(0)};
function bar(v,col){var w=Math.max(0,Math.min(100,(v-0.5)/0.5*100));return '<span style="display:inline-block;height:9px;width:'+w.toFixed(0)+'px;background:'+col+';vertical-align:middle;margin-right:6px"></span>'}
function resTable(rows,key,lo,hi,extra){
 var h='<table><thead><tr><th>Model</th><th>AUC</th><th></th><th>95% CI</th>'+extra.map(function(e){return '<th>'+e[0]+'</th>'}).join('')+'</tr></thead><tbody>';
 rows.forEach(function(r){var hs=/HSAN config\)/.test(r.model),per=/^Persistence/.test(r.model);
  h+='<tr'+(hs?' style="background:#eef5ee;font-weight:bold"':'')+'><td>'+esc(r.model)+'</td><td>'+f3(r[key])+'</td><td>'+bar(r[key],per?'#7a5c00':'#2e7d32')+'</td><td>'+f3(r[lo])+' to '+f3(r[hi])+'</td>'+extra.map(function(e){return '<td>'+f3(r[e[1]])+'</td>'}).join('')+'</tr>'});
 return h+'</tbody></table>'}
var srcRows=[
['D1 Socioeconomic','Poverty rate and median household income (Census SAIPE)','Annual, county','Pulled earlier'],
['D2 Housing quality','CDC/ATSDR SVI 2022: multi-unit, mobile homes, crowding, no vehicle, housing cost burden','Static, county','Pulled earlier; proxy'],
['D3 Labor','Unemployment rate and change (BLS LAUS)','Annual, county','Pulled earlier'],
['D4 Market cost','Zillow Observed Rent Index, log level','Annual, county','Partial: 28 to 41 of 70 counties per year'],
['D5 Eviction history','LSC Civil Court Data Initiative Eviction Tracker: filing rate, change, Q4 filings as % of historical average','Monthly, county','New in v8; PA 2016-2025 and NYC'],
['Sentiment (for OD)','Census Household Pulse Survey renters: financial strain, worry about paying rent, eviction fear','Wave, 3 regions only','New in v8; not county-level opinion']];
var hA='<hr style="margin:28px 0"><h2 id="sec-lsc-hh">Public survey and eviction data: LSC five-domain run with Household Pulse sentiment</h2>'+
'<div class="warn"><b>Proof of concept, not a validated forecast.</b> The run behind this section is a leakage-controlled rolling-origin test (train through year T-1, test on year T for 2021, 2022 and 2023) on 70 units (65 PA counties and 5 NYC boroughs). Persistence (rank by the current filing rate) is still the strongest baseline. Human review is always required. Race, ethnicity, gender, veteran status, language and age are not inputs. Model results and ablations are in the Developer tab, section 10.</div>'+
'<div class="card green"><b>What changed in v8.</b> The Pennsylvania and NYC eviction series now come from the LSC Eviction Tracker (D5). Opinion-dynamics features are built from Household Pulse sentiment instead of filing-rate proxies. The HSAN score remains the STGNN + opinion-dynamics model; persistence, logistic regression, gradient boosting, random forest and the STGNN-only variants are baselines.</div>'+
'<h3>Data used (D1 to D5 and sentiment)</h3><table><thead><tr><th>Layer</th><th>Variables</th><th>Grain</th><th>Status</th></tr></thead><tbody>'+
srcRows.map(function(r){return '<tr>'+r.map(function(c){return '<td>'+esc(c)+'</td>'}).join('')+'</tr>'}).join('')+'</tbody></table>'+
'';
var hB='<h3 id="sec-lsc-dev">10. LSC eviction data, five domains and sentiment-informed opinion dynamics (v8 run)</h3><p class="lead">Rolling-origin test on 70 units (65 PA counties and 5 NYC boroughs), trained through year T-1 and tested on year T. The HSAN configuration is the STGNN + opinion-dynamics model; the other rows are baselines and ablations. Data used and the county inputs are in the County dashboard.</p>'+
'<h3>Results: pooled test years 2021 to 2023 (n = 200 unit-years, 68 positives)</h3><p class="note">Label: next-year filing rate above the 6.32 per 100 renter households cutoff. Intervals: county-cluster bootstrap, 1,000 draws. Ten seeds per neural model.</p>'+
resTable(L.pooled,'auc_pooled','ci_lo','ci_hi',[['2021','auc_test_t2021'],['2022','auc_test_t2022'],['2023','auc_test_t2023']])+
'<h3>Results: 2022 to 2023 only (n = 134, 46 positives)</h3>'+
resTable(L.late,'auc_2022_23','lo','hi',[['Diff vs persistence','d_vs_persist']])+
'<h3>Findings</h3><ul>'+
'<li><b>Persistence still wins.</b> In 2022-23 the HSAN configuration (0.964) is not better than persistence (0.989); the paired difference is -0.026 (-0.068 to 0.000).</li>'+
'<li><b>Sentiment-informed OD adds no measurable accuracy.</b> HSAN configuration versus the five-domain STGNN: -0.008 (-0.019 to 0.000) in 2022-23.</li>'+
'<li><b>2021 fails for the sentiment variant</b> (AUC 0.763 vs 0.921 without it): only one sentiment year is available for training and the three-region mapping does not transfer.</li>'+
'<li><b>D5 (LSC filings) carries the signal.</b> Removing D5 drops AUC to 0.902 in 2022-23; removing D1 to D4 changes it by 0.003 to 0.011.</li>'+
'<li><b>Graph edges do not help measurably</b> at this size (no-graph variants are equal or higher).</li>'+
'<li>The earlier v7 figure (0.959) used structural-proxy OD under a different protocol; the numbers are not comparable and are not merged.</li></ul>'+
'';
var hC=''+
'<h3>Household Pulse sentiment by region and year (renters)</h3><p class="note">Share of renters reporting each item. The worry item changes wording or collection in 2024, so only within-year relative values are used in the features. 2019 has no Pulse data and is masked.</p>'+
'<table><thead><tr><th>Region</th><th>Year</th><th>Waves</th><th>Renters (n)</th><th>Strain</th><th>Worry</th><th>Eviction fear</th></tr></thead><tbody>'+
L.sent.map(function(r){return '<tr><td>'+esc(r.reg)+'</td><td>'+r.year+'</td><td>'+r.waves+'</td><td>'+r.n+'</td><td>'+(r.strain*100).toFixed(1)+'%</td><td>'+(r.worry*100).toFixed(1)+'%</td><td>'+(r.evict*100).toFixed(1)+'%</td></tr>'}).join('')+'</tbody></table>'+
'<h3>County view (2024 inputs, descriptive)</h3><p class="note">Percentile ranks across the 70 units, 100 = worst. This is a description of 2024 inputs, not a 2025 forecast. Sentiment-OD features are min-max scaled within year and come from three regions only, so they do not describe county opinion.</p>'+
'<label for="lsc-sel">Unit </label><select id="lsc-sel"></select><div id="lsc-out" class="card" style="margin-top:8px"></div>'+
'';
var hD=''+
'<h3>Limits and data-gap register (v8)</h3><ul>'+
'<li><b>Closed in v8:</b> PA and NYC eviction series (LSC, 2016-2025); five-domain panel merged for 70 units, 2019-2024.</li>'+
'<li><b>Open:</b> Census API pull for ACS and Pulse county detail is not done (key not yet accepted by the service). County-level sentiment does not exist in public Pulse files for most PA counties.</li>'+
'<li><b>Open:</b> D4 rent coverage is partial; D2 is a static proxy; no SNAP, LIHEAP, HMIS, ADI, EJScreen or code-violation data for PA. PA Housing Agency data are not used.</li>'+
'<li><b>Open:</b> No study has validated opinion-dynamics models against housing help-seeking. Social-network and people-perspective layers remain proposed.</li>'+
'<li>Source: Civil Court Data Initiative (2022), LSC Eviction Tracker, https://civilcourtdata.lsc.gov/data/eviction; U.S. Census Bureau Household Pulse Survey public use files.</li></ul>';
HHP.insertAdjacentHTML('beforeend','<div id="lsc-hh">'+hA+hC+'</div>');
DVP.insertAdjacentHTML('beforeend','<div id="lsc-dev">'+hB+hD+'</div>');
var sel=document.getElementById('lsc-sel'),out=document.getElementById('lsc-out');
L.counties.slice().sort(function(a,b){return (a.st+a.name)<(b.st+b.name)?-1:1}).forEach(function(c,i){var o=document.createElement('option');o.value=c.fips;o.textContent=c.name+' ('+c.st+')';sel.appendChild(o)});
var DN=['D1 Socioeconomic','D2 Housing quality','D3 Labor','D4 Market cost','D5 Eviction history (LSC)'],ON=['Own sentiment','DeGroot neighbor average','Bounded-confidence consensus','Confidence gap','Polarization','Boundary share'];
function show(){var c=L.counties.filter(function(x){return x.fips===sel.value})[0];if(!c)return;
 var t='<b>'+esc(c.name)+' ('+esc(c.st)+')</b>; sentiment region: '+esc(c.reg)+'<br>2024 filing rate: '+(c.rate==null?'n/a':c.rate.toFixed(1)+' per 100 renter households')+'; Q4 filings as % of historical average: '+f0(c.q4)+'<table><thead><tr><th>Domain</th><th>Percentile (100 = worst)</th></tr></thead><tbody>';
 c.d.forEach(function(v,i){t+='<tr><td>'+DN[i]+'</td><td>'+(v==null?'n/a (no rent data)':f0(v))+'</td></tr>'});
 t+='</tbody></table><table><thead><tr><th>Sentiment-OD feature</th><th>Value (0 to 1, within year)</th></tr></thead><tbody>';
 c.od.forEach(function(v,i){t+='<tr><td>'+ON[i]+'</td><td>'+f3(v)+'</td></tr>'});
 out.innerHTML=t+'</tbody></table>'}
sel.addEventListener('change',show);show();
})();
