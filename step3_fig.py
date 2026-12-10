import pandas as pd, numpy as np, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
res=pd.read_csv('/home/sandbox/hhdata/out/model_results.csv'); au=pd.read_csv('/home/sandbox/hhdata/out/audit_s1.csv'); s=pd.read_csv('/home/sandbox/hhdata/out/s1_test_scored.csv')
G='#1b5e20'; M='#66bb6a'; L='#c8e6c9'; D='#9e9e9e'
fig,ax=plt.subplots(1,3,figsize=(15,4.8),dpi=140)
sp=['S1 strict: train non-PA/NY 2022-23 -> test PA+NY 2024','S2 geography: train non-PA/NY all -> test PA+NY all','S3 time: train all states 2022-23 -> test all states 2024']
lab=['S1 PA+NY 2024\n(held-out region+time)','S2 PA+NY all waves\n(held-out region)','S3 all states 2024\n(held-out time)']
ms=['Rule: expense difficulty only','Logistic regression','Random forest','Gradient boosting']; cols=[D,G,M,L]
w=0.2
for j,m in enumerate(ms):
    v=[res[(res.split==s_)&(res.model==m)].auc.values[0] for s_ in sp]
    lo=[res[(res.split==s_)&(res.model==m)].auc_lo.values[0] for s_ in sp]; hi=[res[(res.split==s_)&(res.model==m)].auc_hi.values[0] for s_ in sp]
    x=np.arange(3)+(j-1.5)*w
    err=None if m.startswith('Rule') else [np.array(v)-np.array(lo),np.array(hi)-np.array(v)]
    ax[0].bar(x,v,w,color=cols[j],edgecolor='k',linewidth=.4,label=m.replace('Rule: expense difficulty only','Single-item rule (expense difficulty)'),yerr=err,capsize=2)
ax[0].set_xticks(range(3)); ax[0].set_xticklabels(lab,fontsize=8); ax[0].set_ylim(0.5,0.85); ax[0].set_ylabel('Weighted AUC (renters behind on rent)'); ax[0].legend(fontsize=7,loc='upper left'); ax[0].set_title('A. Held-out discrimination',fontsize=10)
# calibration LR S1
s['bin']=pd.qcut(s.p,10,duplicates='drop')
c=s.groupby('bin',observed=True).apply(lambda d:pd.Series(dict(pred=np.average(d.p,weights=d.wn),obs=np.average(d.y,weights=d.wn))))
ax[1].plot([0,.5],[0,.5],'--',color=D); ax[1].plot(c.pred,c.obs,'o-',color=G); ax[1].set_xlabel('Mean predicted probability (decile)'); ax[1].set_ylabel('Observed share behind on rent'); ax[1].set_title('B. Calibration, logistic model, S1 test',fontsize=10)
# audit
a=au[au.attribute.isin(['race','sex','ageb'])].copy(); a['lab']=a.group+' (n='+a.n.astype(str)+')'
y=np.arange(len(a)); ax[2].barh(y-0.2,a.tpr,0.4,color=G,label='True positive rate'); ax[2].barh(y+0.2,a.fpr,0.4,color=L,edgecolor='k',linewidth=.4,label='False positive rate')
ax[2].set_yticks(y); ax[2].set_yticklabels(a.lab,fontsize=7); ax[2].invert_yaxis(); ax[2].legend(fontsize=7); ax[2].set_title('C. Subgroup audit (flag = top 20% of scores)',fontsize=10)
plt.tight_layout(); plt.savefig('/home/sandbox/outputs/hsan_household_public_survey_validation.png'); 
print(c.round(3).to_string())
