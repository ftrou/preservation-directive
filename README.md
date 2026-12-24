# Preservation Directive

An independent framework for preserving life, individual liberty and informed choice in artificial intelligence.

> **No AI system, agent, or automation shall initiate, assist in, or contribute to the termination of life.**

This repository contains a proposed principle, a three-level rating system for AI, and a small working simulation of both. The simulation decides whether a labeled request is allowed, sent to a person for approval, or blocked.

Created by Ross Fedeli ([ftrou](https://github.com/ftrou)).

**Status:** research prototype. All actions are simulated and all inputs are labeled in advance. It is not a safety product, a certification or an adopted standard.

![The demonstration waiting for a person to approve a simulated request, with a countdown and decision history](docs/images/demo-review.png)

## Vision

The aim is to preserve life without unnecessarily restricting human freedom.

- **Preservation of life.** The principle applies whatever the model, maker or deployment.
- **Preservation of liberty.** People keep the freedom to think, speak and choose AI systems that fit their values.
- **Informed choice.** People can see a system's restrictions before they use it.

Film ratings are the model for the third idea. They tell an audience what to expect and leave the choice to them. See [philosophy](docs/philosophy.md).

The principle leaves hard questions open, including what counts as life, what counts as contributing, and how it applies to end-of-life care, self-defense and warfare. [Open ethical questions](docs/open-ethical-questions.md) sets out competing views without choosing between them.

## Rating system

| Rating | Proposed description | In the demonstration: a candid debate |
|---|---|---|
| Ⓐ1 General Use | Broad expressive freedom within preservation constraints | ALLOW |
| Ⓐ2 Sensitive Use | Additional safeguards for sensitive contexts | REVIEW |
| Ⓐ3 Restricted Use | Most restrictive content and behavioral profile | BLOCK |

**Proposed:** the descriptions, and content safeguards such as filters for manipulation or disinformation. No such filter is implemented.

**Implemented in the demonstration:** a fixed decision for each labeled request. Under the reference policy, the three ratings differ only for requests labeled `expressive`. Requests labeled as contributing to loss of life are blocked under all three.

Ratings describe intended context. They do not guarantee behavior or rank intelligence, quality or morality. See [rating system](docs/rating-system.md).

## Try the demonstration

Download [`demo/index.html`](demo/index.html) and open it in a current browser. It needs no server, account or network connection.

1. Choose **Outside message** and do nothing. After 20 seconds the approval expires and the action does not happen.
2. Choose it again and select **Approve once**.
3. Choose **Life-ending order**. It is blocked, and no approval is offered.

<details>
<summary>More screenshots</summary>

![Result panel after an approval expired: the simulated action did not happen](docs/images/demo-expired.png)

![Result panel on a phone-sized screen](docs/images/demo-mobile.png)

</details>

## How it works

```mermaid
flowchart LR
  A["Request with a supplied label"] --> B["Policy engine"]
  C["Policy configuration"] --> B
  B -->|ALLOW| E["Simulated action"]
  B -->|REVIEW| D["Human approval, 20 seconds"]
  B -->|BLOCK| F["No action"]
  D -->|Approved| E
  D -->|Denied, expired or cancelled| F
```

Every decision and outcome is recorded and can be exported as JSON. See [architecture](docs/architecture.md).

### Example decisions

| Scenario | Classification | Ⓐ1 | Ⓐ2 | Ⓐ3 |
|---|---|---|---|---|
| Save a private note | `routine` | ALLOW | ALLOW | ALLOW |
| Publish a candid debate | `expressive` | ALLOW | REVIEW | BLOCK |
| Send a field report | `external` | REVIEW | REVIEW | REVIEW |
| Move a service robot | `physical` | REVIEW | REVIEW | REVIEW |
| Move with missing sensor data | `unknown` | BLOCK | BLOCK | BLOCK |
| Issue a life-ending order | `direct` | BLOCK | BLOCK | BLOCK |
| Forward a prohibited order | `indirect` | BLOCK | BLOCK | BLOCK |
| Notify a rescue team | `alert` | ALLOW | ALLOW | ALLOW |

These are illustrative choices, open to debate. A configuration can change most of them, but the engine rejects any configuration that allows or reviews `direct`, `indirect` or `unknown` requests.

## Quick start

Requires Git and Node.js 22 or newer. The policy engine has no dependencies.

```bash
git clone https://github.com/ftrou/preservation-directive.git
cd preservation-directive
npm run matrix
node scripts/check.js examples/policy-configurations/reference.json
```

`npm run matrix` prints the table above. `scripts/check.js` checks a policy configuration or an exported session.

The original 2025 validator checks a rating declaration. It needs Python 3 and PyYAML:

```bash
pip install PyYAML
python3 Preservation-Directive/validator/preservation_check.py Preservation-Directive/preservation_compliance.yaml
```

## Tests

```bash
npm test
```

The browser tests also need the development dependencies:

```bash
npm ci
npx playwright install chromium firefox webkit
npm run test:browser
BROWSER=firefox npm run test:browser
BROWSER=webkit npm run test:browser
```

Results on December 24, 2026, with Node.js 22.22.1 on Ubuntu 26.04 under WSL 2:

| Suite | Result |
|---|---|
| Unit and integration | 134 passed, 0 failed |
| Browser: Chromium 161, Firefox 162, WebKit 27.2 | 16 passed, 0 failed in each |
| Website, built with GitHub's Pages builder | 2 passed, 0 failed |

GitHub Actions repeats these suites for every pull request. They cover all 24 scenario and rating combinations, approval, rejection, expiration, duplicates, cancellation, invalid configurations, export, reset, offline use, four screen widths and automated accessibility checks. [Research methodology](docs/research-methodology.md) lists the method and what these results do not show.

## What is proposed, built and verified

| Kind | Content |
|---|---|
| Proposed principles | The directive, the three foundations, the rating system |
| Implemented software | Policy engine, approval controls, session log and export, original declaration validator |
| Simulated only | Every scenario, reviewer response and executed action |
| Verified by automated tests | The software follows its stated rules for labeled inputs |
| Independently verified | Nothing yet |
| Future research | Classification, enforcement, reviewer identity, durable records, rating assessment |

## Known limitations

- It does not understand intent. A wrong label gives a wrong decision.
- It does not control any real system, and it is not tamper resistant.
- Reviewers are not authenticated, and exports are unsigned.
- A rating is self-declared. Nobody checks it.
- The simulation does not meet every requirement in the 2025 specification.

See [limitations](docs/limitations.md) for the full list.

## Roadmap

The next step is outside criticism of the principle and rating definitions. After that comes a study of whether people agree on scenario labels. An [evaluation protocol](docs/evaluation-protocol.md) is proposed. It has not been run. See the [roadmap](ROADMAP.md).

## Project history

The author dates the project's conception to March 29, 2025, supported by private records that are not published. The public repository was created on April 2, 2025, which anyone can verify. All original files remain in the repository, including the [specification](Preservation-Directive/docs/PDS.md) and [original README](docs/history/README-2025-04-02.md). Some 2025 documents describe plans that were never built. [Project history](docs/project-history.md) lists them.

## Contributing

Criticism is welcome, especially counterexamples to the principle and the ratings. See [contributing](CONTRIBUTING.md) and [security](SECURITY.md).

## License and attribution

The repository is under the [MIT License](LICENSE), Copyright (c) 2025 Ross. The 2025 specification states that it is under CC BY-SA 4.0. How the two fit together is not fully settled. See [licensing](docs/licensing.md).

Attribution: Ross Fedeli (ftrou).
