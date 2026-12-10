import json, numpy as np, pandas as pd, warnings, time
warnings.filterwarnings('ignore')
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier, HistGradientBoostingClassifier
from sklearn.metrics import roc_auc_score
from xgboost import XGBClassifier
a=pd.read_pickle('/home/sandbox/ind/agg.pkl')
a=a[a.region.astype(str)!='Out of State/Other'].copy()
regions=['Southwest','Southeast','East','South Central','Northeast','Chester','Northwest','Lehigh-Schuylkill','Central']
for r in regions: a['r_'+r]=(a.region.astype(str)==r).astype(int)
a['hh_c']=a.hh.clip(1,10).fillna(2)
band_mid={0:625,1251:1625,2001:2625,3251:3875,4501:5125,5751:6500}
a['inc_mid']=a.inc_lo.map(band_mid)
a['inc_band']=a.inc_lo.map({0:0,1251:1,2001:2,3251:3,4501:4,5751:5})
F=['hh_c','inc_band','n_housing','n_util','n_food','n_other','homeless','evict','unstable']+['r_'+r for r in regions]
C=(pd.Timestamp('2025-01-01')-pd.Timestamp('2023-09-01')).days
def mk(n):
    if n=='LR': return LogisticRegression(max_iter=3000)
    if n=='RF': return RandomForestClassifier(100,min_samples_leaf=50,max_depth=14,n_jobs=4,random_state=1)
    if n=='HistGB': return HistGradientBoostingClassifier(max_depth=4,learning_rate=0.05,max_iter=200,min_samples_leaf=50,random_state=1)
    return XGBClassifier(n_estimators=200,max_depth=4,learning_rate=0.05,subsample=0.8,colsample_bytree=0.8,min_child_weight=20,tree_method='hist',n_jobs=4,random_state=0,eval_metric='logloss')
rows=[]
for h in [30,60,90,180,365]:
    y=f'y{h}'; ok=a[f'ok{h}']==1
    tr=a[ok&((a.t+h)<=C)]; te=a[ok&(a.t>=C)]
    vs=tr.t.quantile(0.8); gap=(vs-h)>tr.t.min()+60
    trs=tr[(tr.t+h)<=vs] if gap else tr[tr.t<vs]; va=tr[tr.t>=vs]
    mu=trs[F].mean(); sd=trs[F].std().replace(0,1)
    for n in ['LR','RF','HistGB','XGBoost']:
        t0=time.time(); m=mk(n)
        Z=lambda d:(d[F]-mu)/sd if n=='LR' else d[F]
        m.fit(Z(trs),trs[y]); 
        rows.append(dict(h=h,model=n,val_auc=roc_auc_score(va[y],m.predict_proba(Z(va))[:,1]),test_auc=roc_auc_score(te[y],m.predict_proba(Z(te))[:,1]),n_test=len(te),base_te=te[y].mean(),sec=round(time.time()-t0)))
        print(rows[-1],flush=True)
    pd.DataFrame(rows).to_csv('cmp.csv',index=False)
