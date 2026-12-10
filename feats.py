import pandas as pd, numpy as np, json
def load():
    a=pd.read_pickle('/home/sandbox/ind/agg.pkl')
    a['hh_c']=a.hh.clip(1,10).fillna(2)
    a['log_inc']=np.log1p(a.inc_hi.clip(0,20000).fillna(0))
    a['log_incpov']=np.log1p(a.inc_pov.clip(0,10).fillna(1))
    a['log_incalice']=np.log1p(a.inc_alice.clip(0,10).fillna(1))
    a['pov']=(a.poverty=='Yes').astype(int)
    a['log_k']=np.log1p(a.k.clip(0,50))
    a['prior_any']=(a.prior_crisis>0).astype(int)
    a['log_nref']=np.log1p(a.nref.clip(0,30))
    regions=['Southwest','Southeast','East','South Central','Northeast','Chester','Northwest','Lehigh-Schuylkill','Central']
    for r in regions: a['r_'+r]=(a.region.astype(str)==r).astype(int)
    a['log_dsl']=np.log1p(a.days_since_last.clip(lower=0))
    a['log_dsf']=np.log1p(a.days_since_first)
    a['sin_m']=np.sin(2*np.pi*a.month/12); a['cos_m']=np.cos(2*np.pi*a.month/12)
    a['county_c']=a.county.astype(str).astype('category').cat.codes
    F_in=['hh_c','log_inc','log_incpov','log_incalice','pov','n_housing','n_util','n_food','n_other','homeless','evict','unstable','utilc','lab','log_k','prior_any']+['r_'+r for r in regions]
    F_full=F_in+['log_nref','log_dsl','log_dsf','sin_m','cos_m','county_c']
    a['mi']=(a.date.dt.year-2023)*12+a.date.dt.month-9
    return a,F_in,F_full,regions
def graph():
    p=pd.read_csv('/home/sandbox/poc3/panel.csv',usecols=['fips','name','state']).drop_duplicates().set_index('fips')
    f=json.load(open('/home/sandbox/poc3/A70_fips.json')); A=np.load('/home/sandbox/poc3/A70.npy')
    keep=[i for i,x in enumerate(f) if p.loc[x,'state']=='PA']
    names=[p.loc[f[i],'name'] for i in keep]; A=A[np.ix_(keep,keep)].astype(float)
    A=np.maximum(A,A.T)+np.eye(len(keep)); d=A.sum(1); An=A/np.sqrt(d[:,None]*d[None,:])
    return names,An
