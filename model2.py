import pandas as pd, numpy as np, json, warnings
warnings.filterwarnings('ignore')
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier, HistGradientBoostingClassifier
from sklearn.metrics import roc_auc_score
from xgboost import XGBClassifier
rng=np.random.default_rng(7)
d=pd.read_csv('/home/sandbox/hhdata/evict/behind_evict.csv')
d['ANYWORK']=d.ANYWORK.map({1:0,2:1}); d['WRKLOSSRV']=d.WRKLOSSRV.map({1:1,2:0})
d['ENERGY']=5-d.ENERGY; d['HSE_TEMP']=5-d.HSE_TEMP; d['INCOME']=9-d.INCOME; d['EEDUC']=8-d.EEDUC
d['THHLD_NUMKID']=d.THHLD_NUMKID.clip(upper=5); d['THHLD_NUMPER']=d.THHLD_NUMPER.clip(upper=8)
d['DISTRESS']=d[['ANXIOUS','DOWN']].mean(axis=1)
F=['INCOME','EXPNS_DIF','CURFOODSUF','ANYWORK','WRKLOSSRV','ENERGY','HSE_TEMP','DISTRESS','THHLD_NUMPER','THHLD_NUMKID','EEDUC']
for c in F: d.loc[d[c]<0,c]=np.nan
pn=d.EST_ST.isin([42,36])
sc={'S1':(~pn&(d.year<=2023), pn&(d.year==2024)),
    'S2':(~pn, pn),
    'S3':(d.year.isin([2022,2023]), d.year==2024)}
def mk(name):
    if name=='LR': return LogisticRegression(max_iter=2000,C=1.0)
    if name=='RF': return RandomForestClassifier(300,min_samples_leaf=20,n_jobs=4,random_state=1)
    if name=='HistGB': return HistGradientBoostingClassifier(max_depth=3,learning_rate=0.05,max_iter=200,random_state=1)
    return XGBClassifier(n_estimators=250,max_depth=3,learning_rate=0.05,subsample=0.8,colsample_bytree=0.8,n_jobs=4,random_state=1,eval_metric='logloss')
def fit(name,tr):
    med=tr[F].median(); X=tr[F].fillna(med); mu=X.mean(); sd=X.std().replace(0,1)
    m=mk(name); m.fit(((X-mu)/sd).values,tr.y2.values,sample_weight=tr.wn.values)
    return m,med,mu,sd
def pred(m,med,mu,sd,te): return m.predict_proba(((te[F].fillna(med)-mu)/sd).values)[:,1]
def wauc(y,p,w): return roc_auc_score(y,p,sample_weight=w)
rows=[];extra={}
for s,(a,b) in sc.items():
    tr,te=d[a],d[b]
    for nm in ['LR','RF','HistGB','XGBoost']:
        m,med,mu,sd=fit(nm,tr); p=pred(m,med,mu,sd,te)
        au=wauc(te.y2,p,te.wn); bs=[]
        for _ in range(300):
            i=rng.integers(0,len(te),len(te)); 
            if te.y2.values[i].min()==te.y2.values[i].max(): continue
            bs.append(wauc(te.y2.values[i],p[i],te.wn.values[i]))
        rows.append(dict(split=s,model=nm,n_train=len(tr),n_test=len(te),pos_test=int(te.y2.sum()),auc=au,lo=np.percentile(bs,2.5),hi=np.percentile(bs,97.5)))
        if nm=='LR':
            thr=float(np.average(tr.y2,weights=tr.wn)); yy=te.y2.values; ww=te.wn.values; flag=p>=thr
            tp=ww[(flag)&(yy==1)].sum(); fp=ww[flag&(yy==0)].sum(); fn=ww[~flag&(yy==1)].sum(); tn=ww[~flag&(yy==0)].sum()
            te2=te.assign(p=p); te2['bin']=pd.qcut(te2.p,5,duplicates='drop')
            cal=te2.groupby('bin',observed=True).apply(lambda g: pd.Series(dict(pred=np.average(g.p,weights=g.wn),obs=np.average(g.y2,weights=g.wn),n=len(g))))
            ece=float(np.sum(cal.n*abs(cal.pred-cal.obs))/cal.n.sum())
            extra[s]=dict(cutoff=thr,precision=tp/(tp+fp),recall=tp/(tp+fn),npv=tn/(tn+fn),specificity=tn/(tn+fp),flag_rate=float(ww[flag].sum()/ww.sum()),
                          base=float(np.average(yy,weights=ww)),ece=ece,cal=json.loads(cal.round(4).to_json(orient='records')))
    print(s,[ (r['model'],round(r['auc'],3)) for r in rows if r['split']==s],flush=True)
R=pd.DataFrame(rows); R.round(4).to_csv('/home/sandbox/hhdata/evict/model_results2.csv',index=False)
for s in extra: print(s,{k:(round(v,3) if not isinstance(v,list) else v) for k,v in extra[s].items() if k!='cal'})
# final LR on all behind renters
m,med,mu,sd=fit('LR',d)
coef=m.coef_[0].tolist(); ic=float(m.intercept_[0])
thr=float(np.average(d.y2,weights=d.wn))
p=pred(m,med,mu,sd,d)
# state-specific calibration check PA/NY in-sample note
out=dict(features=F,median=med.tolist(),mean=mu.tolist(),scale=sd.tolist(),coef=coef,intercept=ic,cutoff=thr,
 base_rate=thr,n=len(d),pos=int(d.y2.sum()),pa_ny_n=int(pn.sum()),pa_ny_pos=int(d[pn].y2.sum()),
 results=json.loads(R.round(4).to_json(orient='records')),val=extra,
 pa_ny_base=float(np.average(d[pn].y2,weights=d[pn].wn)))
json.dump(out,open('/home/sandbox/hhdata/evict/evict_deploy.json','w'))
print('coef',dict(zip(F,np.round(coef,3))),'ic',ic,'thr',thr)
