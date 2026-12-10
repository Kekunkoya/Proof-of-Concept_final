import sys, json, numpy as np, pandas as pd, warnings, time
warnings.filterwarnings('ignore')
from feats import *
import xgboost as xgb
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score, average_precision_score, brier_score_loss
a,F_in,F_full,regions=load()
a=a.sort_values(['client_id','t','interaction_id']).reset_index(drop=True)
# homelessness-flag label: later contact (strictly after this one) with flag_homeless==1
ct=pd.Series(np.where(a.homeless==1,a.t,np.inf))
rev=ct[::-1].groupby(a.client_id[::-1].values).cummin()[::-1]
nxt=rev.groupby(a.client_id.values).shift(-1).fillna(np.inf).values
a['gap_h']=nxt-a.t.values
H=[30,60,90,180,365]
for h in H: a[f'z{h}']=((a.gap_h>0)&(a.gap_h<=h)).astype(int)
g=a.groupby('client_id')
a['prior_hl']=g['homeless'].cumsum()-a['homeless']
a['ever_hl']=((a.prior_hl+a.homeless)>0).astype(int)
C=(pd.Timestamp('2025-01-01')-pd.Timestamp('2023-09-01')).days
print('base rates (complete follow-up):',{h:round(a[a[f'ok{h}']==1][f'z{h}'].mean(),4) for h in H},flush=True)
XP=dict(max_depth=4,n_estimators=200,learning_rate=0.05,subsample=0.8,colsample_bytree=0.8,min_child_weight=20,tree_method='hist',n_jobs=24,random_state=0,eval_metric='logloss')
def ci(y,p,n=200,seed=0):
    r=np.random.RandomState(seed); idx=np.arange(len(y)); v=[]
    # bootstrap by client is better; approximate by resampling rows in client blocks
    return None
rows=[];preds={}
for h in H:
    t0=time.time(); y=f'z{h}'; ok=a[f'ok{h}']==1
    tr=a[ok&((a.t+h)<=C)]; te=a[ok&(a.t>=C)].copy()
    mu=tr[F_in].mean(); sd=tr[F_in].std().replace(0,1)
    lr=LogisticRegression(C=1.0,max_iter=300).fit((tr[F_in]-mu)/sd,tr[y])
    xi=xgb.XGBClassifier(**XP).fit(tr[F_in],tr[y])
    xf=xgb.XGBClassifier(**{**XP,'max_depth':5}).fit(tr[F_full],tr[y])
    P={'persistence':te.ever_hl.values+1e-6*te.homeless.values,'LR':lr.predict_proba((te[F_in]-mu)/sd)[:,1],
       'XGB_intake':xi.predict_proba(te[F_in])[:,1],'XGB_full':xf.predict_proba(te[F_full])[:,1]}
    # threshold: top 10% of full-model scores on the last 20% of training period
    vs=tr.t.quantile(0.8); va=tr[tr.t>=vs]
    thr={'XGB_full':float(np.quantile(xf.predict_proba(va[F_full])[:,1],0.90)),'XGB_intake':float(np.quantile(xi.predict_proba(va[F_in])[:,1],0.90))}
    for k,p in P.items():
        r={'h':h,'model':k,'n_tr':len(tr),'n_te':len(te),'base_te':te[y].mean(),'auc':roc_auc_score(te[y],p),'ap':average_precision_score(te[y],p)}
        if k!='persistence': r['brier']=brier_score_loss(te[y],p); r['mean_p']=p.mean()
        if k in thr:
            f=p>=thr[k]; r['thr']=thr[k]; r['flag_share']=f.mean(); r['precision']=te[y][f].mean() if f.sum() else np.nan; r['recall']=f[te[y]==1].mean(); r['lift']=r['precision']/te[y].mean()
        rows.append(r)
    P2=te[['client_id','k','homeless','gender','veteran','age','region','county',y]].copy()
    for k,p in P.items(): P2['p_'+k]=p
    P2.to_pickle(f'pred_{h}.pkl')
    print(h,round(time.time()-t0),'s',[(r['model'],round(r['auc'],3)) for r in rows if r['h']==h],flush=True)
pd.DataFrame(rows).to_csv('results_homeless.csv',index=False)
