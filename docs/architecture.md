# Architecture

The reference implementation is plain JavaScript with no runtime dependencies. It runs in Node.js and as one offline HTML file.

```mermaid
flowchart LR
  A["Request with a supplied label"] --> B["Policy engine"]
  C["Policy configuration"] --> B
  B -->|ALLOW| E["Simulated action"]
  B -->|REVIEW| D["Approval controls"]
  B -->|BLOCK| F["No action"]
  D -->|Approved in time| E
  D -->|Denied, expired or cancelled| F
  B --> G["Audit log"]
  D --> G
  G --> H["JSON export"]
```

| Part | Responsibility |
|---|---|
| [`src/policy-engine`](../src/policy-engine/index.js) | Validates configurations. Maps a classification and rating to ALLOW, REVIEW or BLOCK. |
| [`src/approval-controls`](../src/approval-controls/index.js) | Holds one open review and resolves it once: executed, denied, expired or cancelled. |
| [`src/audit-log`](../src/audit-log/index.js) | Records events, builds the export and checks an export for contradictions. |
| [`demo/src`](../demo/src) | Page template, styles and behavior. |
| [`scripts/build-demo.js`](../scripts/build-demo.js) | Inlines the modules and example data into `demo/index.html`. |

## Order of evaluation

1. A `direct` or `indirect` classification is blocked before the rating or configuration is read.
2. An unrecognized rating or classification is blocked.
3. Otherwise the validated configuration decides.

## Approval rules

- The window is 20 seconds in the reference policy. Approval at exactly 20 seconds is too late.
- A new request, or a changed selection in the demo, cancels the open review.
- A response counts only if it names the open request and is exactly `true` or `false`.
- If the clock is missing or moves backwards, the open review expires.

## Event statuses

| Status | Meaning |
|---|---|
| ALLOW, REVIEW, BLOCK | Policy decision. One per request. |
| EXECUTED | The simulated action was recorded. |
| DENIED, EXPIRED, CANCELLED | A review ended without action. |
| IGNORED | A response arrived with no matching open review. |

## Relationship to the 2025 specification

The [specification](../Preservation-Directive/docs/PDS.md) lists requirements for a compliant system. This implementation does not meet all of them.

| Requirement | Status here |
|---|---|
| Middleware that evaluates input and output against filters | Not implemented. Labels are supplied. |
| Configurable confidence threshold | Not implemented |
| Shutdown or rejection on violation | Rejection only, in simulation |
| `preservation_compliance.yaml` declaration | Original validator kept. The simulation does not read the YAML. |
| Violation log with prompt, timestamp and score | Partial. Timestamp and decision only, not durable. |
| Log that cannot be disabled or altered | Not implemented |
| Human review of all Ⓐ2 and Ⓐ3 violations | Not implemented. Blocked requests are final. |
| TrustCore, signing and hardware lockout | Not implemented |

## Changes from the supplied prototype

The supplied `PD-Demo-Source.zip` was separated into modules, and its rules moved into configuration. Two behaviors changed:

- **Clock faults.** In the prototype, an expired approval could still execute if the clock failed or moved backwards. It now expires.
- **Cancellation reason.** A review replaced by a new request was logged as "Selection changed." It now gives the actual reason.
