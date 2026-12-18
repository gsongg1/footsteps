# Checking Footsteps

Run the offline checks from the repository root with Node.js 20 or newer.

```sh
node --test tests/*.mjs
```

The tests use fictional histories. They check planning, filtering, evidence requirements, ranking and fallback behavior. The assistant must still open the sources and judge whether each claim is supported.

## Live discovery check

[The 20 inputs](discovery-cases.json) contain goals and example backgrounds only. Each task asks for **one** person from the specified school at the listed employer. Use the target as a role family, preserve the actual title and allow seniority or specialization within the same job. An internship does not count as a full-time job. Honor the exact institution, including a named professional school.

1. Start the timer with a complete input. Send that object on stdin to `node skills/footsteps/scripts/run.mjs plan`. Use the assistant's web search and the [discovery guide](../skills/footsteps/references/discovery.md). Check results before expanding and record each query. A directory is an optional starting point.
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

This was an assisted development check on familiar cases. The assistant selected and read sources, prepared records and tailored questions. Batches ran in parallel within each group. The timings include source review and ranking through the last successful result in each group. They exclude installation, final chat rendering and time spent finishing unresolved cases. A previous attempt at cases 5–9 took 122 seconds across an interruption. The table reports the uninterrupted rerun.

These results measure discovery on this sample. They do not measure the proportion of people with a shared role sequence, predict latency across assistants or establish whether a user would contact a recommended person. Search results change over time.
