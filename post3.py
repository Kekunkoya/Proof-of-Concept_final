import pandas as pd, numpy as np, warnings
warnings.filterwarnings('ignore')
from sklearn.metrics import roc_auc_score
rng=np.random.default_rng(11); H=[30,60,90,180,365]
d=[];cal=[];sub=[];fair=[]
for h in H:
    te=pd.read_pickle(f'pred_{h}.pkl'); y=te[f'y{h}'].values; cl=te.client_id.values
    codes,uni=pd.factorize(cl); order=np.argsort(codes,kind='stable'); st=np.searchsorted(codes[order],np.arange(len(uni)+1))
    pf=te.p_XGB_full.values; px=te.p_XGB.values; pl=te.p_LR.values
    e_f=roc_auc_score(y,pf); e_x=roc_auc_score(y,px); e_l=roc_auc_score(y,pl)
    D=[];DL=[]
    for b in range(100):
        pick=rng.integers(0,len(uni),len(uni)); idx=np.concatenate([order[st[i]:st[i+1]] for i in pick]); yb=y[idx]
        if yb.min()==yb.max(): continue
        a=roc_auc_score(yb,pf[idx]); D.append(a-roc_auc_score(yb,px[idx])); DL.append(a-roc_auc_score(yb,pl[idx]))
    d.append({'h':h,'dX':e_f-e_x,'dXlo':np.percentile(D,2.5),'dXhi':np.percentile(D,97.5),'dL':e_f-e_l,'dLlo':np.percentile(DL,2.5),'dLhi':np.percentile(DL,97.5)})
    q=pd.qcut(te.p_XGB_full.rank(method='first'),10,labels=False)
    for g,s in te.groupby(q): cal.append({'h':h,'decile':int(g)+1,'n':len(s),'pred':s.p_XGB_full.mean(),'obs':s[f'y{h}'].mean()})
    nc=te[te.k==0]; rc=te[te.k>0]
    for m in ['XGB','XGB_full']:
        sub.append({'h':h,'kind':'new_clients','model':m,'n':len(nc),'rate':nc[f'y{h}'].mean(),'auc':roc_auc_score(nc[f'y{h}'],nc['p_'+m])})
        sub.append({'h':h,'kind':'returning','model':m,'n':len(rc),'rate':rc[f'y{h}'].mean(),'auc':roc_auc_score(rc[f'y{h}'],rc['p_'+m])})
        w=0;t=0
        for r_,s in te.groupby(te.region.astype(str)):
            yy=s[f'y{h}']
            if yy.sum()>=30 and yy.nunique()>1: w+=len(s)*roc_auc_score(yy,s['p_'+m]); t+=len(s)
        sub.append({'h':h,'kind':'within_region_weighted','model':m,'n':t,'rate':np.nan,'auc':w/t})
    te=te.copy(); te['age_n']=pd.to_numeric(te.age,errors='coerce')
    te['ageg']=pd.cut(te.age_n,[0,24,44,64,120],labels=['<25','25-44','45-64','65+']).astype(str)
    te['gen']=te.gender.astype(str).where(te.gender.astype(str).isin(['Female','Male']),'Other/unknown')
    te['vet']=np.where(te.veteran.astype(str).str.startswith('Yes, I am')|te.veteran.astype(str).str.contains("I'm a Veteran"),'Veteran','Not veteran/unknown')
    thr=te.p_XGB_full.quantile(0.9)
    for col in ['gen','vet','ageg']:
        for g,s in te.groupby(col):
            yy=s[f'y{h}']
            if yy.sum()>=30 and yy.nunique()>1:
                fair.append({'h':h,'attr':col,'group':g,'n':len(s),'obs':yy.mean(),'pred':s.p_XGB_full.mean(),'auc':roc_auc_score(yy,s.p_XGB_full),'flag_top10':(s.p_XGB_full>=thr).mean()})
    print(h,flush=True)
pd.DataFrame(d).to_csv('ci3_diff.csv',index=False);pd.DataFrame(cal).to_csv('cal3.csv',index=False);pd.DataFrame(sub).to_csv('sub3.csv',index=False);pd.DataFrame(fair).to_csv('fair3.csv',index=False)
pd.set_option('display.width',200)
print(pd.DataFrame(d).round(4).to_string());print(pd.DataFrame(sub).round(3).to_string())
print(pd.DataFrame(cal)[lambda x:x.h.isin([90,365])].round(4).to_string()); print(pd.DataFrame(fair)[lambda x:x.h==90].round(3).to_string())
