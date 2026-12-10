import json, numpy as np, pandas as pd, warnings
warnings.filterwarnings('ignore')
from sklearn.metrics import roc_auc_score
from xgboost import XGBClassifier
exec(open('cmp.py').read().split('rows=[]')[0])   # reuse data prep, F, C, mk
cmp=pd.read_csv('cmp.csv')
def pick(y,p):
    o=np.argsort(-p); ys=y[o]; ps=p[o]; tp=np.cumsum(ys); rec=tp/ys.sum(); return float(ps[int(np.argmax(rec>=0.65))])
def ev(y,p,t):
    f=p>=t; tp=(f&(y==1)).sum()
    return dict(share=float(f.mean()),precision=float(tp/max(f.sum(),1)),recall=float(tp/y.sum()),specificity=float(((~f)&(y==0)).sum()/(y==0).sum()),npv=float(((~f)&(y==0)).sum()/max((~f).sum(),1)))
def ece(y,p):
    d=pd.DataFrame(dict(y=y,p=p)); d['b']=pd.qcut(d.p.rank(method='first'),10,labels=False)
    g=d.groupby('b').agg(p=('p','mean'),y=('y','mean'),n=('y','size')); return float((g.n*(g.p-g.y).abs()).sum()/g.n.sum())
out={'features':F,'income_band':{str(k):v for k,v in band_mid.items()},'models':{}}
def b64(x): return x
for h in [30,60,90,180,365]:
    y=f'y{h}'; ok=a[f'ok{h}']==1
    tr=a[ok&((a.t+h)<=C)]; te=a[ok&(a.t>=C)]
    vs=tr.t.quantile(0.8); gap=(vs-h)>tr.t.min()+60
    trs=tr[(tr.t+h)<=vs] if gap else tr[tr.t<vs]; va=tr[tr.t>=vs]
    m1=mk('XGBoost').fit(trs[F],trs[y]); pv=m1.predict_proba(va[F])[:,1]; thr=pick(va[y].values,pv)
    m2=mk('XGBoost').fit(tr[F],tr[y]); pt=m2.predict_proba(te[F])[:,1]
    r=ev(te[y].values,pt,thr); r.update(thr=thr,test_auc=float(roc_auc_score(te[y],pt)),val_auc=float(roc_auc_score(va[y],pv)),base_te=float(te[y].mean()),base_tr=float(tr[y].mean()),ece=ece(te[y].values,pt),n_te=len(te),n_tr=len(tr))
    cfg=json.loads(m2.get_booster().save_config()); bs=cfg['learner']['learner_model_param']['base_score']
    bs=float(str(bs).strip('[]')); r['base_score']=bs
    trees=[]
    for t in m2.get_booster().get_dump(dump_format='json'):
        T=json.loads(t); nodes={}
        def walk(n):
            nodes[n['nodeid']]=n
            for c in n.get('children',[]): walk(c)
        walk(T); ids=sorted(nodes)
        pos={i:k for k,i in enumerate(ids)}
        trees.append([[F.index(nodes[i]['split']),nodes[i]['split_condition'],pos[nodes[i]['yes']],pos[nodes[i]['no']]] if 'split' in nodes[i] else [-1,nodes[i]['leaf'],0,0] for i in ids])
    r['trees']=trees
    # python check of manual walk
    def walk_pred(x):
        lin=np.log(bs/(1-bs))
        for T in trees:
            i=0
            while T[i][0]>=0: i=T[i][2] if x[T[i][0]]<T[i][1] else T[i][3]
            lin+=T[i][1]
        return 1/(1+np.exp(-lin))
    sm=te[F].iloc[:300]; chk=max(abs(walk_pred(row)-p) for row,p in zip(sm.values,pt[:300]))
    r['walk_check']=float(chk); out['models'][str(h)]=r
    print(h,{k:(round(v,3) if isinstance(v,float) else v) for k,v in r.items() if k!='trees'},flush=True)
out['comparison']=json.loads(cmp.round(4).to_json(orient='records'))
json.dump(out,open('agency_hh_model.json','w'))
