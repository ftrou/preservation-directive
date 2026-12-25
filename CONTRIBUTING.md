# Contributing

## Useful contributions

- Counterexamples: cases where the principle or a rating gives a bad or unclear answer
- Corrections to how [open ethical questions](docs/open-ethical-questions.md) describes a view, especially from specialists
- Review of the proposed [evaluation protocol](docs/evaluation-protocol.md)
- Corrections to claims that go further than the evidence
- Bugs, accessibility problems and missing tests

Open an issue before a large change. For a policy disagreement, describe a concrete scenario, the decision you expected and why.

## Development

```bash
npm ci
npm run build
npm test
npm run test:browser
```

Edit `demo/src` and `src`, not `demo/index.html`, which is generated. Commit the rebuilt file with your change.

## Ground rules

- Do not edit the April 2025 files. Record corrections in `docs/project-history.md`.
- Do not loosen the preservation rule in the engine. Propose a change to the principle in an issue first.
- Write expected test results by hand. Do not copy them from program output.
- Do not add runtime dependencies or connect the demonstration to real devices, messages or services.
- Say whether a statement is a proposal, an implemented control or a verified result.

Contributions are made under the repository's [MIT License](LICENSE). Changes to the 2025 specification are not accepted while its [license](docs/licensing.md) is unsettled.
