# Rolling-origin STGNN with five domain features + sentiment-OD (HSAN configuration) vs ablations/baselines.
import pandas as pd, numpy as np, json, warnings, torch, torch.nn as nn, sys
warnings.filterwarnings('ignore'); torch.set_num_threads(1)
from sklearn.metrics import roc_auc_score
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import GradientBoostingClassifier, RandomForestClassifier
D='/home/sandbox/'
Q=pd.read_csv(D+'poc9/panel_5domain_sentiment.csv'); units=json.load(open(D+'poc3/A70_fips.json')); A=np.load(D+'poc3/A70.npy'); N=len(units)
fr=pd.read_csv(D+'data/lsc/filing_rate_annual_pa_nyc.csv'); fr['fips']=fr.fips.astype(int)
R18=np.log1p(fr.set_index('fips').loc[units]['2018'].values)
DOM={'D1_socioeconomic':['pov','linc'],
     'D2_housing_quality':['munit','mobile','crowd','noveh'],
     'D3_labor':['unemp','d_unemp'],
     'D4_market_cost':['zori_yoy','lzori','hburd'],
     'D5_eviction_LSC':['lrate','delta','q4','q4tr','lrent']}
FIVE=sum(DOM.values(),[])
SENT_OD=['s_own','s_degroot','s_bc','s_pull','s_conf','s_polar','s_bound']
YEARS=list(range(2018,2025)); T=len(YEARS); TEST=[2021,2022,2023]
def tensor(feats,train_max):
  X=np.full((T,N,len(feats)),np.nan)
  for ti,y in enumerate(YEARS):
    if y<2019: continue
    d=Q[Q.t==y].set_index('fips').reindex(units)
    for k,f in enumerate(feats): X[ti,:,k]=d[f].values
  if 'lrate' in feats: X[0,:,feats.index('lrate')]=R18
  tr=X[:YEARS.index(train_max)+1]; mu=np.nanmean(tr.reshape(-1,len(feats)),0); sd=np.nanstd(tr.reshape(-1,len(feats)),0)+1e-9
  mu=np.nan_to_num(mu); sd=np.where(np.isnan(sd),1,sd)
  Z=(X-mu)/sd; M=np.isnan(Z).astype(float); Z=np.nan_to_num(Z)
  av=np.zeros((T,N,1)); av[1:]=1
  return torch.tensor(np.concatenate([Z,M,av],-1),dtype=torch.float32)
Y=np.full((T,N),np.nan); NR=np.full((T,N),np.nan)
for ti,y in enumerate(YEARS):
  if y>=2019:
    d=Q[Q.t==y].set_index('fips').reindex(units); Y[ti]=d.high.values; NR[ti]=np.log1p(d.next_rate.values)
class ST(nn.Module):
  def __init__(s,fin,h,k,Ah,drop):
    super().__init__(); s.k=k; s.A=Ah
    s.W1=nn.Linear(fin,h); s.V1=nn.ModuleList([nn.Linear(fin,h,bias=False) for _ in range(k)])
    s.W2=nn.Linear(h,h); s.V2=nn.ModuleList([nn.Linear(h,h,bias=False) for _ in range(k)])
    s.att=nn.Linear(h,h); s.q=nn.Linear(h,1,bias=False); s.dr=nn.Dropout(drop); s.cls=nn.Linear(h,1); s.reg=nn.Linear(h,1)
  def layer(s,H,W,V):
    out=W(torch.einsum('ij,tjf->tif',s.A,H))
    for l in range(1,s.k+1): out=out+V[l-1](torch.cat([torch.zeros_like(H[:l]),H[:-l]],0))
    return torch.relu(out)
  def forward(s,X):
    H=s.dr(s.layer(X,s.W1,s.V1)); H=s.dr(s.layer(H,s.W2,s.V2))
    Hs=torch.stack([H]+[torch.cat([torch.zeros_like(H[:l]),H[:-l]],0) for l in range(1,s.k+1)],0)
    a=torch.softmax(s.q(torch.tanh(s.att(Hs))),0); z=(a*Hs).sum(0)
    return s.cls(z).squeeze(-1), s.reg(z).squeeze(-1)
