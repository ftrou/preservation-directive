# Changelog

## Unreleased

Work from December 2026.

### Added

- Policy engine, approval controls and session log, adapted from a supplied prototype
- Offline demonstration page
- Example policy configurations and scenarios
- Unit, integration and browser tests, with a GitHub Actions workflow
- Documentation on philosophy, ratings, architecture, limitations, method and history
- Open ethical questions, with competing views and no conclusions
- Proposed evaluation protocol, report templates and an agreement calculator. No study has been run.
- Licensing page
- Website for the existing GitHub Pages address

### Changed

- The root README was rewritten. The original is in `docs/history/README-2025-04-02.md`.

### Fixed, compared with the supplied prototype

- An approval now expires if the clock fails or moves backwards. Before, it could still execute.
- A review replaced by a new request now records the correct reason.

### Corrected during review

- The agreement calculator no longer counts `unknown` or `unclassifiable` answers as "no." It reports them separately, with a sensitivity analysis, and separates a two-thirds majority from a resolved case.
- Rating descriptions no longer imply guaranteed behavior, and proposed features are marked apart from implemented ones. The 2025 specification keeps its original wording.

## April 2, 2025

- Original README, specification, quickstart, validator, compliance file and badges. This version was not tagged or released.
