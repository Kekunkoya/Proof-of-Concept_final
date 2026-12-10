# HSAN household lookalike screen: methods and results (public survey data)

**Purpose.** Test whether renters already behind on rent show a pattern that identifies similar households. Not PA 211 data. Separate from the county HSAN score (STGNN + opinion dynamics).

**Data.** U.S. Census Bureau. (2024). *Household Pulse Survey public use files* [Data set]. https://www.census.gov/programs-surveys/household-pulse-survey/data.html. Nine waves (Week 52, 56, 60, 63; Phase 4 Cycles 01, 03, 05, 07, 09; 2022-2024). 126,429 renter households; 12,048 (9.5% unweighted; 11.8% weighted) not caught up on rent. PA: 3,192 renters; NY: 3,855.

**Outcome.** RENTCUR = 2 (not caught up on rent). EVICT, TMNTHSBHND and RENTCHNG excluded as outcome-adjacent.

**Features (11, non-demographic).** Income band, expense difficulty, food sufficiency, any paid work, lost employment income, energy cutbacks, unsafe temperature, distress (mean of anxiety and depressed-mood items), household size, children, education. Race, ethnicity, sex, age: audit only.

**Models.** Logistic regression (deployed), random forest (300 trees), histogram gradient boosting (scikit-learn 1.5.2), single-item rule baselines. Survey weights (normalized within wave). 300-rep bootstrap 95% CIs.

**Held-out weighted AUC.**

| Split | Test n (behind) | Rule (expense difficulty) | LR | RF | GB |
|---|---|---|---|---|---|
| S1: train outside PA/NY 2022-23, test PA+NY 2024 | 4,019 (415) | 0.690 | 0.730 | 0.735 | 0.752 |
| S2: train outside PA/NY, test PA+NY all waves | 7,047 (771) | 0.713 | 0.761 | 0.769 | 0.781 |
| S3: train 2022-23 all states, test 2024 all states | 70,870 (6,824) | 0.721 | 0.771 | 0.776 | 0.786 |

**Deployed output.** Percentile among PA+NY renters and observed band rates (share behind on rent): 0-50th 4.0%; 50-70th 11.6%; 70-80th 15.9%; 80-90th 23.1%; 90-100th 38.9%. Probabilities are under-calibrated in PA/NY and are not shown.

**Audit (S1, flag = top 20%).** Flag rates and AUC differ by group (e.g., Hispanic flag rate 40.4% vs White 22.1%; AUC 0.666 vs 0.805). Review required before any non-research use.

**Limits.** Self-reported outcome; state-level geography (no county identifier); survey ended September 2024; modest AUC; not for individual decisions.

**Code.** `household_code/step1_build.py` to `step4_deploy.py`. Figure: `hsan_household_public_survey_validation.png`.


## v18: Yes or No answer at 30, 60, 90, 180, 365 days
**Outcome.** Any-crisis referral flag at a later Housing Agency contact within h days (same label as v13). **Model.** XGBoost (200 trees, depth 4 intake-only, depth 5 full-history). **Cutoff.** Fit on contacts to Aug 2023 with the last 20 percent (by time, with a gap) as validation; cutoff = highest score that keeps validation recall >= 0.65; model refit on all pre-2025 contacts with complete follow-up; scored on 2025 to 2026 (test). Test AUC reproduced: full 0.916/0.913/0.910/0.900/0.873; intake 0.895/0.894/0.891/0.883/0.861.

| Model | Horizon | Cutoff | Test flag rate | Share Yes | Recall | Precision | Specificity | NPV |
|---|---|---|---|---|---|---|---|---|
| full | 30 d | 0.091 | 0.030 | 0.114 | 0.696 | 0.182 | 0.904 | 0.990 |
| intake | 30 d | 0.083 | 0.030 | 0.136 | 0.682 | 0.148 | 0.880 | 0.989 |
| full | 60 d | 0.119 | 0.034 | 0.101 | 0.638 | 0.215 | 0.918 | 0.986 |
| intake | 60 d | 0.101 | 0.034 | 0.131 | 0.664 | 0.173 | 0.888 | 0.987 |
| full | 90 d | 0.127 | 0.038 | 0.106 | 0.640 | 0.227 | 0.915 | 0.985 |
| intake | 90 d | 0.102 | 0.038 | 0.144 | 0.682 | 0.178 | 0.877 | 0.986 |
| full | 180 d | 0.102 | 0.046 | 0.189 | 0.811 | 0.195 | 0.840 | 0.989 |
| intake | 180 d | 0.094 | 0.046 | 0.204 | 0.789 | 0.177 | 0.824 | 0.988 |
| full | 365 d | 0.137 | 0.055 | 0.151 | 0.640 | 0.234 | 0.877 | 0.976 |
| intake | 365 d | 0.121 | 0.055 | 0.182 | 0.694 | 0.211 | 0.848 | 0.979 |

**Limits.** Low precision at these cutoffs; label is a recorded flag; people who never return are not seen; regional recording differences; deployed trees refit on all data (xgboost 3.2.0 here; the exported tree values in the app come from the earlier v13 export), so shares marked Yes can differ slightly; human review required. Code: `analysis/v18_yesno/feats.py`, `thr.py`.


