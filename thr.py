import sys, json, numpy as np, pandas as pd, xgboost as xgb, warnings, time
warnings.filterwarnings('ignore')
from sklearn.metrics import roc_auc_score
from feats import *
a,F_in,F_full,regions=load()
C=(pd.Timestamp('2025-01-01')-pd.Timestamp('2023-09-01')).days
H=[30,60,90,180,365]
P_IN=dict(n_estimators=200,max_depth=4,learning_rate=0.05,subsample=0.8,colsample_bytree=0.8,min_child_weight=20,tree_method='hist',n_jobs=8,random_state=0,eval_metric='logloss')
P_FULL={**P_IN,'max_depth':5}
def pick(y,p):
    o=np.argsort(-p); ys=y[o]; ps=p[o]; tp=np.cumsum(ys); k=np.arange(1,len(y)+1)
    prec=tp/k; rec=tp/ys.sum(); f1=2*prec*rec/(prec+rec+1e-12)
    i_f=int(np.argmax(f1)); i_r=int(np.argmax(rec>=0.65))
    return float(ps[i_f]),float(ps[i_r])
def ev(y,p,t):
    f=p>=t; tp=(f&(y==1)).sum()
    return dict(share=float(f.mean()),precision=float(tp/max(f.sum(),1)),recall=float(tp/y.sum()),specificity=float(((~f)&(y==0)).sum()/(y==0).sum()),npv=float(((~f)&(y==0)).sum()/max((~f).sum(),1)))
rows=[]
for h in H:
    t0=time.time(); y=f'y{h}'; ok=a[f'ok{h}']==1
    tr=a[ok&((a.t+h)<=C)]; te=a[ok&(a.t>=C)]
    vs=tr.t.quantile(0.8); gap=(vs-h)>tr.t.min()+60
    trs=tr[(tr.t+h)<=vs] if gap else tr[tr.t<vs]; va=tr[tr.t>=vs]
    for key,F,PP in [('full',F_full,P_FULL),('intake',F_in,P_IN)]:
        m1=xgb.XGBClassifier(**PP).fit(trs[F],trs[y]); pv=m1.predict_proba(va[F])[:,1]
        tf,tr_=pick(va[y].values,pv)
        m2=xgb.XGBClassifier(**PP).fit(tr[F],tr[y]); pt=m2.predict_proba(te[F])[:,1]
        for rule,t in [('f1',tf),('recall65',tr_)]:
            r=dict(h=h,model=key,rule=rule,thr=t,val_auc=roc_auc_score(va[y],pv),test_auc=roc_auc_score(te[y],pt),base_te=float(te[y].mean()),n_val=len(va),n_te=len(te))
            r.update({'val_'+k:v for k,v in ev(va[y].values,pv,t).items()}); r.update({'te_'+k:v for k,v in ev(te[y].values,pt,t).items()})
            rows.append(r)
    print(h,round(time.time()-t0),'s',flush=True)
    pd.DataFrame(rows).to_csv('yesno_thresholds.csv',index=False)
