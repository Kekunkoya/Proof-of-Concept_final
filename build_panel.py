# Five-domain + sentiment-OD annual county panel (70 nodes). Real data only; no simulation.
import pandas as pd, numpy as np, json
D='/home/sandbox/'
P=pd.read_csv(D+'poc3/panel.csv'); units=json.load(open(D+'poc3/A70_fips.json')); A=np.load(D+'poc3/A70.npy')
# D2 static SVI 2022
s=pd.read_csv(D+'data/v5/svi.csv',encoding='utf-8-sig'); s['fips']=s.FIPS.astype(int)
S=s.set_index('fips')[['EP_MUNIT','EP_MOBILE','EP_CROWD','EP_NOVEH','EP_HBURD']].replace(-999,np.nan)
S.columns=['munit','mobile','crowd','noveh','hburd']
# D3 LAUS annual mean (2019-2020 from poc5 file, 2021-2024 from v5 file)
a=pd.read_csv(D+'data/poc5/d3_laus.csv').rename(columns={'unemp_rate':'u'}); b=pd.read_csv(D+'data/v5/laus_2021_24.csv').rename(columns={'unemp':'u'})
L=pd.concat([a[a.year<=2020],b]).groupby(['fips','year']).agg(unemp=('u','mean'),nm=('u','size')).reset_index()
L=L[L.nm>=10]; L=L.rename(columns={'year':'t'})
L=L.sort_values(['fips','t']); L['d_unemp']=L.groupby('fips').unemp.diff()
# D4 ZORI annual mean level (log)
z=pd.read_csv(D+'data/v3/zori.csv'); z=z[z.RegionType=='county'].copy(); z['fips']=z.StateCodeFIPS*1000+z.MunicipalCodeFIPS
cols=[c for c in z.columns if c[:2]=='20']; zz=z.set_index('fips')[cols].T; zz.index=pd.to_datetime(zz.index)
Zy=zz.groupby(zz.index.year).mean().T.stack().reset_index(); Zy.columns=['fips','t','zori']; Zy['lzori']=np.log(Zy.zori)
# merge
Q=P.merge(S.reset_index(),on='fips',how='left').merge(L[['fips','t','unemp','d_unemp']],on=['fips','t'],how='left').merge(Zy[['fips','t','lzori']],on=['fips','t'],how='left')
Q['lrate']=np.log1p(Q.rate)
# Sentiment (Census Household Pulse, renters, region-year); within-year relative composite
H=pd.read_csv(D+'poc9/hps_region_year.csv')
for c in ['strain','worry','evict']: H[c+'_rel']=H[c]/H.groupby('year')[c].transform('mean')
H['sent_raw']=H[['strain_rel','worry_rel','evict_rel']].mean(1)
phil={42017,42029,42045,42091,42101}
def reg(f): return 'NYC_metro_NY' if f//1000==36 else ('PA_Philadelphia_MSA' if f in phil else 'PA_other')
Q['reg']=Q.fips.map(reg)
Q=Q.merge(H[['reg','year','sent_raw']].rename(columns={'year':'t'}),on=['reg','t'],how='left')
Q['sent']=Q.groupby('t').sent_raw.transform(lambda v:(v-v.min())/(v.max()-v.min()) if v.notna().any() and v.max()>v.min() else v*np.nan)
# Sentiment-OD features on the 70-node county graph (year-t sentiment only)
EPS,MU,STEPS=0.15,0.5,10
idx={f:i for i,f in enumerate(units)}; rows=[]
for t,g in Q.groupby('t'):
  g=g.set_index('fips').reindex(units); x0=g.sent.values.copy(); li=g.linc.values
  if np.isnan(x0).all():
    for f in units: rows.append(dict(fips=f,t=t)); 
    continue
  x=x0.copy()
  for _ in range(STEPS):
    xn=x.copy()
    for i in range(len(units)):
      nb=[j for j in np.where(A[i]>0)[0] if abs(li[i]-li[j])<=EPS]
      if nb: xn[i]=x[i]+MU*np.mean([x[j]-x[i] for j in nb])
    x=xn
  med=np.nanmedian(x0); spin=np.where(x0>med,-1.0,1.0)
  for i,f in enumerate(units):
    nb=np.where(A[i]>0)[0]; inb=[j for j in nb if abs(li[i]-li[j])<=EPS]
    rows.append(dict(fips=f,t=t,s_own=x0[i],s_degroot=np.mean(x0[nb]) if len(nb) else np.nan,s_bc=x[i],s_pull=x[i]-x0[i],
      s_conf=len(inb)/max(1,len(nb)),s_polar=np.std(x0[nb]) if len(nb)>1 else 0.0,s_bound=np.mean(spin[nb]!=spin[i]) if len(nb) else np.nan))
O=pd.DataFrame(rows); Q=Q.merge(O,on=['fips','t'],how='left')
Q.to_csv(D+'poc9/panel_5domain_sentiment.csv',index=False)
print(Q.shape); print(Q.groupby('t')[['rate','pov','munit','unemp','lzori','sent','s_degroot','s_bc','high']].apply(lambda d:d.notna().sum()))
print(Q[Q.t==2022][['reg','sent','s_own','s_degroot','s_bc','s_pull','s_conf','s_polar','s_bound']].groupby('reg').mean().round(3))
# LSC missing-month report for PA 2020
m=pd.read_csv(D+'lsc/monthly_county_data_download.csv'); m=m[m.fips.isin(units)]; m['y']=m.date.str[:4]
print((m.groupby(['y']).fips.count()/m.groupby('y').fips.nunique()).round(1).to_dict())
