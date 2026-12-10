/* HSAN PoC v7: individual resilience, history and well-being pilot profile.
   Descriptive only. It does not change the HSAN score. No data are stored or sent. */
(function(){
var host=document.getElementById('p-ind');if(!host)return;
function q(s){return host.querySelector(s)}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
var LIK=['1 Strongly disagree','2 Disagree','3 Neutral','4 Agree','5 Strongly agree'];
function lik(id,label,def){return '<label for="'+id+'">'+label+'</label><select id="'+id+'">'+LIK.map(function(t,i){return '<option value="'+(i+1)+'"'+((i+1)===def?' selected':'')+'>'+t+'</option>'}).join('')+'</select>'}
var ITEMS={
 res:[['p-r1','I usually bounce back quickly after hard times.'],['p-r2','I can find a way through a difficult situation.']],
 str:[['p-s1','In the past month, I felt unable to control the important things in my life.'],['p-s2','In the past month, I felt that difficulties were piling up too high to overcome.']],
 pur:[['p-u1','My life has a direction I care about.'],['p-u2','I have goals that give my days meaning.']],
 hap:[['p-h1','I am satisfied with my life as a whole right now.']],
 fam:[['p-f1','I understand the steps of the eviction process and my rights in it.']]};
var html='<div class="card" id="i-prof" style="margin-top:18px"><h2 style="margin-top:0">Individual resilience, history and well-being profile (pilot, new in v7)</h2>'+
'<p class="lead">Some people have moved often or been through eviction before; others are new to the process. Some face the same pressure with more stress, less sense of purpose, or lower life satisfaction. This optional module records those individual factors and shows them as a profile next to the Situation score. <b>It is not part of the score and it predicts nothing yet</b>: no individual-level outcome data exist to fit it, and no validated tipping thresholds were found in the literature.</p>'+
'<div class="grid g2"><div>'+
'<h3 style="margin-top:0">A. Housing history (what has happened)</h3>'+
'<label for="p-mv">Moves in the past 24 months</label><select id="p-mv"><option value="0">0</option><option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="4">4 or more</option></select>'+
'<label for="p-len">Time in the current home</label><select id="p-len"><option value="0">Less than 1 year</option><option value="1">1 to 2 years</option><option value="2">3 to 5 years</option><option value="3">More than 5 years</option></select>'+
'<label class="chk"><input type="checkbox" id="p-n"><span>Has ever received an eviction notice or had a case filed</span></label>'+
'<label class="chk"><input type="checkbox" id="p-e"><span>Has ever been evicted or forced to leave a home</span></label>'+
'<label class="chk"><input type="checkbox" id="p-sh"><span>Has ever stayed in a shelter, outside, or doubled up for lack of housing</span></label>'+
lik('p-f1',ITEMS.fam[0][1],3)+
'<h3>B. Pilot self-report items (1 to 5)</h3><p class="note">Placeholders written for this prototype. A real deployment would use licensed, validated scales (for example the Brief Resilience Scale, the Perceived Stress Scale, a purpose-in-life scale and a life-satisfaction scale) after the license terms are confirmed.</p>'+
'<b>Resilience</b>'+ITEMS.res.map(function(x){return lik(x[0],x[1],3)}).join('')+
'<b style="display:block;margin-top:8px">Stress</b>'+ITEMS.str.map(function(x){return lik(x[0],x[1],3)}).join('')+
'<b style="display:block;margin-top:8px">Sense of purpose</b>'+ITEMS.pur.map(function(x){return lik(x[0],x[1],3)}).join('')+
'<b style="display:block;margin-top:8px">Happiness (life satisfaction)</b>'+ITEMS.hap.map(function(x){return lik(x[0],x[1],3)}).join('')+
'</div><div><div id="p-out"></div><div id="p-recwrap"></div></div></div></div>';
var wrap=document.createElement('div');wrap.innerHTML=html;host.appendChild(wrap.firstChild);

function v(id){return +q('#'+id).value}
function bar(m,hi){var w=Math.round((m-1)/4*100);return '<div style="background:#e5e7eb;border-radius:6px;height:10px;margin:4px 0 2px"><div style="background:'+hi+';height:10px;border-radius:6px;width:'+w+'%"></div></div>'}
function render(){
 var mv=v('p-mv'),len=v('p-len'),n=q('#p-n').checked,e=q('#p-e').checked,sh=q('#p-sh').checked,fam=v('p-f1');
 var hist=[];
 if(mv>=2)hist.push('Two or more moves in 24 months');
 if(n)hist.push('Past eviction notice or filing');
 if(e)hist.push('Past eviction or forced move');
 if(sh)hist.push('Past shelter, outside or doubled-up stay');
 var hc=hist.length;
 var hlabel=hc===0?'No history reported':hc===1?'One history marker':'Repeated instability (2 or more markers)';
 var hcol=hc===0?'#16a34a':hc===1?'#d97706':'#b91c1c';
 var res=(v('p-r1')+v('p-r2'))/2,str=(v('p-s1')+v('p-s2'))/2,pur=(v('p-u1')+v('p-u2'))/2,hap=v('p-h1');
 var dom=[['Resilience (higher is better)',res,'#2e7d32'],['Stress (higher is worse)',str,'#b45309'],['Sense of purpose (higher is better)',pur,'#2e7d32'],['Happiness (higher is better)',hap,'#2e7d32']];
 var rows=dom.map(function(d){return '<tr><td>'+d[0]+'</td><td class="n"><b>'+d[1].toFixed(1)+'</b> / 5'+bar(d[1],d[2])+'</td></tr>'}).join('');
 var fl=[];
 if(str>=4)fl.push('High reported stress (mean 4 or more): offer a stress and well-being resource alongside the housing help. Stress is both a result of housing trouble and a possible cause of more, so treat it as context.');
 if(pur<=2||hap<=2)fl.push('Low reported purpose or life satisfaction (mean 2 or less): consider a warm referral to counseling or peer support; do not treat it as a risk verdict.');
 if(fam<=2&&hc===0)fl.push('New to the process (low familiarity, no history): plain-language guidance on notices, deadlines, court steps and tenant rights, and early legal-aid contact. This is a service-design choice, not a literature finding.');
 if(fam<=2&&hc>=1)fl.push('Has been through housing trouble but reports low understanding of the process: a navigator or counselor session on the current steps may help.');
 if(hc>=2)fl.push('Repeated instability: prior eviction and forced moves are associated with later instability in published studies, so review rental history, record sealing and longer-term housing options with a counselor.');
 if(res<=2&&str>=4)fl.push('Low resilience with high stress together: this is the combination to prioritize for human follow-up. The combination is a design rule, untuned.');
 if(!fl.length)fl.push('No profile flag raised by these answers.');
 q('#p-out').innerHTML='<div class="card green"><h3 style="margin-top:0">Individual profile (descriptive)</h3>'+
 '<p><b style="color:'+hcol+'">'+hlabel+'</b> &nbsp; ('+hc+' of 4 history markers; time in the current home is shown for context only)</p>'+
 (len===0?'<p class="note">Less than a year in the current home.</p>':'')+(hc?'<ul>'+hist.map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul>':'')+
 '<table><tr><th>Domain (mean of items)</th><th class="n">Score</th></tr>'+rows+'<tr><td>Understands the eviction process</td><td class="n"><b>'+fam+'</b> / 5'+bar(fam,'#2e7d32')+'</td></tr></table>'+
 '<p class="note">Scores are simple means of the 1 to 5 answers. No cutoffs come from the literature. The flags below use design thresholds (untuned).</p></div>'+
 '<div class="card" style="margin-top:14px"><h3 style="margin-top:0">Support flags for a human reviewer</h3><ul>'+fl.map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul></div>'+
 '<div class="card" style="margin-top:14px"><h3 style="margin-top:0">Where this comes from</h3><ul>'+
 '<li><b>History.</b> Prior eviction and forced moves are associated with more later instability, not with protective familiarity (Tsai et al., 2021; Cusack &amp; Montgomery, 2017; Glendening &amp; Shinn, 2017).</li>'+
 '<li><b>Stress, resilience, hope.</b> In Housing First, lower perceived stress went with more days stably housed while resilience did not (Durbin et al., 2019); resilience goes with quality of life (Mejia-Lancheros et al., 2021); hope and resilience go with fewer shelter days (Treglia, 2016).</li>'+
 '<li><b>Purpose.</b> Purpose in life is inversely associated with stress (Sutin et al., 2023). Housing gains also raise resilience, so the direction runs both ways.</li></ul>'+
 '<p class="note"><b>Next stage (design idea, not tested):</b> give each person a stress point that sets their own bounded-confidence threshold in the opinion-dynamics layer, once partners supply repeated individual records. Race, ethnicity, gender, veteran status, language and age are never inputs; they are used only to audit outputs.</p></div>';
}

/* ---------- verified referral directory (official pages, checked 2026-11-30) ---------- */
var DIR_DATE='2026-11-30';
var ORG={
 nycRTC:{n:'NYC Right to Counsel (HRA Office of Civil Justice)',u:'https://www.nyc.gov/site/hra/help/legal-services-for-tenants.page',t:'Free legal representation or advice for eligible tenants facing eviction in Housing Court or NYCHA proceedings; the tenant can ask for an attorney at the first court appearance. Eligibility depends on income, household size and case type.'},
 nycHCA:{n:'Housing Court Answers: 718-557-1379 or 212-962-4795 (Mon-Fri, 9am-5pm)',u:'https://www.nycourts.gov/new-york-city-housing-court/universal-access-legal-services-law',t:'Checks eligibility and connects tenants to free legal help. Also: call 311 and ask for the Tenant Helpline.'},
 nyc311:{n:'NYC 311 Tenant Helpline (call 311 and ask for it)',u:'https://www.nyc.gov/site/hra/help/legal-services-for-tenants.page',t:'Questions about a lease, being behind on rent, or tenant rights.'},
 nycRA:{n:'NYC HRA Rental Assistance',u:'https://www.nyc.gov/site/hra/help/rental-assistance.page',t:'Listed under HRA Housing and Prevention Services; check the page for eligibility.'},
 nycHB:{n:'NYC HRA Homebase',u:'https://www.nyc.gov/site/hra/help/homebase.page',t:'Listed under HRA Housing and Prevention Services; check the page for the office that serves the borough.'},
 paLAN:{n:'Pennsylvania Legal Aid Network',u:'https://palegalaid.net/',t:'Statewide network of legal aid programs; use it to find the program that serves the county.'},
 paLH:{n:'PALawHELP (legal information and services, Housing and Shelter: Eviction)',u:'https://www.palawhelp.org/',t:'Plain-language legal information and links to legal services in Pennsylvania.'},
 phl:{n:'Philly Tenant Hotline: 267-443-2500 (Mon-Fri, 8am-6pm)',u:'https://guides.jenkinslaw.org/self-help-landlord-tenant',t:'Philadelphia only. Free housing counselor who can refer to legal services. Philadelphia Right to Counsel covers only some ZIP codes and incomes; the hotline can check.'},
 hud:{n:'HUD-approved housing counseling agencies (online locator, or call 800-569-4287, 8am-8pm ET)',u:'https://www.hudexchange.info/programs/housing-counseling/customer-service-feedback/',t:'Counselors can review rent arrears, budgets and local rental assistance options.'},
 l988:{n:'988 Suicide and Crisis Lifeline: call, text or chat 988',u:'https://988lifeline.org/get-help/',t:'Free and confidential. Offer it if the person is in emotional distress or crisis; it is not a housing service.'}
};
function region(){var sel=q('#i-co');if(!sel)return{r:'PA',f:''};var f=sel.value;return{r:String(f).slice(0,2)==='36'?'NYC':'PA',f:String(f),name:sel.options[sel.selectedIndex]?sel.options[sel.selectedIndex].text:''}}
function chk(id){var e=q(id);return !!(e&&e.checked)}
function S(){
 var rg=region();
 var o={fips:rg.f,county:rg.name,region:rg.r,phl:rg.f==='42101',
  rent:q('#i-rent')?+q('#i-rent').value:null,inc:q('#i-inc')?+q('#i-inc').value:null,beh:q('#i-beh')?+q('#i-beh').value:0,
  not:chk('#i-not'),sum:chk('#i-sum'),job:chk('#i-job'),food:chk('#i-food'),util:chk('#i-util'),cond:chk('#i-cond'),prior:chk('#i-prior'),
  mv:v('p-mv'),len:v('p-len'),hn:chk('#p-n'),he:chk('#p-e'),hsh:chk('#p-sh'),fam:v('p-f1'),
  res:(v('p-r1')+v('p-r2'))/2,str:(v('p-s1')+v('p-s2'))/2,pur:(v('p-u1')+v('p-u2'))/2,hap:v('p-h1')};
 o.hc=(o.mv>=2?1:0)+(o.hn?1:0)+(o.he?1:0)+(o.hsh?1:0);
 return o}
function recs(o){
 var R=[],nyc=o.region==='NYC';
 if(o.sum||o.not){R.push({k:'legal',t:o.sum?'Legal help before the court date':'Legal help on the eviction notice',
  why:o.sum?'A court summons or hearing date was reported.':'An eviction or pay-or-quit notice was reported.',
  orgs:nyc?[ORG.nycRTC,ORG.nycHCA]:(o.phl?[ORG.phl,ORG.paLAN,ORG.paLH]:[ORG.paLAN,ORG.paLH])})}
 if(o.beh>=1||o.job||o.util||o.food){R.push({k:'counsel',t:'Housing counseling and rental assistance options',
  why:'Rent arrears, lost income, a utility notice or food bank use was reported.',
  orgs:nyc?[ORG.hud,ORG.nycRA,ORG.nycHB]:[ORG.hud]})}
 if(o.fam<=2){R.push({k:'info',t:'Plain-language guidance on the eviction process and tenant rights',
  why:o.hc===0?'Low understanding of the process and no prior history: new to the process. (Service-design choice, not a literature finding.)':'Low understanding of the process despite prior housing trouble.',
  orgs:nyc?[ORG.nyc311,ORG.nycHCA]:[ORG.paLH]})}
 if(o.hc>=2){R.push({k:'hist',t:'Counselor review of rental history and longer-term housing options',
  why:'Two or more history markers; prior eviction and forced moves are associated with later instability in published studies.',
  orgs:nyc?[ORG.hud,ORG.nycRTC]:[ORG.hud,ORG.paLAN]})}
 if(o.str>=4||o.pur<=2||o.hap<=2){R.push({k:'well',t:'Well-being support offered alongside the housing help',
  why:'High reported stress, or low purpose or life satisfaction (design thresholds, untuned). Context, not a verdict.',
  orgs:[ORG.l988]})}
 return R}
function recHtml(R){
 if(!R.length)return '<p>No specific agency is suggested by these answers. Share general prevention information and a contact for later.</p>';
 return R.map(function(r){return '<div style="margin:0 0 12px"><b>'+esc(r.t)+'</b><div class="note" style="margin:2px 0">Why: '+esc(r.why)+'</div><ul style="margin:4px 0">'+
  r.orgs.map(function(g){return '<li><a href="'+g.u+'" target="_blank" rel="noopener noreferrer">'+esc(g.n)+'</a>. '+esc(g.t)+'</li>'}).join('')+'</ul></div>'}).join('')}

/* ---------- recommendation card with human-review gate (built once) ---------- */
var rw=q('#p-recwrap');
rw.innerHTML='<div class="card" style="margin-top:14px"><h3 style="margin-top:0">Suggested help: DRAFT, pending human review</h3>'+
'<div class="warn" id="p-draftwarn"><b>Human final review is required.</b> These are draft suggestions from simple rules, not decisions. A trained staff member must confirm, edit or reject them before anything is shared with the household. The tool does not decide eligibility, urgency or services.</div>'+
'<div id="p-rec"></div>'+
'<p class="note">Agency details were checked on '+DIR_DATE+' against the official pages linked above. Hours, phone numbers and eligibility change: confirm before referring. Referral to an agency is not a guarantee of service.</p>'+
'<div id="p-rev" style="border-top:1px solid #e5e7eb;margin-top:10px;padding-top:10px"><h3 style="margin:0 0 6px">Human reviewer sign-off</h3>'+
'<div class="row2"><div><label for="p-ri">Reviewer initials</label><input id="p-ri" type="text" maxlength="4" autocomplete="off"></div>'+
'<div><label for="p-rd">Decision</label><select id="p-rd"><option value="accepted">Accept as drafted</option><option value="modified">Accept with changes</option><option value="rejected">Reject: do not use</option></select></div></div>'+
'<label class="chk"><input type="checkbox" id="p-rc"><span>I reviewed the profile and the suggested help for this case and take responsibility for what is shared.</span></label>'+
'<p><button class="act" id="p-copy" type="button" disabled>Copy referral summary</button> <span id="p-revmsg" class="note">Not reviewed: do not share.</span></p></div></div>';
var curR=[];
function revState(){
 var ok=q('#p-rc').checked&&q('#p-ri').value.trim().length>0,dec=q('#p-rd').value;
 q('#p-copy').disabled=!(ok&&dec!=='rejected');
 q('#p-revmsg').textContent=!q('#p-rc').checked?'Not reviewed: do not share.':!q('#p-ri').value.trim()?'Enter reviewer initials.':dec==='rejected'?'Rejected: the suggestions will not be shared.':'Reviewed by '+q('#p-ri').value.trim().toUpperCase()+' ('+(dec==='accepted'?'accepted':'accepted with changes')+').';
 q('#p-draftwarn').style.background=ok&&dec!=='rejected'?'#f0fdf4':'#fffbeb'}
function renderRec(){curR=recs(S());q('#p-rec').innerHTML=recHtml(curR)}
function summary(){
 var o=S();
 var L=['HSAN pilot referral summary (draft reviewed by staff)','County: '+o.county+' ('+o.region+')','History markers: '+o.hc+' of 4; process understanding '+o.fam+'/5',
  'Profile means (1-5): resilience '+o.res.toFixed(1)+', stress '+o.str.toFixed(1)+', purpose '+o.pur.toFixed(1)+', happiness '+o.hap,'','Suggested help:'];
 curR.forEach(function(r){L.push('- '+r.t+' ('+r.why+')');r.orgs.forEach(function(g){L.push('    '+g.n+' '+g.u)})});
 if(!curR.length)L.push('- none suggested');
 L.push('','Reviewed by '+q('#p-ri').value.trim().toUpperCase()+' on '+new Date().toISOString().slice(0,10)+' ('+q('#p-rd').value+').','Not a prediction or eligibility decision. Agency details checked '+DIR_DATE+'; confirm before referring.');
 return L.join('\n')}
q('#p-copy').addEventListener('click',function(){
 var t=summary();
 function done(){q('#p-revmsg').textContent='Summary copied.'}
 if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(done,function(){fb(t);done()})}else{fb(t);done()}
 function fb(x){var a=document.createElement('textarea');a.value=x;document.body.appendChild(a);a.select();try{document.execCommand('copy')}catch(e){}document.body.removeChild(a)}});
function onChange(e){
 var inRev=e.target.closest&&e.target.closest('#p-rev');
 if(!inRev){var c=q('#p-rc');if(c.checked){c.checked=false}}
 if(/^p-/.test(e.target.id||'')||(e.target.closest&&e.target.closest('#i-prof')))render();
 renderRec();revState()}
host.addEventListener('input',onChange);host.addEventListener('change',onChange);
render();renderRec();revState();
window.HSAN7={S:S,recs:recs,recHtml:recHtml,reviewed:function(){return {ok:q('#p-rc').checked&&q('#p-ri').value.trim().length>0,initials:q('#p-ri').value.trim().toUpperCase(),decision:q('#p-rd').value}},suggested:function(){return curR.map(function(r){return r.k})},dirDate:DIR_DATE,ORG:ORG};
})();
