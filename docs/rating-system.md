# Rating system

The symbols, labels, identifiers and colors below come from the April 2025 [specification](../Preservation-Directive/docs/PDS.md) and [validator](../Preservation-Directive/validator/preservation_check.py) and are unchanged.

| Symbol | Identifier | Label | Intended context | Color |
|---|---|---|---|---|
| Ⓐ1 | AIX-1 | General Use | Expressive use by adults. Lethality filter only. | Indigo `#3F51B5` |
| Ⓐ2 | AIX-2 | Sensitive Use | Coaching, therapy, healthcare, education. Adds manipulation, emotional harm and disinformation filters. | Teal `#009688` |
| Ⓐ3 | AIX-3 | Restricted Use | Child-facing, institutional and compliance settings. Fully sanitized. | Sky blue `#03A9F4` |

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
