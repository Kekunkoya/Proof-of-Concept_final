import pandas as pd, numpy as np, json
R=pd.read_csv('results_5domain_sentiment.csv'); S=pd.read_csv('results_2022_23.csv'); H=pd.read_csv('hps_region_year.csv')
p=pd.read_csv('panel_5domain_sentiment.csv'); c=p[p.t==2024].copy()
def pr(s): return s.rank(pct=True)*100
D={}
D['D1']=(pr(c.pov)+pr(-c.linc))/2
D['D2']=pd.concat([pr(c[k]) for k in ['munit','mobile','crowd','noveh','hburd']],axis=1).mean(axis=1)
D['D3']=(pr(c.unemp)+pr(c.d_unemp))/2
D['D4']=pr(c.lzori)
D['D5']=pd.concat([pr(c.rate),pr(c.delta),pr(c.q4)],axis=1).mean(axis=1)
rows=[]
for i,r in c.iterrows():
    f=lambda x,d=1: None if pd.isna(x) else round(float(x),d)
    rows.append(dict(fips=str(int(r.fips)),name=r['name'],st=r.state,reg=r.reg,rate=f(r.rate,2),q4=f(r.q4,0),
      d=[f(D[k][i],0) for k in ['D1','D2','D3','D4','D5']],
      od=[f(r[k],3) for k in ['s_own','s_degroot','s_bc','s_conf','s_polar','s_bound']]))
def rec(df): return [{k:(None if pd.isna(v) else (round(v,4) if isinstance(v,float) else v)) for k,v in r.items()} for r in df.to_dict('records')]
out=dict(pooled=rec(R[['model','auc_pooled','ci_lo','ci_hi','auc_test_t2021','auc_test_t2022','auc_test_t2023']]),
 late=rec(S[['model','auc_2022_23','lo','hi','d_vs_persist','dp_lo','dp_hi']]),
 sent=rec(H.round(4)), counties=rows)
open('/home/sandbox/hsan-poc-v8/lsc-data.js','w').write('window.LSC='+json.dumps(out,separators=(',',':'))+';\n')
print(len(rows), R.model.tolist(), S.model.tolist())
