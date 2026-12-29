# For the people who have to say yes

Our kit is a small, free program. With it, hospitals count their patients' answers together, and none shows the others its own. Then somebody who is offered an operation can see how it went for people like them. This is for those who would have to agree: the data protection officer, the Caldicott Guardian, and whoever runs the patient questionnaires (PROMs). It is a draft to start from, not legal advice.

We show it with hips and knees in England, because those answers are public. A hospital would need it for answers that nobody publishes: another operation, this year's patients, or whether a new knee was full or partial.

## What we have not done

- **No hospital has used it.** We play all 256 hospitals ourselves, with records that NHS England publishes without names.
- **No cryptographer has reviewed the code.** Two AI models have looked for holes, and [our report](KIT-REVIEW.md) says what they found, what we closed and what is still open. Have a person review it before you use answers that are not public.
- **Nothing proves that a hospital's table is true.** Our page leaves out a region whose total stands out from the others. A smaller lie gets through. There are systems that check hidden data without opening it, such as [Prio](https://www.usenix.org/conference/nsdi17/technical-sessions/presentation/corrigan-gibbs), and we have built none. Even a check like that can only tell whether a number is possible, and not whether it is right.
- **Nobody outside has judged whether it hides enough.** The limits below are our own choice, and so is the noise that blurs the counts. Neither the NHS nor the Information Commission (ICO) has reviewed or approved any of this.

## What you get out of it

