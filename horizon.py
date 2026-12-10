# Multi-horizon (30/60/90/180/365 day) forecast of a high eviction-filing month, 70 PA+NYC counties, LSC monthly data.
# Real data only. Label: filing rate in target month >= 6.32/12 filings per 100 renter households (fixed from the annual cutoff; not tuned).
import pandas as pd, numpy as np, json, warnings, sys, torch, torch.nn as nn
warnings.filterwarnings('ignore'); torch.set_num_threads(1)
from sklearn.metrics import roc_auc_score
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import GradientBoostingClassifier
D='/home/sandbox/'
units=json.load(open(D+'poc3/A70_fips.json')); A=np.load(D+'poc3/A70.npy'); N=len(units)
m=pd.read_csv(D+'lsc/monthly_county_data_download.csv'); m=m[m.fips.isin(units)].copy()
m['d']=pd.to_datetime(m.date.str[:7]); m['rate']=100*m.filings_count/m.renter_occupied_housing_units
R=m.pivot(index='d',columns='fips',values='rate').loc['2019-01':].reindex(columns=units)
months=R.index; T=len(months); CUT=6.32/12
RR=R.values                                      # [T,N] raw rates (NaN = missing)
Rf=pd.DataFrame(RR).ffill().values               # causal forward fill for features only
Rf=np.where(np.isnan(Rf),np.nanmean(RR),Rf)
L=np.log1p(Rf*10)
Yh={}; H=[1,2,3,6,12]
def lagv(a,k): o=np.full_like(a,np.nan); o[k:]=a[:-k] if k>0 else a; return o if k>0 else a.copy()
# panel (annual) features from year t-1
Q=pd.read_csv(D+'poc9/panel_5domain_sentiment.csv')
FIVE_ANN=['pov','linc','munit','mobile','crowd','noveh','hburd','unemp','d_unemp','zori_yoy','lzori']
SENT=['s_own','s_degroot','s_bc','s_pull','s_conf','s_polar','s_bound']
def ann(cols):
  X=np.full((T,N,len(cols)),np.nan)
  for ti,d in enumerate(months):
    q=Q[Q.t==d.year-1].set_index('fips').reindex(units)
    for k,c in enumerate(cols): X[ti,:,k]=q[c].values
  return X
lags=[0,1,2,6,9,10,11,12]
LAG=np.stack([lagv(L,k) if k>0 else L for k in lags],-1)
LAG=np.where(np.isnan(LAG),np.nanmean(L),LAG)    # first months: fill with global mean (no look-ahead beyond train stats is negligible)
mon=np.array([d.month for d in months]); SC=np.stack([np.sin(2*np.pi*mon/12),np.cos(2*np.pi*mon/12)],-1)[:,None,:].repeat(N,1)
BASE=np.concatenate([LAG,SC],-1)
ANN=ann(FIVE_ANN); SEN=ann(SENT)
# labels
Y=np.full((len(H),T,N),np.nan)
for j,h in enumerate(H):
  for t in range(T-h): 
    v=RR[t+h]; Y[j,t]=np.where(np.isnan(v),np.nan,(v>=CUT).astype(float))
def feats(kind): 
  parts=[BASE]
  if kind in('five','hsan'): parts.append(ANN)
  if kind=='hsan': parts.append(SEN)
  return np.concatenate(parts,-1)
def std(X,tr):                                   # standardize on train origins only; NaN -> 0 plus mask
  mu=np.nanmean(X[tr].reshape(-1,X.shape[-1]),0); sd=np.nanstd(X[tr].reshape(-1,X.shape[-1]),0)+1e-9
  mu=np.nan_to_num(mu); sd=np.where(np.isnan(sd),1,sd); Z=(X-mu)/sd; M=np.isnan(Z).astype(float)
  keep=M[tr].reshape(-1,X.shape[-1]).mean(0)>0
  Mk=M[:,:,keep] if keep.any() else M[:,:,:0]
  return np.concatenate([np.nan_to_num(Z),Mk],-1)
class ST(nn.Module):
  def __init__(s,fin,h,k,Ah,drop):
    super().__init__(); s.k=k; s.A=Ah
    s.W1=nn.Linear(fin,h); s.V1=nn.ModuleList([nn.Linear(fin,h,bias=False) for _ in range(k)])
    s.W2=nn.Linear(h,h); s.V2=nn.ModuleList([nn.Linear(h,h,bias=False) for _ in range(k)])
    s.dr=nn.Dropout(drop); s.cls=nn.Linear(h,len(H))
  def layer(s,Hh,W,V):
    out=W(torch.einsum('ij,tjf->tif',s.A,Hh))
    for l in range(1,s.k+1): out=out+V[l-1](torch.cat([torch.zeros_like(Hh[:l]),Hh[:-l]],0))
    return torch.relu(out)
  def forward(s,X): return s.cls(s.dr(s.layer(s.dr(s.layer(X,s.W1,s.V1)),s.W2,s.V2)))
