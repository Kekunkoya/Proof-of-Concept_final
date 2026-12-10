(function(){
'use strict';
var D=window.HSAN, C=D.counties.slice(), M=D.metrics, R=M.res;
var $=function(s,r){return (r||document).querySelector(s)};
var f2=function(x){return x==null?'n/a':x.toFixed(2)};
var f3=function(x){return x==null?'n/a':x.toFixed(3)};
var pc=function(x){return x==null?'n/a':Math.round(x*100)+'%'};
var fmt=function(x){return Math.round(x).toLocaleString('en-US')};
var esc=function(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
var NAMEST=function(c){return c.name+(c.state==='NYC'?' (NYC)':' County, PA')};
C.sort(function(a,b){return a.rank-b.rank});

/* ---------- tabs ---------- */
var tabs=[['t-ind','p-ind'],['t-ag','p-ag'],['t-hh','p-hh'],['t-dev','p-dev']];
tabs.forEach(function(t){$('#'+t[0]).addEventListener('click',function(){
 tabs.forEach(function(u){var on=u[0]===t[0];$('#'+u[0]).setAttribute('aria-selected',on);$('#'+u[1]).hidden=!on});
})});

/* ---------- svg helpers ---------- */
function spark(v,w,h){
 var a=v.filter(function(x){return x!=null}); if(a.length<2)return '';
 var mx=Math.max.apply(null,a),mn=0,pts=[];
 v.forEach(function(x,i){if(x==null)return;pts.push([i*(w-4)/(v.length-1)+2,h-2-(x-mn)/(mx-mn||1)*(h-4)])});
 return '<svg width="'+w+'" height="'+h+'" aria-hidden="true"><polyline fill="none" stroke="#16a34a" stroke-width="1.5" points="'+pts.map(function(p){return p[0].toFixed(1)+','+p[1].toFixed(1)}).join(' ')+'"/></svg>';
}
function axisBox(w,h,l,b,t,r,xl,yl){
 var s='<rect x="'+l+'" y="'+t+'" width="'+(w-l-r)+'" height="'+(h-t-b)+'" fill="none" stroke="#cbd5e1"/>';
 s+='<text x="'+(l+(w-l-r)/2)+'" y="'+(h-4)+'" text-anchor="middle" font-size="11" fill="#6b7280">'+xl+'</text>';
 s+='<text transform="rotate(-90)" x="'+(-(t+(h-t-b)/2))+'" y="13" text-anchor="middle" font-size="11" fill="#6b7280">'+yl+'</text>';
 return s;
}
function rocSvg(){
 var w=380,h=320,l=42,b=36,t=10,r=10,pw=w-l-r,ph=h-t-b,cols={Persistence:'#6b7280','Rule screen':'#a16207',LR:'#14532d',GB:'#16a34a',RF:'#65a30d','STGNN':'#7c3aed','STGNN + OD':'#dc2626'};
 var s='<svg viewBox="0 0 '+w+' '+h+'" width="100%" role="img" aria-label="ROC curves for the test period">'+axisBox(w,h,l,b,t,r,'False positive rate','True positive rate');
 s+='<line x1="'+l+'" y1="'+(t+ph)+'" x2="'+(l+pw)+'" y2="'+t+'" stroke="#cbd5e1" stroke-dasharray="4 3"/>';
 var ly=t+ph-8,k=0;
 Object.keys(M.roc).forEach(function(m){
  var p=M.roc[m].map(function(q){return (l+q[0]*pw).toFixed(1)+','+(t+ph-q[1]*ph).toFixed(1)}).join(' ');
  s+='<polyline fill="none" stroke="'+(cols[m]||'#000')+'" stroke-width="'+(m==='LR'?2.6:1.5)+'" points="'+p+'"/>';
  s+='<text x="'+(l+pw-6)+'" y="'+(ly-k*13)+'" text-anchor="end" font-size="11" fill="'+(cols[m]||'#000')+'">'+m+(R[m]?' '+f3(R[m].auc.v):'')+'</text>';k++;
 });
 return s+'</svg>';
}
function calSvg(){
 var w=380,h=320,l=42,b=36,t=10,r=10,pw=w-l-r,ph=h-t-b;
 var s='<svg viewBox="0 0 '+w+' '+h+'" width="100%" role="img" aria-label="Calibration by predicted-risk quintile">'+axisBox(w,h,l,b,t,r,'Mean predicted probability','Observed share high-filing');
 s+='<line x1="'+l+'" y1="'+(t+ph)+'" x2="'+(l+pw)+'" y2="'+t+'" stroke="#cbd5e1" stroke-dasharray="4 3"/>';
 var cols={LR:'#14532d',GB:'#16a34a',RF:'#65a30d'};
 Object.keys(M.cal).forEach(function(m){
  var p=M.cal[m];
  s+='<polyline fill="none" stroke="'+cols[m]+'" stroke-width="'+(m==='LR'?2.4:1.3)+'" points="'+p.map(function(q){return (l+q[0]*pw).toFixed(1)+','+(t+ph-q[1]*ph).toFixed(1)}).join(' ')+'"/>';
  p.forEach(function(q){s+='<circle cx="'+(l+q[0]*pw).toFixed(1)+'" cy="'+(t+ph-q[1]*ph).toFixed(1)+'" r="3" fill="'+cols[m]+'"/>'});
 });
 s+='<text x="'+(l+8)+'" y="'+(t+14)+'" font-size="11" fill="#14532d">LR (bold), GB, RF; dashed = perfect</text>';
 return s+'</svg>';
}
function aucBars(){
 var names=['Persistence','Rule screen','LR','GB','RF','STGNN','STGNN + OD','STGNN (no edges)','STGNN + OD (no edges)','LR + OD','GB + OD'],w=600,rowh=28,l=150,h=names.length*rowh+30,pw=w-l-60,lo=0.8;
 var s='<svg viewBox="0 0 '+w+' '+h+'" width="100%" role="img" aria-label="AUC with 95% confidence intervals by model">';
 [0.8,0.85,0.9,0.95,1].forEach(function(v){var x=l+(v-lo)/(1-lo)*pw;s+='<line x1="'+x+'" y1="4" x2="'+x+'" y2="'+(h-24)+'" stroke="#eef2f7"/><text x="'+x+'" y="'+(h-10)+'" font-size="11" text-anchor="middle" fill="#6b7280">'+v+'</text>'});
 names.forEach(function(n,i){
  var a=R[n].auc,y=8+i*rowh,x=function(v){return l+(Math.max(v,lo)-lo)/(1-lo)*pw};
  s+='<text x="'+(l-8)+'" y="'+(y+14)+'" text-anchor="end" font-size="12" fill="#1f2937">'+n+'</text>';
  s+='<rect x="'+l+'" y="'+(y+3)+'" width="'+(x(a.v)-l)+'" height="16" fill="'+(n==='LR'?'#14532d':/STGNN|OD/.test(n)?'#a78bfa':'#86efac')+'"/>';
  s+='<line x1="'+x(a.lo)+'" y1="'+(y+11)+'" x2="'+x(a.hi)+'" y2="'+(y+11)+'" stroke="#111" stroke-width="1.5"/><line x1="'+x(a.lo)+'" y1="'+(y+6)+'" x2="'+x(a.lo)+'" y2="'+(y+16)+'" stroke="#111"/><line x1="'+x(a.hi)+'" y1="'+(y+6)+'" x2="'+x(a.hi)+'" y2="'+(y+16)+'" stroke="#111"/>';
  s+='<text x="'+(x(a.hi)+6)+'" y="'+(y+15)+'" font-size="11" fill="#1f2937">'+f3(a.v)+'</text>';
 });
 return s+'</svg>';
}
function groupBars(rows,key,color){
 var w=560,rowh=24,l=150,h=rows.length*rowh+6,pw=w-l-60;
 var s='<svg viewBox="0 0 '+w+' '+h+'" width="100%" role="img" aria-label="'+key+' by group">';
 rows.forEach(function(g,i){var y=3+i*rowh,v=g[key];
  s+='<text x="'+(l-8)+'" y="'+(y+14)+'" text-anchor="end" font-size="12">'+esc(g.group)+'</text>';
  s+='<rect x="'+l+'" y="'+(y+3)+'" width="'+(v==null?0:v*pw)+'" height="14" fill="'+color+'"/>';
  s+='<text x="'+(l+(v==null?0:v*pw)+6)+'" y="'+(y+14)+'" font-size="11">'+(v==null?'n/a':pc(v))+'</text>'});
 return s+'</svg>';
}

/* ---------- INDIVIDUAL ---------- */
var CO=C.slice().sort(function(a,b){return a.name<b.name?-1:1});
var ind=$('#p-ind');
var DN={D1:'D1 Economic vulnerability',D2:'D2 Housing quality and environment',D3:'D3 Social safety net and employment',D4:'D4 Rental market pressure',D5:'D5 Eviction and instability history'};
var clip=function(x){return Math.max(0,Math.min(1,x))};
var money=function(x){return '$'+Math.round(x).toLocaleString('en-US')};
ind.innerHTML='<h2>Agency case view: tipping point, risk score and housing-insecurity prediction</h2>'+
'<p class="lead">Step 1, detect. The Situation score combines the five proposal data domains (EHSI): the county part comes from public data, with the STGNN + opinion-dynamics score as the eviction-history input; the household part comes from what you enter. Skip what you do not know. A screening aid, never a replacement for a caseworker or lawyer.</p>'+
'<div class="grid g2"><div class="card"><h3 style="margin-top:0">Household</h3>'+
'<label for="i-co">County</label><select id="i-co">'+CO.map(function(c){return '<option value="'+c.fips+'">'+esc(NAMEST(c))+'</option>'}).join('')+'</select>'+
'<div class="row2"><div><label for="i-rent">Monthly rent ($)</label><input id="i-rent" type="number" min="0" value="1200"></div><div><label for="i-inc">Monthly income ($)</label><input id="i-inc" type="number" min="0" value="3000"></div></div>'+
'<label for="i-beh">Months behind on rent</label><select id="i-beh"><option value="0">0</option><option value="1">1</option><option value="2">2</option><option value="3">3 or more</option></select>'+
'<label class="chk"><input type="checkbox" id="i-not"><span>Received a pay-or-quit or eviction notice</span></label>'+
'<label class="chk"><input type="checkbox" id="i-sum"><span>Received a court summons or hearing date</span></label>'+
'<label class="chk"><input type="checkbox" id="i-job"><span>Lost a job or major income in the past 3 months</span></label>'+
'<label class="chk"><input type="checkbox" id="i-food"><span>Used a food bank in the past 3 months</span></label>'+
'<label class="chk"><input type="checkbox" id="i-util"><span>Has a utility shutoff notice</span></label>'+
'<label class="chk"><input type="checkbox" id="i-cond"><span>Home in poor condition (mold, heat, pests, repairs refused)</span></label>'+
'<label class="chk"><input type="checkbox" id="i-prior"><span>Prior eviction or shelter stay</span></label>'+
'<label for="i-w" style="margin-top:12px">County share of the score: <span id="i-wv">40</span>% (household share <span id="i-hv">60</span>%)</label><input id="i-w" type="range" min="0" max="80" step="10" value="40">'+
'<p class="note">Move the slider to see how much the public county data versus the household answers drive the score.</p>'+
'</div><div id="i-out"></div></div>';

function ibin(r){var T=D.tipcurve;return r<0.5?T[0]:r<0.75?T[1]:r<0.9?T[2]:r<1?T[3]:r<=1.25?T[4]:T[5]}
function iband(s,tipped){var b=s>=60?'Urgent':s>=45?'High':s>=30?'Moderate':'Low';if(tipped&&(b==='Low'||b==='Moderate'))b='High';return b}
function renderInd(){
 var c=C.filter(function(x){return String(x.fips)===$('#i-co').value})[0];
 var rent=+$('#i-rent').value||0,inc=+$('#i-inc').value||0,burden=inc>0?rent/inc:null,beh=+$('#i-beh').value;
 var on={not:$('#i-not').checked,sum:$('#i-sum').checked,job:$('#i-job').checked,food:$('#i-food').checked,util:$('#i-util').checked,cond:$('#i-cond').checked,prior:$('#i-prior').checked};
 var W=D.domw,cp={D1:c.dom.D1,D2:c.dom.D2,D3:c.dom.D3,D4:c.dom.D4,D5:c.stod};
 var cw=(+$('#i-w').value)/100;$('#i-wv').textContent=Math.round(cw*100);$('#i-hv').textContent=Math.round(100-cw*100);
 var ks=['D1','D2','D3','D4','D5'];
 function hparts(st){var bd=st.inc>0?st.rent/st.inc:null,o=st.on;return {bd:bd,hp:{D1:st.inc>0?clip(1-st.inc*12/c.inc):null,D2:o.cond?1:0,D3:0.5*o.job+0.3*o.food+0.2*o.util,D4:bd!=null?clip(bd/0.6):null,D5:Math.min(1,0.4*st.beh/3+0.25*o.not+0.25*o.sum+0.1*o.prior)}}}
 function calc(st){var h=hparts(st).hp,t=0;ks.forEach(function(k){var cm=h[k]==null?cp[k]:cw*cp[k]+(1-cw)*h[k];t+=100*W[k]*cm});return t}
 function trig(st){return st.beh>=3||st.on.sum||st.on.not}
 var st0={rent:rent,inc:inc,beh:beh,on:on},hh=hparts(st0),hp=hh.hp;
 var score=0,rows='';
 ks.forEach(function(k){
  var comb=hp[k]==null?cp[k]:cw*cp[k]+(1-cw)*hp[k],pts=100*W[k]*comb;score+=pts;
  rows+='<tr><td><b>'+DN[k]+'</b><br><span class="note">'+esc(D.domsrc[k])+'</span></td><td class="n">'+pc(W[k])+'</td><td class="n">'+f3(cp[k])+(k==='D5'?' <span class="note">STGNN + OD</span>':'')+'</td><td class="n">'+(hp[k]==null?'n/a':f2(hp[k]))+'</td><td class="n">'+f2(comb)+'</td><td class="n"><b>'+pts.toFixed(1)+'</b></td></tr>'});
 /* what-if: change in score if one thing changed */
 function cl(o){var r={};for(var k in o)r[k]=o[k];return r}
 function mk(f){var x={rent:rent,inc:inc,beh:beh,on:cl(on)};f(x);return x}
 var WI=[];
 function add(label,present,f){var x=mk(f);var d=calc(x)-score;WI.push({label:label,present:present,d:d,s:calc(x),tp:trig(x)})}
 if(beh<3)add('One more month behind on rent',false,function(x){x.beh=Math.min(3,x.beh+1)});else add('Back to 2 months behind (arrears partly paid)',true,function(x){x.beh=2});
 [['not','Receives a pay-or-quit or eviction notice','Eviction notice withdrawn or resolved'],['sum','Receives a court summons','Court case dismissed or resolved'],['job','Loses a job or major income','Regains a job or income'],['food','Uses a food bank','Stops needing a food bank'],['util','Gets a utility shutoff notice','Utility notice resolved'],['cond','Home falls into poor condition','Home repaired'],['prior','Prior eviction or shelter stay','Prior eviction record removed']].forEach(function(q){
  add(on[q[0]]?q[2]:q[1],on[q[0]],function(x){x.on[q[0]]=!on[q[0]]})});
 if(inc>0){add('Income falls 20%',false,function(x){x.inc=inc*0.8});add('Rent rises 10%',false,function(x){x.rent=rent*1.1});add('Income rises 20%',false,function(x){x.inc=inc*1.2})}
 WI.sort(function(a,b){return Math.abs(b.d)-Math.abs(a.d)});
 var wi='';WI.forEach(function(w){var bb=iband(w.s,w.tp);wi+='<tr><td>'+w.label+'</td><td class="n"><b>'+(w.d>=0?'+':'')+w.d.toFixed(1)+'</b></td><td class="n">'+Math.round(w.s)+'</td><td><span class="band b-'+bb+'">'+bb+'</span></td></tr>'});
 /* tipping triggers */
 var T=[
  ['Trigger','Months behind on rent: 3 or more',beh>=3,beh>=3?'Reached':'Not reached. '+(3-beh)+' more month'+((3-beh)>1?'s':'')+' unpaid would reach it','Ambrey (2025)'],
  ['Trigger','Court summons or hearing date',on.sum,on.sum?'Reached':'Not reached. A filing and summons would reach it','Edwards (2021)'],
  ['Trigger','Eviction or pay-or-quit notice',on.not,on.not?'Reached':'Not reached. A notice would reach it','Design assumption, untuned'],
  ['Pressure','Rent burden 30% or more of income',burden!=null&&burden>=0.3,burden==null?'Income not entered':(burden>=0.3?'Reached ('+pc(burden)+')':'Burden is '+pc(burden)+'. Reached if income falls below '+money(rent/0.3)+' a month (a drop of '+money(Math.max(0,inc-rent/0.3))+')'),'Common 30% threshold'],
  ['Pressure','Job or income loss',on.job,on.job?'Present':'Absent','Toros (2019)'],
  ['Pressure','Food bank use',on.food,on.food?'Present':'Absent','Jadidzadeh & Kneebone (2025)'],
  ['Pressure','Utility shutoff notice',on.util,on.util?'Present':'Absent','Design assumption, untuned'],
  ['Pressure','Prior eviction or shelter stay',on.prior,on.prior?'Present':'Absent','Design assumption, untuned']];
 var tipped=beh>=3||on.sum||on.not,b=iband(score,tipped),sc=Math.round(score);
 var nPress=T.filter(function(t){return t[0]==='Pressure'&&t[2]}).length;
 var pred=tipped?'<b>Likely to experience housing insecurity.</b> An eviction-pathway trigger has been reached.':score>=45?'<b>May experience housing insecurity.</b> Risk score is in the High range and the household is close to a trigger.':score>=30?'<b>Possible.</b> Moderate risk score; monitor and offer prevention information.':'<b>Not indicated now.</b> Low risk score and no trigger reached.';
 var th='';T.forEach(function(t){th+='<tr><td>'+t[0]+'</td><td>'+t[1]+'</td><td>'+(t[2]?'<b>Yes</b>':'<span class="note">No</span>')+'</td><td>'+t[3]+'</td><td class="note">'+t[4]+'</td></tr>'});
 var res=[];
 if(on.sum)res.push('Free legal representation or a right-to-counsel referral before the hearing date');
 if(beh>=1||on.not)res.push('Emergency rental assistance application (arrears and next month)');
 if(on.food||on.job)res.push('Food assistance, workforce or unemployment benefits navigation');
 if(on.util)res.push('Utility hardship program or shutoff protection');
 if(on.cond)res.push('Housing code complaint and tenant-rights guidance');
 if(on.prior)res.push('Housing counselor to review rental history and sealing options');
 if(!res.length)res.push('No urgent action flagged; share prevention information and a contact for later');
 var t=c.tip,bn=ibin(t.ratio);
 var zt=t.zone==='past'?'<b>Past the county tipping point</b>: the 2024 filing rate is at or above the cutoff.':t.zone==='zone'?'<b>In the tipping zone</b> (75-100% of the cutoff): close to crossing.':'<b>Below the tipping zone</b> (under 75% of the cutoff).';
 window.HSAN_SIT={score:score,sc:sc,band:b,tipped:tipped,pred:pred,nPress:nPress,burden:burden,cty:NAMEST(c),zone:c.tip.zone,stod:c.stod,rk:c.rk_stod,n:C.length,cw:cw};
 $('#i-out').innerHTML='<div class="card green"><h3 style="margin-top:0">Situation score (five domains, 0-100)</h3><p><span class="band b-'+b+'">'+b+'</span> &nbsp; <b style="font-size:1.6em">'+sc+'</b> / 100'+(burden!=null?' &nbsp; Rent burden: <b>'+pc(burden)+'</b>':'')+'</p>'+
 '<div style="background:#e5e7eb;border-radius:6px;height:10px;position:relative;margin:6px 0 10px"><div style="background:#16a34a;height:10px;border-radius:6px;width:'+Math.min(100,sc)+'%"></div></div>'+
 '<p>'+pred+'</p>'+'<p>HSAN model (STGNN + opinion dynamics) for '+esc(NAMEST(c))+': <b>'+f3(c.stod)+'</b> probability of being a high-filing county in 2025, rank #'+c.rk_stod+' of '+C.length+'. It is the D5 county input below.</p>'+(tipped&&score<45?'<p class="note">Band raised to High because a tipping trigger is reached, although the weighted score is '+sc+'.</p>':'')+
 '<p class="note">Bands (design assumption, untuned): Low below 30, Moderate 30-44, High 45-59, Urgent 60 or more. Any reached trigger sets the band to at least High.</p></div>'+
 '<div class="card" style="margin-top:14px"><h3 style="margin-top:0">Household tipping point</h3><div class="scroll" style="max-height:none"><table><tr><th>Type</th><th>Marker</th><th>Reached</th><th>Distance to tipping</th><th>Evidence</th></tr>'+th+'</table></div>'+
 '<p class="note">'+(tipped?'At least one trigger is reached: this household is past its tipping point. ':'No trigger reached yet. ')+nPress+' of 5 pressure markers present. Triggers are the steps on the eviction pathway; pressure markers raise the score but are not triggers.</p></div>'+
 '<div class="card" style="margin-top:14px"><h3 style="margin-top:0">What moves this score</h3><div class="scroll" style="max-height:none"><table><tr><th>If this happened (or were resolved)</th><th class="n">Change in points</th><th class="n">New score</th><th>New band</th></tr>'+wi+'</table></div><p class="note">Each row changes one thing and recomputes the whole score from the current answers, sorted by size of effect. The band also reflects the trigger rule. Design-assumption weights, untuned.</p></div>'+
'<div class="card" style="margin-top:14px"><h3 style="margin-top:0">Five-domain breakdown (EHSI, proposal section 4.3)</h3><div class="scroll" style="max-height:none"><table><tr><th>Domain and dataset</th><th class="n">Weight</th><th class="n">County part</th><th class="n">Household part</th><th class="n">Combined</th><th class="n">Points</th></tr>'+rows+'<tr><td><b>Situation score</b></td><td class="n">100%</td><td></td><td></td><td></td><td class="n"><b>'+score.toFixed(1)+'</b></td></tr></table></div>'+
 '<p class="note">Each domain = county part x county share + household part x household share (set by the slider, default 40% county and 60% household; county part only when the household input is blank). County parts are percentile ranks across the 70 units (higher = worse); the D5 county part is the STGNN + opinion-dynamics probability of being high-filing in 2025. Household parts: D1 = 1 - annual income / county median income; D2 = poor condition; D3 = 0.5 job loss + 0.3 food bank + 0.2 utility notice; D4 = rent burden / 60%; D5 = 0.4 x months behind / 3 + 0.25 notice + 0.25 summons + 0.10 prior eviction.</p></div>'+
 '<div class="card" style="margin-top:14px"><h3 style="margin-top:0">County tipping position: '+esc(NAMEST(c))+'</h3>'+
 '<div class="kpi"><div><b>'+c.rate[5]+'</b><span>2024 filings per 100 renter households (cutoff '+f2(D.cut24)+')</span></div><div><b>'+f2(t.ratio)+'x</b><span>ratio to cutoff</span></div><div><b>'+f3(c.stod)+'</b><span>HSAN area score, STGNN + OD (rank #'+c.rk_stod+' of '+C.length+')</span></div><div><b>'+pc(bn.p)+'</b><span>empirical chance of being high-filing next year at this ratio (n='+bn.n+')</span></div></div>'+
 '<p>'+zt+' Margin to cutoff: '+(t.margin>=0?f2(t.margin)+' below':f2(-t.margin)+' above')+'. Last-year change: '+(t.slope>=0?'+':'')+f2(t.slope)+'.'+(t.yrs!=null&&t.zone!=='past'?' At this pace the cutoff is reached in about '+t.yrs.toFixed(1)+' years.':'')+' Early-warning flag (variance and autocorrelation of monthly filings): '+(c.od.csd_flag?'<b>yes</b>':'no')+'. Neighbors: '+c.nb.map(function(x){return esc(x.name)}).join(', ')+'; order parameter m = '+(c.od.ising==null?'n/a':c.od.ising)+'.</p>'+
 '<p class="note">Context for the household, not a verdict on it: county patterns do not describe an individual (ecological fallacy). Fairness caveat: the county part is '+Math.round(cw*100)+'% of each domain, so two identical households in different counties can differ by a band; review before using for any allocation.</p></div>'+
 '<div class="card" style="margin-top:14px"><h3 style="margin-top:0">Suggested resource routes</h3><ul>'+res.map(function(x){return '<li>'+x+'</li>'}).join('')+'</ul></div>'+
 '<div class="warn"><b>Screening prediction, not a calibrated probability. Human review required.</b> No individual-level outcome data are publicly available, so the household part and the triggers are rules built from published evidence, and the weights and bands are untuned and unvalidated on households. The STGNN was trained on county filings and was not retrained with the domain features. The county score is context.</div>';
}
ind.addEventListener('input',renderInd);ind.addEventListener('change',renderInd);renderInd();

/* ---------- AGENCY ---------- */
var ag=$('#p-ag');
ag.innerHTML='<h2>County dashboard: tipping points, predicted risk and where to place outreach capacity</h2>'+
'<p class="lead">The HSAN score is the STGNN + opinion-dynamics probability that a county is in the top third of eviction-filing rates next year (scored at end of 2024 for 2025). The table adds each county\'s tipping position and the five EHSI domain scores. Choose how many counties you can serve, then check who ends up selected.</p>'+
'<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr))">'+
'<div class="card"><label for="a-st" style="margin-top:0">Region</label><select id="a-st"><option value="all">PA and NYC</option><option value="PA">Pennsylvania only</option><option value="NYC">NYC boroughs only</option></select></div>'+
'<div class="card"><label for="a-k" style="margin-top:0">Counties to serve: <span id="a-kv">10</span></label><input id="a-k" type="range" min="3" max="30" value="10"></div>'+
'<div class="card"><label for="a-sc" style="margin-top:0">Ranking</label><select id="a-sc"><option value="stod" selected>HSAN score: STGNN + opinion dynamics</option><option value="ehsi">Five-domain EHSI composite (county context)</option><option value="stgnn">STGNN (no opinion-dynamics features)</option><option value="lrod">Logistic + opinion-dynamics features</option><option value="hsan">Logistic regression (foundational model)</option><option value="pers">Persistence (current filing rate)</option></select></div></div>'+
'<div id="a-sum"></div><details style="margin-top:10px"><summary><b>How the tipping point is defined</b></summary><p class="note">Tipping point = the county filing rate at which a county enters the high-filing third (cutoff '+f2(D.cut24)+' per 100 renter households in 2024). Zones: past (ratio 1.0 or more), tipping zone (0.75 to 1.0), below. The curve shows, over 310 county-years (2019-2023), how often a county with a given ratio of its rate to that year\'s cutoff was in the high-filing third the next year.</p><table style="max-width:520px"><tr><th>Rate / cutoff</th><th class="n">County-years</th><th class="n">Share high next year</th></tr>'+D.tipcurve.map(function(b){return '<tr><td>'+b.bin+'</td><td class="n">'+b.n+'</td><td class="n"><b>'+pc(b.p)+'</b></td></tr>'}).join('')+'</table></details>'+
'<div class="scroll" style="margin-top:14px"><table id="a-tab"></table></div>'+
'<p class="note">Domain cells (D1 economic, D2 housing quality, D3 safety net and jobs, D4 rental market, D5 eviction history) are percentile ranks across the 70 units, darker = worse. D1-D4 use SAIPE, CDC SVI 2022, BLS LAUS, HUD FMR and Zillow ZORI; D5 is the STGNN + OD score. Gaps: no SNAP, LIHEAP, HMIS, Housing Agency, ADI, EJScreen or code-violation data for PA; D2 is a proxy. v8: PA eviction filings now come from the LSC Eviction Tracker (see tab 5).</p>'+
'<p style="margin-top:12px"><button class="act" id="a-csv">Download selected counties (CSV)</button></p>';
var aSel=[],aSc='stod';
var ZL={past:'Past',zone:'In zone',below:'Below'};
function renderAg(){
 var st=$('#a-st').value,k=+$('#a-k').value,sc=$('#a-sc').value;$('#a-kv').textContent=k;
 var pool=C.filter(function(c){return st==='all'||c.state===st});
 var SCK={hsan:'score',stod:'stod',stgnn:'stgnn',lrod:'lrod',ehsi:'ehsi'},isS=SCK[sc]!=null;aSc=sc;
 var RK={stod:'rk_stod',stgnn:'rk_stgnn',lrod:'rk_lrod'}[sc];
 pool.sort(function(a,b){return RK?a[RK]-b[RK]:isS?b[SCK[sc]]-a[SCK[sc]]:b.rate[5]-a.rate[5]});
 aSel=pool.slice(0,k);
 var est=function(c){return c.renters*c.rate[5]/100};
 var tot=pool.reduce(function(s,c){return s+est(c)},0),cov=aSel.reduce(function(s,c){return s+est(c)},0);
 var nyc=aSel.filter(function(c){return c.state==='NYC'}).length;
 var nTip=aSel.filter(function(c){return c.tip.zone!=='below'}).length,nPred=aSel.filter(function(c){return c.stod>=0.5}).length;
 var tiers=['Least diverse third','Middle third','Most diverse third'];
 var share=function(arr,t){return arr.length?arr.filter(function(c){return c.grp.white===t}).length/arr.length:0};
 var hif=pool.filter(function(c){return c.rate[5]>=D.cut24});
 var fr=tiers.map(function(t){return '<tr><td>'+t+'</td><td class="n">'+pc(share(pool,t))+'</td><td class="n">'+pc(share(hif,t))+'</td><td class="n"><b>'+pc(share(aSel,t))+'</b></td></tr>'}).join('');
 $('#a-sum').innerHTML='<div class="kpi"><div><b>'+aSel.length+'</b><span>counties selected ('+(aSel.length-nyc)+' PA, '+nyc+' NYC)</span></div><div><b>'+nTip+' of '+aSel.length+'</b><span>selected are in the tipping zone or past it</span></div><div><b>'+nPred+' of '+aSel.length+'</b><span>predicted high-filing in 2025 (STGNN + OD 0.5 or more)</span></div><div><b>'+pc(tot?cov/tot:0)+'</b><span>of est. 2024 filings in region covered ('+fmt(cov)+')</span></div></div>'+
 '<details open><summary><b>Fairness check on this selection</b> (county diversity tertile, by share of non-White residents)</summary><table style="max-width:640px;margin-top:6px"><tr><th>Diversity tertile</th><th class="n">All counties</th><th class="n">High-filing counties</th><th class="n">Selected</th></tr>'+fr+'</table><p class="note">If the selected share is far below the high-filing share for a group, the ranking is under-serving that group. The groups are used only for this audit, never as inputs to the score. Tertiles are computed over the 68 scored counties.</p></details>';
 var mx=Math.max.apply(null,pool.map(function(x){return x.rate[5]}));
 var h='<tr><th>#</th><th>County</th><th class="n">HSAN (STGNN + OD)</th><th>Selected ranking</th><th>2019-24 filing rate</th><th class="n">2024 rate</th><th>Tipping position</th><th>Predicted high 2025</th><th class="n" title="Economic vulnerability">D1</th><th class="n" title="Housing quality">D2</th><th class="n" title="Safety net and jobs">D3</th><th class="n" title="Rental market">D4</th><th class="n" title="Eviction history">D5</th><th>Early warn</th><th class="n">Est. filings</th></tr>';
 pool.slice(0,Math.max(k+10,30)).forEach(function(c,i){
  var v=isS?c[SCK[sc]]:c.rate[5]/mx,t=c.tip;
  var zc=t.zone==='past'?'b-Urgent':t.zone==='zone'?'b-High':'b-Low';
  var tp='<span class="band '+zc+'">'+ZL[t.zone]+'</span> <span class="note">'+(t.margin>=0?f2(t.margin)+' below':f2(-t.margin)+' above')+' cutoff'+(t.yrs!=null&&t.zone!=='past'?'; ~'+t.yrs.toFixed(1)+' yr':'')+'</span>';
  var dc=['D1','D2','D3','D4','D5'].map(function(d){var x=c.dom[d];return '<td class="n" style="background:rgba(220,38,38,'+(0.08+0.55*x).toFixed(2)+')">'+x.toFixed(2)+'</td>'}).join('');
  h+='<tr'+(i<k?' style="background:#f0fdf4"':'')+'><td>'+(i+1)+'</td><td><b>'+esc(NAMEST(c))+'</b>'+(i<k?' <span class="pill">serve</span>':'')+'</td><td class="n"><b>'+f3(c.stod)+'</b> <span class="note">#'+c.rk_stod+'</span></td><td><span class="bar" style="width:'+Math.round(v*70)+'px"></span> <span class="note">'+v.toFixed(2)+'</span></td><td>'+spark(c.rate,70,20)+'</td><td class="n">'+c.rate[5]+'</td><td>'+tp+'</td><td>'+(c.stod>=0.5?'<b>Yes</b>':'No')+'</td>'+dc+'<td>'+(c.od.csd_flag?'<b>yes</b>':'no')+'</td><td class="n">'+fmt(est(c))+'</td></tr>'});
 $('#a-tab').innerHTML=h;
}
ag.addEventListener('input',renderAg);ag.addEventListener('change',renderAg);renderAg();
$('#a-csv').addEventListener('click',function(){
 var rows=[['rank','county','state','score_'+aSc,'hsan_stgnn_od','predicted_high_2025','tipping_zone','margin_to_cutoff','ratio_to_cutoff','D1','D2','D3','D4','D5','ehsi','rate_2024_per_100_renter_hh','renter_households','est_filings_2024']];
 var SCK2={hsan:'score',stod:'stod',stgnn:'stgnn',lrod:'lrod',ehsi:'ehsi'};
 aSel.forEach(function(c,i){var sv=SCK2[aSc]!=null?c[SCK2[aSc]]:c.rate[5]/100;
  rows.push([i+1,'"'+c.name+'"',c.state,sv.toFixed(3),c.stod.toFixed(3),c.stod>=0.5?'yes':'no',c.tip.zone,c.tip.margin,c.tip.ratio,c.dom.D1,c.dom.D2,c.dom.D3,c.dom.D4,c.dom.D5,c.ehsi,c.rate[5],c.renters,Math.round(c.renters*c.rate[5]/100)])});
 var b=new Blob([rows.map(function(r){return r.join(',')}).join('\n')],{type:'text/csv'}),a=document.createElement('a');
 a.href=URL.createObjectURL(b);a.download='hsan_selected_counties.csv';a.click();
});

/* ---------- DEVELOPER ---------- */
var dv=$('#p-dev');
var DIMS=[['white','County diversity (non-White share tertile)'],['black','Black population share tertile'],['hisp','Hispanic population share tertile'],['size','Renter-base size tertile'],['state','State (PA vs NYC)']];
function mrow(n){var r=R[n];return '<tr'+(n==='STGNN + OD'?' style="background:#f0fdf4"':'')+'><td><b>'+n+'</b>'+(n==='STGNN + OD'?' <span class="pill">HSAN score</span>':n==='LR'?' <span class="pill w">foundational</span>':'')+'</td><td class="n">'+f3(r.auc.v)+' <span class="note">('+f2(r.auc.lo)+'-'+f2(r.auc.hi)+')</span></td><td class="n">'+f3(r.ap.v)+'</td><td class="n">'+f2(r.prec.v)+'</td><td class="n">'+f2(r.rec.v)+'</td><td class="n">'+(r.brier!=null?f3(r.brier):'n/a')+'</td><td class="n">'+f3(R.onset[n].auc)+'</td></tr>'}
var mods=['Persistence','Rule screen','LR','GB','RF'],mods2=['STGNN','STGNN + OD','STGNN (no edges)','STGNN + OD (no edges)','LR + OD','GB + OD'],OD=D.od;
var cf=Object.keys(D.coefs).map(function(k){return [k,D.coefs[k]]}).sort(function(a,b){return Math.abs(b[1])-Math.abs(a[1])});
var FN={rate:'Filing rate (this year)',delta:'Change in filing rate',q4:'Q4 filings vs history',q4tr:'Q4 vs Q3 filing trend',pov:'Poverty rate',linc:'Median income (log)',zori_yoy:'Rent growth (Zillow)',lrent:'Renter base (log)'};
var imp=M.imp.LR,ik=Object.keys(imp).sort(function(a,b){return imp[b]-imp[a]});
dv.innerHTML='<h2>Developer view: models, scores and bias audit</h2>'+
'<p class="lead">The HSAN model (STGNN + opinion dynamics) first, then the foundational models it builds on, with uncertainty. Task: at the end of year t, is a county in the top third of eviction-filing rates (per 100 renter households) in year t+1?</p>'+
'<div class="kpi"><div><b>'+(M.ntrain+M.ntest)+'</b><span>labeled county-years</span></div><div><b>'+M.ntrain+' / '+M.ntest+'</b><span>train (t=2019-21) / test (t=2022-23)</span></div><div><b>'+M.pos_train+' / '+M.pos_test+'</b><span>positives, train / test</span></div><div><b>70</b><span>units: 65 PA counties + 5 NYC boroughs (68 scored for 2025)</span></div></div>'+
'<div class="warn"><b>Headline.</b> No model, including the new STGNN and opinion-dynamics models in section 2, beat simple persistence (last year\'s filing rate). The HSAN area score is the STGNN + opinion-dynamics model, as in the proposal; the other models (persistence, logistic, gradient boosting, random forest, and STGNN or logistic with OD features) are foundational models that the HSAN model builds on and is compared against. Treat the tool as detection of places that are already or are becoming high-filing, not as an early-warning breakthrough.</div>'+
'<div class="kpi" style="margin-top:10px"><div><b>0.959</b><span>STGNN + opinion dynamics (HSAN score), test AUC (0.91-1.00)</span></div><div><b>0.964</b><span>STGNN alone (0.93-0.99)</span></div><div><b>0.975</b><span>logistic (foundational) (0.94-0.99)</span></div><div><b>0.989</b><span>persistence (0.97-1.00)</span></div></div><p class="note">STGNN and opinion-dynamics results: section 2 below (architecture, features, paired differences) and the model table (section 1). Ranked county scores, tipping positions and five-domain scores for 2025 are in the County dashboard; the household risk score is in the Agency case view (section 7 below).</p>'+
'<h3>1. Model scores on the held-out test period (2022-2023)</h3>'+
'<div class="scroll" style="max-height:none"><table><tr><th>Model</th><th class="n">AUC (95% CI)</th><th class="n">Avg. precision</th><th class="n">Precision @ top third</th><th class="n">Recall @ top third</th><th class="n">Brier</th><th class="n">AUC, new-onset only</th></tr>'+'<tr><td colspan="7" style="background:#dcfce7"><b>HSAN model (initial proposal): STGNN + opinion dynamics</b></td></tr>'+mrow('STGNN + OD')+'<tr><td colspan="7" style="background:#f5f3ff"><b>Foundational models</b> <span class="note">built on and compared against; OD = opinion-dynamics features; (no edges) = graph turned off</span></td></tr>'+mods.concat(mods2.filter(function(n){return n!=='STGNN + OD'})).map(mrow).join('')+'</table></div>'+
'<p class="note">Test prevalence '+pc(R.prevalence)+'. 95% intervals use a county-cluster bootstrap (400 resamples). New-onset = counties not already in the top third (n='+R.onset_n+', only '+R.onset_pos+' positives), so those AUCs are unstable and only indicative. LR by year: 2022 AUC '+f3(R.LR.by_year['2022'])+', 2023 AUC '+f3(R.LR.by_year['2023'])+'.</p>'+
'<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(340px,1fr))"><div class="card">'+aucBars()+'</div><div class="card">'+rocSvg()+'</div></div>'+
'<h3 id="sec-stgnn">2. The HSAN model: STGNN and opinion dynamics (initial proposal, section 6.1 and 6.8)</h3>'+
'<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(340px,1fr))">'+
'<div class="card"><b>Unified STGNN, as built here</b><ul>'+
'<li><b>Graph.</b> '+OD.graph.nodes+' county nodes, '+OD.graph.edges+' contiguity edges (mean degree '+OD.graph.mean_deg+', range '+OD.graph.min_deg+'-'+OD.graph.max_deg+'); self-loops, row-normalized.</li>'+
'<li><b>Unified convolution.</b> H(l+1)[i,t] = ReLU( W &middot; mean of H(l)[j,t] over neighbors j and self + sum over lags s=1..2 of V<sub>s</sub> &middot; H(l)[i,t-s] ). Two layers, as in the proposal formula.</li>'+
'<li><b>Temporal attention</b> over lags t, t-1, t-2. Final-model mean weights: '+OD.attn_final['STGNN + OD'].map(function(x){return f2(x)}).join(' / ')+' (near uniform; the data do not favor recent lags strongly).</li>'+
'<li><b>Multi-task decoder.</b> Binary head (top-third filing next year) plus a continuous head (next-year log filing rate, loss weight 0.5).</li>'+
'<li><b>Training.</b> Train t=2019-21, test t=2022-23, same split as every other model. Hidden size and epochs chosen on a validation year (2021, training on 2019-20 only); '+OD.ns+'-seed ensemble. STGNN: hidden '+OD.best['STGNN'].h+', '+OD.best['STGNN'].ep+' epochs. STGNN + OD: hidden '+OD.best['STGNN + OD'].h+', '+OD.best['STGNN + OD'].ep+' epochs.</li></ul></div>'+
'<div class="card"><b>Opinion-dynamics features (physics-derived, per county and year)</b><table><tr><th>Physics concept</th><th>Computed as</th><th>Status</th></tr>'+
'<tr><td>DeGroot averaging / voter model</td><td>Neighbor-mean percentile of filing rate</td><td>Implemented</td></tr>'+
'<tr><td>Ising order parameter m</td><td>Mean spin over county + neighbors (-1 = top-third filing, +1 = not)</td><td>Implemented at county scale (proposal: tract households)</td></tr>'+
'<tr><td>Domain boundary / surface tension</td><td>Share of neighbors in the opposite state</td><td>Proxy</td></tr>'+
'<tr><td>Deffuant bounded confidence</td><td>Pull = '+OD.mu+' &times; mean gap to neighbors whose log income differs by at most '+OD.eps+'; share of neighbors within bound</td><td>Proxy: income similarity replaces rent-to-income; threshold set a priori, not calibrated</td></tr>'+
'<tr><td>Critical slowing down</td><td>Variance and lag-1 autocorrelation of detrended monthly filings, trailing 24 months</td><td>Implemented (monthly, not 30-day)</td></tr>'+
'<tr><td>Hysteresis / bistability</td><td>Consecutive years in the high-filing state</td><td>Proxy</td></tr>'+
'<tr><td>Pitchfork and saddle-node bifurcation, phase transition at 30-40% rent burden</td><td>Needs unemployment, wage growth and tract rent burden</td><td><b>Not implemented</b> (data not retrieved)</td></tr>'+
'<tr><td>Community Sentiment Index (NLP of social media, news, 311, court text)</td><td>No text data collected</td><td><b>Not implemented</b></td></tr></table></div></div>'+
'<div class="warn"><b>Result.</b> The full proposed architecture (STGNN + OD, AUC '+f3(R['STGNN + OD'].auc.v)+') did not beat the plain logistic score ('+f3(R.LR.auc.v)+') or persistence ('+f3(R.Persistence.auc.v)+'). Turning the graph edges off did not hurt (STGNN '+f3(R.STGNN.auc.v)+' vs '+f3(R['STGNN (no edges)'].auc.v)+' without edges), so at county scale with '+OD.graph.nodes+' nodes the spatial component adds nothing measurable here. The best learned model is STGNN + OD without edges ('+f3(R['STGNN + OD (no edges)'].auc.v)+'), but its difference from LR and from persistence is within bootstrap noise. The proposal\'s tract/NTA graph, distance and functional edges, national pre-training and hypergraph pre-training were not tested.</div>'+
'<div class="scroll" style="max-height:none"><table><tr><th>Model</th><th class="n">AUC difference vs LR (95% CI)</th><th class="n">AUC difference vs persistence (95% CI)</th></tr>'+mods2.map(function(n){var q=OD.paired[n],t=function(a){return (a[0]>=0?'+':'')+a[0].toFixed(3)+' <span class="note">('+a[1].toFixed(3)+' to '+a[2].toFixed(3)+')</span>'};return '<tr><td><b>'+n+'</b></td><td class="n">'+t(q.vs_LR)+'</td><td class="n">'+t(q.vs_pers)+'</td></tr>'}).join('')+'</table></div>'+
'<p class="note">Paired county-cluster bootstrap (500 resamples). An interval that spans 0 means no detectable difference. Four STGNN variants and two opinion-dynamics baselines were tried, so the best-looking one is subject to selection; the proposal architecture is reported as the headline, not the best variant. LR + OD coefficients (standardized) for the OD features: '+Object.keys(OD.co).filter(function(k){return k.indexOf('od_')===0}).map(function(k){return k.replace('od_','')+' '+(OD.co[k]>0?'+':'')+OD.co[k].toFixed(2)}).join(', ')+'. Permutation importance (AUC drop): current filing rate '+f3(OD.imp.rate)+'; largest OD features: '+Object.keys(OD.imp).filter(function(k){return k.indexOf('od_')===0}).sort(function(a,b){return OD.imp[b]-OD.imp[a]}).slice(0,3).map(function(k){return k.replace('od_','')+' '+f3(OD.imp[k])}).join(', ')+'. Opinion dynamics here is a structural proxy computed from filing data and county adjacency, not the proposal\'s sentiment pipeline.</p>'+
'<h3>3. Foundational model: what drives the logistic regression</h3>'+
'<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(340px,1fr))"><div class="card"><b>Logistic coefficients</b> <span class="note">(standardized, final model refit on all labeled years)</span><table><tr><th>Feature</th><th class="n">Coefficient</th></tr>'+cf.map(function(x){return '<tr><td>'+x[0]+'</td><td class="n">'+(x[1]>0?'+':'')+x[1].toFixed(2)+'</td></tr>'}).join('')+'</table><p class="note">Positive raises the score. Poverty and income carry negative signs after the filing rate is controlled for, so read them as conditional, not causal.</p></div>'+
'<div class="card"><b>Permutation importance (test AUC drop, LR)</b><table><tr><th>Feature</th><th class="n">Drop</th></tr>'+ik.map(function(k){return '<tr><td>'+FN[k]+'</td><td class="n">'+f3(imp[k])+'</td></tr>'}).join('')+'</table><p class="note">The current filing rate dominates; the other features add little on this test set.</p></div>'+
'<div class="card">'+calSvg()+'<p class="note">Calibration of the foundational logistic model by predicted-risk quintile, test period (close to the diagonal).</p></div></div>'+
'<h3>4. Bias and fairness audit</h3>'+
'<p class="lead">Race and ethnicity shares come from Census population estimates and are used <b>only to audit</b> the score, never as a feature. Groups are county tertiles, so this is a place-based audit; it says nothing about individuals.</p>'+
'<div class="row2" style="max-width:640px"><div><label for="f-d" style="margin-top:0">Group dimension</label><select id="f-d">'+DIMS.map(function(d){return '<option value="'+d[0]+'">'+d[1]+'</option>'}).join('')+'</select></div><div><label for="f-m" style="margin-top:0">Model audited</label><select id="f-m"><option>STGNN + OD</option><option value="LR (HSAN area score)">LR (foundational)</option><option>Persistence</option><option>STGNN</option><option>LR + OD</option></select></div></div>'+
'<div id="f-out"></div>'+
'<h3>Mitigation what-if: equal selection within each diversity tertile</h3><div id="f-mit"></div>'+
'<h3>5. Test-period scores by county</h3><p class="note">Filter by year; probability of being high-filing next year versus what happened (y=1 means high).</p>'+
'<div class="row2" style="max-width:420px"><div><label for="c-y" style="margin-top:0">Test year t</label><select id="c-y"><option>2022</option><option>2023</option></select></div><div><label for="c-o" style="margin-top:0">Show</label><select id="c-o"><option value="all">All counties</option><option value="miss">Misses only (HSAN model wrong at 0.5)</option></select></div></div>'+
'<div class="scroll" style="margin-top:8px"><table id="c-tab"></table></div>'+
'<h3>6. Data, limits and bias notes</h3><div class="card"><ul>'+
'<li><b>Data.</b> Eviction filings: Legal Services Corporation Eviction Tracking System, monthly by county (PA and NYC), 2016-2024. Poverty and median income: Census SAIPE 2019-2023 (2023 carried forward to 2024). Race and ethnicity shares: Census population estimates 2023 (audit only). Rent growth: Zillow Observed Rent Index (about 56% of units missing; median-imputed with a missing-value indicator). Renter base: mean renter-occupied housing units in the LSC county file.</li>'+
'<li><b>The label is filings, not evictions.</b> Filings reflect landlord practice, court access and local rules as well as tenant hardship. If filing behavior differs across places, the label carries that bias into the score.</li>'+
'<li><b>Disparity found.</b> High filing is concentrated in more diverse, larger-renter-base counties (test prevalence '+pc(D.fair['LR (HSAN area score)'].white[2].prev)+' in the most diverse third vs '+pc(D.fair['LR (HSAN area score)'].white[0].prev)+' in the least). This is a burden disparity in the outcome, not only a model error. The false-positive rate is higher in the most diverse third ('+pc(D.fair['LR (HSAN area score)'].white[2].fpr)+' vs '+pc(D.fair['LR (HSAN area score)'].white[1].fpr)+' in the middle), so some places there are flagged that do not reach the top third.</li>'+
'<li><b>Mitigation has a cost.</b> Forcing equal selection within groups cut precision from '+f2(D.mit.base.prec)+' to '+f2(D.mit.groupwise.prec)+' and recall from '+f2(D.mit.base.rec)+' to '+f2(D.mit.groupwise.rec)+' on the test set. Whether to trade accuracy for parity is a policy choice and is left to human review.</li>'+
'<li><b>Small samples.</b> NYC has 5 units; several groups have 0 to 3 positives, so rates are marked n/a or carry wide intervals. Do not read subgroup gaps as established.</li>'+
'<li><b>Not done.</b> A surge-onset label was dropped: pandemic moratoria broke the pattern (0 positives in the 2019 rows, 52 of 66 in 2021). Unemployment (BLS LAUS), SVI and HUD FMR were retrieved for the five-domain score (section 7) but are not inputs to the STGNN or the foundational models; the models use filing rate, poverty, income, rent growth and renter base only. Pennsylvania 2020 data have gaps. No individual-level data exist publicly, so the Situation score in the Agency case view is a rule screen, not a trained model.</li>'+
'<li><b>Intended use.</b> Prioritize outreach and review. Do not use for tenant screening, denial of service, or enforcement.</li></ul></div>'+
'<h3>7. Five-domain Situation score and tipping points (Agency case view and County dashboard)</h3><div class="card"><ul>'+
'<li><b>Domains and weights (proposal section 4.3).</b> D1 economic vulnerability 25%, D2 housing quality and environment 20%, D3 social safety net and employment 20%, D4 rental market pressure 20%, D5 eviction and instability history 15%. Each county domain is the mean percentile rank (higher = worse) of its indicators across the 70 units.</li>'+
'<li><b>Data used.</b> '+['D1','D2','D3','D4','D5'].map(function(k){return '<b>'+k+'</b>: '+esc(D.domsrc[k])}).join('; ')+'. D5 in the household score uses the STGNN + opinion-dynamics probability, so the HSAN model feeds the score.</li>'+
'<li><b>Not available, so not used.</b> ADI, EJScreen and code-violation data (D2, PA); SNAP and LIHEAP (D3, PA); HMIS, Housing Agency and court records (D5); ALICE (replaced by SVI income below 150% of poverty); Census ACS API (needs a key). D2 is therefore a proxy.</li>'+
'<li><b>Household score.</b> Each domain = county part x county share + household part x household share (adjustable in the Agency case view, default 40% county and 60% household; county part only if the household input is blank); score = 100 x sum of weight x domain. The household parts are rules from published evidence (Ambrey, 2025; Edwards, 2021; Toros, 2019; Jadidzadeh &amp; Kneebone, 2025) and a common 30% rent-burden threshold. Weights, household parts and bands (Low below 30, Moderate 30-44, High 45-59, Urgent 60 or more) are design assumptions and are untuned.</li>'+
'<li><b>Tipping points.</b> Area: filing rate against the top-third cutoff ('+f2(D.cut24)+'), zones past (ratio 1.0 or more), tipping zone (0.75-1.0) and below, with an empirical next-year curve (310 county-years). Household: three eviction-pathway triggers (3 or more months behind, notice, court summons); any trigger sets the band to at least High.</li>'+
'<li><b>Limits.</b> The five-domain score was <b>not</b> used to train the STGNN, which uses filing history, poverty, income, rent growth and renter base. The household output is a screening prediction, not a calibrated probability: no individual-level outcome data are public. The county-level EHSI correlates '+'0.50'+' with the STGNN + OD score, so the domains add context beyond filings but are not validated against outcomes. The tipping curve is descriptive, pooled across counties and years, and does not prove a threshold effect.</li></ul></div>';

function renderF(){
 var dim=$('#f-d').value,mod=$('#f-m').value,rows=D.fair[mod][dim];
 var h='<div class="scroll" style="max-height:none"><table><tr><th>Group</th><th class="n">County-years (n)</th><th class="n">High-filing (positives)</th><th class="n">Prevalence</th><th class="n">Flag rate</th><th class="n">TPR (recall)</th><th class="n">FPR</th><th class="n">PPV</th></tr>';
 rows.forEach(function(g){var low=g.pos<5;
  h+='<tr><td><b>'+esc(g.group)+'</b></td><td class="n">'+g.n+'</td><td class="n">'+g.pos+(low?' <span class="pill w">few</span>':'')+'</td><td class="n">'+pc(g.prev)+'</td><td class="n">'+pc(g.flag)+' <span class="note">('+pc(g.flag_lo)+'-'+pc(g.flag_hi)+')</span></td><td class="n">'+(g.pos?pc(g.tpr)+' <span class="note">('+pc(g.tpr_lo)+'-'+pc(g.tpr_hi)+')</span>':'n/a')+'</td><td class="n">'+pc(g.fpr)+'</td><td class="n">'+(g.ppv==null?'n/a':pc(g.ppv))+'</td></tr>'});
 h+='</table></div><p class="note">Flag = in the top third of scores that year. TPR = share of truly high-filing counties flagged. FPR = share of other counties flagged. PPV = share of flagged counties that were high-filing. Intervals: county-cluster bootstrap. "few" = fewer than 5 positives.</p>';
 h+='<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(320px,1fr))"><div class="card"><b>Flag rate vs prevalence</b>'+groupBars(rows,'flag','#16a34a')+groupBars(rows,'prev','#9ca3af')+'<p class="note">Green = flagged; gray = actually high-filing.</p></div>';
 var cal=D.cal[dim];
 if(cal&&mod==='LR (HSAN area score)'){h+='<div class="card"><b>Calibration by group (LR)</b><table><tr><th>Group</th><th class="n">Mean predicted</th><th class="n">Observed</th><th class="n">n</th></tr>'+cal.map(function(g){return '<tr><td>'+esc(g.group)+'</td><td class="n">'+pc(g.pred)+'</td><td class="n">'+pc(g.obs)+'</td><td class="n">'+g.n+'</td></tr>'}).join('')+'</table><p class="note">Predicted close to observed in every group means the score is similarly calibrated across groups; the gap that remains is in who is flagged, not in miscalibration.</p></div>'}
 h+='</div>';
 $('#f-out').innerHTML=h;
}
function renderMit(){
 var m=D.mit,t=function(g){return '<tr><td>'+esc(g.group)+'</td><td class="n">'+pc(g.flag)+'</td><td class="n">'+(g.tpr==null?'n/a':pc(g.tpr))+'</td><td class="n">'+(g.ppv==null?'n/a':pc(g.ppv))+'</td></tr>'};
 $('#f-mit').innerHTML='<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(320px,1fr))"><div class="card"><b>Baseline: top third overall</b> <span class="note">precision '+f2(m.base.prec)+', recall '+f2(m.base.rec)+'</span><table><tr><th>Group</th><th class="n">Flag rate</th><th class="n">TPR</th><th class="n">PPV</th></tr>'+m.base.groups.map(t).join('')+'</table></div>'+
 '<div class="card"><b>Equal selection within each group</b> <span class="note">precision '+f2(m.groupwise.prec)+', recall '+f2(m.groupwise.rec)+'</span><table><tr><th>Group</th><th class="n">Flag rate</th><th class="n">TPR</th><th class="n">PPV</th></tr>'+m.groupwise.groups.map(t).join('')+'</table></div></div>';
}
function renderC(){
 var y=+$('#c-y').value,o=$('#c-o').value;
 var rows=D.test.filter(function(r){return r.t===y&&(o==='all'||((r.stod>=0.5)!==(r.y===1)))}).sort(function(a,b){return b.stod-a.stod});
 $('#c-tab').innerHTML='<tr><th>County</th><th class="n">HSAN: STGNN + OD</th><th class="n">LR</th><th class="n">GB</th><th class="n">RF</th><th class="n">STGNN</th><th class="n">Rate at t</th><th class="n">Actual (y)</th></tr>'+rows.map(function(r){var c=C.filter(function(x){return x.fips===r.fips})[0];return '<tr><td>'+esc(r.name)+(c&&c.state==='NYC'?' (NYC)':'')+'</td><td class="n"><b>'+f2(r.stod)+'</b></td><td class="n">'+f2(r.lr)+'</td><td class="n">'+f2(r.gb)+'</td><td class="n">'+f2(r.rf)+'</td><td class="n">'+f2(r.stgnn)+'</td><td class="n">'+r.rate+'</td><td class="n">'+(r.y?'<b>1 high</b>':'0')+'</td></tr>'}).join('');
}
dv.addEventListener('change',function(e){if(e.target.id==='f-d'||e.target.id==='f-m')renderF();if(e.target.id==='c-y'||e.target.id==='c-o')renderC()});
renderF();renderMit();renderC();
$('#go-model').addEventListener('click',function(){$('#t-dev').click();var e=$('#sec-stgnn');if(e)e.scrollIntoView()});
})();
