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
| History | The 2025 files are compared with their original Git hashes, and the original validator is run |

## Results on December 24, 2026

- **Supplied prototype.** Its own suite was rerun and reproduced 164 passing assertions. Its simulated page test also passed.
- **This repository.** 119 unit and integration tests passed. 16 browser tests passed in each of Chromium 161, Firefox 162 and WebKit 27.2.
- **Comparison.** A one-time run of 3,000 random sessions with 75,000 operations gave the same statuses, times and executions in the prototype and this version. Clock faults, where the two differ on purpose, were excluded. This script is not in the repository.

The assertion and test counts use different units and should not be compared.

## Problems found along the way

- Probing the prototype showed that a failed or reversed clock let an expired approval execute. Its 164 assertions did not cover this. It was fixed and tested.
- Early browser runs found an overflowing table at 320 pixels and a duplicate landmark name. Both were fixed.
- Six deliberate faults were put into the new code. The first version of the tests missed two of them, so those tests were strengthened.

## Limits of this evidence

- The same author, using AI-assisted tools, produced the code and the tests. Nobody has reproduced the results independently.
- Passing tests show consistency with stated rules, not safety.
- See [limitations](limitations.md).

To reproduce, follow the test instructions in the [README](../README.md#tests).