## v18 household Yes or No (top of Household tab)
- Score: household lookalike percentile (public Census Household Pulse, PA + NY renters, n = 7,047; 771 behind on rent, 14.6%). Not the STGNN + opinion-dynamics county score.
- Yes if percentile >= 70 (cutoff set before looking at results; matches the existing rental-help rule). At this cutoff: 541 of 771 behind-on-rent renters flagged (recall about 70%); 2,114 renters flagged (precision about 26%); below the cutoff 4,933 renters, 230 behind (about 95% not behind).
- Observed share behind on rent by percentile band: 0-50th 4.0%, 50-70th 11.6%, 70-80th 15.9%, 80-90th 23.1%, 90-100th 38.9%. These are band rates, not probabilities for one household.
- No 30/60/90-day household prediction: the survey outcome is "behind on rent now" (cross-sectional). A time-horizon household prediction needs follow-up data (planned 2027 pilot).
- Does not meet the precision target (> 0.60). Human review required.

## Household timing model (request 186)
**Question.** When could a household face eviction? HPS has no follow-up, so no time-to-event. HPS item EVICT (HSE8) is asked only of renters currently behind on rent (RENTCUR = 2) in all 9 waves used here. Outcome y = 1 if EVICT is "very likely" or "somewhat likely" within 2 months.
**Data.** 11,673 renters behind on rent with a valid EVICT answer (weighted rate 39.2%); 750 in PA and NY (240 positive). Features: the 11 household items of the household score (same recoding), median imputation, person weights.
**Models.** Logistic regression, random forest (300 trees, min leaf 20), HistGradientBoosting (depth 3), XGBoost (250 trees, depth 3, rate 0.05). Scripts: `analysis/v18_evict/build.py`, `model2.py`.
**Tests (weighted AUC, 300 bootstrap resamples).** A: train other states 2022-2023, test PA+NY 2024. B: train other states, test PA+NY all waves. C: train 2022-2023, test 2024 all states.
**Results.** LR 0.738 / 0.747 / 0.753; RF 0.732 / 0.756 / 0.741; HistGB 0.716 / 0.746 / 0.735; XGBoost 0.729 / 0.749 / 0.736. LR deployed.
**Cutoff.** Set before testing: training-set weighted base rate (about 0.39). Test C: precision 0.58, recall 0.66, NPV 0.76, calibration error 0.025. Test B: precision 0.54, recall 0.57, error 0.043. Test A: precision 0.60, recall 0.49, error 0.047.
**Limits.** Self-reported expectation; fixed 2-month window; only renters already behind on rent; sensitive attributes not used; PA+NY test samples are small; human review required.

## Household timing model from Housing Agency contact data (request 188)

Data: 352,071 contacts of 165,925 clients (2023-09 to 2026-06). Unit: one contact. Outcome (per window h = 30, 60, 90, 180, 365 days): any crisis referral flag at a later contact within h days; contacts without h days of follow-up are excluded. Inputs (18): household size, income band (ordinal 0-5), four need flags, homeless, eviction notice, unstable housing, nine region indicators. Split by time: train contacts whose window closes by 2025-01-01, test contacts from 2025-01-01; validation is the last 20% of the training period (with a gap) and is used only to set the Yes/No cutoff (highest score that keeps validation recall at or above 0.65). Models compared: logistic regression, random forest, HistGB, XGBoost (200 trees, depth 4, learning rate 0.05, subsample 0.8, column sample 0.8, min child weight 20); XGBoost used for all windows (test AUC within about 0.01 of the best at every window). Final XGBoost refitted on the full training window. Tree export checked: manual tree walk equals predict_proba (difference 0.0 in Python; 1.5e-6 in JavaScript after rounding leaves to 6 decimals). Limits: outcome is a referral flag, not housing loss; region differences may reflect recording practice; training base rates exceed test base rates; low precision (0.11-0.18).


## v19: zip area added to the household timing card (Housing Agency contact data)
- Data: part 1 of the new Housing Agency file (referral-level rows, 1,048,575 rows, 133,154 clients), collapsed to 276,379 contacts that match the earlier contact file by interaction_id (all dated 2023-09-22 to 2025-12-03). Outcome and labels (y30 to y365, later crisis referral) are the same as v18.
- New input: first 3 digits of zip, as a smoothed past-referral rate (k = 50; 5-fold out-of-fold for training rows; fit on all training rows for test and for the app). 48 areas. Blank or unknown uses the training average.
- Split: train = contacts whose window ended before 2025-01-01; test = contacts from 2025-01-01 through 2025-12-03. Validation (last 20 percent of training time) sets the cutoff that catches at least 65 percent of later referrals.
- Test AUC with zip: 0.888, 0.889, 0.889, 0.884, 0.860. Without zip, same rows and model: 0.856, 0.856, 0.855, 0.849, 0.822. The 5-digit zip gave 0.882 / 0.880 / 0.856 at 30, 90, 365 days (3-digit: 0.888 / 0.888 / 0.860), so 3-digit was used.
- Not used: ALICE income ratio from household size and region (no gain: 0.856 to 0.856 at 30 days); mental-health need; the file's housing_insecurity_score and label (leakage). With the file's own ALICE threshold the gain was about 0.02, but a household cannot enter that value.
- JavaScript tree walk matches the Python walk (max difference 0.0 on 300 rows per window; browser check on four test households within display rounding).
- Limits: part 1 only; zip effect may reflect recording practice; population is people who contacted the agency; ranking is relative, not absolute.
