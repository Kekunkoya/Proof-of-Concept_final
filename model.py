import pandas as pd,numpy as np,json
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier,HistGradientBoostingClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import roc_auc_score
from xgboost import XGBClassifier
feat=['INCOME','EXPNS_DIF','CURFOODSUF','ANYWORK','WRKLOSSRV','ENERGY','HSE_TEMP','ANXIOUS','DOWN','THHLD_NUMPER','THHLD_NUMKID','EEDUC','RENTCHNG']
d=pd.read_csv('behind_evict.csv')
med=d[feat].median()
X=d[feat].fillna(med).values;y=d.y2.values;w=d.wn.values
pany=d.EST_ST.isin([42,36]).values
splits={'S1 train non-PA/NY to 2023, test PA/NY 2024':((~pany)&(d.year<=2023).values,pany&(d.year==2024).values),
'S2 train non-PA/NY, test PA/NY all waves':(~pany,pany),
'S3 train 2022-2023, test 2024 (all states)':((d.year<=2023).values,(d.year==2024).values)}
def models():
    return {'LR':'lr','RF':RandomForestClassifier(300,min_samples_leaf=20,n_jobs=4,random_state=0),
    'HistGB':HistGradientBoostingClassifier(max_depth=3,learning_rate=0.05,max_iter=200,random_state=0),
    'XGBoost':XGBClassifier(n_estimators=250,max_depth=3,learning_rate=0.05,subsample=0.8,colsample_bytree=0.8,n_jobs=4,random_state=0,verbosity=0)}
rng=np.random.default_rng(0);rows=[]
for sn,(tr,te) in splits.items():
    for mn,m in models().items():
        if m=='lr':
            sc=StandardScaler().fit(X[tr]);m=LogisticRegression(max_iter=1000,C=0.5);m.fit(sc.transform(X[tr]),y[tr],sample_weight=w[tr]);p=m.predict_proba(sc.transform(X[te]))[:,1]
        else:
            m.fit(X[tr],y[tr],sample_weight=w[tr]);p=m.predict_proba(X[te])[:,1]
        yt,wt=y[te],w[te];auc=roc_auc_score(yt,p,sample_weight=wt)
        bs=[]
        for _ in range(200):
            i=rng.integers(0,len(yt),len(yt))
            if yt[i].min()==yt[i].max():continue
            bs.append(roc_auc_score(yt[i],p[i],sample_weight=wt[i]))
        rows.append(dict(split=sn,model=mn,n_test=int(te.sum()),pos=int(yt.sum()),auc=round(auc,3),lo=round(np.percentile(bs,2.5),3),hi=round(np.percentile(bs,97.5),3)))
        print(rows[-1],flush=True)
pd.DataFrame(rows).to_csv('model_results.csv',index=False)
