import re
p='/home/sandbox/hsan-poc-v13/ind-horizon.js'
s=open(p).read()
def rep(old,new,cnt=1):
    global s
    assert s.count(old)==cnt,(s.count(old),old[:60])
    s=s.replace(old,new)

# header
rep("/* HSAN PoC v12: individual 30, 60, 90, 180 and 365-day prediction from 211 interaction data.\n   Best model on the intake form: XGBoost (NOT the HSAN score). Runs in the browser; nothing is stored or sent. */",
"/* HSAN PoC v13: individual 30, 60, 90, 180 and 365-day prediction from 211 interaction data.\n   Best model overall: full-history XGBoost (used when the contact-history fields are filled and the county is listed); intake-only XGBoost is the fallback. Neither is the HSAN score. Runs in the browser; nothing is stored or sent. */")

# warn text
rep("The tool below uses <b>XGBoost</b>, the best model that runs on the intake form fields (selection rule and all results are in Developer tab section 12).",
"The tool below uses <b>full-history XGBoost</b>, the best model overall, when the contact-history fields are filled and the county is listed; otherwise it falls back to <b>intake-only XGBoost</b> (selection rule and all results are in Developer tab section 12).")
rep("Enter what a 211 specialist knows at intake. Age, gender, veteran status, race and ethnicity are not inputs (they are used only for the audit in the Developer tab, section 12). In the 2025 test the XGBoost scores ran about 23 to 32 percent above the observed rate, so read them as a ranking against the base rate, not as a calibrated risk.",
"Enter what a 211 specialist knows at intake, plus the contact-history fields (referrals at this contact, days since the last and first earlier contact, month and county). Age, gender, veteran status, race and ethnicity are not inputs (they are used only for the audit in the Developer tab, section 12). In the 2025 test the full-history scores ran about 9 to 27 percent above the observed rate and the intake-only scores 23 to 32 percent above, so read them as a ranking against the base rate, not as a calibrated risk.")

# form
MO=['January','February','March','April','May','June','July','August','September','October','November','December']
form_add = (
"'<div style=\"grid-column:1/-1\"><hr style=\"margin:4px 0 8px\"><b>Contact history and place</b> (used by the full-history XGBoost, the best model overall)<br>'+chk('ih-use','Use contact-history fields',true)+'</div>'+\n"
"'<div><label for=\"ih-cty\">County</label><select id=\"ih-cty\">'+ctyOpts()+'</select></div>'+\n"
"'<div><label for=\"ih-mo\">Month of this contact</label><select id=\"ih-mo\">'+moOpts()+'</select></div>'+\n"
"'<div><label for=\"ih-nr\">Referrals made at this contact (blank = number of needs ticked, at least 1)</label><input id=\"ih-nr\" type=\"number\" min=\"1\" max=\"30\" step=\"1\" placeholder=\"auto\" style=\"width:100%\"></div>'+\n"
"'<div><label for=\"ih-dsl\">Days since the last earlier contact</label><input id=\"ih-dsl\" type=\"number\" min=\"0\" max=\"1000\" step=\"1\" value=\"30\" style=\"width:100%\"></div>'+\n"
"'<div><label for=\"ih-dsf\">Days since the first contact</label><input id=\"ih-dsf\" type=\"number\" min=\"0\" max=\"1000\" step=\"1\" value=\"90\" style=\"width:100%\"></div>'+\n"
"'<div style=\"grid-column:1/-1\" class=\"note\" id=\"ih-hnote\"></div>'+\n")
rep("chk('ih-pr','Any crisis referral on an earlier contact',false)+'</div>'+\n'</div><div id=\"ih-out\"",
    "chk('ih-pr','Any crisis referral on an earlier contact',false)+'</div>'+\n"+form_add+"'</div><div id=\"ih-out\"")

