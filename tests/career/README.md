# Footsteps career analysis pilot

December 28, 2026 · Experimental · **0 of 10 human votes collected**

The first comparison was a tie on factual accuracy. Both assistants handled the three short examples and all eight requested calculations on a 40-person sample. Footsteps provided a reusable calculation. Whether people prefer the advice remains open.

## Try it

From the repository root on this branch, use Node 20 or newer. No packages or credentials are required.

```sh
node skills/footsteps/scripts/run.mjs career-demo
node tests/career/sample.mjs | node skills/footsteps/scripts/run.mjs career
node --test tests/career.test.mjs
```

The [input guide](../../skills/footsteps/references/career.md) covers supplied histories. Do not commit real profiles. The tool groups ordered sequences, compares them to your own, counts each topic once per person and distinguishes an explicit experience gap from a missing résumé detail. Removing one profile at a time shows how sensitive the counts are to the sample.

## Run the preference test

Give each of ten people a different numbered link below. Send only the individual exercise. Ask which response would help them decide what to do next and why. Keep the reply code, with no participant names. These pages have no submission form. The method labels are hidden on the cards, though a reader could inspect the public repository.

| Topic | Exercise links |
| --- | --- |
| Product management | [1](cards/1.md) · [4](cards/4.md) · [7](cards/7.md) · [10](cards/10.md) |
| Operations | [2](cards/2.md) · [5](cards/5.md) · [8](cards/8.md) |
| Research | [3](cards/3.md) · [6](cards/6.md) · [9](cards/9.md) |

Append the ten codes to `node tests/career/pilot.mjs score`. For example, `node tests/career/pilot.mjs score 1A 2B 3T` shows seven responses remaining. Each code ends in A, B or T for a tie. Repeated slots are rejected. Both methods appear first five times. The tally stays hidden until all slots are filled. Nothing is saved or transmitted by the scoring script.

The proposed decision rule is to continue testing at seven or more Footsteps votes out of ten. Ties contribute no wins. This small convenience sample is a product decision aid. It cannot establish statistical superiority or real-world career outcomes.

## What was tested

Two independent assistant sessions using the same model family answered the same [fictional briefs](briefs.md). One used only the briefs. The other used the offline Footsteps analysis. [Saved responses](answers.json) have normalized formatting and omit workflow notes. The cards present one pair of responses each. The data, examples and expected outcomes were authored for this project.

| Case | Current matches | Ordered histories | What both answers found |
| --- | ---: | ---: | --- |
| Product | 5 | 3 | Two histories each mention evaluations and pricing. The résumé leaves evaluations unclear. |
| Operations | 4 | 3 | Two paths tie for closest. Two include earlier vendor selection. One mentions it only after arrival. |
| Research | 3 | 0 | No reliable ordered transition or publishing rate. |

Both sessions then received [case D](task.md) with [generated structured histories](sample.mjs) and permission to run local calculations. Both returned the following eight results.

| Check | Result |
| --- | --- |
| Unique profiles | 40 from 46 rows |
| Exact current destination | 28 |
| Entire prior history ordered | 18 |
| Last documented roles | Analyst 5, Founder 5, Engineer 3, Product Manager 2, Designer 2, Researcher 1 |
| Earlier topics | Pricing 17, model evaluations 15, customer interviews 14, experimentation 12 |
| Longest ordered overlap | 2 roles |
| All closest profiles | D04, D06, D12, D19 |
| Evaluations after dropping any one profile | 14–15 of 17 |

The direct assistant reported writing custom Python and running four commands, including a failed inspection and retry. The Footsteps assistant used one pipeline. Command counts are self-reported and do not measure elapsed time or cost. The result applies to prepared data. Extracting reliable facts from real résumés and finding people on the web remain untested here. This comparison has one run per method, no independent human grading and no real employee data.