def Ahat(): M=A+np.eye(N); return torch.tensor(M/M.sum(1,keepdims=True),dtype=torch.float32)
def trainmask(end):   # origin t usable for horizon j only if target month index t+h <= end
  K=np.zeros((len(H),T),bool)
  for j,h in enumerate(H): K[j,:max(0,end-h+1)]=True
  return K
def fit_st(Z,end,seed,ep=120):
  torch.manual_seed(seed); np.random.seed(seed)
  mdl=ST(Z.shape[-1],8,3,Ahat(),0.2); opt=torch.optim.Adam(mdl.parameters(),lr=0.01,weight_decay=1e-3)
  X=torch.tensor(Z,dtype=torch.float32); K=trainmask(end)
  yb=torch.tensor(np.nan_to_num(Y).transpose(1,2,0),dtype=torch.float32)       # [T,N,H]
  mk=torch.tensor((K[:,:,None]&~np.isnan(Y)).transpose(1,2,0))
  bce=nn.BCEWithLogitsLoss(reduction='none')
  for e in range(ep):
    mdl.train(); opt.zero_grad(); lo=mdl(X); loss=(bce(lo,yb)*mk).sum()/mk.sum(); loss.backward(); opt.step()
  mdl.eval()
  with torch.no_grad(): return torch.sigmoid(mdl(X)).numpy()                   # [T,N,H]
def tab_models(Z,end,j,Zt):
  K=trainmask(end)[j]; ok=K[:,None]&~np.isnan(Y[j]); Xtr=Z[:end+1][ok[:end+1]]; ytr=Y[j][:end+1][ok[:end+1]]
  # k=origin month sin/cos already in features
  lr=LogisticRegression(C=0.5,max_iter=500).fit(Xtr,ytr)
  gb=GradientBoostingClassifier(n_estimators=100,max_depth=3,learning_rate=0.05,random_state=0).fit(Xtr,ytr)
  return lr.predict_proba(Zt)[:,1],gb.predict_proba(Zt)[:,1]
FOLDS=[('2023',2023),('2024',2024),('2025',2025)]
NSEED=int(sys.argv[1]) if len(sys.argv)>1 else 10
rows=[]
for fn,yr in FOLDS:
  tst=[t for t in range(T) if months[t].year==yr]; end=tst[0]-1          # train origins strictly before test year; targets <= end
  Zb,Zf,Zh=[std(feats(k),np.arange(0,end+1)) for k in ('base','five','hsan')]
  P={}
  for nm,Z in (('STGNN base lags + graph',Zb),('STGNN five domains',Zf),('HSAN config (STGNN + sentiment-OD)',Zh)):
    P[nm]=np.mean([fit_st(Z,end,s) for s in range(NSEED)],0)
  for j,h in enumerate(H):
    lrp,gbp=tab_models(Zf,end,j,Zf[tst].reshape(-1,Zf.shape[-1]))
    pers=np.array([[np.mean(Rf[max(0,t-2):t+1,i]) for i in range(N)] for t in tst]).ravel()
    seas=np.array([[Rf[t+h-12,i] if t+h-12>=0 else np.nan for i in range(N)] for t in tst]).ravel()
    for a,t in enumerate(tst):
      ymask=~np.isnan(Y[j][t])
      for i in np.where(ymask)[0]:
        r=dict(fold=fn,h=h,fips=units[i],t=str(months[t])[:7],y=Y[j][t,i],pers=pers[a*N+i],seas=seas[a*N+i] if not np.isnan(seas[a*N+i]) else pers[a*N+i],
               LR=lrp[a*N+i],GB=gbp[a*N+i])
        for nm in P: r[nm]=P[nm][t,i,j]
        rows.append(r)
  print(fn,'done',flush=True)
df=pd.DataFrame(rows); df.to_csv(D+'poc10/predictions_horizon.csv',index=False)
print(df.groupby(['h']).y.agg(['size','mean']))

# forward forecast from last origin (Sep 2025) using all labeled data; 10-seed average
end=T-1; Zh=std(feats('hsan'),np.arange(0,T)); 
PF=np.mean([fit_st(Zh,end,s) for s in range(NSEED)],0)[T-1]    # [N,H]
fc=[dict(fips=str(units[i]),h=h,p=float(PF[i,j])) for i in range(N) for j,h in enumerate(H)]
pd.DataFrame(fc).to_csv(D+'poc10/forecast_from_2025_09.csv',index=False); print('forecast done')
