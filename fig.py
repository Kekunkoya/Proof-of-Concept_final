import pandas as pd, numpy as np, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
plt.rcParams.update({'font.family':'DejaVu Sans','font.size':10})
ci=pd.read_csv('results_homeless_ci.csv'); cif=pd.read_csv('cif_homeless.csv'); R=pd.read_csv('results_homeless.csv')
G='#14532d'; M='#2e7d32'; L='#81c784'; GR='#9e9e9e'; AM='#c77800'
fig,ax=plt.subplots(1,3,figsize=(16,4.8),dpi=130)
lab={'persistence':'Persistence (any earlier flag)','LR':'Logistic regression','XGB_intake':'Intake-only XGBoost','XGB_full':'Full-history XGBoost'}
col={'persistence':GR,'LR':L,'XGB_intake':M,'XGB_full':G}
H=[30,60,90,180,365]
for m in lab:
    d=ci[ci.model==m].set_index('h').loc[H]
    ax[0].errorbar(range(5),d.auc,yerr=[d.auc-d.lo,d.hi-d.auc],marker='o',color=col[m],label=lab[m],capsize=3,lw=1.8)
ax[0].set_xticks(range(5)); ax[0].set_xticklabels([f'{h}d' for h in H]); ax[0].set_ylim(0.6,0.96); ax[0].set_ylabel('Test AUC (2025-2026)')
ax[0].set_title('A. Later homeless-services referral: test AUC\n(95% CI, resampled by client)',fontsize=10); ax[0].legend(fontsize=8,loc='center right'); ax[0].grid(alpha=.3)
for g,c,ls in [('All contacts',G,'-'),('Homeless-services referral at this contact',AM,'-'),('No homeless-services referral at this contact',M,'--'),('First contact (no earlier contact)',GR,':'),('Earlier homeless-services referral','#7b1f1f','-')]:
    d=cif[cif.group==g]; ax[1].plot(d.day,100*d.cum_incidence,color=c,ls=ls,lw=2,label=f'{g} (n={d.n.iloc[0]:,})')
ax[1].set_xlabel('Days after the contact'); ax[1].set_ylabel('% with a later homeless-services referral'); ax[1].set_title('B. When: cumulative share flagged again\n(contacts with 365 days of follow-up)',fontsize=10)
ax[1].legend(fontsize=7,loc='upper left'); ax[1].grid(alpha=.3)
x=R[R.model=='XGB_full'].set_index('h').loc[H]
ax[2].bar(np.arange(5)-0.2,100*x.base_te,0.4,color=GR,label='Observed rate (test)')
ax[2].bar(np.arange(5)+0.2,100*x.mean_p,0.4,color=M,label='Mean predicted (full-history XGBoost)')
for i,(b,p) in enumerate(zip(x.base_te,x.mean_p)): ax[2].text(i-0.2,100*b+0.1,f'{100*b:.1f}',ha='center',fontsize=7); ax[2].text(i+0.2,100*p+0.1,f'{100*p:.1f}',ha='center',fontsize=7)
ax[2].set_xticks(range(5)); ax[2].set_xticklabels([f'{h}d' for h in H]); ax[2].set_ylabel('%'); ax[2].set_title('C. Calibration check: observed vs predicted',fontsize=10); ax[2].legend(fontsize=8); ax[2].grid(alpha=.3,axis='y')
fig.suptitle('Homelessness-flag baseline (not the HSAN score; label = later contact with a homeless-services referral flag, not confirmed homelessness)',fontsize=10,color=G)
plt.tight_layout(rect=[0,0,1,0.94]); plt.savefig('/home/sandbox/outputs/hsan_homeless_flag_baseline_results.png'); print('ok')
