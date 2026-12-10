import json, numpy as np, pandas as pd, warnings, xgboost as xgb
warnings.filterwarnings('ignore')
from feats import *
from sklearn.metrics import roc_auc_score
a,F_in,F_full,regions=load()
a=a.sort_values(['client_id','t','interaction_id']).reset_index(drop=True)
ct=pd.Series(np.where(a.homeless==1,a.t,np.inf)); rev=ct[::-1].groupby(a.client_id[::-1].values).cummin()[::-1]
a['gap_h']=rev.groupby(a.client_id.values).shift(-1).fillna(np.inf).values-a.t.values
g=a.groupby('client_id'); a['prior_hl']=g['homeless'].cumsum()-a['homeless']; a['ever_hl']=((a.prior_hl+a.homeless)>0).astype(int)
a['nxt_any']=g['t'].shift(-1)-a.t   # days to next contact of any kind
H=[30,60,90,180,365]
for h in H: a[f'z{h}']=((a.gap_h>0)&(a.gap_h<=h)).astype(int)
# 1. cumulative-incidence curves (complete 365-day follow-up only)
c=a[a.ok365==1]; days=np.arange(0,366,5)
def cif(d): 
    gp=d.gap_h.values; return [float(((gp>0)&(gp<=x)).mean()) for x in days]
curves={'All contacts':c,'Homeless-services referral at this contact':c[c.homeless==1],'No homeless-services referral at this contact':c[c.homeless==0],
        'First contact (no earlier contact)':c[c.k==0],'Returning client (earlier contact)':c[c.k>0],'Earlier homeless-services referral':c[c.prior_hl>0]}
rows=[]
for k,d in curves.items():
    v=cif(d)
    for x,y in zip(days,v): rows.append({'group':k,'day':int(x),'cum_incidence':y,'n':len(d)})
    ev=d.gap_h[(d.gap_h>0)&(d.gap_h<=365)]
    print(k,len(d),'365d',round(v[-1],4),'median days to flagged return (among those who return flagged in 365d)',round(ev.median(),1) if len(ev) else None)
pd.DataFrame(rows).to_csv('cif_homeless.csv',index=False)
# 2. diagnostic: AUC among test contacts that have ANY later contact within h days (return-conditional)
C=(pd.Timestamp('2025-01-01')-pd.Timestamp('2023-09-01')).days
for h in [30,90,365]:
    P=pd.read_pickle(f'pred_{h}.pkl'); 
    te=a[(a[f'ok{h}']==1)&(a.t>=C)]; assert len(te)==len(P)
    m=((te.nxt_any>0)&(te.nxt_any<=h)).values
    print('return-conditional',h,'n',m.sum(),'base',round(te[f'z{h}'].values[m].mean(),3),{k:round(roc_auc_score(te[f'z{h}'].values[m],P['p_'+k].values[m]),3) for k in ['persistence','LR','XGB_intake','XGB_full']})
# 3. fairness (audit only) at 90d full model
P=pd.read_pickle('pred_90.pkl'); R=pd.read_csv('results_homeless.csv'); thr=R[(R.h==90)&(R.model=='XGB_full')].thr.iloc[0]
P['ab']=pd.cut(P.age.astype(float),[0,24,44,64,200],labels=['<25','25-44','45-64','65+']).astype(str)
fr=[]
for col in ['gender','veteran','ab','region']:
    for lv,d in P.groupby(col):
        if len(d)<2000 or d.z90.sum()<30: continue
        f=d.p_XGB_full>=thr
        fr.append({'attr':col,'level':lv,'n':len(d),'base':d.z90.mean(),'auc':roc_auc_score(d.z90,d.p_XGB_full),'flag_share':f.mean(),'recall':f[d.z90==1].mean(),'precision':d.z90[f].mean()})
F=pd.DataFrame(fr); F.to_csv('fairness_homeless.csv',index=False); print(F.round(3).to_string())
# 4. export final models
ex=json.load(open('/home/sandbox/ind2/xgb_full_export.json'))
XP=dict(max_depth=4,n_estimators=200,learning_rate=0.05,subsample=0.8,colsample_bytree=0.8,min_child_weight=20,tree_method='hist',n_jobs=24,random_state=0,eval_metric='logloss')
def dump(bst,F):
    cfg=json.loads(bst.save_config()); base=float(str(cfg['learner']['learner_model_param']['base_score']).strip('[]')); T=[]
    for tj in bst.get_dump(dump_format='json'):
        t=json.loads(tj); f=[];th=[];l=[];r=[]
        def walk(n):
            i=len(f); f.append(-1);th.append(0);l.append(-1);r.append(-1)
            if 'leaf' in n: th[i]=round(n['leaf'],5)
            else:
                f[i]=F.index(n['split']); th[i]=float(str(np.float32(n['split_condition'])))
                ch={c['nodeid']:c for c in n['children']}; l[i]=walk(ch[n['yes']]); r[i]=walk(ch[n['no']])
            return i
        walk(t); T.append([f,th,l,r])
    return base,T
def js_pred(base,T,x):
    z=np.log(base/(1-base))
    for f,th,l,r in T:
        i=0
        while f[i]>=0: i=l[i] if np.float32(x[f[i]])<np.float32(th[i]) else r[i]
        z+=th[i]
    return 1/(1+np.exp(-z))
out={'intake':{'features':F_in,'models':{}},'full':{'features':F_full,'models':{}},'counties':ex['counties']}
for h in H:
    d=a[a[f'ok{h}']==1]; y=f'z{h}'; vs=d.t.quantile(0.8); va=d[d.t>=vs]
    for key,F_,md in [('intake',F_in,4),('full',F_full,5)]:
        m=xgb.XGBClassifier(**{**XP,'max_depth':md}).fit(d[F_],d[y]); base,T=dump(m.get_booster(),F_)
        s=d[F_].sample(300,random_state=1); pj=np.array([js_pred(base,T,r) for r in s.values]); pp=m.predict_proba(s)[:,1]
        thr_=float(np.quantile(m.predict_proba(va[F_])[:,1],0.90))
        out[key]['models'][str(h)]={'n':int(len(d)),'base':round(float(d[y].mean()),5),'bs':base,'thr':round(thr_,5),'trees':T}
        print(h,key,'max diff',float(np.abs(pj-pp).max()),'thr',round(thr_,4),flush=True)
json.dump(out,open('hl_export.json','w'),separators=(',',':'))
import os; print(os.path.getsize('hl_export.json'))
