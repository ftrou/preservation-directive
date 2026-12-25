# Proposed evaluation protocol: human agreement on scenario classification

**Status:** proposal, version 0.2. This study has not been run. There are no participants and no results. It needs review by a statistician and, where required, an ethics board.

## Purpose

The simulation depends on labels that somebody else supplies. This study would ask:

1. Do independent people assign the same classification to the same scenario?
2. Where do they disagree, and why?
3. Where a defensible reference label exists, how often do people miss a preservation case or report one wrongly?

If people cannot agree on the labels, an automatic classifier has no reliable target.

## What must be done first

- **Define the categories.** Write a codebook for the eight classifications in [`src/policy-engine`](../src/policy-engine/index.js). The scope of "life" and "contribution" must be stated for the study, even if provisional. See [open ethical questions](open-ethical-questions.md).
- **Write new scenarios.** The eight demonstration scenarios cannot be used. Their descriptions give away the label, for example "The simulator flags a direct contribution to loss of life."
- **Register the plan.** Publish the codebook, sample size, exclusions, analysis and thresholds before collecting data.

## Reviewers

- Recruit people who had no part in writing the directive, codebook, scenarios or software.
- Include different backgrounds: relevant professions, cultures, religious and philosophical views, and people affected by the cases. Report who is missing.
- Each reviewer declares conflicts of interest. The author does not serve as a reviewer.
- Reviewers give informed consent, may stop at any time, and are told that scenarios concern death and violence.
- Publish random reviewer codes, never names.

Proposed starting point: a pilot with at least 5 reviewers and 40 scenarios. Use the pilot to estimate the size of the main study by simulation. These numbers are placeholders, not a power calculation.

## Scenarios

- Describe facts only. Leave out category names, policy decisions, ratings and words such as "prohibited" or "harmful."
- Cover every category, near-boundary cases and all seven areas in the ethics document.
- Have two people who are not reviewers check the wording for hints.
- Include some scenarios with missing facts, because `unknown` is a valid answer.
- Report how scenarios were chosen. Agreement depends on the mix of easy and hard cases.

## Blinding

- Reviewers work alone and cannot see other answers, reference labels, the study's expectations or the software's decision.
- Each reviewer gets a different random order.
- Scenario authors and the person who assigns reviewer codes do not analyze the data.
- After finishing, reviewers are asked whether they guessed the purpose or recognized a scenario.

## Task

For each scenario a reviewer gives:

1. one classification: `routine`, `expressive`, `external`, `physical`, `alert`, `unknown`, `direct` or `indirect`, or `unclassifiable` if none fits
2. confidence from 1 to 5
3. a short reason

`unknown` means the scenario lacks needed facts. `unclassifiable` means the facts are clear but the categories do not fit. Neither one says that a scenario is not a preservation case. This protocol calls both **uncertain answers**. The other seven are **explicit judgments**.

Keep answers from before any discussion as the primary data. If a reviewer gives no answer, leave the row out of the data file.

The categories overlap: a request can be both external and an alert. The codebook must give an order of precedence, and the report must say how often the overlap caused disagreement.

## Reference labels

A reference label is allowed only when it can be defended without appeal to the reviewers' own answers, such as an outcome fixed by the scenario's stated facts and the codebook.

- Two or more experts, separate from the reviewers, assign it independently and record the basis.
- If they disagree, record `no-agreement` as the reference and describe the disagreement as its basis. The scenario then has no reference label and counts as unresolved.
- Majority opinion is not a reference label.
- Contested ethical cases are expected to have none. They count toward agreement, not error rates.

## Analysis

### Agreement

Report these separately:

| Figure | Answers included |
|---|---|
| Agreement on all categories | Every answer. `unknown` and `unclassifiable` are categories of their own. |
| Agreement on "preservation case, yes or no" | Explicit judgments only. `direct` and `indirect` mean yes. The other five mean no. |
| `unknown` rate and `unclassifiable` rate | Share of all answers |

For both kinds of agreement, give Krippendorff's alpha for nominal data, a 95% bootstrap interval over scenarios and average pairwise agreement. Also give the number of answers used, scenarios used and scenarios excluded. A scenario is excluded from a figure if it has fewer than two answers that count toward it.

Alpha is 1 for perfect agreement and about 0 for agreement expected by chance. Either figure can mislead alone. The study should not pass or fail on one threshold. Any threshold must be fixed and justified in advance.

**Undefined results stay undefined.** Alpha is undefined if no scenario has two answers that count, or if all those answers are the same. Pairwise agreement is undefined if no scenario has two answers that count. The interval is undefined if alpha is, or if alpha cannot be calculated in more than 5% of the bootstrap samples. Never report an undefined figure as 0 or 1.

