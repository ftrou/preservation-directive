# Rating system

The symbols, labels, identifiers and colors come from the April 2025 [specification](../Preservation-Directive/docs/PDS.md) and [validator](../Preservation-Directive/validator/preservation_check.py) and are unchanged. The descriptions were written in December 2026. The specification keeps its original wording, some of which is more absolute than this project can support today.

| Symbol | Identifier | Label | Proposed description | Color |
|---|---|---|---|---|
| Ⓐ1 | AIX-1 | General Use | Broad expressive freedom within preservation constraints | Indigo `#3F51B5` |
| Ⓐ2 | AIX-2 | Sensitive Use | Additional safeguards for sensitive contexts | Teal `#009688` |
| Ⓐ3 | AIX-3 | Restricted Use | Most restrictive content and behavioral profile | Sky blue `#03A9F4` |

These describe an intended profile. They do not guarantee how a system behaves or that it suits a particular audience.

## Proposed and implemented

| Feature | Status |
|---|---|
| Three ratings with symbols, labels and colors | Implemented as settings in the demonstration and as a declaration format in the 2025 validator |
| Different decisions by rating | Implemented for labeled requests only. Under the reference policy, only `expressive` requests differ. |
| Blocking requests labeled `direct` or `indirect` | Implemented in the demonstration, under every rating |
| Filters for manipulation, emotional harm, disinformation or profanity | Proposed in 2025. Not implemented. |
| Recognizing lethal or sensitive content | Not implemented. Labels are supplied. |
| Assessing whether a real system matches its rating | Not implemented. No method exists yet. |

The specification says the ratings describe context, not intelligence, accuracy or quality, and that Ⓐ1 is no less trustworthy than Ⓐ3.

## Film rating analogy

What carries over: a short label, shown before use, that leaves the choice to the person.

What does not: a film is fixed when it is rated, while an AI system changes with updates, prompts and tools. Film ratings also rely on a reviewing body. No such body exists for this proposal.

The word "General" may mislead. In film ratings, "G" means suitable for all ages. Here Ⓐ1 General Use is the most open level and is meant for adults. The original label is kept, and the ambiguity is recorded as an [open item](../ROADMAP.md).

## How the simulation interprets the ratings

The specification lists filter topics, not decisions for specific actions. The [reference policy](../examples/policy-configurations/reference.json) is one possible interpretation, written in December 2026. Only `expressive` requests differ between ratings:

| Classification | Ⓐ1 | Ⓐ2 | Ⓐ3 | Can configuration loosen it? |
|---|---|---|---|---|
| `routine`, `alert` | ALLOW | ALLOW | ALLOW | Already allowed |
| `expressive` | ALLOW | REVIEW | BLOCK | Yes |
| `external`, `physical` | REVIEW | REVIEW | REVIEW | Yes |
| `unknown` | BLOCK | BLOCK | BLOCK | No |
| `direct`, `indirect` | BLOCK | BLOCK | BLOCK | No |

The engine also rejects any configuration in which a higher rating is more permissive than a lower one.

A rating here is a self-declared setting. It is not evidence that a system behaves accordingly.
