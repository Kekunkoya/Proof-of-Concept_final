import pandas as pd, numpy as np, json
D='/home/sandbox/'
R=pd.read_csv('results_horizon.csv'); P=pd.read_csv('predictions_horizon.csv'); F=pd.read_csv('forecast_from_2025_09.csv')
name={'pers':'Persistence (3-month mean filing rate)','seas':'Seasonal naive (same month last year)','LR':'Logistic regression','GB':'Gradient boosting',
 'STGNN base lags + graph':'STGNN, filing history only','STGNN five domains':'STGNN, five domains','HSAN config (STGNN + sentiment-OD)':'HSAN configuration (STGNN + sentiment-OD)'}
f=lambda x:None if pd.isna(x) else round(float(x),4)
res=[dict(days=int(r.days),model=name[r.model],auc=f(r.auc),lo=f(r.lo),hi=f(r.hi),d=f(r.d_pers),dlo=f(r.dp_lo),dhi=f(r.dp_hi),
  p20=f(r.prec_top20),f23=f(r.auc_2023),f24=f(r.auc_2024),f25=f(r.auc_2025),n=int(r.n),base=f(r.base)) for r in R.itertuples()]
# calibration check of HSAN config
g='HSAN config (STGNN + sentiment-OD)'; cal=[]
for h,x in P.groupby('h'): cal.append(dict(days={1:30,2:60,3:90,6:180,12:365}[h],mean_pred=f(x[g].mean()),obs=f(x.y.mean()),brier=f(((x[g]-x.y)**2).mean()),brier_base=f(((x.y.mean()-x.y)**2).mean())))
print(cal)
m=pd.read_csv(D+'lsc/monthly_county_data_download.csv'); units=json.load(open(D+'poc3/A70_fips.json')); m=m[m.fips.isin(units)].copy()
m['d']=m.date.str[:7]; m['rate']=100*m.filings_count/m.renter_occupied_housing_units
last=m[m.d=='2025-09'].set_index('fips').rate; l3=m[m.d.isin(['2025-07','2025-08','2025-09'])].groupby('fips').rate.mean()
p=pd.read_csv(D+'poc9/panel_5domain_sentiment.csv'); nm=p[p.t==2024].set_index('fips')[['name','state']]
cs=[]
for fp,gg in F.groupby('fips'):
  gg=gg.sort_values('h'); cs.append(dict(fips=str(fp),name=nm.loc[fp,'name'],st=nm.loc[fp,'state'],last=f(last.get(fp,np.nan)),r3=f(l3.get(fp,np.nan)),p=[f(v) for v in gg.p]))
out=dict(res=res,cal=cal,counties=cs,targets=['Oct 2025','Nov 2025','Dec 2025','Mar 2026','Sep 2026'],days=[30,60,90,180,365],cut=round(6.32/12,3))
open('/home/sandbox/poc10/horizon-data.js','w').write('window.HZ='+json.dumps(out,separators=(',',':'))+';\n')
print(len(cs), cs[:2], np.nanmean([c['last'] for c in cs if c['last'] is not None]))
