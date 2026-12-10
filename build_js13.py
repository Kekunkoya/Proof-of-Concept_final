import json,pandas as pd,numpy as np,re
src=open('build_js.py').read().replace("open('/home/sandbox/hsan-poc-v12/ind-horizon-data.js','w').write(js);print(len(js))","")
exec(src)
ef=json.load(open('xgb_full_export.json'))
XF={'features':ef['features'],'models':{h:{'n':m['n'],'base':round(m['base'],5),'bs':m['bs'],'trees':m['trees']} for h,m in ef['models'].items()},
    'counties':{k:{'code':v['code'],'region':v['region'],'n':v['n']} for k,v in ef['counties'].items()}}
d3=pd.read_csv('ci3_diff.csv');c3=pd.read_csv('cal3.csv');s3=pd.read_csv('sub3.csv');f3=pd.read_csv('fair3.csv')
out['xgbf']=XF
out['diff']=[{k:(int(v) if k=='h' else round(float(v),4)) for k,v in r.items()} for r in d3.to_dict('records')]
out['calf']=[{'h':int(d['h']),'decile':int(d['decile']),'n':int(d['n']),'pred':round(d['pred'],4),'obs':round(d['obs'],4)} for d in c3.to_dict('records')]
out['subf']=[{'h':int(d['h']),'kind':d['kind'],'model':d['model'],'n':int(d['n']),'rate':None if pd.isna(d['rate']) else round(d['rate'],4),'auc':round(d['auc'],4)} for d in s3.to_dict('records')]
out['fairf']=[{'h':int(d['h']),'attr':d['attr'],'group':d['group'],'n':int(d['n']),'obs':round(d['obs'],4),'pred':round(d['pred'],4),'auc':round(d['auc'],3),'flag_top10':round(d['flag_top10'],4)} for d in f3.to_dict('records')]
js='/* HSAN PoC v13: individual 211 prediction data. XGBoost trees (intake-only and full-history), model comparison, calibration, subgroup and audit tables. No client rows. */\nwindow.HSAN_IND='+json.dumps(out,separators=(',',':'))+';\n'
open('/home/sandbox/hsan-poc-v13/ind-horizon-data.js','w').write(js);print(len(js))
