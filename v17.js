/* HSAN PoC v17: tab restructure.
   1. Household app (public): own answers + county HSAN card + "share with an agency" mock-up (design only).
   2. Agency case view (staff): optional loader for a shared household summary (design only); case log moved here.
   3. County dashboard (managers, grant writers): grant-writing summary table and copy-ready text.
   Nothing is stored or sent. The county HSAN score is the STGNN + opinion-dynamics result (county level only). */
(function(){
'use strict';
var D=window.HSAN;if(!D||!D.counties)return;
function $(id){return document.getElementById(id)}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
var C=D.counties.slice().sort(function(a,b){return a.rank-b.rank}),N=C.length;
var BYF={};C.forEach(function(c){BYF[String(c.fips)]=c});
var CO=C.slice().sort(function(a,b){return a.name<b.name?-1:a.name>b.name?1:0});
var BOR={'Bronx':'Bronx','Kings':'Brooklyn (Kings County)','New York':'Manhattan (New York County)','Queens':'Queens','Richmond':'Staten Island (Richmond County)'};
function NAMEST(c){return c.state==='NYC'?(BOR[c.name]||c.name)+', NYC':c.name+' County, PA'}
function zoneTxt(z){return z==='past'?'past the county tipping point':z==='zone'?'in the county tipping zone':'below the county tipping zone'}
function f3(x){return x==null?'n/a':x.toFixed(3)}
function f2(x){return x==null?'n/a':x.toFixed(2)}
function fint(x){return Math.round(x).toLocaleString('en-US')}
function today(){return new Date().toISOString().slice(0,10)}
function fire(el,types){types.forEach(function(t){el.dispatchEvent(new Event(t,{bubbles:true}))})}
function areaOf(f){var c=BYF[String(f)];return c&&c.state==='NYC'?'NYC':'PA'}
function countyOptionsArea(area,sel){return CO.filter(function(c){return (c.state==='NYC'?'NYC':'PA')===area}).map(function(c){return '<option value="'+c.fips+'"'+(String(c.fips)===sel?' selected':'')+'>'+esc(c.state==='NYC'?(BOR[c.name]||c.name):c.name+' County')+'</option>'}).join('')}
var GRP={};C.forEach(function(c){var a=c.state==='NYC'?'NYC':'PA';(GRP[a]=GRP[a]||[]).push(c)});
Object.keys(GRP).forEach(function(a){GRP[a].sort(function(x,y){return y.stod-x.stod});GRP[a].forEach(function(c,i){c.rk_grp=i+1})});
function countyOptions(sel){return CO.map(function(c){return '<option value="'+c.fips+'"'+(String(c.fips)===sel?' selected':'')+'>'+esc(NAMEST(c))+'</option>'}).join('')}
var DEFAULT_CTY='42003';
var INC_MID={8:12500,7:30000,6:42500,5:62500,4:87500,3:125000,2:175000,1:200000};
var NA_PUBLIC='The Housing Agency prediction and the homelessness-flag baseline are not shown here. They were trained on people who had already contacted an agency, so they cannot be applied to the public.';

/* ================= 1. HOUSEHOLD APP ================= */
function ctyCard(c){
 return '<div class="v16-cty"><h4>'+(c.state==='NYC'?'Borough':'County')+' HSAN score: '+esc(NAMEST(c))+' <span class="i14-tag">'+(c.state==='NYC'?'borough':'county')+' level, not you</span></h4>'+
 '<div class="v16-big"><b>'+f3(c.stod)+'</b><span class="note"> '+(c.state==='NYC'?'borough':'county')+' probability of being a high eviction-filing county in 2025 (0 to 1)</span></div>'+
 '<ul class="i14-facts"><li>Rank: <b>#'+c.rk_stod+' of '+N+'</b> places in the combined list (1 = highest)</li><li>Rank within '+(c.state==='NYC'?'New York City (5 boroughs)':'Pennsylvania (63 counties)')+': <b>#'+c.rk_grp+' of '+GRP[c.state==='NYC'?'NYC':'PA'].length+'</b></li><li>Tipping zone: <b>'+zoneTxt(c.tip.zone)+'</b></li><li>Eviction filings in 2024: <b>'+f2(c.rate[5])+'</b> per 100 renter households (high-filing cutoff '+f2(D.cut24)+')</li></ul>'+
 '<p class="note"><b>What it is:</b> the HSAN score for this '+(c.state==='NYC'?'borough':'county')+', from the STGNN (spatio-temporal graph neural network) combined with opinion dynamics. It is the same for everyone in the county and does not change with your answers. It is not a score for you, and it is not a prediction of homelessness.</p></div>'}
var top=$('v17-app-top'),bot=$('v17-app-bottom');
if(top){
 top.innerHTML='<div class="card v17-app"><h2 style="margin-top:0">Household app: your household score and Yes or No answer</h2>'+
 '<p class="lead">Answer a few questions below to see your <b>household HSAN score</b> and a Yes or No answer on whether your household could face housing insecurity. The <b>HSAN score of your county or borough</b> is at the end of the page. Then see resources and agencies, and, if you choose, prepare a summary to share. Nothing you enter is stored or sent. Results are screening information, not a decision, and a trained person should review any result.</p>'+
 '<h3 style="margin-bottom:4px">Where do you live?</h3><div class="grid g2"><div><label for="v17-area" style="font-weight:bold;display:block">Step 1: Pennsylvania or New York City</label><select id="v17-area" style="max-width:340px"><option value="PA" selected>Pennsylvania (63 counties)</option><option value="NYC">New York City (5 boroughs)</option></select></div>'+
 '<div><label for="v17-co" style="font-weight:bold;display:block" id="v17-co-lab">Step 2: Your county</label><select id="v17-co" style="max-width:340px">'+countyOptionsArea('PA',DEFAULT_CTY)+'</select></div></div>'+
 '<p class="note">Pennsylvania and New York City are kept separate because their data, housing rules and courts differ. Your place sets the county card (shown at the end of this page), the resource links and the share summary only. It is not used in your household score.</p>'+
 '<div id="v17-cty" style="margin-top:10px" aria-live="polite"></div></div>';
 var cs=$('v17-co');function showC(){$('v17-cty').innerHTML=ctyCard(BYF[cs.value]);if(window.V17&&window.V17.onCounty)window.V17.onCounty()}
 var ar=$('v17-area');
 ar.addEventListener('change',function(){var a=ar.value;cs.innerHTML=countyOptionsArea(a,'');$('v17-co-lab').textContent=a==='NYC'?'Step 2: Your borough':'Step 2: Your county';cs.selectedIndex=0;showC();if(window.V17&&window.V17.onArea)window.V17.onArea()});
 cs.addEventListener('change',showC);showC();
}
window.V17={};

/* ---- share mock-up (design only) ---- */
/* ---- resources and agencies (rule-based; all links checked to load, Dec 2026) ---- */
function ordv(n){var m=n%100,u=n%10;return n+((m>=11&&m<=13)?'th':u===1?'st':u===2?'nd':u===3?'rd':'th')}
var RES={
 PA:{
  energy:[['Pennsylvania LIHEAP (help with heating bills), PA Department of Human Services','https://www.pa.gov/agencies/dhs/resources/liheap'],['COMPASS: apply online for LIHEAP, SNAP and other benefits','https://www.compass.state.pa.us/'],['Weatherization Assistance Program (U.S. Department of Energy), lowers energy bills','https://www.energy.gov/cmei/scep/wap/weatherization-assistance-program']],
  rent:[['Pennsylvania Housing Finance Agency (PHFA): renter assistance','https://www.phfa.org/renters/'],['HUD rental assistance programs','https://www.hud.gov/topics/rental_assistance'],['Find a HUD-approved housing counselor (CFPB)','https://www.consumerfinance.gov/find-a-housing-counselor/']],
  skills:[['PA CareerLink: job search, training and career services','https://www.pacareerlink.pa.gov/'],['CareerOneStop (U.S. Department of Labor): training and job tools','https://www.careeronestop.org/']],
  food:[['COMPASS: apply for SNAP (food benefits)','https://www.compass.state.pa.us/']],
  agencies:[['Pennsylvania Department of Human Services (county assistance offices, COMPASS)','https://www.pa.gov/agencies/dhs'],['Pennsylvania Housing Finance Agency (PHFA)','https://www.phfa.org/'],['Local public housing agencies (HUD contact list)','https://www.hud.gov/program_offices/public_indian_housing/pha/contacts']]},
 NYC:{
  energy:[['NYC HRA Energy Assistance (HEAP: heating and cooling help)','https://www.nyc.gov/site/hra/help/energy-assistance.page'],['Weatherization Assistance Program (U.S. Department of Energy), lowers energy bills','https://www.energy.gov/cmei/scep/wap/weatherization-assistance-program']],
  rent:[['NYC HRA Rental Assistance','https://www.nyc.gov/site/hra/help/rental-assistance.page'],['NYC Homebase (help to stay in your home and avoid shelter)','https://www.nyc.gov/site/dhs/prevention/homebase.page'],['HUD rental assistance programs','https://www.hud.gov/topics/rental_assistance'],['Find a HUD-approved housing counselor (CFPB)','https://www.consumerfinance.gov/find-a-housing-counselor/']],
  skills:[['NYC Small Business Services: Workforce1 Career Centers (free job services)','https://www.nyc.gov/site/sbs/careers/careers.page'],['New York State Department of Labor career centers','https://dol.ny.gov/career-centers'],['CareerOneStop (U.S. Department of Labor): training and job tools','https://www.careeronestop.org/']],
  food:[['ACCESS HRA: apply for SNAP and other NYC benefits','https://a069-access.nyc.gov/accesshra/']],
  agencies:[['NYC Human Resources Administration (HRA)','https://www.nyc.gov/site/hra/index.page'],['NYC Department of Social Services: Homebase','https://www.nyc.gov/site/dhs/prevention/homebase.page'],['NYC Housing Preservation and Development (HPD)','https://www.nyc.gov/site/hpd/index.page'],['Local public housing agencies (HUD contact list)','https://www.hud.gov/program_offices/public_indian_housing/pha/contacts']]}};
var RLAB={energy:'Electricity and heating bills',rent:'Rental assistance and housing counseling',skills:'Skills, training and jobs',food:'Food benefits'};
function curArea(){var c=BYF[$('v17-co')?$('v17-co').value:DEFAULT_CTY];return c&&c.state==='NYC'?'NYC':'PA'}
function flagList(){var f=[],L=window.HH_LAST,g=function(id){var v=parseFloat(ans(id));return isNaN(v)?null:v};
 var n=needs(),pct=L?L.pct:null,exp=g('EXPNS_DIF'),inc=g('INCOME');
 if(n.indexOf('utilities')>=0)f.push('energy');
 if((pct!=null&&pct>=70)||(exp!=null&&exp>=3))f.push('rent');
 if(g('ANYWORK')===1||g('WRKLOSSRV')===1||(inc!=null&&inc>=7))f.push('skills');
 if(n.indexOf('food')>=0)f.push('food');
 return f}
window.V17.flags=flagList;
function renderScores(){var h=$('v17-scores');if(!h)return;var c=BYF[$('v17-co').value],L=window.HH_LAST,nyc=c.state==='NYC';
 h.innerHTML='<div class="card v17-app"><h3 style="margin-top:0">Your household HSAN score</h3>'+
 '<div class="card green"><h4 style="margin-top:0">Household HSAN score <span class="i14-tag">household level</span></h4><div class="v16-big"><b>'+(L?ordv(L.pct)+' percentile':'n/a')+'</b></div><p class="note">How closely your answers match renters who were behind on rent, among Pennsylvania and New York renters ('+(L?L.answered+' of '+L.total+' items answered':'')+'). Lookalike model on public Census Household Pulse data. Higher means more like renters behind on rent. It is not a diagnosis or a decision.</p></div>'+
 '<p class="note">The '+(nyc?'borough':'county')+' HSAN score is a different model at a different level. It is shown at the end of this page and should not be compared with the household score.</p></div>'}
function linkList(a){return '<ul>'+a.map(function(x){return '<li><a href="'+x[1]+'" target="_blank" rel="noopener noreferrer">'+esc(x[0])+'</a></li>'}).join('')+'</ul>'}
function renderRes(){var h=$('v17-res'),g=$('v17-agc');if(!h)return;var A=curArea(),R=RES[A],fl=flagList();
 h.innerHTML='<div class="card v17-app"><h3 style="margin-top:0">Step 2. Resources for '+(A==='NYC'?'New York City':'Pennsylvania')+'</h3>'+
 '<p class="note">Links open official program pages in a new tab. Items marked "suggested" match your answers by simple rules: energy-bill questions answered "some months" or more; household score at or above the 70th percentile or expenses "somewhat difficult" or worse (rental help); no paid work, lost work income or income under $35,000 (skills); food "sometimes not enough" or worse. All categories stay visible. Eligibility and funds vary, so confirm on each site.</p>'+
 ['energy','rent','skills','food'].map(function(k){var on=fl.indexOf(k)>=0;return '<div style="margin:8px 0;padding:8px 10px;border:1px solid #cfe0cf;border-radius:8px'+(on?';background:#f0fdf4':'')+'"><h4 style="margin:0 0 4px">'+RLAB[k]+(on?' <span class="i14-tag">suggested for your answers</span>':'')+'</h4>'+linkList(R[k])+'</div>'}).join('')+'</div>';
 g.innerHTML='<div class="card v17-app"><h3 style="margin-top:0">Step 3. Agencies you can contact</h3><p class="note">Official agency sites for your area. Contact the agency directly to apply. The summary in Step 4 is optional and comes after these links.</p>'+linkList(R.agencies)+'</div>';
 var sel=$('v17-ag');if(sel){var old=sel.value;sel.innerHTML=R.agencies.map(function(x){return '<option>'+esc(x[0])+'</option>'}).join('')}}
function renderAll(){renderScores();renderRes()}
document.addEventListener('hh-render',renderAll);
$('v17-co').addEventListener('change',renderAll);$('v17-area').addEventListener('change',renderAll);
setTimeout(renderAll,0);

function ans(id){var e=$('hh-'+id);return e?e.value:''}
function ansText(id){var e=$('hh-'+id);return(e&&e.value!=='')?e.selectedOptions[0].text:''}
function needs(){var n=[],fs=parseFloat(ans('CURFOODSUF')),en=parseFloat(ans('ENERGY')),tp=parseFloat(ans('HSE_TEMP'));
 if(fs>=3)n.push('food');if(en>=3||tp>=3)n.push('utilities');return n}
if(bot){
 bot.innerHTML='<div id="v17-scores"></div><div id="v17-res"></div><div id="v17-agc"></div>'+'<div class="card v17-share" id="v17-share"><h3 style="margin-top:0">Step 4. Share a summary with an agency (design mock-up, not connected)</h3>'+
 '<div class="warn"><b>Design only.</b> Nothing is sent or stored, and no agency is connected. A real version needs informed consent, a secure transfer, an agreement with each agency, and the data-use approval, which is still pending.</div>'+
 '<p class="lead">Idea: a household that wants help can choose to pass a short summary to an agency, so staff do not start from zero. The household stays in control of what is shared.</p>'+
 '<div class="grid g2"><div><h4>Step 1. Consent</h4>'+
 '<label class="chk"><input type="checkbox" class="v17-cons"><span>I choose to share the items I select below with an agency.</span></label>'+
 '<label class="chk"><input type="checkbox" class="v17-cons"><span>I understand that agency staff will review it and that it is not a decision about help.</span></label>'+
 '<label class="chk"><input type="checkbox" class="v17-cons"><span>I understand that I can ask to withdraw it.</span></label>'+
 '<h4>Step 2. Agency</h4><select id="v17-ag" aria-label="Agency"></select><p class="note">The list follows your area. No agency is connected; this only shows how the choice would look.</p></div>'+
 '<div><h4>Step 3. Choose what to share</h4>'+
 '<label class="chk"><input type="checkbox" id="v17-s-co" checked><span>County</span></label>'+
 '<label class="chk"><input type="checkbox" id="v17-s-hh" checked><span>Household size</span></label>'+
 '<label class="chk"><input type="checkbox" id="v17-s-inc" checked><span>Income band (last year)</span></label>'+
 '<label class="chk"><input type="checkbox" id="v17-s-nd" checked><span>Needs I reported (food, utilities)</span></label>'+
 '<label class="chk"><input type="checkbox" id="v17-s-sc"><span>My household HSAN score (percentile and items answered)</span></label>'+
 '<label class="chk"><input type="checkbox" id="v17-s-rs"><span>Resource types suggested for my answers</span></label>'+
 '<p class="note">Not shareable here: names, addresses, phone numbers, race, ethnicity, gender, age, veteran status or language.</p></div></div>'+
 '<p><button class="act" id="v17-prep" type="button" disabled>Prepare the summary (preview only)</button> <span id="v17-prep-msg" class="note">Tick all three consent boxes first.</span></p>'+
 '<label for="v17-out" style="font-weight:bold">Exactly what would be shared</label><textarea id="v17-out" rows="12" readonly style="width:100%;font-family:monospace;font-size:12px" placeholder="The preview appears here."></textarea>'+
 '<p><button class="act" id="v17-copy" type="button" disabled>Copy the preview</button> <span id="v17-copy-msg" class="note"></span></p>'+
 '<p class="note">In this mock-up, the handoff is copy and paste: staff can paste the preview into the Agency case view loader. A real version would use a secure channel and would log consent. Contact history, rent, months behind and notices are never part of this summary; staff enter those themselves.</p></div>';
 var cons=[].slice.call(bot.querySelectorAll('.v17-cons')),prep=$('v17-prep'),out=$('v17-out'),cp=$('v17-copy');
 function gate(){var ok=cons.every(function(c){return c.checked});prep.disabled=!ok;$('v17-prep-msg').textContent=ok?'Ready. Nothing leaves this page.':'Tick all three consent boxes first.';if(!ok){out.value='';cp.disabled=true}}
 cons.forEach(function(c){c.addEventListener('change',gate)});
 function build(){
  var c=BYF[$('v17-co').value],o={type:'hsan_household_share_draft_v0',status:'design mock-up; unverified self-report; not sent anywhere',created:today(),
   consent:{share_with_agency:true,reviewed_by_staff_acknowledged:true,can_withdraw_acknowledged:true}};
  if($('v17-s-co').checked){o.area=c.state==='NYC'?'New York City':'Pennsylvania';o.county={fips:String(c.fips),name:NAMEST(c)}}
  if($('v17-s-hh').checked){var hv=ans('THHLD_NUMPER');o.household_size=hv===''?null:parseInt(hv,10)}
  if($('v17-s-inc').checked){var iv=ans('INCOME');o.income_band_last_year=iv===''?null:{code:parseInt(iv,10),label:ansText('INCOME')}}
  if($('v17-s-nd').checked)o.self_reported_needs=needs();
  if($('v17-s-sc').checked){var L=window.HH_LAST;o.screening=L?{percentile_among_PA_NY_renters:L.pct,items_answered:L.answered,items_total:L.total,note:'household-level lookalike score from public survey data; not the county HSAN score; not a decision'}:null}
  if($('v17-s-rs').checked)o.suggested_resource_types=window.V17.flags?window.V17.flags():[]
  return o}
 prep.addEventListener('click',function(){out.value=JSON.stringify(build(),null,2);cp.disabled=false;window.V17.last=out.value;$('v17-copy-msg').textContent=''});
 cp.addEventListener('click',function(){out.select();var ok=false;try{ok=document.execCommand('copy')}catch(e){}
  if(!ok&&navigator.clipboard){navigator.clipboard.writeText(out.value).then(function(){$('v17-copy-msg').textContent='Copied.'});return}
  $('v17-copy-msg').textContent=ok?'Copied.':'Select the text and copy it.'});
 document.addEventListener('hh-render',function(){if(out.value){out.value='';cp.disabled=true;$('v17-copy-msg').textContent='Answers changed. Prepare the summary again.'}});
 $('v17-area').addEventListener('change',function(){$('v17-co').dispatchEvent(new Event('change'))});
 $('v17-co').addEventListener('change',function(){if(out.value){out.value='';cp.disabled=true;$('v17-copy-msg').textContent='County changed. Prepare the summary again.'}});
 gate();
 /* v18: the full county card moves to the end of the Household page */
 var ctyEnd=$('v17-cty');if(ctyEnd){ctyEnd.className='card v17-app';ctyEnd.style.marginTop='14px';bot.appendChild(ctyEnd)}
}

/* ================= 2. AGENCY CASE VIEW ================= */
var ind=$('p-ind');
if(ind){
 var lc=document.createElement('details');lc.className='card v17-load';lc.id='v17-load-card';
 lc.innerHTML='<summary><b>Optional: load a household summary shared from the Household app</b> (design mock-up)</summary>'+
 '<p class="note">In a real version this would arrive through a secure channel after the household gave consent. Here you paste the preview text. Loaded items are unverified self-report: confirm each one with the household. Contact history, rent, months behind, notices and referral types are not part of the summary and stay as staff enter them.</p>'+
 '<label for="v17-paste" style="font-weight:bold">Paste the shared summary</label><textarea id="v17-paste" rows="6" style="width:100%;font-family:monospace;font-size:12px" placeholder="Paste the preview text from the Household app."></textarea>'+
 '<p><button class="act" id="v17-load" type="button">Load into the intake form</button> <button class="act sec" id="v17-latest" type="button">Use the latest preview from the Household app</button></p>'+
 '<div id="v17-load-msg" role="status" aria-live="polite"></div>';
 var grid=ind.querySelector('.i14-grid');if(grid)ind.insertBefore(lc,grid);else ind.appendChild(lc);
 function setv(id,v){var e=$(id);if(!e)return false;e.value=String(v);fire(e,['input','change']);return true}
 function setc(id,b){var e=$(id);if(!e)return false;e.checked=b;fire(e,['input','change']);return true}
 function load(txt){
  var m=$('v17-load-msg'),o;
  try{o=JSON.parse(txt)}catch(e){m.innerHTML='<div class="warn">That text is not a valid summary. Paste the whole preview, from the first brace to the last.</div>';return}
  if(!o||o.type!=='hsan_household_share_draft_v0'||!o.consent||!o.consent.share_with_agency){m.innerHTML='<div class="warn">Not loaded: this is not a household summary with consent recorded.</div>';return}
  var done=[],skipped=[];
  if(o.county&&BYF[o.county.fips]){setv('i-co',o.county.fips);done.push('County: '+esc(o.county.name))}else skipped.push('county');
  if(o.household_size!=null){var hs=Math.max(1,Math.min(10,o.household_size));setv('ih-hh',hs);done.push('Household size: '+hs+(o.household_size>10?' (10 or more)':''))}else skipped.push('household size');
  if(o.income_band_last_year&&INC_MID[o.income_band_last_year.code]){var mo=Math.round(INC_MID[o.income_band_last_year.code]/12);setv('i-inc',mo);setv('ih-inc',mo);done.push('Monthly income: about $'+fint(mo)+' (middle of the band "'+esc(o.income_band_last_year.label)+'"'+(o.income_band_last_year.code===8?'; half of $25,000 used for the lowest band':'')+')')}else skipped.push('income');
  if(o.self_reported_needs){var nd=o.self_reported_needs;setc('ih-nf',nd.indexOf('food')>=0);setc('ih-nu',nd.indexOf('utilities')>=0);done.push('Needs ticked: '+(nd.length?nd.map(esc).join(', '):'none beyond housing'))}else skipped.push('needs');
  var sc=o.screening?'<li>Household screening result in the summary: '+o.screening.percentile_among_PA_NY_renters+'th percentile, '+o.screening.items_answered+' of '+o.screening.items_total+' items answered. It is shown here for information only and is not used in any score on this tab.</li>':'';
  m.innerHTML='<div class="card green"><b>Loaded (unverified, self-reported).</b> Staff must confirm each item with the household.<ul><li>'+done.join('</li><li>')+'</li>'+sc+'</ul>'+(skipped.length?'<p class="note">Not in the summary: '+skipped.join(', ')+'.</p>':'')+'</div>'}
 $('v17-load').addEventListener('click',function(){load($('v17-paste').value)});
 $('v17-latest').addEventListener('click',function(){if(!window.V17.last){$('v17-load-msg').innerHTML='<div class="warn">No preview yet. Prepare one in the Household app (tab 1) first.</div>';return}$('v17-paste').value=window.V17.last;load(window.V17.last)});
 /* case log moves here from the old Agency tab */
 var lg=$('lg-card');if(lg){lg.style.marginTop='24px';ind.appendChild(lg)}
}

/* ================= 3. COUNTY DASHBOARD: grant-writing summary ================= */
var ag=$('p-ag');
var GS='Legal Services Corporation Civil Court Data Initiative eviction filings; Census SAIPE; CDC Social Vulnerability Index 2022; BLS Local Area Unemployment Statistics; HUD Fair Market Rents; Zillow ZORI rent index';
if(ag){
 var gb=document.createElement('div');gb.className='card v17-grant';gb.id='v17-grant';
 gb.innerHTML='<h3 style="margin-top:0">Grant-writing summary: county evidence in one table</h3>'+
 '<p class="lead">For managers and grant writers. County-level public data only; no person-level data are used here.</p>'+
 '<div class="warn"><b>What the county HSAN score means.</b> It is the probability that a county is a high eviction-filing county in 2025 (filing rate above '+f2(D.cut24)+' per 100 renter households). It is not a count of people who are or will be homeless. Agency service counts (people served) are not included; add your own agency data in the application text.</div>'+
 '<div class="grid g2"><div><label for="v17-g-sel" style="font-weight:bold">Pick counties (Ctrl or Cmd click for several)</label><select id="v17-g-sel" multiple size="7" style="width:100%">'+countyOptions('')+'</select><p class="note">If none are picked, the table shows the top counties by county HSAN score for the filters at right.</p></div>'+
 '<div><label for="v17-g-st" style="font-weight:bold">State filter (when none are picked)</label><select id="v17-g-st"><option value="">All (PA and NYC)</option><option value="PA">Pennsylvania counties</option><option value="NYC">NYC boroughs</option></select>'+
 '<label for="v17-g-n" style="font-weight:bold;margin-top:8px;display:block">How many (when none are picked)</label><select id="v17-g-n"><option>5</option><option selected>10</option><option>20</option><option value="999">All</option></select>'+
 '<p style="margin-top:10px"><button class="act" id="v17-g-csv" type="button">Download table (CSV)</button></p></div></div>'+
 '<div class="scroll" id="v17-g-tab"></div>'+
 '<h4>Copy-ready text</h4><textarea id="v17-g-txt" rows="14" readonly style="width:100%;font-size:13px"></textarea>'+
 '<p><button class="act" id="v17-g-copy" type="button">Copy the text</button> <span id="v17-g-msg" class="note"></span></p>'+
 '<p class="note">Check every number against the table and local data before it goes into an application. Research prototype; not validated for funding decisions.</p>';
 var h2=ag.querySelector('h2');if(h2&&h2.nextSibling)ag.insertBefore(gb,h2.nextSibling);else ag.insertBefore(gb,ag.firstChild);
 var ROWS=[];
 function pick(){
  var s=[].slice.call($('v17-g-sel').selectedOptions).map(function(o){return BYF[o.value]});
  if(s.length)return s.sort(function(a,b){return a.rk_stod-b.rk_stod});
  var st=$('v17-g-st').value,n=parseInt($('v17-g-n').value,10);
  return C.filter(function(c){return !st||c.state===st}).sort(function(a,b){return a.rk_stod-b.rk_stod}).slice(0,n)}
 function render(){
  var P=pick();ROWS=P;
  var t='<table><thead><tr><th>County</th><th>County HSAN score</th><th>Rank (of '+N+')</th><th>Tipping zone</th><th>2024 filings per 100 renter households</th><th>Renter households</th><th>Poverty rate</th><th>D1</th><th>D2</th><th>D3</th><th>D4</th><th>D5</th></tr></thead><tbody>';
  P.forEach(function(c){t+='<tr><td><b>'+esc(NAMEST(c))+'</b></td><td class="n"><b>'+f3(c.stod)+'</b></td><td class="n">#'+c.rk_stod+'</td><td>'+zoneTxt(c.tip.zone)+'</td><td class="n">'+f2(c.rate[5])+'</td><td class="n">'+fint(c.renters)+'</td><td class="n">'+c.pov.toFixed(1)+'%</td>'+['D1','D2','D3','D4','D5'].map(function(k){return '<td class="n">'+f3(c.dom[k])+'</td>'}).join('')+'</tr>'});
  t+='</tbody></table><p class="note">D1 to D5 are the five county domain scores (0 to 1; higher = more pressure): D1 economic vulnerability, D2 housing quality and environment, D3 social safety net and employment, D4 rental market pressure, D5 eviction and instability history. County HSAN score = STGNN + opinion dynamics. Sources: '+esc(GS)+'.</p>';
  $('v17-g-tab').innerHTML=t;
  var L=[];
  P.forEach(function(c){L.push(NAMEST(c)+': county HSAN score '+f3(c.stod)+' (rank #'+c.rk_stod+' of '+N+'), the modeled probability of being a high eviction-filing county in 2025. Eviction filings in 2024 were '+f2(c.rate[5])+' per 100 renter households ('+f2(c.rate[5]/D.cut24)+' times the high-filing cutoff of '+f2(D.cut24)+'), across '+fint(c.renters)+' renter households; the poverty rate is '+c.pov.toFixed(1)+'%. The county is '+zoneTxt(c.tip.zone)+'.')});
  L.push('','Method and limits: the county HSAN score comes from a spatio-temporal graph neural network (STGNN) combined with opinion dynamics, on a graph of Pennsylvania counties and NYC boroughs. Test AUC was 0.959 (0.91 to 1.00) in the earlier structural-proxy run. The label is a high eviction-filing year, a proxy for housing insecurity; it is not a count of homeless people. This is a research prototype.','Sources: '+GS+'.');
  $('v17-g-txt').value=L.join('\n')}
 ['v17-g-sel','v17-g-st','v17-g-n'].forEach(function(i){$(i).addEventListener('change',render)});
 $('v17-g-copy').addEventListener('click',function(){var t=$('v17-g-txt');t.select();var ok=false;try{ok=document.execCommand('copy')}catch(e){}
  if(!ok&&navigator.clipboard){navigator.clipboard.writeText(t.value).then(function(){$('v17-g-msg').textContent='Copied.'});return}
  $('v17-g-msg').textContent=ok?'Copied.':'Select the text and copy it.'});
 $('v17-g-csv').addEventListener('click',function(){
  var H=['county','state','county_hsan_score','rank','tipping_zone','filings_per_100_renter_households_2024','renter_households','poverty_rate_pct','D1','D2','D3','D4','D5'];
  var r=[H.join(',')];ROWS.forEach(function(c){r.push([JSON.stringify(NAMEST(c)),c.state,f3(c.stod),c.rk_stod,c.tip.zone,f2(c.rate[5]),Math.round(c.renters),c.pov.toFixed(1),f3(c.dom.D1),f3(c.dom.D2),f3(c.dom.D3),f3(c.dom.D4),f3(c.dom.D5)].join(','))});
  var b=new Blob([r.join('\n')],{type:'text/csv'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='hsan_county_summary.csv';document.body.appendChild(a);a.click();document.body.removeChild(a)});
 render();
}

/* ================= 4. DEVELOPER: section 14 ================= */
var dv=$('p-dev');
if(dv){dv.insertAdjacentHTML('beforeend','<hr style="margin:28px 0"><h3 id="sec-v17-dev">14. Tab structure in v17: who each tab is for, and two limits</h3>'+
 '<div class="card"><table><thead><tr><th>Tab</th><th>Who</th><th>What it shows</th></tr></thead><tbody>'+
 '<tr><td>1. Household app (public)</td><td>A person or household</td><td>Own answers and a household HSAN score (lookalike model, public Census Household Pulse Survey data), county or borough HSAN card, resources and agency links by area (Pennsylvania or New York City), and a design mock-up of sharing a summary with an agency.</td></tr>'+
 '<tr><td>2. Agency case view (staff)</td><td>Agency staff</td><td>Situation score, Housing Agency prediction, homelessness-flag baseline, human sign-off, case log. Optional loader for a shared household summary (mock-up).</td></tr>'+
 '<tr><td>3. County dashboard</td><td>Managers, grant writers</td><td>County HSAN score, rank, tipping zone, eviction-filing evidence, five domain scores, county tools, and a grant-writing summary table with copy-ready text.</td></tr>'+
 '<tr><td>4. Developer</td><td>Researchers</td><td>Methods, results, audits.</td></tr></tbody></table></div>'+
 '<h4>Limit 1: person-level agency predictions cannot be used in the public app</h4><p>The Housing Agency prediction and the homelessness-flag baseline were trained on people who had already contacted the Pennsylvania agency, and their main inputs are agency contact history. A member of the public has no such history, so these models do not apply and are not shown in the Household app. The Household app shows only the household HSAN score from the person\'s own answers (a different model, trained on public survey data), the county or borough HSAN card, resource links and the share mock-up.</p>'+
 '<h4>Limit 2: the app-to-agency link is a design mock-up</h4><p>The share step only builds a preview text in the browser. Nothing is stored or sent, and no agency is connected. A working link needs informed consent that is recorded, a secure transfer, agreements with each agency, privacy and security review, and the data-use approval for the agency file, which is still pending. Race, ethnicity, gender, age, veteran status and language are never part of the summary.</p>'+
 '<h4>County HSAN score: meaning</h4><p>The county HSAN score is the STGNN + opinion-dynamics output: the probability that a county is a high eviction-filing county in 2025. It is not homelessness and not a person-level score. Agency contact counts by county are not added because the data-use approval is pending.</p>'+
 '<h4>What changed from v16</h4><ul><li>Tab order and names: Individual became Agency case view (second tab); Agency became County dashboard (third tab); the public Household tab became the Household app (first tab and default view).</li><li>Household Pulse lookalike screen is unchanged and now sits in the Household app. The county ranking by horizon and the LSC and sentiment county views moved to the County dashboard.</li><li>The case log moved from the old Agency tab into the Agency case view, next to the sign-off it depends on.</li><li>Household app: location is chosen in two steps (Pennsylvania or New York City, then county or borough); the household result is labeled the household HSAN score and shown next to the county HSAN score; the "what you get / do not get" box was removed; resource links and agency links come before the share step; the validation and subgroup audit moved to Developer section 15.</li><li>No score or model changed.</li></ul>'+
 '<hr style="margin:28px 0"><h3 id="sec-v17-hh">15. Household HSAN score: model, validation and subgroup audit</h3>'+
 '<div class="card"><p><b>What it is.</b> A household-level lookalike model (logistic regression on 11 survey answers) trained on public Census Household Pulse Survey renter responses, 2022 to 2024. The score is the percentile of the household among Pennsylvania and New York renters. The label is self-reported "not caught up on rent". It is not the county HSAN score (STGNN + opinion dynamics), which is validated only at county level. The two are shown side by side in the Household app and their AUCs are not comparable.</p><p><b>Not yet done.</b> A person-level STGNN + opinion-dynamics score would need person-level network and time data that this project does not have; it is not built.</p></div>'+(window.HH_VALID?window.HH_VALID():''))}
})();
