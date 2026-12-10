import pandas as pd, numpy as np, glob, re
files=sorted(f for f in glob.glob('/home/sandbox/hhdata/hps/*/*puf*.csv') if 'repwgt' not in f)
feat=['INCOME','EXPNS_DIF','CURFOODSUF','ANYWORK','WRKLOSSRV','ENERGY','HSE_TEMP','ANXIOUS','DOWN','THHLD_NUMPER','THHLD_NUMKID','EEDUC','RENTCHNG']
aud=['RRACE','RHISPANIC','EGENID_BIRTH','TBIRTH_YEAR']
base=['SCRAM','EST_ST','EST_MSA','HWEIGHT','TENURE','RENTCUR']
out=[]
for f in files:
    hdr=pd.read_csv(f,nrows=0).columns
    miss=[c for c in feat+aud+base if c not in hdr]
    tcol='WEEK' if 'WEEK' in hdr else 'CYCLE'
    d=pd.read_csv(f,usecols=[c for c in feat+aud+base+[tcol] if c in hdr],low_memory=False)
    d['wave']=re.sub(r'.*/','',f); d['t']=d[tcol]
    d['year']=2022 if 'pulse2022' in f else (2023 if 'pulse2023' in f else 2024)
    print(f.split('/')[-1],d.shape,'missing cols',miss)
    out.append(d)
d=pd.concat(out,ignore_index=True)
for c in feat+['RENTCUR','TENURE']+['RRACE','RHISPANIC','EGENID_BIRTH']:
    d.loc[d[c]<0,c]=np.nan
r=d[(d.TENURE==3)&d.RENTCUR.notna()].copy()
r['y']=(r.RENTCUR==2).astype(int)
r['age']=r.year-r.TBIRTH_YEAR
r['wn']=r.HWEIGHT/r.groupby('wave').HWEIGHT.transform('mean')
r.to_csv('/home/sandbox/hhdata/out/renters.csv',index=False)
print(r.shape,'behind rate (unweighted)',r.y.mean().round(4),'weighted',np.average(r.y,weights=r.wn).round(4))
print(r.groupby('wave').agg(n=('y','size'),behind=('y','mean')).round(3))
print('PA',(r.EST_ST==42).sum(),'NY',(r.EST_ST==36).sum(),'PA behind',r[r.EST_ST==42].y.sum(),'NY behind',r[r.EST_ST==36].y.sum())
print('NYC MSA',(r.EST_MSA==35620).sum(),'PHL MSA',(r.EST_MSA==37980).sum())
print(r[feat].isna().mean().round(3).to_dict())
