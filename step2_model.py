import pandas as pd, numpy as np, json
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier, HistGradientBoostingClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.impute import SimpleImputer
from sklearn.pipeline import make_pipeline
from sklearn.metrics import roc_auc_score, average_precision_score, brier_score_loss
import sklearn
rng=np.random.default_rng(42)
r=pd.read_csv('/home/sandbox/hhdata/out/renters.csv')
r['DISTRESS']=r[['ANXIOUS','DOWN']].mean(axis=1)
F=['INCOME','EXPNS_DIF','CURFOODSUF','ANYWORK','WRKLOSSRV','ENERGY','HSE_TEMP','DISTRESS','THHLD_NUMPER','THHLD_NUMKID','EEDUC']
# reverse-code so higher = more strain where natural
r['ANYWORK']=r.ANYWORK.map({1:0,2:1})        # 1 = no paid work last 7 days
r['WRKLOSSRV']=r.WRKLOSSRV.map({1:1,2:0})    # 1 = household lost employment income
r['ENERGY']=5-r.ENERGY                        # 4 = almost every month reduced/forwent necessities for energy bill
r['HSE_TEMP']=5-r.HSE_TEMP                    # 4 = almost every month unsafe home temperature
r['INCOME']=9-r.INCOME                        # 8 = lowest income band
r['EEDUC']=8-r.EEDUC                          # 7 = least schooling
r['THHLD_NUMKID']=r.THHLD_NUMKID.clip(upper=5); r['THHLD_NUMPER']=r.THHLD_NUMPER.clip(upper=8)
pa_ny=r.EST_ST.isin([42,36])
splits={
 'S1 strict: train non-PA/NY 2022-23 -> test PA+NY 2024':((~pa_ny)&(r.year<=2023),(pa_ny)&(r.year==2024)),
 'S2 geography: train non-PA/NY all -> test PA+NY all':((~pa_ny),(pa_ny)),
 'S3 time: train all states 2022-23 -> test all states 2024':((r.year<=2023),(r.year==2024)),
}
def models():
    return {
     'Logistic regression':make_pipeline(SimpleImputer(strategy='median'),StandardScaler(),LogisticRegression(max_iter=1000,C=1.0)),
     'Random forest':make_pipeline(SimpleImputer(strategy='median'),RandomForestClassifier(300,min_samples_leaf=25,n_jobs=2,random_state=42)),
     'Gradient boosting':HistGradientBoostingClassifier(max_depth=3,learning_rate=0.05,max_iter=250,random_state=42),
    }
def wauc(y,p,w): return roc_auc_score(y,p,sample_weight=w)
def boot(y,p,w,n=300):
    idx=np.arange(len(y)); v=[]
    for _ in range(n):
        b=rng.choice(idx,len(idx))
        if y[b].sum() in (0,len(b)): continue
        v.append(wauc(y[b],p[b],w[b]))
    return np.percentile(v,[2.5,97.5])
def topcap(y,p,w,q=0.2):
    th=np.quantile(p,1-q); sel=p>=th
    return (w[sel&(y==1)].sum()/w[y==1].sum())
rows=[]; preds={}
for sn,(trm,tem) in splits.items():
    tr,te=r[trm],r[tem]
    ytr,yte=tr.y.values,te.y.values; wtr,wte=tr.wn.values,te.wn.values
    print(sn,'train',len(tr),int(ytr.sum()),'test',len(te),int(yte.sum()))
    # single-item baselines
    for bn,col in [('Rule: expense difficulty only','EXPNS_DIF'),('Rule: income band only','INCOME')]:
        p=te[col].fillna(te[col].median()).values.astype(float)
        rows.append(dict(split=sn,model=bn,n_test=len(te),pos=int(yte.sum()),auc=wauc(yte,p,wte),ap=average_precision_score(yte,p,sample_weight=wte),brier=np.nan,top20=topcap(yte,p,wte)))
    for mn,m in models().items():
        fit_kw={}
        if mn=='Gradient boosting': m.fit(tr[F],ytr,sample_weight=wtr)
        elif mn=='Logistic regression': m.fit(tr[F],ytr,logisticregression__sample_weight=wtr)
        else: m.fit(tr[F],ytr,randomforestclassifier__sample_weight=wtr)
        p=m.predict_proba(te[F])[:,1]
        ci=boot(yte,p,wte)
        rows.append(dict(split=sn,model=mn,n_test=len(te),pos=int(yte.sum()),auc=wauc(yte,p,wte),auc_lo=ci[0],auc_hi=ci[1],ap=average_precision_score(yte,p,sample_weight=wte),brier=brier_score_loss(yte,p,sample_weight=wte),top20=topcap(yte,p,wte)))
        preds[(sn,mn)]=(te.index.values,p)