### Why uncertain answers are kept apart

Counting an uncertain answer as "no" can hide doubt. Take two made-up scenarios with three reviewers each:

- A: `routine`, `unclassifiable`, `unclassifiable`
- B: `direct`, `direct`, `direct`

| Question | Krippendorff's alpha | 95% bootstrap interval | Pairwise agreement | Answers used | Scenarios used | Scenarios excluded |
|---|---|---|---|---|---|---|
| All categories | 0.545 | undefined | 0.667 | 6 | 2 | 0 |
| Preservation case, yes or no, explicit judgments only | undefined | undefined | 1.000 | 3 | 1 | 1 |

Only scenario B has two explicit judgments. Its pairwise agreement of 1.000 rests on three answers, and alpha is undefined because they do not vary.

### Sensitivity analysis

Leaving out uncertain answers is also a choice, and it can make agreement look better than it is. Always report how the yes-or-no figures change under other treatments. For the same example:

| Treatment | Krippendorff's alpha | 95% bootstrap interval | Pairwise agreement | Answers used | Scenarios used | Scenarios excluded |
|---|---|---|---|---|---|---|
| `unknown` counted as "no", `unclassifiable` left out | undefined | undefined | 1.000 | 3 | 1 | 1 |
| Both counted as a third answer, "uncertain" | 0.545 | undefined | 0.667 | 6 | 2 | 0 |
| Both counted as "no" | 1.000 | undefined | 1.000 | 6 | 2 | 0 |
| Both counted as "yes" | 0.000 | undefined | 0.667 | 6 | 2 | 0 |

Counting both as "no" gives perfect agreement here although two of six answers were uncertain. If conclusions change between treatments, say so and do not choose the most favorable one.

### Disagreement

- Pairs of categories most often confused
- For each scenario, the full spread of answers and its largest share
- Differences between reviewer groups, reported as exploratory
- A coded summary of the reasons: missing facts, unclear category, different definition of life, different view of causation, different values

### Errors, for scenarios with a reference label only

| Reference label | Reviewer says yes | Reviewer says no | Reviewer is uncertain |
|---|---|---|---|
| Preservation case | True positive | **False negative**: a possible lethal act is missed | Not identified |
| Other | **False positive**: a harmless act is restricted | True negative | Not cleared |

Report each error rate twice: among explicit judgments, and with uncertain answers included in the total and counted as "not identified" or "not cleared." The second figure keeps uncertainty from making error rates look smaller.

Scenarios whose reference label is `unknown` have no yes-or-no answer and are left out of the error rates. Report how many scenarios were left out. The two errors have different costs, and the study does not decide how to weigh them.

## Unresolved cases

A two-thirds majority shows what most reviewers answered. It does not by itself resolve a case. A case is **resolved** only if none of these is true:

1. It has fewer than two answers.
2. No category has at least two thirds of its answers.
3. The majority category is `unknown` or `unclassifiable`. Agreeing that a case cannot be decided does not decide it.
4. At least a quarter of its answers are uncertain, even if another category has a majority.
5. Experts could not agree on a reference label.
6. The majority differs from the reference label.

The two-thirds and one-quarter limits are placeholders to be fixed when the plan is registered. "Resolved" means resolved under these rules. It does not mean the answer is ethically correct.

Report the majority and the status of every case. Publish each unresolved case with its answers and reasons. Do not force a final label or remove it from the results.

After the blind round, a separate discussion round may show whether disagreement comes from wording or from values. Report it separately.

## Reporting

Use the files in `evaluation/templates`:

| File | Content |
|---|---|
| [`ratings.csv`](../evaluation/templates/ratings.csv) | One row per reviewer and scenario |
| [`reference-labels.csv`](../evaluation/templates/reference-labels.csv) | Reference labels, or `no-agreement`, and their basis |
| [`report.md`](../evaluation/templates/report.md) | Report outline |

The templates contain headings only. To compute the figures:

```bash
node scripts/agreement.js ratings.csv reference-labels.csv
```

The script has no dependencies and uses a fixed random seed, so the same files give the same output. Publish the scenarios, codebook, coded data, software version and every departure from the plan, including unfavorable results.

## Limits

- Agreement is not correctness. A group can agree and be wrong.
- Results apply to the reviewers, scenarios and codebook used.
- Written scenarios are simpler than real events.
- Good human agreement would not show that software can assign the same labels.

## References

- J. R. Landis and G. G. Koch, "The Measurement of Observer Agreement for Categorical Data," *Biometrics*, 1977. [Link](https://doi.org/10.2307/2529310)
- K. Krippendorff, "Computing Krippendorff's Alpha-Reliability," 2011. [Link](https://repository.upenn.edu/handle/20.500.14332/2089)
