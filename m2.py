import sys, warnings, time, numpy as np, pandas as pd
warnings.filterwarnings('ignore')
from feats import *
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import HistGradientBoostingClassifier, RandomForestClassifier
from sklearn.metrics import roc_auc_score, average_precision_score, brier_score_loss
import xgboost as xgb, torch, torch.nn as nn
torch.set_num_threads(8)
a,F_in,F_full,regions=load(); names,An=graph()
nodeidx={n:i for i,n in enumerate(names)}; nodeidx['Mckean']=nodeidx['McKean']
a['node']=a.county.astype(str).map(nodeidx).fillna(-1).astype(int)
NM=int(a.mi.max())+1; N=len(names)
C=(pd.Timestamp('2025-01-01')-pd.Timestamp('2023-09-01')).days
Cm=(2025-2023)*12+1-9   # month index of 2025-01 (=16)
# county-month features (only the origin's own past months are ever read)
g=a.groupby(['mi','node']).agg(n=('lab','size'),cr=('lab','mean'),hs=('n_housing','mean'),ip=('log_incpov','mean'),pv=('pov','mean')).reset_index()
g=g[g.node>=0]
X=np.zeros((NM,N,6),dtype=np.float32)
X[g.mi.values,g.node.values,0]=np.log1p(g.n.values); X[g.mi.values,g.node.values,1]=g.cr.values; X[g.mi.values,g.node.values,2]=g.hs.values
X[g.mi.values,g.node.values,3]=g.ip.values; X[g.mi.values,g.node.values,4]=g.pv.values; X[g.mi.values,g.node.values,5]=1
mu=X[:Cm].reshape(-1,6).mean(0); sd=X[:Cm].reshape(-1,6).std(0)+1e-6; mu[5]=0; sd[5]=1
Xn=(X-mu)/sd; Xn[...,:5]*= X[...,5:6]   # unobserved cells -> 0
Xp=np.concatenate([np.zeros((6,N,6),np.float32),Xn]); W=np.stack([Xp[e:e+6] for e in range(NM)])  # (NM,6,N,6)
Wt=torch.tensor(W); At=torch.tensor(An,dtype=torch.float32)
class ST(nn.Module):
    def __init__(s,nf,hd=16):
        super().__init__(); s.g1=nn.Linear(6,hd); s.g2=nn.Linear(hd,hd); s.gru=nn.GRU(hd,hd,batch_first=True)
        s.head=nn.Sequential(nn.Linear(nf+hd,64),nn.ReLU(),nn.Dropout(0.1),nn.Linear(64,1))
    def ctx(s):
        h=torch.relu(At@s.g1(Wt)); h=torch.relu(At@s.g2(h))      # (NM,6,N,hd) two graph-conv layers
        h=h.permute(0,2,1,3).reshape(NM*N,6,-1); o,_=s.gru(h); z=o[:,-1].reshape(NM,N,-1)
        return torch.cat([z,torch.zeros(NM,1,z.shape[-1])],1)       # last node = unknown county
    def forward(s,xf,mi,node,Z=None):
        Z=s.ctx() if Z is None else Z
        nd=torch.where(node<0,torch.full_like(node,N),node)
        return s.head(torch.cat([xf,Z[mi,nd]],1)).squeeze(1)
def fit_st(tr,y,seed=0,ep=12):
    torch.manual_seed(seed); np.random.seed(seed)
    m_=tr[F_in].mean(); s_=tr[F_in].std().replace(0,1)
    xf=torch.tensor(((tr[F_in]-m_)/s_).values,dtype=torch.float32); mi=torch.tensor(tr.mi.values); nd=torch.tensor(tr.node.values); yy=torch.tensor(y,dtype=torch.float32)
    net=ST(len(F_in)); opt=torch.optim.Adam(net.parameters(),lr=3e-3,weight_decay=1e-5); lf=nn.BCEWithLogitsLoss()
    n=len(tr)
    for e in range(ep):
        net.train(); perm=torch.randperm(n)
        for i in range(0,n,2048):
            b=perm[i:i+2048]; opt.zero_grad(); l=lf(net(xf[b],mi[b],nd[b]),yy[b]); l.backward(); opt.step()
    net.eval()
    def pred(te):
        with torch.no_grad():
            x=torch.tensor(((te[F_in]-m_)/s_).values,dtype=torch.float32)
            return torch.sigmoid(net(x,torch.tensor(te.mi.values),torch.tensor(te.node.values))).numpy()
    return pred
