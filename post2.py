import pandas as pd, numpy as np, warnings
warnings.filterwarnings('ignore')
from sklearn.metrics import roc_auc_score
rng=np.random.default_rng(7); H=[30,60,90,180,365]
mods=['persistence','LR','GB','RF','XGB','STGNN','XGB_full']
rows=[];fair=[];cal=[];sub=[]
for h in H:
    te=pd.read_pickle(f'pred_{h}.pkl'); y=te[f'y{h}'].values; cl=te.client_id.values
    codes,uni=pd.factorize(cl); order=np.argsort(codes,kind='stable'); st=np.searchsorted(codes[order],np.arange(len(uni)+1))
    X={m:te['p_'+m].values for m in mods}; est={m:roc_auc_score(y,X[m]) for m in mods}
    B={m:[] for m in mods}; D={m:[] for m in mods}; DL=[]
    for b in range(100):
        pick=rng.integers(0,len(uni),len(uni)); idx=np.concatenate([order[st[i]:st[i+1]] for i in pick]); yb=y[idx]
        if yb.min()==yb.max(): continue
        a={m:roc_auc_score(yb,X[m][idx]) for m in mods}
        for m in mods: B[m].append(a[m]); D[m].append(a[m]-a['persistence'])
        DL.append(a['XGB']-a['LR'])
    for m in mods:
        r={'h':h,'model':m,'auc':est[m],'lo':np.percentile(B[m],2.5),'hi':np.percentile(B[m],97.5)}
        if m!='persistence': r['d']=est[m]-est['persistence']; r['dlo'],r['dhi']=np.percentile(D[m],[2.5,97.5])
        if m=='XGB': r['dLR']=est['XGB']-est['LR']; r['dLRlo'],r['dLRhi']=np.percentile(DL,[2.5,97.5])
        rows.append(r)
    # calibration deciles of XGB
    q=pd.qcut(te.p_XGB.rank(method='first'),10,labels=False)
    for d,s in te.groupby(q): cal.append({'h':h,'decile':int(d)+1,'n':len(s),'pred':s.p_XGB.mean(),'obs':s[f'y{h}'].mean()})
    # subgroups
    nc=te[te.k==0]
    for m in ['persistence','LR','GB','XGB','STGNN']:
        sub.append({'h':h,'kind':'new_clients','model':m,'n':len(nc),'rate':nc[f'y{h}'].mean(),'auc':roc_auc_score(nc[f'y{h}'],nc['p_'+m]) if m!='persistence' else np.nan})
    for m in ['LR','GB','XGB','STGNN']:
        w=0;t=0
        for r_,s in te.groupby(te.region.astype(str)):
            yy=s[f'y{h}']
            if yy.sum()>=30 and yy.nunique()>1: w+=len(s)*roc_auc_score(yy,s['p_'+m]); t+=len(s)
        sub.append({'h':h,'kind':'within_region_weighted','model':m,'n':t,'rate':np.nan,'auc':w/t})
    # fairness for XGB
    te=te.copy(); te['age_n']=pd.to_numeric(te.age,errors='coerce')
    te['ageg']=pd.cut(te.age_n,[0,24,44,64,120],labels=['<25','25-44','45-64','65+']).astype(str)
    te['gen']=te.gender.astype(str).where(te.gender.astype(str).isin(['Female','Male']),'Other/unknown')
    te['vet']=np.where(te.veteran.astype(str).str.startswith('Yes, I am')|te.veteran.astype(str).str.contains("I'm a Veteran"),'Veteran','Not veteran/unknown')
    thr=te.p_XGB.quantile(0.9)
    for col in ['gen','vet','ageg']:
        for g,s in te.groupby(col):
            yy=s[f'y{h}']
            if yy.sum()>=30 and yy.nunique()>1:
                fair.append({'h':h,'attr':col,'group':g,'n':len(s),'obs':yy.mean(),'pred':s.p_XGB.mean(),'auc':roc_auc_score(yy,s.p_XGB),'flag_top10':(s.p_XGB>=thr).mean()})
    print(h,flush=True)
pd.DataFrame(rows).to_csv('ci2.csv',index=False); pd.DataFrame(fair).to_csv('fair2.csv',index=False); pd.DataFrame(cal).to_csv('cal2.csv',index=False); pd.DataFrame(sub).to_csv('sub2.csv',index=False)
pd.set_option('display.width',200)
print(pd.DataFrame(rows).round(3).to_string()); print(pd.DataFrame(sub).round(3).to_string())
