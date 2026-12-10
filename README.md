# HSAN Proof of Concept v19

## New in v19 (v18 is unchanged and kept)
1. **Household timing card ("When? Timing from Housing Agency contact data")** now has one extra optional input: **zip code** (only the first 3 digits are used). The 3-digit area is turned into that area's past referral rate (smoothed, computed without each contact's own outcome). Blank or unknown zip uses the training average.
2. **Held-out 2025 test AUC** (30, 60, 90, 180, 365 days): 0.888, 0.889, 0.889, 0.884, 0.860, up from 0.856, 0.856, 0.855, 0.849, 0.822 without zip on the same rows. Precision 14 to 23 percent; recall 64.8, 66.6, 68.7, 82.0, 59.8 percent (the 30-day and 365-day windows fall slightly short of 0.65); calibration error below 0.01.
3. **Trained on part 1 of the Housing Agency file only** (contacts through 2025-12-03, 276,379 contacts). It will be retrained on the full file.
4. **Tested and left out:** ALICE income ratio (gain of about 0.02 disappears when it is calculated from household size and region, because the file's own threshold carries information a household cannot enter); mental-health need (no gain); 5-digit zip (lower AUC than 3-digit and more identifying). The file's housing_insecurity_score and housing_insecurity_label are not used: they are built from the same flags as the outcome (leakage).
5. **Caution:** zip may partly reflect how each area records referrals. It adds place information, not household information. The outcome is still a later crisis referral, not eviction. Not the HSAN score.
6. Nothing else changed from v18. Files changed: `agency-hh-data.js`, `v18.js` (request-188 block), `index.html` (title). Code in `analysis/v19_agency_zip/`.

# v18 notes (kept)

## New in v18 (final edit)
1. **Yes or No answer** in the Agency case view: "Could this person face housing insecurity?" at 30, 60, 90, 180 and 365 days. Outcome = a later Housing Agency contact with a housing-crisis referral flag (a recorded flag, not confirmed housing insecurity). Model = XGBoost, the best baseline (full-history when contact-history fields are on and the county is in the agency data, otherwise intake-only). It is a baseline, not the HSAN score.
2. **Cutoff rule:** per model and horizon, the lowest chance that catches at least 65 percent of later flagged contacts on the 2024 validation period (proposal recall target > 0.65). Tested on 2025 to 2026. Yes at a shorter horizon carries forward to longer horizons.
3. **Honest limit:** in the test, only about 18 to 23 percent of Yes answers (full-history) were followed by a recorded flag (test flag rates 3.0 to 5.5 percent); about 98 to 99 percent of No answers were not. The precision target (> 0.60) is not met by this rule.
4. **County HSAN card moved below** the person-level results (now at the bottom of the Result card, after the suggested next step).
5. **Household app:** the full county (or borough) HSAN card now sits at the very end of the page, after Step 4. The short county line in the score box was removed, so that box now shows the household score only.
6. Household tab, top card: the county score was replaced by **Your household result**: household HSAN score (percentile, N / 100), a likelihood label (High 90+, Elevated 70-89, Moderate 50-69, Lower below 50) with the observed share of PA and NY renters in that band who were behind on rent, and a **Yes or No** answer (Yes at or above the 70th percentile). No 30-day percentage is shown: the Household Pulse survey is a one-time snapshot with no follow-up, so a chance within a set number of days cannot be computed. The county card is at the end of the page.
7. Household tab: the "Lookalike profile" table and the "Limits" list moved to the end of the page, after the county card.
8. No score or model changed from v17. Files added: `yesno-data.js`, `v18.js`; code in `analysis/v18_yesno/`.


## New in v17: tabs restructured by who uses them
| Tab | Who | Content |
|---|---|---|
| 1. Household app (public) | A person or household | Own answers, lookalike screening from public Census Household Pulse data, county HSAN card, "share with an agency" mock-up (design only) |
| 2. Agency case view (staff) | Agency staff | Situation score, Housing Agency prediction, homelessness-flag baseline, human sign-off, case log, optional loader for a shared household summary |
| 3. County dashboard | Managers and grant writers | County HSAN score, rank, tipping zone, eviction-filing evidence, grant-text summary table (copy text, CSV) |
| 4. Developer | Researcher | Methods, results, audits, new section 14 |

Two limits
1. Person-level agency predictions were trained on people who already contacted the agency. They are not applied to the public app. The public app shows only own-answer screening and the county HSAN card.
2. The app-to-agency link needs consent, a secure handoff, agency agreements and pending data-use approval. The share step is a design mock-up: nothing is stored or sent.

Other notes
- County HSAN = probability of being a high eviction-filing county (cutoff 6.32 filings per 100 renter households). It is not homelessness.
- Agency contact counts by county are not added (data-use approval pending).
- Moved: county ranking by horizon and eviction/sentiment county views now sit in the County dashboard; the case log sits in the Agency case view.
- No score or model changed from v16. v16 is unchanged.

## New in v17: tabs restructured by who uses them
| Tab | Who | Content |
|---|---|---|
| 1. Household app (public) | a person or household | own answers, lookalike screening from public Census Household Pulse data, county or borough HSAN card, "share with an agency" mock-up (design only) |
| 2. Agency case view (staff) | agency staff | Situation score, Housing Agency prediction, homelessness-flag baseline, human sign-off, case log, optional loader for a shared household summary |
| 3. County dashboard (managers and grant writers) | managers, grant writers | county HSAN score, rank, tipping zone, eviction-filing evidence, grant-text summary table (copy text and CSV) |
| 4. Developer | researcher | methods, results, audits |

- Household app asks for location in two steps: Pennsylvania (63 counties) or New York City (5 boroughs), then the county or borough. The two are kept separate; the card shows the rank in the combined list and within Pennsylvania or New York City. Place is not an input to the screening result.
- Limit 1: the Housing Agency prediction and homelessness-flag baseline were trained on people who had already contacted an agency, so they are not shown in the public app.
- Limit 2: the app-to-agency link needs consent, a secure handoff and agency agreements, and the data-use approval is pending. The share step is a design mock-up; nothing is stored or sent.
- County HSAN score = STGNN + opinion dynamics, probability of a high eviction-filing county. It is not homelessness. Agency contact counts by county are not included (data-use approval pending).
- Moved: county ranking by horizon and the LSC/sentiment county views go to the County dashboard; the case log goes to the Agency case view.
- No score or model changed. v16 is unchanged.


## New in v16
- Individual tab, new block "Later contact with a homeless-services referral flag" (file ind-homeless.js, model data ind-homeless-data.js). Chance by 30, 60, 90, 180 and 365 days, a "higher than usual" yes or no per horizon (cutoff = the model's top 10 percent score), a time curve against the observed average of all contacts, and the median wait. Same form inputs as the v15 Housing Agency prediction; no new inputs.
- The label is a later Housing Agency contact that carries a homeless-services referral flag. It is not confirmed homelessness. It is a baseline (full-history or intake-only XGBoost), not the HSAN score.
- Test AUC, 2025 to 2026 (full-history XGBoost): 0.919, 0.917, 0.913, 0.905, 0.885 at 30, 60, 90, 180, 365 days (intake-only 0.897 to 0.870). At 90 days "higher than usual" caught about 55 percent of flagged contacts with about 25 percent precision. Scores ran above the observed rate. Details: Developer tab section 13 and analysis/v16_homeless/.
- Caveats: about 90 percent of any-crisis contacts also carry the homeless flag, so results mirror the any-crisis model; the flag rate differs strongly by region (recording practice); people who never return are not seen in the time curve.
- New county HSAN card under the person-level results, in a separate blue frame: the county STGNN + opinion-dynamics score for the selected county (probability of being a high eviction-filing county in 2025), rank and tipping zone. It is the same for everyone in the county. It is not an individual score and is not combined with the person-level results. (v15 had removed the HSAN score from this tab; the card is added on request and labeled as county level.)
- Label fix: the Individual-tab number is called the Situation score everywhere (fix_situation_label.sh applied).
- One change in ind-horizon.js: it now exposes window.HSAN_IND_FEATS (the input feature builder) so the new block uses the same inputs. No v15 score changed.
- Data-use approval for the Pennsylvania agency file is still pending.

---

## Earlier: v15
- The label "211" is now "Housing Agency" everywhere on the page (Individual tab form, result, tabs, notes, Developer tab text). Variable names in code are unchanged.
- No score changed. The 211-based (now Housing Agency) prediction and the situation score give the same numbers as v14: 15 test cases match the Python export (largest absolute difference 1.7e-16).
- The Individual tab does not show an HSAN score. It shows the situation score and the Housing Agency prediction. The HSAN score is the STGNN + opinion-dynamics score and is a county-level result. Neither Individual-tab score is called the HSAN score.
- The data source is still the Pennsylvania 211 interaction file supplied by the researcher; only the on-screen name changed. Data-use approval for that file is still pending.
- The Intake examples menu is replaced by three buttons: First-time caller, Returning caller, and Reset. The values filled are the same as before (invented, for demonstration).
- Some older notes below still say "211"; they describe v13 and v14.

---

# HSAN Proof of Concept v14 (Individual tab redesign; "211" is called "Housing Agency" in v15)

## New in v14
The Individual tab is rebuilt as three steps: Intake, Result, Review. The computation code is unchanged from v13.

- One shared intake form. County, income, and household size are entered once and feed both scores (before, the situation form and the 211 form repeated them).
- A sticky status strip shows the situation band and score, the 90-day 211 score (with its multiple of the training average and the model used), and the review status.
- A persistent two-block result, each block labeled: situation score (0 to 100, design assumptions, untuned) and 211 crisis-flag estimate at 30, 60, 90, 180, and 365 days (model estimate).
- The 211 horizon chart is auto-scaled with a training-average tick and "x" multiples. It replaces the v13 fixed 0 to 33% capped bar.
- A "Suggested next step" line and a Go to review button.
- "Why this result" tabs (keyboard navigable): Situation score, 211 prediction (what-if bars), County context, History, Social what-if.
- Review step holds the draft help text, copy button, and staff sign-off. Sign-off clears when any input changes.
- Examples menu: first-time caller, returning caller with an eviction notice, and reset.
- Long warnings and model text moved into "Read before use" and "More about the model" disclosures.
- Page height of the Individual tab falls from about 7,200 px to about 3,850 px at 1280 px width. No horizontal overflow at 390 px width.
- Shared defaults changed (arbitrary, not data-driven): county Allegheny, income $1,800, rent $1,100, household size 2.
- NYC boroughs and counties without 211 records use the intake-only model, as in v13.

### Checks run
- 15 test cases: JS 211 output matches the Python export (max absolute difference 1.7e-16).
- All 68 county options map to the model county key (NYC boroughs intentionally map to intake-only).
- No console errors at 1280 px and 390 px.

### Caveats
- The layout has not been tested with real users. Suggest a short usability test with 2 to 3 211 or agency staff before the pilot.
- Models are baselines; the HSAN score is STGNN + opinion dynamics. Human final review is required. Data-use approval for the PA 211 file is still pending.

---

# HSAN Proof of Concept v13

## New in v13: contact-history fields added to the Individual form
- The individual prediction form now has a "Contact history and place" group: county (67 Pennsylvania counties with enough records; choosing one suggests its most common 211 region), month of this contact, referrals made at this contact, days since the last earlier contact and days since the first contact (the last two apply only when prior contacts > 0), and a switch to turn the history fields off.
- With these fields the tool scores with full-history XGBoost, the best model overall (mean validation AUC 0.876 vs. 0.859 for intake-only XGBoost). Test AUC (2025+ origins) at 30, 60, 90, 180, 365 days: full-history XGBoost 0.916, 0.913, 0.910, 0.900, 0.873; intake-only XGBoost 0.895, 0.894, 0.891, 0.883, 0.861. If the county is not listed or the history switch is off, the tool falls back to intake-only XGBoost and says so on the page. The table always shows the intake-only score next to the active score.
- The "prior referral count" wording in v12 was wrong: the feature is the number of referrals made at the current contact. Fixed in the Developer text.
- Developer section 12 adds paired AUC differences with intervals, full-history calibration deciles, subgroup AUC, a full-history fairness audit, and caveats (rule-derived label, recording practice in month and county, small counties unreliable, refit on all data, 365-day validation overlap). Reproduce: `analysis/v13_individual/`.
- Not the HSAN score; the HSAN score remains STGNN + opinion dynamics at county level. Data-use approval for the 211 file still needs supervisor confirmation.

# Earlier: v12

## New in v12: five models for the individual prediction, best model in the tool, section moved
- Individual 30, 60, 90, 180 and 365-day prediction now compares logistic regression, gradient boosting, random forest, XGBoost and an STGNN (county-graph context + intake features) against persistence; full-history variants are shown as reference. Test AUC (2025+ origins): XGBoost 0.895, 0.894, 0.891, 0.883, 0.861; STGNN 0.886, 0.885, 0.879, 0.874, 0.863; random forest 0.888, 0.888, 0.885, 0.877, 0.853; logistic regression 0.876, 0.877, 0.876, 0.872, 0.857.
- The Individual tab uses XGBoost (highest mean validation AUC among models that run on the form fields; scoring runs in the browser from the exported trees). Drivers are replaced by a what-if sensitivity table (not causal).
- The section moved to directly after "Individual view". All results and caveats (365-day validation overlap, over-prediction of 23 to 32 percent, STGNN under-prediction, full-history XGBoost not deployable on the form) are in Developer section 12. Reproduce: `analysis/v12_individual/`.
- The HSAN score is still the STGNN + opinion-dynamics model at county level; individual models are separate baselines.

## New in v11: collapsible sections
- Every tab is split into collapsible sections (expand all / collapse all buttons per tab). Household and Developer open with the first section only. No model or data changes.

## New in v10: individual 30, 60, 90, 180 and 365-day prediction (PA 211 interaction data)
- Individual tab (bottom): form for household size, income, region, needs, crisis referral types and prior contacts; returns the probability of a later housing-crisis referral flag at five horizons next to base rates.
- Model: logistic regression baseline (not the HSAN score). Test origins from 2025-01: AUC 0.857 to 0.877 vs. persistence 0.640 to 0.663; within-region AUC 0.785 to 0.816. Label is a rule-derived referral flag; regional recording differences, non-contact counted as no event, and over-prediction of about 15 to 30 percent are documented in Developer section 12.
- Data-use flag: the 211 file was supplied by the researcher; confirm approval. No rows are shipped. Reproduce: `analysis/v10_individual/`.

## New in v9: 30, 60, 90, 180 and 365-day forecast of a high eviction-filing month
- Household tab: horizon selector and county ranking (HSAN configuration scores from September 2025). Developer tab, section 11: rolling-origin results versus persistence, seasonal naive, logistic regression, gradient boosting and STGNN variants.
- Target is a proxy (filing rate >= 6.32/12 per 100 renter households in the target month), not homelessness or displacement. Persistence is not beaten at any horizon.
- Reproduce: `analysis/v9_horizons/` (horizon.py, post_h.py, build_v9_data.py plus CSVs). Scripts use project workspace paths.

# (v8 notes follow)

Static, client-side research prototype for the Housing Stability AI Navigator (Ekunkoya, Harrisburg University). Nothing entered is stored or sent.

## New in v8: LSC eviction data, five domains and sentiment-informed opinion dynamics

Tab order: 1 Individual, 2 Agency, 3 Household (public survey, LSC + sentiment), 4 Developer. The LSC data table, Household Pulse sentiment table and county view are in tab 3; the result tables, findings and data-gap register are in tab 4, section 10.
- D5 eviction history now comes from the LSC Civil Court Data Initiative Eviction Tracker (https://civilcourtdata.lsc.gov/data/eviction), monthly county filings for PA and NYC.
- Opinion-dynamics features are built from Census Household Pulse Survey renter sentiment (3 regions, 2020-2024), not from filing rates. They are not validated county opinions.
- Rolling-origin test, 2021-2023, 70 units. Persistence is still the strongest baseline (2022-23 AUC 0.989 vs 0.964 for the HSAN configuration). The result is a proof of concept, not a validated forecast.
- Reproduce: `analysis/v8_lsc_sentiment/` (build_sentiment.py, build_panel.py, train.py, post.py, build_v8_data.py) with the panel and result CSVs. Scripts expect the earlier panel files from the project workspace paths noted in each script.
- Open items: Census API pull (ACS, county detail) not completed; D4 rent coverage is partial; no PA 211 data.

## Run locally
`npx serve .` or open `index.html`. No build step, no server, no API keys. All logic runs in the browser.

## Host as a free demo on GitHub Pages
1. Create a new GitHub repository and upload every file in this folder (including `.github/` and `.nojekyll`).
2. Repository Settings > Pages > Build and deployment > Source: **GitHub Actions**.
3. Push to `main`. The workflow `.github/workflows/pages.yml` publishes the site at `https://<user>.github.io/<repo>/`.
All paths are relative, so it works under a repository sub-path. Alternative: Settings > Pages > Deploy from branch `main`, folder `/ (root)`.


## Tabs
1. Individual - county risk, five domains, tipping points, routes (public county data).
2. Agency - ranked counties/boroughs and allocation-priority layer.
3. Developer - data, model results, limitations.
3. Household (public survey, LSC + sentiment) - NEW in v6, extended in v8.

## HSAN score
The HSAN score is the STGNN + opinion-dynamics (OD) model on the 70-unit county panel (65 PA counties + 5 NYC boroughs). Persistence, rule, LR, GB, RF, LR+OD and STGNN-only are foundational baselines.

## Household tab (v6)
- Purpose: lookalike screen. Renters already behind on rent show a pattern; the model checks how closely a household's answers resemble it.
- Data: U.S. Census Bureau Household Pulse Survey public use files, 9 waves (Week 52 through Phase 4 Cycle 09; 2022-2024), 126,429 renter households, 12,048 behind on rent. https://www.census.gov/programs-surveys/household-pulse-survey/data.html
- Outcome: renter not caught up on rent (RENTCUR = 2). Eviction-threat and months-behind items are excluded as outcome-adjacent.
- Model: logistic regression on 11 non-demographic items (income, expense difficulty, food sufficiency, paid work, lost income, energy cutbacks, unsafe temperature, distress, household size, children, education). Weighted by the survey household weight.
- Held-out weighted AUC, PA+NY 2024 (train outside PA/NY): LR 0.730, RF 0.735, GB 0.752, single-item rule 0.690.
- Shown to the user: percentile among PA+NY renters and observed band rates. Raw probabilities are not shown because the model is under-calibrated in PA/NY.
- Race, ethnicity, gender, age, veteran status and language are not inputs; they are used only in the subgroup audit.
- Not 211 data. PA 211 was dropped. The county HSAN score is unchanged and is not combined with this tab.
- Files: `hhdata.js` (model coefficients, percentile grid, band rates, validation, audit), `hh.js` (tab UI).

## Not implemented
Community Sentiment Index (NLP), bifurcation terms (no unemployment/wage data), national pre-training, hypergraph self-supervised learning, tract/NTA graph, linkage of household answers to county HSAN (the survey has no county identifier), calibrated probabilities.

## Reactivity (v5.1, unchanged)
Individual tab recomputes as you type; county share slider; "What moves this score" table.

## Analysis code
`analysis/` holds the scripts that built the household model (`step1` to `step4`), the methods note and the validation figure. The raw Census files are not included; download them from the Census Bureau Household Pulse Survey page and adjust paths.

## New in v7: individual resilience, history and well-being profile (pilot)
An optional card at the bottom of the Individual tab (`ind-profile.js`). It records housing history (moves, prior notice, eviction, shelter), process familiarity, and pilot 1-5 items for resilience, stress, purpose and happiness, then shows a descriptive profile and support flags for a human reviewer. It does not change the HSAN score, has no fitted weights, and uses placeholder items to be replaced by licensed, validated scales. Evidence summary: Tsai et al. (2021), Cusack & Montgomery (2017), Glendening & Shinn (2017), Durbin et al. (2019), Mejia-Lancheros et al. (2021), Treglia (2016), Sutin et al. (2023). Nothing is stored or sent.

## v7 addendum: suggested help, agency log, human review

- **Individual tab:** a "Suggested help: DRAFT, pending human review" card lists agencies from simple rules (legal help, housing counseling and rental assistance, process guidance, history review, well-being support via 988). NYC, Philadelphia and the rest of Pennsylvania get different lists. The rules and cutoffs are design choices, untuned and not validated.
- **Human final review:** copying the referral summary and logging a case stay disabled until a reviewer enters initials, picks a decision (accept, modify, reject) and confirms. Any change to the case resets the confirmation. Rejected drafts cannot be copied.
- **Agency tab:** a case data-collection point (`agency-log.js`). Fields: intake source, services referred, optional audit-only demographics, later a 90-day outcome. A program summary gives draft recommendations (flagged "too few to act on" under 20 cases). Export as CSV; the log is kept in browser memory only. No names, addresses or free text.
- **Developer tab:** section 8 documents the rules, review gate, referral directory with source URLs and check date (2026-11-30), CSV data dictionary and privacy. The module does not change the HSAN score, baselines or bias audit.
- **Directory:** HUD housing counseling, NYC Right to Counsel, Housing Court Answers, NYC 311, NYC HRA Rental Assistance and Homebase, Pennsylvania Legal Aid Network, PALawHELP, Philly Tenant Hotline, 988. Confirm hours and eligibility before referring. PA 211 is not included (not verified).

## Colors and GitHub Pages

- Each tab has its own accent color (Individual teal, Agency blue, Developer purple, Household magenta). The risk-band colors (Low, Moderate, High, Urgent) and the amber warning boxes keep their meaning and were not changed. Colors are in the last block of `style.css`.
- Hosting on GitHub Pages: the site is plain static files with relative paths and no build step. Put the contents of this folder at the repository root (or in `/docs`), then Settings > Pages > Deploy from a branch > select the branch and folder. Open `index.html` locally to test first.

## Opinion-dynamics what-if (individual tab, new in v7)
- Code: `od-individual.js`. Card at the bottom of the Individual tab; documented in Developer section 9.
- Model: Friedkin-Johnsen update with optional bounded confidence and an action threshold (4 on a 1-5 scale, untuned).
- Illustration only: all parameters are set by the user, none are fitted, and no housing help-seeking cohort has validated it.
- It does not feed the HSAN score (STGNN + opinion dynamics at the county level) and does not change any recommendation.
- Not for pressuring or labeling people; trained-staff review is required.
- Estimating it from data needs repeated individual measures of the intention item, who influenced the person, and outcomes.


## Household app update (request 170)
- Two scores side by side: **Household HSAN score** (household level; percentile from a lookalike model on public Census Household Pulse data, 11 answers) and **County/Borough HSAN score** (STGNN + opinion dynamics). They are different models at different levels and are not comparable. A person-level STGNN + opinion-dynamics model is not built.
- Removed the "What you get / do not get" box from the Household app.
- Validation and the subgroup audit moved to the Developer page, section 15.
- New flow: Step 1 answers and scores, Step 2 resources (electricity and heating, rental assistance and housing counseling, skills and jobs, food) with "suggested" tags from simple rules, Step 3 agency links for Pennsylvania or New York City, Step 4 optional share summary (design only; nothing is sent).
- Share summary adds `suggested_resource_types`. All links are official pages that returned HTTP 200 from the build machine, except CareerOneStop (bot check blocked the automated test). Eligibility and funds vary; confirm on each site.

## Request 184
- Agency case view: the county HSAN score card is now the last item on the page (after the Review section). The Household page already ends with the county card, then the lookalike profile and limits.

## Request 186: household timing (eviction expectation within 2 months)
- New card "When? Two-month eviction expectation" under the household result. Choose "Yes, behind on rent" to see the model chance and a Yes/No. If "No", the card says no timing is available.
- Target: Household Pulse item EVICT ("How likely is it that your household will have to leave this home within the next two months because of eviction?"), answers very or somewhat likely = 1. The survey asks it only of renters who are behind on rent. It is a self-reported expectation, not an observed eviction.
- Window is fixed at 2 months (about 60 days). 30, 90, 180 and 365 days cannot be produced from this survey.
- Data: 9 survey waves, 11,673 renters behind on rent (750 in PA and NY). Inputs: the same 11 household items as the household score.
- Models compared on held-out data: logistic regression, random forest, gradient boosting, XGBoost. Logistic regression was best or within 0.01 of best (weighted AUC 0.74 to 0.75), so it is the deployed model. Files: `evict-data.js`, `analysis/v18_evict/`.
- Limits: AUC 0.74 to 0.75 passes the 0.70 target; precision 0.54 to 0.60 is below the 0.60 target; calibration error 0.02 to 0.05 passes. Not the HSAN score. Human review required.

## Request 188: household timing from Housing Agency contact data (30, 60, 90, 180, 365 days)

- New card `#v18-agencytime` in the Household area (below the 2-month eviction-expectation card). Files: `agency-hh-data.js` (window.HH_AGENCY: five XGBoost models as tree arrays, cutoffs, held-out metrics, model comparison), code appended to `v18.js`, CSS in `ind14.css`.
- Inputs (household can report them): household size, monthly income band, Housing Agency region, needs (housing, utilities, food, other), currently homeless, eviction notice, unstable housing. Not inputs: agency history (earlier referrals, contact counts), race, ethnicity, gender, age, veteran status, language.
- Outcome: a crisis referral recorded at a later Housing Agency contact within 30/60/90/180/365 days. It is not eviction or housing loss. Population: people who contacted the agency (not all renters). Baseline model, not the HSAN score.
- Held-out test (contacts from 2025): AUC 0.859 / 0.857 / 0.855 / 0.849 / 0.822; precision 0.11-0.18; recall 0.55-0.85; calibration error below 0.01. Base rates are higher in training than in the test years (drift), so read chances as relative.
- Scripts and exports: `analysis/v18_agency_hh/` (cmp.py, final.py, cmp.csv, agency_hh_model.json, logs). JS tree-walk matches Python predictions (max difference 1.5e-6).
