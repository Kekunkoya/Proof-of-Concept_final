import pandas as pd,numpy as np,glob,re
feat=['INCOME','EXPNS_DIF','CURFOODSUF','ANYWORK','WRKLOSSRV','ENERGY','HSE_TEMP','ANXIOUS','DOWN','THHLD_NUMPER','THHLD_NUMKID','EEDUC','RENTCHNG']
aud=['RRACE','RHISPANIC','EGENID_BIRTH','TBIRTH_YEAR']
files=sorted(f for f in glob.glob('/home/sandbox/hhdata/hps/*/*puf*.csv') if 'repwgt' not in f)
out=[]
for f in files:
    h=pd.read_csv(f,nrows=0).columns
    d=pd.read_csv(f,usecols=[c for c in feat+aud+['SCRAM','EST_ST','HWEIGHT','TENURE','RENTCUR','EVICT'] if c in h],low_memory=False)
    d['wave']=f.split('/')[-1]; d['year']=2022 if 'pulse2022' in f else (2023 if 'pulse2023' in f else 2024)
    out.append(d)
d=pd.concat(out,ignore_index=True)
for c in feat+['RENTCUR','TENURE','EVICT','RRACE','RHISPANIC','EGENID_BIRTH']: d.loc[d[c]<0,c]=np.nan
r=d[(d.TENURE==3)&(d.RENTCUR==2)&d.EVICT.notna()].copy()
r['y2']=r.EVICT.isin([1,2]).astype(int)
r['wn']=r.HWEIGHT/r.groupby('wave').HWEIGHT.transform('mean')
r['age']=r.year-r.TBIRTH_YEAR
r.to_csv('behind_evict.csv',index=False)
print(r.shape,'y2 rate unweighted',r.y2.mean().round(3),'weighted',np.average(r.y2,weights=r.wn).round(3))
print('PA',(r.EST_ST==42).sum(),'NY',(r.EST_ST==36).sum(),'PA+NY y2',r[r.EST_ST.isin([42,36])].y2.sum())
print(r.groupby('wave').agg(n=('y2','size'),rate=('y2','mean')).round(3))