# option helpers
rep("function chk(id,l,on)",
"var XF=D.xgbf,MONTHS="+repr(MO).replace("'",'"')+";\n"
"function ctyName(n){return n==='Mckean'?'McKean':n}\n"
"function ctyOpts(){var o='<option value=\"\">Not listed / out of state (intake-only model)</option>';Object.keys(XF.counties).sort().forEach(function(c){o+='<option value=\"'+esc(c)+'\"'+(c==='Allegheny'?' selected':'')+'>'+esc(ctyName(c))+'</option>'});return o}\n"
"function moOpts(){var m=new Date().getMonth();return MONTHS.map(function(n,i){return '<option value=\"'+(i+1)+'\"'+(i===m?' selected':'')+'>'+n+'</option>'}).join('')}\n"
"function chk(id,l,on)")

# feats
rep(" x.lab=(x.homeless||x.evict||x.unstable||x.utilc)?1:0;\n REG.slice(0,9).forEach(function(r){x['r_'+r]=(r===reg)?1:0});\n return x;",
""" x.lab=(x.homeless||x.evict||x.unstable||x.utilc)?1:0;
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
 return x;""")

# scoring
rep("function xgbP(h,x){\n var M=D.xgb.models[h],F=D.xgb.features,v=",
"function scoreWith(X,h,x){\n var M=X.models[h],F=X.features,v=")
rep("window.HSAN_IND_XGB=xgbP;",
"""function xgbP(h,x){return scoreWith(D.xgb,h,x)}
function xgbF(h,x){return scoreWith(XF,h,x)}
function actP(h,x){return x._full?xgbF(h,x):xgbP(h,x)}
window.HSAN_IND_XGB=xgbP;window.HSAN_IND_XGBF=xgbF;""")

# whatIf
i0=s.index("function whatIf(x,reg){"); i1=s.index("function render(){")
s=s[:i0]+"""function whatIf(x,reg){
 var h=90,p0=actP(h,x),rows=[],AM=x._full?XF:D.xgb;
 /* region: versus the training-share-weighted average over regions (including out-of-state/other); county held fixed */
 var M=D.xgb.models[h],avg=0,tot=0;
 REG.slice(0,9).forEach(function(r){var s=M.regshare[r]||0;avg+=s*actP(h,withReg(x,r));tot+=s});
 avg+=(1-tot)*actP(h,withReg(x,'Out of State/Other'));
 rows.push(['Region ('+reg+') versus the share-weighted average region'+(x._full?' (county held fixed)':''),avg,p0-avg]);
 var y=Object.assign({},x);y.n_housing=0;y.n_util=0;y.n_food=0;y.n_other=0;rows.push(['Needs ticked on this contact (all removed)',actP(h,y),0]);
 y=Object.assign({},x);y.homeless=0;y.evict=0;y.unstable=0;y.utilc=0;y.lab=0;rows.push(['Crisis referral types on this contact (all removed)',actP(h,y),0]);
 y=Object.assign({},x);y.log_k=0;y.prior_any=0;if(x._full){y.log_dsl=0;y.log_dsf=0}rows.push(['Prior contacts and prior crisis referral (set to none)'+(x._full?', with the contact-history days',actP(h,y),0]);
 if(x._full){
  var a=0;for(var m=1;m<=12;m++){y=Object.assign({},x);y.sin_m=Math.sin(2*Math.PI*m/12);y.cos_m=Math.cos(2*Math.PI*m/12);a+=xgbF(h,y)/12}
  rows.push(['Month of contact ('+MONTHS[x._mo-1]+') versus the average over all 12 months',a,0]);
  if(x._k>0){y=Object.assign({},x);y.log_dsl=Math.log(8);y.log_dsf=Math.max(x.log_dsf,Math.log(8));rows.push(['Days since the last earlier contact set to 7',xgbF(h,y),0])}
 }
 for(var i=1;i<rows.length;i++)rows[i][2]=p0-rows[i][1];
 return {p0:p0,rows:rows};
}
"""+s[i1:]
s=s.replace("(x._full?', with the contact-history days',actP","(x._full?', with the contact-history days':''),actP")

