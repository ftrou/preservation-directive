# Limitations

This prototype shows what happens after a request has been labeled. It does not show that an AI system is safe.

## Classification

- Every input is labeled in advance. The program does not read text, infer intent or check whether a label is true.
- A wrong label gives a wrong decision. A lethal request labeled `routine` would be allowed.
- There are eight hand-written scenarios. They are not a representative sample of real requests.

## Enforcement

- All actions are simulated. An "executed" action is a number added to a list.
- Whoever runs the code can change the code, the policy, the clock and the log. No tamper resistance is claimed.
- Nothing prevents an AI system from bypassing a policy engine it is not forced to use.

## Human review

- Reviewers are not identified or authenticated.
- One request can be open at a time. Queues, escalation and multiple reviewers are not modeled.
- Reviewer error, fatigue and pressure are not studied.
- Expiration depends on the local clock. A forward jump closes a review early. A backward jump is detected only if the program has already seen a later time.

## Audit record

- The log is held in memory. Reloading or resetting the page erases it.
- Exports are unsigned. The consistency check finds contradictions, not careful edits. A test demonstrates this.

## Original validator

These behaviors date from April 2025. The file is unchanged.

- It checks that fields exist and that the rating, symbol and color agree. It does not require any particular filter, so a declaration without `lethality` passes.
- It prints "Compliance Verified," but it checks a self-written declaration, not the behavior of a system.
- It opens files with the platform's default encoding. On Windows, set `PYTHONUTF8=1`.

## Testing

- Browser tests use Playwright builds of Chromium, Firefox and WebKit on Linux. They have not been run on physical phones or in branded Chrome, Edge or Safari.
- Automated accessibility checks find only some problems. No screen reader user or accessibility specialist has reviewed the page.
- The author's tools wrote both the code and the tests. No outside party has reviewed or certified this work.
- The goal that a nontechnical reader can follow the demo within 60 seconds has not been tested with people.