def fitall(tr,y,te_list):
    out=[{} for _ in te_list]
    def add(k,f):
        for o,te in zip(out,te_list): o[k]=f(te)
    mu_=tr[F_in].mean(); sd_=tr[F_in].std().replace(0,1)
    lr=LogisticRegression(C=1.0,max_iter=300).fit((tr[F_in]-mu_)/sd_,y); add('LR',lambda t:lr.predict_proba((t[F_in]-mu_)/sd_)[:,1])
    gb=HistGradientBoostingClassifier(max_iter=150,learning_rate=0.08,max_depth=4,min_samples_leaf=100,random_state=0).fit(tr[F_in],y); add('GB',lambda t:gb.predict_proba(t[F_in])[:,1])
    rf=RandomForestClassifier(n_estimators=300,max_depth=12,min_samples_leaf=50,max_features='sqrt',n_jobs=16,random_state=0).fit(tr[F_in],y); add('RF',lambda t:rf.predict_proba(t[F_in])[:,1])
    xg=xgb.XGBClassifier(n_estimators=200,max_depth=4,learning_rate=0.05,subsample=0.8,colsample_bytree=0.8,min_child_weight=20,tree_method='hist',n_jobs=16,random_state=0,eval_metric='logloss').fit(tr[F_in],y); add('XGB',lambda t:xg.predict_proba(t[F_in])[:,1])
    st=fit_st(tr,y); add('STGNN',st)
    # full-history feature sets (not available on the form)
    xf=xgb.XGBClassifier(n_estimators=200,max_depth=5,learning_rate=0.05,subsample=0.8,colsample_bytree=0.8,min_child_weight=20,tree_method='hist',n_jobs=16,random_state=0,eval_metric='logloss').fit(tr[F_full],y); add('XGB_full',lambda t:xf.predict_proba(t[F_full])[:,1])
    rff=RandomForestClassifier(n_estimators=300,max_depth=12,min_samples_leaf=50,max_features='sqrt',n_jobs=16,random_state=0).fit(tr[F_full],y); add('RF_full',lambda t:rff.predict_proba(t[F_full])[:,1])
    gbf=HistGradientBoostingClassifier(max_iter=150,learning_rate=0.08,max_depth=5,min_samples_leaf=100,categorical_features=[F_full.index('county_c')],random_state=0).fit(tr[F_full],y); add('GB_full',lambda t:gbf.predict_proba(t[F_full])[:,1])
    return out
H=[int(x) for x in sys.argv[1:]] or [30,60,90,180,365]
for h in H:
    t0=time.time(); y=f'y{h}'; ok=a[f'ok{h}']==1
    tr=a[ok&((a.t+h)<=C)].copy(); te=a[ok&(a.t>=C)].copy()
    vs=tr.t.quantile(0.8); gap=(vs-h)>tr.t.min()+60
    trs=tr[(tr.t+h)<=vs] if gap else tr[tr.t<vs]; va=tr[tr.t>=vs]; print('gap split',gap,flush=True)
    ov=fitall(trs,trs[y].values,[va])[0]
    ot=fitall(tr,tr[y].values,[te])[0]
    ot['persistence']=te.ever_crisis.values.astype(float)+1e-6*te.lab.values
    ov['persistence']=va.ever_crisis.values.astype(float)+1e-6*va.lab.values
    rows=[]
    for k in ot:
        r={'h':h,'model':k,'val_auc':roc_auc_score(va[y],ov[k]),'test_auc':roc_auc_score(te[y],ot[k]),'test_ap':average_precision_score(te[y],ot[k]),'n_tr':len(tr),'n_val':len(va),'n_te':len(te),'base_te':te[y].mean()}
        if k!='persistence': r['brier']=brier_score_loss(te[y],ot[k]); r['mean_p']=ot[k].mean()
        rows.append(r)
    pd.DataFrame(rows).to_csv(f'res_{h}.csv',index=False)
    P=te[['interaction_id','client_id','k','lab','gender','veteran','age','region','county',y]].copy()
    for k,v in ot.items(): P['p_'+k]=v
    P.to_pickle(f'pred_{h}.pkl')
    print(h,round(time.time()-t0),'s\n',pd.DataFrame(rows)[['model','val_auc','test_auc','test_ap','mean_p']].round(4).to_string(),flush=True)
