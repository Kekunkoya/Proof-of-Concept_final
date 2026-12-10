import json, numpy as np, pandas as pd, xgboost as xgb, warnings
warnings.filterwarnings('ignore')
from feats import *
a,F_in,F_full,regions=load()
H=[30,60,90,180,365]; out={}
def dump(bst,F):
    cfg=json.loads(bst.save_config()); base=float(str(cfg['learner']['learner_model_param']['base_score']).strip('[]'))
    T=[]
    for tj in bst.get_dump(dump_format='json'):
        t=json.loads(tj); f=[];th=[];l=[];r=[]
        def walk(n):
            i=len(f); f.append(-1);th.append(0);l.append(-1);r.append(-1)
            if 'leaf' in n: th[i]=round(n['leaf'],5)
            else:
                f[i]=F.index(n['split']); th[i]=float(str(np.float32(n['split_condition'])))
                ch={c['nodeid']:c for c in n['children']}
                l[i]=walk(ch[n['yes']]); r[i]=walk(ch[n['no']])
            return i
        walk(t); T.append([f,th,l,r])
    return base,T
def js_pred(base,T,x):
    z=np.log(base/(1-base))
    for f,th,l,r in T:
        i=0
        while f[i]>=0: i=l[i] if np.float32(x[f[i]])<np.float32(th[i]) else r[i]
        z+=th[i]
    return 1/(1+np.exp(-z))
# county code map and region
cats=a.county.astype(str).astype('category').cat.categories.tolist()
clean=[c for c in cats if len(c)<=20 and c not in ('Pa','Texas','Cambriajenn')]
a['c']=a.county.astype(str); a['rg']=a.region.astype(str)
g=a.groupby(['c','rg']).size().reset_index(name='n')
tot=g.groupby('c').n.sum(); top=g.sort_values('n',ascending=False).drop_duplicates('c').set_index('c')
cr=top.rg; cn=top.n/tot[top.index]
print('clean',len(clean),'min region purity',cn[clean].min(),flush=True)
cmap={c:{'code':cats.index(c),'region':cr[c],'n':int(tot[c])} for c in clean}
print({c:v for c,v in cmap.items() if v['region'] in ('Out of State/Other',)}, len(cmap))
for h in H:
    y=f'y{h}'; full=a[a[f'ok{h}']==1]
    m=xgb.XGBClassifier(n_estimators=200,max_depth=5,learning_rate=0.05,subsample=0.8,colsample_bytree=0.8,min_child_weight=20,tree_method='hist',n_jobs=16,random_state=0,eval_metric='logloss').fit(full[F_full],full[y])
    base,T=dump(m.get_booster(),F_full)
    s=full[F_full].sample(400,random_state=1); pj=np.array([js_pred(base,T,r) for r in s.values]); pp=m.predict_proba(s)[:,1]
    print(h,len(full),'max diff',np.abs(pj-pp).max(),'mean p',m.predict_proba(full[F_full])[:,1].mean(),flush=True)
    out[h]={'n':int(len(full)),'base':float(full[y].mean()),'bs':base,'trees':T}
json.dump({'features':F_full,'models':out,'counties':cmap},open('xgb_full_export.json','w'),separators=(',',':'))
import os; print(os.path.getsize('xgb_full_export.json'))