- **Your patients get an answer before they decide.** Your hospital alone could rarely give them one. In our records a typical patient finds 28 people like them at their own hospital, and about 4,600 in all of England.
- **Small hospitals count, too.** At 11 hospitals, the public files hold fewer than 30 people over three years, and there the age and sex of everybody are blanked out. When counts are hidden and added up, nobody has to be blanked out, once the total is blurred a little.
- **You already pay for the answers.** In ten years, asking about hips and knees has cost NHS hospitals an estimated £29 to £39 million, and fewer patients answer. Of 100 people with a new hip, 67 had both questionnaires in the records in 2014, and 28 in 2024 ([Cook and others, 2026](https://doi.org/10.1186/s41687-026-01052-x)). The authors suggest that feedback made for each patient may keep people answering. We have not tested that.

## Couldn't NHS England do this?

For hips and knees in England, yes. It holds every answer. It could add up the nine regions itself and blur the totals a little. Then nobody would be blanked out, and we would gladly use that. Wherever somebody already holds all the answers and may add them up, that is the simplest way.

The kit is for answers that the public files don't have:

- **Another operation.** The national questionnaires for hernias and varicose veins ended in 2017 ([NHS England](https://www.england.nhs.uk/ourwork/insight/promsconsultation/)\*). What hospitals have asked on their own since then is not in the national files.
- **This year's patients.** The national file with operations up to March 2025 came out in April 2026.
- **What the national file doesn't say**, such as whether a new knee was full or partial.
- **Hospitals that no national programme asks**, and other countries.

## What your hospital would do

| Step | What happens | Time |
| --- | --- | --- |
| **Try it** | [Our kit page](https://a-hundred.like-you.workers.dev/kit/) shows it with made-up answers, in your browser. There is nothing to install and nobody to ask. | 10 minutes |
| **Choose** | Which answers count as a good result, and what makes two patients alike? One trait is best, such as how they were before. | Two meetings |
| **Agree** | At least three hospitals, better ten or more, agree on the questions, the year, the noise, a closing day, and who puts the tables together. Now do your impact assessment, and have the code reviewed. | Months |
| **Publish** | Once a year, somebody who knows a command line makes a key, compares the list of hospitals with the others on a call, checks your counts for mistakes, and puts the hidden table online. | A day |
| **Delete the key** | Once the total has been checked, the key goes, also from your backups. Next year you make a new one. | Minutes |

The times are our guess, because no hospital has done it yet. Only the computer's part is measured. It takes seconds.

## What leaves the building, and what never does

### What stays

| What | Who can read it |
| --- | --- |
| **The answers**, one row for each patient | Whoever can read them today |
| **Your counts**: how many patients gave which answers | The same people |
| **Your key**, the small file that hides your counts | Whoever runs this for you, until they delete it |

A figure about your hospital alone stays, too, unless you show it. With noise it is blurred: "36 of 100, give or take 4". You decide alone, and staying silent gives little away. But showing it costs your patients something: noise of 7 then protects only like noise of 5. Without noise, all have to agree, and the kit holds it back if fewer than 30 patients answered, or if five or fewer are on one side.

### What leaves

| What | Who can read it |
| --- | --- |
| **The hidden table**: your counts behind random numbers | Everybody, but on its own it says nothing |
| **The total** of all hospitals together | Everybody. It is what patients come for |
| **Your hospital's name**, and the public half of your key | Everybody |

## What a data protection officer asks

### What is it for?

To let patients see how it went for people like them. In our records, a typical patient finds 28 such people at their own hospital, and about 4,600 in all of England. The usual ways to count together are to hand records to somebody, or to publish them.

### Which data does it use?

Answers about people's health, from before and after an operation. The kit runs on your own computer and sends us nothing. It uses only the columns that you name. It needs no names, dates or NHS numbers, so take those out first.

### May we use the answers for this?

First see what patients were told. In the national programme they agree to how their answers are used ([NHS England, 2017](https://www.england.nhs.uk/wp-content/uploads/2017/09/proms-programme-guidance.pdf)\*). Does that cover this? And which of the law's reasons fits ([Article 9](https://www.legislation.gov.uk/eur/2016/679/article/9))? Ask your data protection officer.

### Is what we publish personal data?

Your hospital has to judge that. It is the hardest question here. The law asks whether anybody could be recognised by means "reasonably likely to be used" ([UK GDPR, recital 26](https://www.legislation.gov.uk/eur/2016/679/introduction)). For the hidden table, that depends on your key and on the other hospitals. For the total, it depends on how small its groups are, on who knows whom, and on what else is public about the same patients. Write down what you decide and why, and look again each year. The national data opt-out [doesn't cover](https://standards.nhs.uk/published-standards/compliance-with-national-data-optouts) what has been made anonymous, so that depends on your answer, too.

### Do we need an impact assessment?

Almost certainly. The law wants one before health data are used on a large scale ([Article 35](https://www.legislation.gov.uk/eur/2016/679/article/35)), and the Information Commission [names hospitals](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/accountability-and-governance/data-protection-impact-assessments-dpias/when-do-we-need-to-do-a-dpia/)\* as an example of that. Take from this page what you can use.

### Who could find out something about one person?

| Who, and how | What helps | What is left |
| --- | --- | --- |
| **Somebody who knows a patient.** Where only a few people gave the same answers, the total may show them the rest of that patient's answers. | Before anything goes online, the kit names the questions with small groups. Then ask less about each person, find more hospitals, or add noise: every count is a few too high or too low, at random. | Noise spoils figures about small groups. And with noise of 10 people, somebody who knows everyone else's answers still guesses right 59 of 100 times whether a patient took part, if each patient answers 20 questions. Tossing a coin is right 50 times. |
| **All the other hospitals together.** They take their own counts from the total, and yours are left. | Ten or more hospitals with different owners. Each one checks that every name on the list is a real hospital. | Nothing stops all the others together, or one company that handles all their questionnaires. |
| **Somebody who kept last year's total.** The difference shows what changed. | One total for each year, nobody's answers in two. The kit stops if it notices. | It can't always notice. You have to keep to that yourselves. |
| **Somebody who gets hold of your key.** It opens your hidden table. | A new key for each total. The old one is deleted. | Until then, guard it like patients' records. |

### How small is too small?

There is [no one rule](https://www.gov.uk/government/publications/ukhsa-official-statistics-compliance-documents/data-management-in-official-statistics-policy). In the records we use, NHS England [blanks out](https://files.digital.nhs.uk/4D/CE1856/CSV%20Footnotes%20202324%20pdf%20for%20upload.pdf) age and sex where five or fewer people share them. In its hospital statistics it [hides counts from 1 to 7](https://digital.nhs.uk/data-and-information/data-tools-and-services/data-services/hospital-episode-statistics/disclosure-control-methodology-for-hospital-episode-statistics-and-emergency-care-data-set)\*. The kit names groups of one to five, or up to any number you give it. A large group tells something, too, if all in it gave the same answer. The kit names those as well.

### Who is responsible for what?

Each hospital for its own answers, counts and key. Nobody holds everyone's answers, and whoever puts the tables together can't open a single one, as long as each year is published only once. One false table can make its region's total say anything, and nobody sees whose it is. Whoever adds up several regions can compare them first. Our page does that and leaves out a region that doesn't fit, but a small lie still gets through. You decide together what is counted, and how. That may make you joint controllers, who need an arrangement about who does what ([Article 26](https://www.legislation.gov.uk/eur/2016/679/article/26)).

### How long does it last?

The key is needed only until the total has been checked. You can stop after any year. But what is online stays online, because anybody may have kept a copy. So decide as if it were for good. Nobody can be taken out later: a new total without a patient would show exactly that patient's answers. A large quantum computer, if anyone ever builds one, could open old tables.

### What if something goes wrong?

If a key gets out, tell your data protection officer at once. Unless it is unlikely to put anybody at risk, the law gives you 72 hours to report it ([Article 33](https://www.legislation.gov.uk/eur/2016/679/article/33)). If your counts were wrong, don't publish the same year again, because the two versions would show what changed. Say next to the figure what is wrong with it. If a hospital drops out, ask it whether it has published. If it hasn't, the others start again with new keys. If it has, they must not: the old tables minus the new total would be its own counts.

## Whom to ask in England

- Your **data protection officer** advises on the law, and on the impact assessment.
- Your **Caldicott Guardian** looks after the confidentiality of patients' information.
- Your **senior information risk owner** (SIRO) weighs the risks of using information, and what is done about them.
- Whoever runs **PROMs** knows the questionnaire, and the company that handles it for you.

### What to read with them

- [Anonymisation](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/data-sharing/anonymisation/how-do-we-ensure-anonymisation-is-effective/)\*, Information Commission, 2025: how to judge whether somebody can still be identified.
- [Privacy-enhancing technologies](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/data-sharing/privacy-enhancing-technologies/)\*, Information Commission, 2023. One of them is secure multiparty computation, and adding up hidden tables is a simple case of it.
- [Cost-benefit awareness tool](https://www.gov.uk/government/publications/privacy-enhancing-technologies-cost-benefit-awareness-tool/cost-benefit-awareness-tool), UK government, 2024. It warns that with this method, parties who work together "could leak information".
- [ISB 1523](https://standards.nhs.uk/published-standards/anonymisation-standard-for-publishing-health-and-social-care-data), the national standard for publishing health data without identifying anybody. It applies to public bodies. Ask whether it binds you.
- [Impact assessment template](https://digital.nhs.uk/data-and-information/information-governance/templates/universal-ig-templates/data-protection-impact-assessment)\*, NHS England.
- [The eight Caldicott Principles](https://www.gov.uk/government/publications/the-caldicott-principles), National Data Guardian, 2020, and [who does what](https://www.ukcgc.uk/key-relationships), UK Caldicott Guardian Council.
- [PROMs](https://www.england.nhs.uk/ourwork/insight/proms/)\*, NHS England: who has to collect the answers, and with which companies.

We read these on 23 December 2026. Pages with a star let no programs in, so we know them only from a search engine. If a page says otherwise, the page is right.

## Outside England

The kit doesn't care who asks what: the questions are a list that you write yourself. What it hides, and what it can't, is the same everywhere. The law is not. The law of your own country decides, and the people to ask have other names. In the United States, hospitals have had to collect such answers from Medicare patients with a new hip or knee since July 2024 ([CMS](https://qualitynet.cms.gov/inpatient/measures/THA_TKA)\*).
