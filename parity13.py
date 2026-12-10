import json,numpy as np
ex=json.load(open('xgb_full_export.json'));F=ex['features'];pa=json.load(open('pov_alice.json'))
def pred(m,v):
    z=np.log(m['bs']/(1-m['bs']))
    for f,th,l,r in m['trees']:
        i=0
        while f[i]>=0: i=l[i] if np.float32(v[f[i]])<np.float32(th[i]) else r[i]
        z+=th[i]
    return float(1/(1+np.exp(-z)))
REG=['Southwest','Southeast','East','South Central','Northeast','Chester','Northwest','Lehigh-Schuylkill','Central','Out of State/Other']
ctys=sorted(ex['counties']);rng=np.random.default_rng(5);cases=[]
for _ in range(15):
    hh=int(rng.integers(1,11));inc=float(rng.choice([0,400,900,1250,2500,5000,12000]));reg=REG[int(rng.integers(0,10))];k=int(rng.integers(0,20))
    fl=rng.integers(0,2,9).tolist();cty=ctys[int(rng.integers(0,len(ctys)))];mo=int(rng.integers(1,13))
    nrin=int(rng.integers(1,8)) if rng.random()<.6 else None
    dsl=int(rng.integers(0,400));dsf=int(rng.integers(0,600))
    pl=pa['pov'][hh-1];al=(pa['alice'].get(reg) or pa['alice']['_all'])[hh-1]
    x={'hh_c':hh,'log_inc':np.log1p(inc),'log_incpov':np.log1p(min(inc/pl,10)),'log_incalice':np.log1p(min(inc/al,10)),'pov':int(inc/pl<=1),'n_housing':fl[0],'n_util':fl[1],'n_food':fl[2],'n_other':fl[3],'homeless':fl[4],'evict':fl[5],'unstable':fl[6],'utilc':fl[7],'log_k':np.log1p(k),'prior_any':fl[8]}
    x['lab']=int(any([x['homeless'],x['evict'],x['unstable'],x['utilc']]))
    for r in REG[:9]: x['r_'+r]=int(r==reg)
    nneed=fl[0]+fl[1]+fl[2]+fl[3]; nr=max(1,nneed) if nrin is None else nrin; nr=max(1,min(30,max(nr,nneed)))
    if k>0: l_,f_=dsl,max(dsf,dsl)
    else: l_=f_=0
    x['log_nref']=np.log1p(nr);x['log_dsl']=np.log1p(l_);x['log_dsf']=np.log1p(f_);x['sin_m']=np.sin(2*np.pi*mo/12);x['cos_m']=np.cos(2*np.pi*mo/12);x['county_c']=ex['counties'][cty]['code']
    v=[x[f] for f in F]
    cases.append({'hh':hh,'inc':inc,'reg':reg,'k':k,'fl':fl,'cty':cty,'mo':mo,'nr':nrin,'dsl':dsl,'dsf':dsf,'exp':{h:pred(ex['models'][h],v) for h in ['30','60','90','180','365']}})
json.dump(cases,open('parity_cases13.json','w'));print(len(cases))