def Ahat(graph):
  M=A+np.eye(N) if graph else np.eye(N); return torch.tensor(M/M.sum(1,keepdims=True),dtype=torch.float32)
def fit(X,tr_years,seed,graph,h=8,ep=100,k=2):
  torch.manual_seed(seed); np.random.seed(seed)
  m=ST(X.shape[-1],h,k,Ahat(graph),0.2); opt=torch.optim.Adam(m.parameters(),lr=0.01,weight_decay=1e-3)
  ti=[YEARS.index(y) for y in tr_years]
  yb=torch.tensor(np.nan_to_num(Y[ti]),dtype=torch.float32); mk=torch.tensor(~np.isnan(Y[ti]))
  nr=NR[ti]; mu,sd=np.nanmean(nr),np.nanstd(nr); yr=torch.tensor(np.nan_to_num((nr-mu)/sd),dtype=torch.float32); mr=torch.tensor(~np.isnan(nr))
  bce=nn.BCEWithLogitsLoss(reduction='none')
  for e in range(ep):
    m.train(); opt.zero_grad(); lo,rg=m(X)
    loss=(bce(lo[ti],yb)*mk).sum()/mk.sum()+0.5*(((rg[ti]-yr)**2)*mr).sum()/mr.sum(); loss.backward(); opt.step()
  m.eval()
  with torch.no_grad(): lo,_=m(X)
  return torch.sigmoid(lo).numpy()
def drop(domains): return [f for d,fs in DOM.items() if d not in domains for f in fs]
VAR={ # name: (features, graph)
 'STGNN, five domains':(FIVE,True),
 'STGNN, five domains + sentiment-OD (HSAN config)':(FIVE+SENT_OD,True),
 'STGNN, five domains + sentiment only (no dynamics)':(FIVE+['s_own'],True),
 'STGNN, five domains, no graph edges':(FIVE,False),
 'STGNN + sentiment-OD, no graph edges':(FIVE+SENT_OD,False),
 'STGNN, D5 eviction (LSC) only':(DOM['D5_eviction_LSC'],True),
 'STGNN, sentiment-OD only':(SENT_OD,True)}
for d in DOM: VAR['HSAN config without '+d]=(drop([d])+SENT_OD,True)
NSEED=int(sys.argv[1]) if len(sys.argv)>1 else 10
pred={}   # name -> {T: prob [T,N]}
for name,(feats,g) in VAR.items():
  pred[name]={}
  for Tt in TEST:
    X=tensor(feats,YEARS[YEARS.index(Tt)-1]+0 if False else Tt-1)   # standardize on train years <= Tt-1
    trY=[y for y in YEARS if 2019<=y<=Tt-1]
    pred[name][Tt]=np.mean([fit(X,trY,s,g) for s in range(NSEED)],0)
  print('done',name,flush=True)
# tabular baselines
def tab(feats,y):
  d=Q[Q.t==y].set_index('fips').reindex(units); return d[feats].values, d.high.values
for bname,mk,feats in [('LR, five domains',lambda:LogisticRegression(C=1.0,max_iter=2000),FIVE),
                       ('LR, five domains + sentiment-OD',lambda:LogisticRegression(C=1.0,max_iter=2000),FIVE+SENT_OD),
                       ('GB, five domains + sentiment-OD',lambda:GradientBoostingClassifier(n_estimators=100,max_depth=2,random_state=0),FIVE+SENT_OD),
                       ('RF, five domains + sentiment-OD',lambda:RandomForestClassifier(n_estimators=300,max_depth=4,random_state=0,n_jobs=1),FIVE+SENT_OD)]:
  pred[bname]={}
  for Tt in TEST:
    Xs,ys=zip(*[tab(feats,y) for y in range(2019,Tt)]); Xtr=np.vstack(Xs); ytr=np.concatenate(ys); ok=~np.isnan(ytr)
    med=np.nanmedian(Xtr,0); med=np.nan_to_num(med); sd=np.nanstd(Xtr,0)+1e-9; sd=np.where(np.isnan(sd),1,sd)
    f=lambda X:(np.where(np.isnan(X),med,X)-med)/sd
    m=mk().fit(f(Xtr)[ok],ytr[ok]); Xt,_=tab(feats,Tt); p=np.full((T,N),np.nan); p[YEARS.index(Tt)]=m.predict_proba(f(Xt))[:,1]; pred[bname][Tt]=p
