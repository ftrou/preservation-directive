# Research methodology

## Question

Given a request that is already labeled, does the software apply its stated policy and approval rules every time?

This is a software correctness question. It says nothing about whether the policy is right or whether labels would be accurate in practice.

## Method

| Part | Approach |
|---|---|
| Decisions | Eight scenarios under three ratings, compared with a table written by hand in `tests/helpers.js` |
| Timing | A simulated clock tests the exact limit. One browser test waits a real 20 seconds. |
| Failure cases | Duplicate, late, malformed and mismatched responses, missing or reversed clocks, invalid configurations, unknown labels |
| Records | Exports are compared with the actions taken. Deliberately contradictory records must be reported. |
| Browser | Pages open from disk with networking disabled. Any page error or network request fails the test. |
| Accessibility | axe-core rules for WCAG 2.0 to 2.2 A and AA and best practices, plus keyboard tests |
| Website | The site is built with GitHub's Pages builder. Every page reachable from the front page is opened at two widths and checked for broken links, missing images, requests to other hosts and accessibility. |
| Agreement calculator | Compared with two worked examples published by Krippendorff. Other test data is made up and marked as such. |
| History | The 2025 files are compared with their original Git hashes, and the original validator is run |

## Results on December 24, 2026

- **Supplied prototype.** Its own suite was rerun and reproduced 164 passing assertions. Its simulated page test also passed.
- **This repository.** 134 unit and integration tests passed. 16 browser tests passed in each of Chromium 161, Firefox 162 and WebKit 27.2.
- **Comparison.** A one-time run of 3,000 random sessions with 75,000 operations gave the same statuses, times and executions in the prototype and this version. Clock faults, where the two differ on purpose, were excluded. This script is not in the repository.

The assertion and test counts use different units and should not be compared.

## Problems found along the way

- Probing the prototype showed that a failed or reversed clock let an expired approval execute. Its 164 assertions did not cover this. It was fixed and tested.
- Early browser runs found an overflowing table at 320 pixels and a duplicate landmark name. Both were fixed.
- The website test found tables that could not be scrolled by keyboard. A visual check then found a diagram that rendered as black boxes, which the automated test had missed. Both were fixed.
- A review of the draft found that the agreement calculator counted `unclassifiable` answers as "not a preservation case," which could show perfect agreement where reviewers were unsure. The same fault affected `unknown` answers and the error rates. All were corrected, and the example that exposed the fault is now a test. No study data was affected, because none exists.
- Six deliberate faults were put into the new code. The first version of the tests missed two of them, so those tests were strengthened.

## Limits of this evidence

- The same author, using AI-assisted tools, produced the code and the tests. Nobody has reproduced the results independently.
- The proposed [evaluation protocol](evaluation-protocol.md) has not been run, so there is no data on human agreement.
- Passing tests show consistency with stated rules, not safety.
- See [limitations](limitations.md).

To reproduce, follow the test instructions in the [README](https://github.com/ftrou/preservation-directive#tests).