# render
i0=s.index("function render(){"); i1=s.index("val('ih-form').addEventListener('input',render)")
s=s[:i0]+"""function sync(){
 var use=val('ih-use').checked,k=Math.max(0,parseInt(val('ih-k').value,10)||0);
 ['ih-cty','ih-mo','ih-nr'].forEach(function(id){val(id).disabled=!use});
 ['ih-dsl','ih-dsf'].forEach(function(id){val(id).disabled=!use||k===0});
}
function render(){
 sync();
 var x=feats(),reg=val('ih-reg').value,rows='',full=x._full,last={model:full?'full':'intake',active:{},intake:{}};
 H.forEach(function(h){var p=actP(h,x),pi=xgbP(h,x),m=(full?XF:D.xgb).models[h],b=R(h,'LR').base_te;
  last.active[h]=p;last.intake[h]=pi;
  var w=Math.min(100,p*100*3);
  rows+='<tr><td><b>'+h+' days</b></td><td><b>'+pc(p)+'</b></td><td style="min-width:140px"><div style="background:#eef5ee;height:12px;border-radius:6px"><div style="background:#2e7d32;height:12px;border-radius:6px;width:'+w.toFixed(1)+'%"></div></div></td><td>'+pc(m.base)+'</td><td>'+(p/m.base).toFixed(1)+'x</td><td>'+(full?pc(pi):'same')+'</td><td>'+pc(b)+'</td></tr>'});
 window.HSAN_IND_LAST=last;
 var wi=whatIf(x,reg),wr='',nm=full?'Full-history XGBoost':'Intake-only XGBoost';
 wi.rows.forEach(function(r){wr+='<tr><td>'+esc(r[0])+'</td><td>'+pc(r[1])+'</td><td>'+(r[2]>=0?'+':'-')+(Math.abs(r[2])*100).toFixed(1)+' pts</td></tr>'});
 var why=full?'Model in use: full-history XGBoost (best overall by validation AUC), because the contact-history fields are on and a county is chosen.':(val('ih-use').checked?'Model in use: intake-only XGBoost, because the county is not listed (for example, out of state), so the history model cannot be used.':'Model in use: intake-only XGBoost, because the contact-history fields are switched off.');
 val('ih-hnote').textContent=why+' '+x._note+(x._k===0?'No earlier contact: days since the last and first contact are treated as 0, as in the training data.':'')+' Small counties (Cameron, Sullivan, Forest, Potter and similar) had few training records, so their county effect is unreliable.';
 val('ih-out').innerHTML='<table><caption style="text-align:left;font-weight:bold;padding:4px 0">'+nm+' probability of a later housing-crisis referral flag, by horizon</caption><thead><tr><th>Horizon</th><th>Score</th><th>Scale (0 to 33%, capped)</th><th>Training base rate</th><th>Score vs. base rate</th><th>Intake-only XGBoost score</th><th>2025+ observed rate</th></tr></thead><tbody>'+rows+'</tbody></table>'+
 '<table style="margin-top:10px"><caption style="text-align:left;font-weight:bold;padding:4px 0">What-if sensitivity at 90 days ('+nm+', current score '+pc(wi.p0)+')</caption><thead><tr><th>Change</th><th>Score after the change</th><th>Current score minus changed score</th></tr></thead><tbody>'+wr+'</tbody></table>'+
 '<p class="note">The what-if table recomputes the 90-day score with one group of inputs changed. It shows how sensitive the model is to that group; it is not a causal effect and not a recommendation. A person with no later 211 contact is counted as no event, so the score is also about who returns to 211. Month and county pick up local recording practices, not a cause of housing crisis. Do not use it to deny or prioritize services without human review.</p>';
}
val('ih-cty').addEventListener('change',function(){var c=XF.counties[val('ih-cty').value];if(c&&REG.indexOf(c.region)>=0)val('ih-reg').value=c.region});
"""+s[i1:]
open(p,'w').write(s)
print('ok',len(s))
