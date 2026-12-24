# Project history

This page separates what the repository proves from what the author states.

## Timeline

| Date | Event | Evidence |
|---|---|---|
| March 29, 2025 | Project conceived | Stated by the author. Nothing in this repository or its GitHub issues documents this date. |
| April 2, 2025, 19:13:35 -04:00 | Repository created with its first commit | Commit `57d2527`. GitHub reports the same creation time. |
| April 2, 2025, 19:18 to 19:54 -04:00 | README, specification, quickstart, validator, badges and compliance file added | Commits `67a9a8e` to `fb63d4f` |
| April 2, 2025, 20:01:30 -04:00 | Public launch checklist opened | [Issue #1](https://github.com/ftrou/preservation-directive/issues/1), still open. It lists the GitHub Pages link, examples, registry and outreach as unfinished. |
| December 24, 2026 | Reference implementation, tests and new documentation | Commits after `fb63d4f` |

## Original commits

| Commit | Date | Message |
|---|---|---|
| `57d2527ccd2d3dcdfd69cf47bbfd4f1d118b11e6` | 2025-04-02 19:13:35 -04:00 | Initial commit |
| `67a9a8e21666eaaa61614e3fa8c83f6aa7801677` | 2025-04-02 19:18:14 -04:00 | Update README.md |
| `8493fcf3e4146c62f85d6188abfd26bf57e1eebb` | 2025-04-02 19:37:03 -04:00 | Update README.md |
| `3b6dcbf8920c105650c2c724137c2082744e229a` | 2025-04-02 16:46:57 -07:00 | Add files via upload |
| `2328cb864d7ae09a6297679e4e0ba8431eadeccc` | 2025-04-02 19:53:26 -04:00 | Create first commit |
| `fb63d4f3e66f37dc5078bf1af85c40b0c2a55ae6` | 2025-04-02 19:54:02 -04:00 | Create topics |

All six are authored by Ross. The repository had no tags, releases or other branches.

## Historical files

The 2025 files are kept without edits, and a test compares them with their original Git hashes.

- [`Preservation-Directive/`](../Preservation-Directive): specification, quickstart, validator, compliance file, badges, README and license
- [`docs/history/README-2025-04-02.md`](history/README-2025-04-02.md): the original root README, copied exactly. Its relative links did not work in the original location either.
- `first commit` and `topics`: original notes in the repository root

## What the 2025 documents describe that does not exist

The original documents mix working files with plans. As of December 24, 2026:

| 2025 statement | Finding |
|---|---|
| `pip install preservation-directive` | No such package on PyPI. Run the validator from this repository. |
| `preservationdirective.org` | The address did not resolve when checked. |
| Public compliance registry and `examples/` links | The linked folders were never in the repository. |
| Quickstart YAML sample | Uses `Ⓐ₂`, but the validator requires `Ⓐ2`, so the sample is rejected. |
| Certification, TrustCore and hardware lockout | Described in the specification. Never implemented. |
| "Verifiably safe by design" | Not supported. The validator checks a declaration only. |

## Licensing note

The repository license is MIT. The 2025 specification says that document is under CC BY-SA 4.0. Both statements are kept as written. The author should confirm which applies to the specification.
