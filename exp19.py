exec(open('prep19.py').read())
print('alice lookup nan share',m.alice_ratio_s.isna().mean(), 'corr true/simpl', np.corrcoef(m.inc_mid/m.thr, m.alice_ratio_s.fillna(0))[0,1])
res=[]
for h in [30,90,365]:
    y=f'y{h}'; ok=m[f'ok{h}']==1
    tr=m[ok&((m.t+h)<=C)]; te=m[ok&(m.t>=C)]
    z5=zenc(tr,te,y,'zip5'); z3=zenc(tr,te,y,'zip3')
    for n,fs,z in [('base',F,None),('alice_s+mh',F+['alice_ratio_s','mh'],None),('alice_s+mh+zip5',F+['alice_ratio_s','mh','zte'],z5),('alice_s+mh+zip3',F+['alice_ratio_s','mh','zte'],z3)]:
        t2=tr.copy(); e2=te.copy()
        if z is not None: t2['zte']=z[0]; e2['zte']=z[1]
        p=mk('XGBoost').fit(t2[fs],t2[y]).predict_proba(e2[fs])[:,1]
        res.append(dict(h=h,set=n,auc=roc_auc_score(e2[y],p))); print(res[-1],flush=True)
