# Do the first two searches surface a useful lead?

December 27, 2026. In this exploratory check, the two strategies tied overall. Both had more trouble with earlier jobs.

| A result met all text checks | Plain keywords | Footsteps planner |
| --- | ---: | ---: |
| Current role | 16/25 | 19/25 |
| Earlier role with two years in the text | 12/25 | 9/25 |
| Combined | 28/50 | 28/50 |

This is a **snippet retrieval test**. A lead might describe several people, refer to an old job or give unrelated years. A miss might reflect an abbreviation, a personal site, truncated text, or no public record. No profile, transition or attendance was verified. This test does not measure the quality of a chat response or establish an advantage over ChatGPT.

## Reproduce the check

Run from the repository root at this release.

```sh
node tests/holdout/plan.mjs pairs
node tests/holdout/score.mjs
node tests/holdout/plan.mjs prompts
```

The first command prints two sets of two queries per case. The second reports the saved totals and all failed case numbers. The last prints questions for a separate end-to-end comparison.

- We wrote 25 school and employer pairs across technology, news, law and academia. Each pair appears twice. Questions 1–25 ask about current work. Questions 26–50 use synthetic earlier jobs and explicitly permit searching the earlier job. The 50 tasks are related and the sample is not representative.
- Plain queries combine school, employer and title with “alumni” then “biography” or “previously CV”. The planner supplies its first two queries without feedback. Both methods use the same public search tool. Each query ran separately, requesting five results and a 2,200-token response. We alternated which strategy was queued first by case. There were 200 calls and 998 parsed HTTPS snippets. Results can change between runs.
- For each returned HTTPS result, remove the source query and metadata. Pass the host and combined title and excerpt to signals() in score.mjs. The five flags represent a domain in domains.json or a subdomain, school, employer, required title, and two distinct four-digit years for earlier jobs. The last bit is always true for a current role. Text checks use full normalized phrases. A hit requires all five signals in a **single** result.
- signals.json stores case → strategy (plain first) → query → result flags. No profiles or excerpts are stored. The tally is reproducible from the flags. Rechecking individual flags requires repeating live searches. The protocol was exploratory, with the exact normalization and domain list finalized after retrieval. One author ran both methods and wrote the scorer.
- For a full comparison, use fresh isolated chats with the same model, budget and web tools. Randomize order, hide the method from reviewers, and require opened primary evidence for each claim. Score abstentions, incorrect matches and unsupported past roles separately. This comparison remains pending.
