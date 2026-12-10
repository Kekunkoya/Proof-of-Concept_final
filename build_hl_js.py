import json, pandas as pd, numpy as np
ex=json.load(open('hl_export.json')); R=pd.read_csv('results_homeless.csv'); C=pd.read_csv('results_homeless_ci.csv'); cif=pd.read_csv('cif_homeless.csv'); F=pd.read_csv('fairness_homeless.csv')
res=[]
for _,r in R.iterrows():
    c=C[(C.h==r.h)&(C.model==r.model)].iloc[0]
    d={'h':int(r.h),'model':r.model,'auc':round(r.auc,4),'lo':round(c.lo,4),'hi':round(c.hi,4),'ap':round(r.ap,4),'base':round(r.base_te,4),'n':int(r.n_te)}
    for k in ['mean_p','brier','thr','flag_share','precision','recall','lift']:
        if k in r and not pd.isna(r[k]): d[k]=round(float(r[k]),4)
    res.append(d)
days=sorted(cif.day.unique()); curves={}
for g,d in cif.groupby('group'): curves[g]={'n':int(d.n.iloc[0]),'v':[round(100*x,2) for x in d.sort_values('day').cum_incidence]}
med={'All contacts':17.7,'Homeless-services referral at this contact':22.7,'Earlier homeless-services referral':9.5}
fair=[{k:(round(v,4) if isinstance(v,float) else v) for k,v in r.items()} for r in F.to_dict('records')]
out={'features':{'intake':ex['intake']['features'],'full':ex['full']['features']},'models':{'intake':ex['intake']['models'],'full':ex['full']['models']},'res':res,'days':[int(x) for x in days],'cif':curves,'med':med,'fair':fair}
js='/* HSAN PoC v16: homelessness-flag baseline. XGBoost trees (intake-only and full-history) for the label "a later Housing Agency contact carries a homeless-services referral flag within h days". Test tables, time curves and audit table. No client rows. Not the HSAN score; not confirmed homelessness. */\nwindow.HSAN_HL='+json.dumps(out,separators=(',',':'))+';\n'
open('/home/sandbox/hsan-poc-v16/ind-homeless-data.js','w').write(js); print(len(js))
