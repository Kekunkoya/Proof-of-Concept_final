exec(open('prep19.py').read())
import json
def pick(y,p):
    o=np.argsort(-p); ys=y[o]; ps=p[o]; tp=np.cumsum(ys); rec=tp/ys.sum(); return float(ps[int(np.argmax(rec>=0.65))])
def ev(y,p,t):
    f=p>=t; tp=(f&(y==1)).sum()
    return dict(share=float(f.mean()),precision=float(tp/max(f.sum(),1)),recall=float(tp/y.sum()),specificity=float(((~f)&(y==0)).sum()/(y==0).sum()),npv=float(((~f)&(y==0)).sum()/max((~f).sum(),1)))
def ece(y,p):
    d=pd.DataFrame(dict(y=y,p=p)); d['b']=pd.qcut(d.p.rank(method='first'),10,labels=False)
    g=d.groupby('b').agg(p=('p','mean'),y=('y','mean'),n=('y','size')); return float((g.n*(g.p-g.y).abs()).sum()/g.n.sum())
F2=F+['zip_rate']
out={'features':F2,'income_band':{str(k):v for k,v in band_mid.items()},'models':{},'zip':{},'comparison':[]}
for h in [30,60,90,180,365]:
    y=f'y{h}'; ok=m[f'ok{h}']==1
    tr=m[ok&((m.t+h)<=C)]; te=m[ok&(m.t>=C)].copy()
    vs=tr.t.quantile(0.8); gap=(vs-h)>tr.t.min()+60
    trs=tr[(tr.t+h)<=vs] if gap else tr[tr.t<vs]; va=tr[tr.t>=vs].copy()
    # step 1: threshold from model fitted on trs
    a1,b1,_,_=zenc(trs,va,y,'zip3'); t1=trs.copy(); t1['zip_rate']=a1; va['zip_rate']=b1
    m1=mk('XGBoost').fit(t1[F2],t1[y]); pv=m1.predict_proba(va[F2])[:,1]; thr=pick(va[y].values,pv)
    # step 2: final on all training
    a2,b2,e,pr=zenc(tr,te,y,'zip3'); t2=tr.copy(); t2['zip_rate']=a2; te['zip_rate']=b2
    m2=mk('XGBoost').fit(t2[F2],t2[y]); pt=m2.predict_proba(te[F2])[:,1]
    mb=mk('XGBoost').fit(tr[F],tr[y]); auc_base=float(roc_auc_score(te[y],mb.predict_proba(te[F])[:,1]))
    r=ev(te[y].values,pt,thr); r.update(thr=thr,test_auc=float(roc_auc_score(te[y],pt)),val_auc=float(roc_auc_score(va[y],pv)),base_te=float(te[y].mean()),base_tr=float(tr[y].mean()),ece=ece(te[y].values,pt),n_te=len(te),n_tr=len(tr),auc_without_zip=auc_base,zip_prior=float(pr))
    cfg=json.loads(m2.get_booster().save_config()); bs=float(str(cfg['learner']['learner_model_param']['base_score']).strip('[]')); r['base_score']=bs
    trees=[]
    for tdump in m2.get_booster().get_dump(dump_format='json'):
        T=json.loads(tdump); nodes={}
        def walk(n):
            nodes[n['nodeid']]=n
            for c in n.get('children',[]): walk(c)
        walk(T); ids=sorted(nodes); pos={i:k for k,i in enumerate(ids)}
        trees.append([[F2.index(nodes[i]['split']),nodes[i]['split_condition'],pos[nodes[i]['yes']],pos[nodes[i]['no']]] if 'split' in nodes[i] else [-1,nodes[i]['leaf'],0,0] for i in ids])
    r['trees']=trees
    def wp(x):
        lin=np.log(bs/(1-bs))
        for T in trees:
            i=0
            while T[i][0]>=0: i=T[i][2] if x[T[i][0]]<T[i][1] else T[i][3]
            lin+=T[i][1]
        return 1/(1+np.exp(-lin))
    sm=te[F2].iloc[:300]; r['walk_check']=float(max(abs(wp(row)-p) for row,p in zip(sm.values,pt[:300])))
    out['models'][str(h)]=r
    out['zip'][str(h)]={k:round(float(v),5) for k,v in e.items()}
    out['comparison'].append(dict(h=h,model='XGBoost without zip (v18 inputs)',test_auc=round(auc_base,4)))
    out['comparison'].append(dict(h=h,model='XGBoost with 3-digit zip (v19)',test_auc=round(r['test_auc'],4)))
    print(h,{k:(round(v,3) if isinstance(v,float) else v) for k,v in r.items() if k!='trees'},flush=True)
cnt=m.zip3.value_counts(); out['zip_n']=int(len(cnt)); 
json.dump(out,open('agency_hh_v19.json','w'))
