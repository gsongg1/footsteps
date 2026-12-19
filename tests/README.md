# Checking Footsteps

Run the offline checks from the repository root with Node.js 20 or newer.

```sh
node --test tests/*.mjs
```

The tests use fictional histories. They check planning, filtering, evidence requirements, ranking and fallback behavior. The agent must still open the sources and judge whether each claim is supported.

## December 18, 2026 · One direct ChatGPT comparison

> I went to UBC and moved from QA Engineer to Backend Engineer. Find one UBC alum who currently works as a software engineer at Anthropic and took a similar route. Use public web sources, cite the school and current job, mention any gaps, and suggest a question to ask.

The project owner supplied the answer from a direct ChatGPT prompt. The Footsteps run used Codex web search and the local scripts. Footsteps had already selected its result before seeing the ChatGPT answer. Both sets of cited evidence were reviewed. This was a familiar development case. The ChatGPT model, timing, tool budget and session settings were unrecorded. We cannot attribute differences to the skill alone.

- **Footsteps** found a personal site giving both UBC degrees and explicitly describing software engineering work at Anthropic. The site listed prior employers but no dated QA or backend roles.
- **ChatGPT** found a different person. The cited UBC thesis record and personal site supported the school and employer. The accompanying interview described a Member of Technical Staff working on the Claude API. ChatGPT disclosed the title difference. This is relevant engineering work, with no evidence of the requested transition.
- **Takeaway** — Both returned one relevant lead. One bio explicitly used the requested role. Neither established the shared sequence. No percentage improvement can be inferred. We retain aggregate results here, without publishing personal records.

The revised portfolio query surfaced the Footsteps result on search two. The eight-query development run found no documented QA-to-backend move. Replaying that trace with two consecutive follow-ups marked as yielding no new evidence stopped at four queries with the same result. This is a stopping-rule check on one trace, not a measured speedup.

We also revisited the four misses from the older check while tuning queries. A BBC correspondent met the role-family criteria for case 15. Case 18 produced a Staff Developer lead, which we kept separate from a verified Software Engineer result. Cases 12 and 13 remained unresolved. The retries included manual follow-ups and different query budgets. They do not change the original 16/20.

## Planned 50-case comparison

The [25 destinations](benchmark/cases.json) each have a role request and a path request. Keep these separate from the example above and from the original 20 cases. The offline check simulated the search queues for all 50 requests with no repeated query within a case and at most eight searches planned per case. It made **zero** web requests. No live comparison results are recorded for this set.

| Measure | Target | Status |
| --- | --- | --- |
| Relative gain in verified people across paired cases | ≥30% | Pending |
| Cases with at least one verified person | ≥85% | Pending |
| Returned people with a wrong school or employer | <2% | Pending |
| Returned people with a documented earlier role in common | ≥60% | Pending |
| Median time to first verified match on successful cases | <30 s | Pending |
| Extra API keys for Footsteps | 0 | None required |

Run from the repository root with Node.js 20+.

```sh
node tests/benchmark/run.mjs offline
node tests/benchmark/run.mjs prompts
```

For a live comparison, use fresh chats with search enabled. Run each generated prompt directly in ChatGPT and with Footsteps enabled, adding only “Use Footsteps” to the second arm. Alternate which runs first. Record host, model, date, settings, elapsed time, queries and page opens where observable. Use the same model and tools where possible. Disclose any differences. Report searches with unknown budgets separately from matched runs. No paid services, logins to data sources or prior-chat evidence.

Use the same review rules in both arms. Check the cited primary sources without the arm label. Count unique people per case, at most three. A verified person needs school attendance and current employment. Role cases also require the specified job family, allowing seniority and specialization. For this comparison, path cases require a documented earlier role in common. Report topic-only results separately. Count a shared role only with dated, non-overlapping evidence. Track shared transitions separately. Unsupported answers count as unverified. Only a contradicted school or employer counts as incorrect. Include zero-result cases in coverage. Time from prompt submission until the first verified match is available. Report failures and missing timing separately.

### Score reviewed pairs

`node tests/benchmark/run.mjs score` reads a JSON array on stdin. This example uses **fictional counts** to show the format.

```json
[{"id":1,
  "footsteps":{"returned":2,"verified":2,"overlap":1,"incorrect":0,"seconds":23},
  "chatgpt":{"returned":1,"verified":1,"overlap":0,"incorrect":0,"seconds":19}}]
```

Use the one-based prompt ID. Each pair needs both arms. Omit seconds if unavailable. The scorer returns proportions as fractions. Relative gain uses the direct ChatGPT verified total as the denominator. It returns null for a zero denominator or missing successful-case timing. The complete flag checks whether all 50 pairs were supplied. The scorer cannot inspect citations, certify comparable settings or run ChatGPT. Keep raw profiles, transcripts and links to private chats out of the repository.

## Original live discovery check

[The 20 inputs](discovery-cases.json) contain goals and example backgrounds only. Each task asks for **one** person from the specified school at the listed employer. Use the target as a role family, preserve the actual title and allow seniority or specialization within the same job. An internship does not count as a full-time job. Honor the exact institution, including a named professional school.

1. Start the timer with a complete input. Send that object on stdin to `node skills/footsteps/scripts/run.mjs plan`. Use the agent's web search and the [discovery guide](../skills/footsteps/references/discovery.md). Check results before expanding and record each query. A directory is an optional starting point.
2. Verify identity, attendance, current employer and role from opened sources. Reject ambiguous or outdated evidence. Pass the input and verified records to `node skills/footsteps/scripts/run.mjs` with `mode` set to `web` and `schoolOnly` set to true. Use [the input format](../skills/footsteps/references/input.md) for title variants and citations.
3. Stop timing when a supported introduction and a specific question are ready. Record a miss when verification fails. Record evidence for shared prior roles separately. A shared destination alone cannot establish a shared path.
4. Review each returned match against its evidence. Count repeated queries, searches after sufficient evidence, user clarification turns and any new credentials required. Keep only aggregate results and case numbers in the repository.

## December 17, 2026 development run

| Cases in file order | Verified introductions | Search queries | Seconds to finish successful results in batch |
| --- | ---: | ---: | ---: |
| 1–4 | 4 | 6 | 18.3 |
| 5–9 | 5 | 7 | 13.7 |
| 10–14 | 3 | 10 | 18.9 |
| 15–20 | 4 | 10 | 24.9 |

16 of 20 tasks yielded a supported school and current-role match. Cases 12, 13, 15 and 18 remained unresolved. Review found no incorrect returned matches, repeated queries or searches after sufficient evidence. Complete inputs required no clarification or new account. Counts cover search queries only and exclude page opens.

This was an assisted development check on familiar cases. The agent selected and read sources, prepared records and tailored questions. Batches ran in parallel within each group. The timings include source review and ranking through the last successful result in each group. They exclude installation, final chat rendering and time spent finishing unresolved cases. A previous attempt at cases 5–9 took 122 seconds across an interruption. The table reports the uninterrupted rerun.

These results measure discovery on this sample. They do not measure the proportion of people with a shared role sequence, predict latency across agents or establish whether a user would contact a recommended person. Search results change over time.
