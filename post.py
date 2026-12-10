import pandas as pd, numpy as np
from sklearn.metrics import roc_auc_score
D='/home/sandbox/poc9/'; P=pd.read_csv(D+'predictions_pooled.csv'); P=P[P.t.isin([2022,2023])]
models=[c for c in P.columns if c not in('fips','t','y')]
rng=np.random.default_rng(1); uc=P.fips.unique(); cl={c:np.where(P.fips.values==c)[0] for c in uc}
boots=[np.concatenate([cl[c] for c in rng.choice(uc,len(uc))]) for _ in range(1000)]
y=P.y.values; res={}
for m in models: res[m]=np.array([roc_auc_score(y[i],P[m].values[i]) for i in boots])
pers=res['Persistence (rank by current filing rate)']; b5=res['STGNN, five domains']; out=[]
for m in models:
  lo,hi=np.percentile(res[m],[2.5,97.5]); d=res[m]-pers; e=res[m]-b5
  out.append(dict(model=m,auc_2022_23=roc_auc_score(y,P[m]),lo=lo,hi=hi,d_vs_persist=d.mean(),dp_lo=np.percentile(d,2.5),dp_hi=np.percentile(d,97.5),d_vs_STGNN5=e.mean(),d5_lo=np.percentile(e,2.5),d5_hi=np.percentile(e,97.5)))
R=pd.DataFrame(out); R.to_csv(D+'results_2022_23.csv',index=False); print(R.round(3).to_string()); print(len(y),int(y.sum()))
