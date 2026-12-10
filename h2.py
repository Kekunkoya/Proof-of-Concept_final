import numpy as np, pandas as pd, warnings
warnings.filterwarnings('ignore')
from sklearn.metrics import roc_auc_score
from feats import *
a,_,_,_=load()
print('share of any-crisis contacts that carry homeless flag:',round(a[a.lab==1].homeless.mean(),3),'; homeless contacts that are lab=1:',round(a[a.homeless==1].lab.mean(),3))
# bootstrap CI by client (test fold)
rng=np.random.RandomState(0); out=[]
for h in [30,60,90,180,365]:
    P=pd.read_pickle(f'pred_{h}.pkl'); y=P[f'z{h}'].values
    cl=P.client_id.values; u,inv=np.unique(cl,return_inverse=True); res={}
    W=[rng.multinomial(len(u),np.ones(len(u))/len(u))[inv].astype(float) for b in range(100)]
    for m in ['persistence','LR','XGB_intake','XGB_full']:
        p=P['p_'+m].values; bs=[roc_auc_score(y,p,sample_weight=w) for w in W]
        res[m]=(roc_auc_score(y,p),np.percentile(bs,2.5),np.percentile(bs,97.5))
    for m,v in res.items(): out.append({'h':h,'model':m,'auc':v[0],'lo':v[1],'hi':v[2]})
    print(h,{m:tuple(round(x,3) for x in v) for m,v in res.items()},flush=True)
pd.DataFrame(out).to_csv('results_homeless_ci.csv',index=False)
