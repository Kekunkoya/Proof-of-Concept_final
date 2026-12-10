import pandas as pd, numpy as np
from sklearn.metrics import roc_auc_score
P=pd.read_csv('predictions_horizon.csv')
M=['pers','seas','LR','GB','STGNN base lags + graph','STGNN five domains','HSAN config (STGNN + sentiment-OD)']
rng=np.random.default_rng(1); out=[]
for h,g in P.groupby('h'):
  y=g.y.values; uc=g.fips.unique(); cl={c:np.where(g.fips.values==c)[0] for c in uc}
  boots=[np.concatenate([cl[c] for c in rng.choice(uc,len(uc))]) for _ in range(250)]
  A={m:np.array([roc_auc_score(y[i],g[m].values[i]) for i in boots]) for m in M}
  for m in M:
    d=A[m]-A['pers']; r=dict(h=h,days={1:30,2:60,3:90,6:180,12:365}[h],model=m,n=len(g),base=y.mean(),auc=roc_auc_score(y,g[m]),lo=np.percentile(A[m],2.5),hi=np.percentile(A[m],97.5),
      d_pers=d.mean(),dp_lo=np.percentile(d,2.5),dp_hi=np.percentile(d,97.5))
    for f,gf in g.groupby('fold'): r['auc_'+str(f)]=roc_auc_score(gf.y,gf[m])
    k=int(.2*len(g)); r['prec_top20']=g.y.values[np.argsort(-g[m].values)[:k]].mean()
    out.append(r)
R=pd.DataFrame(out); R.to_csv('results_horizon.csv',index=False)
pd.set_option('display.width',250)
print(R[['days','model','n','base','auc','lo','hi','d_pers','dp_lo','dp_hi','auc_2023','auc_2024','auc_2025','prec_top20']].round(3).to_string())