res=pd.DataFrame(rows); res['base_rate_w']=np.nan
for sn,(trm,tem) in splits.items():
    te=r[tem]; res.loc[res.split==sn,'base_rate_w']=np.average(te.y,weights=te.wn)
res.round(4).to_csv('/home/sandbox/hhdata/out/model_results.csv',index=False)
pd.set_option('display.width',250); print(res.round(3).drop(columns=['split']).to_string())

# --- Final deployable model: logistic regression on S2-style pooled data, trained on ALL renters (non-PA/NY + PA/NY) for the tool
allm=make_pipeline(SimpleImputer(strategy='median'),StandardScaler(),LogisticRegression(max_iter=1000))
allm.fit(r[F],r.y,logisticregression__sample_weight=r.wn)
imp=allm[0]; sc=allm[1]; lr=allm[2]
coef=lr.coef_[0]; 
dep=dict(features=F,median=imp.statistics_.tolist(),mean=sc.mean_.tolist(),scale=sc.scale_.tolist(),coef=coef.tolist(),intercept=float(lr.intercept_[0]))
# score distribution for percentile
sc_all=allm.predict_proba(r[F])[:,1]
dep['pctl_grid']=np.quantile(sc_all,np.linspace(0,1,101)).round(5).tolist()
dep['base_rate_weighted']=float(np.average(r.y,weights=r.wn)); dep['n_renters']=int(len(r)); dep['n_behind']=int(r.y.sum())
json.dump(dep,open('/home/sandbox/hhdata/out/deploy_lr.json','w'))
print(dict(zip(F,np.round(coef,3))))
# --- Audit on S1 strict test with LR (trained excl PA/NY)
sn=list(splits)[0]; trm,tem=splits[sn]
m=models()['Logistic regression']; m.fit(r[trm][F],r[trm].y,logisticregression__sample_weight=r[trm].wn)
te=r[tem].copy(); te['p']=m.predict_proba(te[F])[:,1]
th=np.quantile(te.p,0.8); te['flag']=(te.p>=th).astype(int)
def grp(row):
    if row.RHISPANIC==2: return 'Hispanic'
    return {1:'White NH',2:'Black NH',3:'Asian NH',4:'Other NH'}.get(row.RRACE,np.nan)
te['race']=te.apply(grp,axis=1)
te['sex']=te.EGENID_BIRTH.map({1:'Male',2:'Female'})
te['ageb']=pd.cut(te.age,[0,34,49,64,120],labels=['18-34','35-49','50-64','65+'])
te['state']=te.EST_ST.map({42:'Pennsylvania',36:'New York'})
aud=[]
for col in ['race','sex','ageb','state']:
    for g,d in te.groupby(col,observed=True):
        y=d.y.values;w=d.wn.values;f=d.flag.values
        aud.append(dict(attribute=col,group=str(g),n=len(d),behind=int(y.sum()),
          base_rate=np.average(y,weights=w),flag_rate=np.average(f,weights=w),
          tpr=(w[(f==1)&(y==1)].sum()/w[y==1].sum()) if y.sum()>0 else np.nan,
          fpr=(w[(f==1)&(y==0)].sum()/w[y==0].sum()),
          auc=wauc(y,d.p.values,w) if 0<y.sum()<len(y) else np.nan))
au=pd.DataFrame(aud); au.round(3).to_csv('/home/sandbox/hhdata/out/audit_s1.csv',index=False); print(au.round(3).to_string())
te[['p','y','wn','race','sex','ageb','state']].to_csv('/home/sandbox/hhdata/out/s1_test_scored.csv',index=False)
# metro subsets (strict test, LR)
for nm,mk in [('NYC MSA',te.EST_MSA==35620),('Philadelphia MSA',te.EST_MSA==37980)]:
    d=te[mk]
    print(nm,len(d),int(d.y.sum()),'AUC',round(wauc(d.y.values,d.p.values,d.wn.values),3) if d.y.sum()>5 else 'NA')
print('sklearn',sklearn.__version__)
