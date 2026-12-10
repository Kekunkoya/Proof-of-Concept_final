import pandas as pd, numpy as np, json
r=pd.read_csv('/home/sandbox/hhdata/out/renters.csv')
dep=json.load(open('/home/sandbox/hhdata/out/deploy_lr.json'))
F=dep['features']
r['ANYWORK']=r.ANYWORK.map({1:0,2:1}); r['WRKLOSSRV']=r.WRKLOSSRV.map({1:1,2:0})
r['ENERGY']=5-r.ENERGY; r['HSE_TEMP']=5-r.HSE_TEMP; r['INCOME']=9-r.INCOME; r['EEDUC']=8-r.EEDUC
r['THHLD_NUMKID']=r.THHLD_NUMKID.clip(upper=5); r['THHLD_NUMPER']=r.THHLD_NUMPER.clip(upper=8)
r['DISTRESS']=r[['ANXIOUS','DOWN']].mean(axis=1)
X=r[F].copy()
for i,c in enumerate(F): X[c]=X[c].fillna(dep['median'][i])
z=(X.values-np.array(dep['mean']))/np.array(dep['scale']); lin=z@np.array(dep['coef'])+dep['intercept']
r['s']=1/(1+np.exp(-lin))
pn=r[r.EST_ST.isin([42,36])].copy()
q=np.quantile(pn.s,np.linspace(0,1,101)); dep['pctl_grid']=q.round(5).tolist()
edges=[0,50,70,80,90,100]; bands=[]
for a,b in zip(edges[:-1],edges[1:]):
    lo,hi=q[a],q[b]; m=(pn.s>=lo)&((pn.s<hi) if b<100 else (pn.s<=hi)); d=pn[m]
    bands.append(dict(lo=a,hi=b,n=int(len(d)),behind=int(d.y.sum()),rate=float(np.average(d.y,weights=d.wn))))
print(bands)
dep['bands']=bands; dep['pa_ny_rate']=float(np.average(pn.y,weights=pn.wn)); dep['pa_ny_n']=int(len(pn)); dep['pa_ny_behind']=int(pn.y.sum())
# lookalike profile: weighted shares among PA+NY renters behind vs not
def sh(col,cond): 
    out={}
    for y in (1,0):
        d=pn[pn.y==y]; v=d[col]; ok=v.notna(); out[y]=float(np.average(cond(v[ok]),weights=d.wn[ok]))
    return out
prof=[('Household income under $35,000','INCOME',lambda v:(v>=7)),
 ('Paying usual expenses is somewhat or very difficult','EXPNS_DIF',lambda v:(v>=3)),
 ('Sometimes or often not enough food','CURFOODSUF',lambda v:(v>=3)),
 ('Household lost employment income in last 4 weeks','WRKLOSSRV',lambda v:(v==1)),
 ('No one in household did paid work last 7 days','ANYWORK',lambda v:(v==1)),
 ('Cut back on necessities for energy bills in some months or more','ENERGY',lambda v:(v>=3)),
 ('Children in household','THHLD_NUMKID',lambda v:(v>=1))]
dep['profile']=[dict(label=l,behind=sh(c,f)[1],notbehind=sh(c,f)[0]) for l,c,f in prof]
print(dep['profile'])
res=pd.read_csv('/home/sandbox/hhdata/out/model_results.csv'); au=pd.read_csv('/home/sandbox/hhdata/out/audit_s1.csv')
dep['results']=json.loads(res.round(4).to_json(orient='records')); dep['audit']=json.loads(au.round(4).to_json(orient='records'))
s=pd.read_csv('/home/sandbox/hhdata/out/s1_test_scored.csv'); s['bin']=pd.qcut(s.p,10,duplicates='drop')
cal=s.groupby('bin',observed=True)[['p','y','wn']].apply(lambda d:pd.Series(dict(pred=np.average(d.p,weights=d.wn),obs=np.average(d.y,weights=d.wn),n=len(d))))
dep['cal']=json.loads(cal.round(4).to_json(orient='records'))
# wave inventory
dep['waves']=r.groupby('wave').size().to_dict()
pass
json.dump(dep,open('/home/sandbox/hhdata/out/deploy_final.json','w'))
print(len(r),dep['n_behind'],dep['pa_ny_n'],dep['pa_ny_behind'])
