import numpy as np, pandas as pd, warnings
warnings.filterwarnings('ignore')
from sklearn.metrics import roc_auc_score
from sklearn.model_selection import KFold
from xgboost import XGBClassifier
exec(open('/home/sandbox/hhdata/agency/cmp.py').read().split('rows=[]')[0])
d=pd.read_pickle('/home/sandbox/hi/part1.pkl')
num=lambda s: pd.to_numeric(s,errors='coerce')
g=d.groupby('interaction_id').agg(zip_code=('zip_code','first'),mh=('need_mental_health',lambda s:num(s).max())).reset_index()
m=a.merge(g,on='interaction_id',how='inner')
m['zip5']=m.zip_code.astype(str).str.extract(r'(\d{5})')[0]; m['zip3']=m.zip5.str[:3]
m['mh']=m.mh.fillna(0)
# simplified ALICE threshold: median by region x household size, from training-period rows only
al=d.groupby('interaction_id').agg(thr=('alice_threshold',lambda s:num(s).iloc[0])).reset_index()
m=m.merge(al,on='interaction_id')
trm=m[m.t<C]
lk=trm.groupby(['region','hh_c']).thr.median(); lk_h=trm.groupby('hh_c').thr.median()
LK={}
for r in regions:
    for h in range(1,11):
        LK[(r,h)]=float(lk.get((r,h),lk_h.get(h,np.nan)))
m['alice_thr_s']=[LK.get((str(r),int(h)),np.nan) for r,h in zip(m.region,m.hh_c)]
m['alice_ratio_s']=m.inc_mid/m.alice_thr_s
def zenc(tr,te,y,col,k=50):
    pr=tr[y].mean()
    def enc(fit,app):
        s=fit.groupby(col)[y].agg(['sum','count']); e=(s['sum']+k*pr)/(s['count']+k); return app[col].map(e).fillna(pr),e
    tr=tr.copy(); tr['zte']=0.0
    for a_,b_ in KFold(5,shuffle=True,random_state=0).split(tr):
        tr.iloc[b_,tr.columns.get_loc('zte')]=enc(tr.iloc[a_],tr.iloc[b_])[0].values
    te_e,e=enc(tr,te); return tr.zte.values,te_e.values,e,pr
