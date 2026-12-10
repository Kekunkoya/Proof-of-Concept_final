# Real survey sentiment: Census Household Pulse Survey renter responses -> region x wave -> region x year
import pandas as pd, numpy as np, glob, re, os
files=sorted(f for f in glob.glob('/home/sandbox/hhdata/hps*/*/*.csv') if 'repwgt' not in f)
want=['EST_ST','EST_MSA','HWEIGHT','TENURE','EXPNS_DIF','ANXIOUS','WORRY','EVICT','RENTCUR','WEEK','CYCLE']
rows=[]
for f in files:
    hdr=pd.read_csv(f,nrows=0).columns
    use=[c for c in want if c in hdr]
    d=pd.read_csv(f,usecols=use,low_memory=False)
    d=d[d.EST_ST.isin([36,42])]
    m=re.search(r'pulse(20\d\d)',f)
    yr=int(m.group(1)) if m else 2024
    wk=os.path.basename(f)
    for c in ['EXPNS_DIF','ANXIOUS','WORRY','EVICT','TENURE','RENTCUR','EST_MSA']:
        if c in d: d.loc[d[c]<0,c]=np.nan
    r=d[d.TENURE==3].copy()
    r['strain']=(r.EXPNS_DIF>=3).astype(float).where(r.EXPNS_DIF.notna())
    aw=r[['ANXIOUS','WORRY']].max(axis=1,skipna=True).where(r[['ANXIOUS','WORRY']].notna().any(axis=1))
    r['worry']=(aw>=3).astype(float).where(aw.notna())
    if 'EVICT' in r:
        e=((r.EVICT<=2).astype(float)).where(r.RENTCUR.notna())      # likely/somewhat likely; non-asked (caught up) = 0
        r['evict']=e
    else: r['evict']=np.nan
    r['reg']=np.where((r.EST_ST==36)&(r.EST_MSA==35620),'NYC_metro_NY',np.where((r.EST_ST==42)&(r.EST_MSA==37980),'PA_Philadelphia_MSA',np.where(r.EST_ST==42,'PA_other','x')))
    r=r[r.reg!='x']
    for g,s in r.groupby('reg'):
        def wm(c):
            q=s[s[c].notna()]; return np.average(q[c],weights=q.HWEIGHT) if len(q) and q.HWEIGHT.sum()>0 else np.nan
        rows.append(dict(file=wk,year=yr,reg=g,n=len(s),strain=wm('strain'),worry=wm('worry'),evict=wm('evict')))
    print(wk,yr,'renters PA/NY',len(r),flush=True)
W=pd.DataFrame(rows); W.to_csv('hps_region_wave.csv',index=False)
Y=W.groupby(['reg','year']).agg(waves=('file','nunique'),n=('n','sum'),strain=('strain','mean'),worry=('worry','mean'),evict=('evict','mean')).reset_index()
Y.to_csv('hps_region_year.csv',index=False); print(Y.round(3).to_string())
