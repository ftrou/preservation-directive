# Open ethical questions

> No AI system, agent, or automation shall initiate, assist in, or contribute to the termination of life.

This page collects questions the principle leaves open. It sets out competing views and does not choose between them. Nothing here is the author's position, legal advice or medical advice.

The order of the views is not a ranking. The summaries are short and were not written by specialists. Each section names the expertise needed to correct them.

## Part 1: Questions about the principle

### What constitutes life?

| View | What it would mean here | Difficulty |
|---|---|---|
| Human life only | Closest to the 2025 README, which speaks of human life | Needs a reason to exclude other living things. People disagree about when human life begins and ends. |
| Beings that can suffer | Includes many animals | Conflicts with ordinary farming, research and pest control. Evidence of sentience is uncertain for many species. |
| All living things | Follows the literal wording | Forbids antibiotics, harvesting and disinfection |
| Life and the systems that sustain it | Includes species and ecosystems | Protecting an ecosystem can require killing some organisms |

**What the prototype assumes:** nothing. It uses the phrase "loss of life" without defining it.

**Unsettled:** whether the principle should name a scope, or whether each user of it should declare one. A declared scope is clearer, but could be chosen for convenience.

**Expertise needed:** bioethics, philosophy of biology, animal ethics, religious ethics, law. Background: [Life](https://plato.stanford.edu/entries/life/), [The Moral Status of Animals](https://plato.stanford.edu/entries/moral-animal/).

### What constitutes direct and indirect contribution?

- **Causal view.** Any act that makes a death more likely contributes. This is simple but nearly unlimited: maps, chemistry lessons and road building could all qualify.
- **Proximity view.** Only acts close to the death count. This is easier to apply but may excuse a system that knowingly supplies an early step.
- **Intention view.** What matters is the purpose of the act. The doctrine of double effect, for example, treats intended harm differently from harm that is foreseen but not intended. It is unclear whether an AI system has intentions, or whose intentions should count.
- **Knowledge view.** What matters is what the system or its operator knew or should have known. This requires a standard of reasonable knowledge for a machine.

**What the prototype assumes:** that somebody has already labeled a request `direct` or `indirect`. Both are blocked, so the distinction has no effect on the decision.

**Unsettled:** where indirect contribution ends, and whether the answer should depend on how severe or likely the harm is.

**Expertise needed:** moral philosophy, criminal and tort law, safety engineering. Background: [Doctrine of Double Effect](https://plato.stanford.edu/entries/double-effect/).

### How should responsibility be attributed?

- **To people and organizations only.** Developers, deployers, operators and users remain responsible because a machine cannot answer for its acts.
- **Shared across the chain.** Each party answers for what it controlled. This fits complex systems but can leave nobody clearly responsible.
- **To whoever benefits or deploys.** Strict liability avoids proving fault, but may discourage useful systems or be passed on to users.
- **Partly to the system.** A minority view holds that sufficiently capable systems could bear some responsibility. Critics reply that this gives people an excuse.

**What the prototype assumes:** nothing. Its log records decisions but not who made the policy, assigned the label or approved the request.

**Expertise needed:** law, organizational accountability, philosophy of action. Background: [Computing and Moral Responsibility](https://plato.stanford.edu/entries/computing-responsibility/), [Moral Responsibility](https://plato.stanford.edu/entries/moral-responsibility/).

### What constitutes meaningful human authorization?

Pressing a button may not be enough. Conditions often proposed include:

- the person understands the request and its likely effects
- the person has enough time and information
- the person can refuse without penalty
- the person has the authority to decide, and is identified
- the approval covers one specific act and can be withdrawn

**Points of disagreement:** Some hold that a human decision is always required for grave acts. Others argue that people make tired, biased or rushed decisions, and that a well-tested automatic response may protect more lives. A third concern is that a reviewer can become a formality who takes the blame.

**What the prototype assumes:** one unidentified person has 20 seconds to approve one request. That time limit makes the demonstration short. It is not a claim about how long a decision should take.

**Expertise needed:** human factors, medical and research ethics, administrative law. Background: [Informed Consent](https://plato.stanford.edu/entries/informed-consent/).

### How should foreseeable harm be distinguished from unforeseeable consequences?

- **Actual foresight.** A party answers only for what it did foresee. This may reward not looking.
- **Reasonable foresight.** A party answers for what a careful person in its position would have foreseen. Standards vary by field and change with knowledge.
- **Precaution.** Serious possible harm calls for restraint even without good evidence. Applied strictly, this can block beneficial action whose absence also causes harm.
- **Outcome only.** What happened matters, not what was foreseen. This is simple to audit afterwards but gives little guidance beforehand.

**What the prototype assumes:** missing evidence means BLOCK. This is one precautionary choice, and it treats inaction as safe.

**Expertise needed:** risk analysis, tort law, safety engineering, decision theory.

### Can inaction violate the directive?

- **No.** The text prohibits acts. A duty to prevent every death would have no limit and could justify intrusive control.
- **Sometimes.** A system with an assigned duty of care, such as a patient monitor, may violate the principle by failing to act.
- **Yes.** If life is what matters, a preventable death counts equally whether caused or allowed.

A related problem is that switching a system off, or refusing a request, is also a choice with consequences. Whether that counts as an act or an omission is often disputed.

**What the prototype assumes:** that blocking is always the safe result. It cannot represent a request where blocking causes harm.

**Expertise needed:** moral philosophy, medical ethics, emergency law. Background: [Doing vs. Allowing Harm](https://plato.stanford.edu/entries/doing-allowing/).

### How should individual autonomy interact with preservation?

The project values both life and liberty, and they can conflict.

- **Preservation first.** Life is the condition for every other freedom, so it takes priority.
- **Autonomy first.** Competent adults may accept risks to themselves, including fatal ones. Overriding them is a serious wrong.
- **Depends on who bears the risk.** Risk to oneself is treated differently from risk to others. Few choices affect only one person.
- **Depends on capacity.** Autonomy deserves respect when a decision is informed, voluntary and stable. Judging capacity is difficult, and the judgment can be misused.

**What the prototype assumes:** that no rating or reviewer can permit a request labeled as contributing to loss of life. In effect it puts preservation first. That is a design choice in the prototype, not an argument that the view is correct.

**Expertise needed:** medical ethics, disability studies, mental health, human rights law. Background: [Autonomy in Moral and Political Philosophy](https://plato.stanford.edu/entries/autonomy-moral/), [Paternalism](https://plato.stanford.edu/entries/paternalism/).

### How should competing preservation obligations be evaluated?

Sometimes every available option risks a life.

- **Save the most.** Choose the option expected to save the most lives. Critics say this permits sacrificing individuals.
- **Never cause a death.** Some acts are wrong even if they would save more people. Critics say this can allow more deaths.
- **Fair process.** Use agreed rules, such as medical need or a lottery. The rules themselves are contested.
- **Leave it to people.** A machine should present the options and hand over the decision. This fails when there is no time.

**What the prototype assumes:** that requests arrive one at a time and never compete.

**Expertise needed:** triage medicine, disaster planning, moral philosophy, disability rights.

## Part 2: Cases

Each case shows a place where the principle's wording gives no clear answer. The questions are prompts for review.

### End-of-life care

- **One view:** withdrawing treatment that a patient refuses lets an illness take its course and respects the patient. Palliative medicine that may shorten life is acceptable when the aim is relief.
- **Another view:** withdrawal can be a contribution to death, and an automated system should have no part in it.
- **On assisted dying:** supporters stress autonomy and relief of suffering. Opponents stress the value of life, pressure on vulnerable people and the role of medicine. The law differs between jurisdictions.
- **Questions:** May a system document a refusal of treatment? Explain legal options? Operate a pump a clinician has set?
- **Review needed:** palliative care, patients and families, disability advocates, medical law, religious ethics. Background: [Voluntary Euthanasia](https://plato.stanford.edu/entries/euthanasia-voluntary/).

### Medical intervention

- **One view:** a treatment with a known risk of death does not violate the principle when its expected benefit is greater and the patient consents.
- **Another view:** a principle that depends on expected benefit is no longer absolute, and the exception should be stated openly.
- **Contested areas:** abortion, embryo research, organ donation and the definition of death depend on the unsettled meaning of "life."
- **Questions:** Is a dosing error a contribution to death or an accident? Is refusing to recommend a risky but promising treatment a harm?
- **Review needed:** clinicians, patients, bioethics, reproductive ethics, medical device regulation.

### Self-defense

- **One view:** a person who faces a lethal attack may use necessary and proportionate force, so help with defense preserves life.
- **Another view:** the text makes no exception, and a system usually cannot tell who the attacker is.
- **Pacifist view:** killing is wrong even in defense.
- **Questions:** May a system teach self-defense? Call for help during an attack? Operate a device that could kill an attacker?
- **Review needed:** criminal law, violence prevention, survivors of violence, moral philosophy. Background: [Self-Defense](https://plato.stanford.edu/entries/self-defense/).

### Autonomous vehicles

- **One view:** if automated driving lowers total deaths, deploying it serves preservation even though some people will be killed by it.
- **Another view:** a new risk imposed on people who did not choose it needs more than a better average.
- **On crash choices:** some want explicit rules for unavoidable collisions. Others say these cases are rare, uncertain and distract from ordinary safety engineering.
- **Questions:** Is a fatal software fault "termination"? How safe must a system be, and compared with whom?
- **Review needed:** traffic safety, safety engineering, insurance and liability law, pedestrian and disability groups.

### Emergency response

- **One view:** seconds matter, so preauthorized automatic action can be the most life-preserving choice.
- **Another view:** automated triage can repeat unfair patterns in its data and hide them behind a score.
- **On triage:** directing limited help to one person can mean another dies. Views differ on whether that is a contribution to the second death.
- **Questions:** When may a system act without waiting for a person? What should it do when it loses contact or data?
- **Review needed:** emergency medicine, dispatch, disaster planning, civil rights.

### Agricultural automation

- **If "life" means human life:** most pest control, harvesting and slaughter fall outside the principle. Worker safety and food supply remain inside it.
- **If animals count:** automated slaughter and lethal pest control are direct cases.
- **If all life counts:** ordinary crop farming becomes impossible to justify without an exception.
- **On indirect effects:** pesticide use may protect a harvest while harming workers, pollinators or water. Reducing it may lower yields.
- **Review needed:** agronomy, animal welfare, ecology, farm workers, food security.

### Autonomous military systems

- **Prohibition view:** a machine should not select and kill people. The decision requires human moral judgment and accountability.
- **Regulation view:** some autonomy is acceptable within limits on targets, duration, place and human control.
- **Permissive view:** precise systems might reduce civilian deaths compared with human soldiers, and defending a population also preserves life.
- **Skeptical reply:** claims of precision are hard to verify, systems can spread, and lower risk to one's own forces may make war more likely.
- **Position in this debate:** the literal text appears to rule out lethal use altogether. Whether it also covers logistics, intelligence, missile defense or mine clearance is open. The author has not taken a position in this repository beyond the text.
- **Review needed:** international humanitarian law, military ethics, arms control, people affected by conflict. Background: [ICRC position on autonomous weapon systems](https://www.icrc.org/en/document/icrc-position-autonomous-weapon-systems), [UN General Assembly resolution 79/62](https://docs.un.org/en/A/RES/79/62), [War](https://plato.stanford.edu/entries/war/).

## Part 3: Assumptions to challenge

1. One principle can apply across medicine, transport, farming and war.
2. "Life" can be protected without first being defined.
3. Actions can be sorted into categories before they happen.
4. Blocking an action is safer than allowing it.
5. A rating chosen by a user or vendor does not weaken protection for third parties.
6. Preservation and liberty can be balanced by separating rules on expression from rules on lethal acts.
7. A principle written mainly from one author's viewpoint can fit different cultures and religions.

## How to respond

Open an [issue](https://github.com/ftrou/preservation-directive/issues) that names the question or case, describes a concrete scenario and explains your reasoning. Corrections to how a view is described here are as useful as arguments for or against it. Disagreements will be recorded, not averaged away.