pred['Persistence (rank by current filing rate)']={}
for Tt in TEST:
  d=Q[Q.t==Tt].set_index('fips').reindex(units); p=np.full((T,N),np.nan); r=d.rate.values; p[YEARS.index(Tt)]=np.where(np.isnan(r),np.nanmedian(r),r); pred['Persistence (rank by current filing rate)'][Tt]=p
# evaluation: pooled across test years, county-cluster bootstrap
rows=[]; ys=[];cs=[]; ti_list=[]
for Tt in TEST:
  ti=YEARS.index(Tt); ok=~np.isnan(Y[ti]); ys.append(Y[ti][ok]); cs.append(np.array(units)[ok]); ti_list.append(np.full(ok.sum(),Tt))
yv=np.concatenate(ys); cv=np.concatenate(cs); tv=np.concatenate(ti_list)
def getp(name):
  out=[]
  for Tt in TEST:
    ti=YEARS.index(Tt); ok=~np.isnan(Y[ti]); out.append(pred[name][Tt][ti][ok])
  return np.concatenate(out)
P={n:getp(n) for n in pred}
rng=np.random.default_rng(0); uc=np.array(units); B=1000
cl_idx={c:np.where(cv==c)[0] for c in uc}
boots=[]
for b in range(B):
  samp=rng.choice(uc,len(uc)); idx=np.concatenate([cl_idx[c] for c in samp]); boots.append(idx)
def bauc(p):
  r=[]
  for idx in boots:
    if len(set(yv[idx]))<2: r.append(np.nan); continue
    r.append(roc_auc_score(yv[idx],p[idx]))
  return np.array(r)
pers=P['Persistence (rank by current filing rate)']; base=P['STGNN, five domains']; hsan=P['STGNN, five domains + sentiment-OD (HSAN config)']
bp={n:bauc(p) for n,p in P.items()}
out=[]
for n,p in P.items():
  per={int(Tt):float(roc_auc_score(Y[YEARS.index(Tt)][~np.isnan(Y[YEARS.index(Tt)])],pred[n][Tt][YEARS.index(Tt)][~np.isnan(Y[YEARS.index(Tt)])])) for Tt in TEST}
  lo,hi=np.nanpercentile(bp[n],[2.5,97.5]); d1=bp[n]-bp['Persistence (rank by current filing rate)']; d2=bp[n]-bp['STGNN, five domains']
  out.append(dict(model=n,auc_pooled=roc_auc_score(yv,p),ci_lo=lo,ci_hi=hi,**{f'auc_test_t{k}':v for k,v in per.items()},
    diff_vs_persistence=np.nanmean(d1),dp_lo=np.nanpercentile(d1,2.5),dp_hi=np.nanpercentile(d1,97.5),
    diff_vs_STGNN5=np.nanmean(d2),d5_lo=np.nanpercentile(d2,2.5),d5_hi=np.nanpercentile(d2,97.5)))
R=pd.DataFrame(out); R.to_csv(D+'poc9/results_5domain_sentiment.csv',index=False)
pd.set_option('display.width',250); pd.set_option('display.max_colwidth',60)
print(R.round(3).to_string()); print('n pooled',len(yv),'positives',int(yv.sum()),'seeds',NSEED)
pd.DataFrame({'fips':cv,'t':tv,'y':yv,**{n:p for n,p in P.items()}}).to_csv(D+'poc9/predictions_pooled.csv',index=False)
