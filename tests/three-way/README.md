# Does flexible search improve Footsteps?

December 28, 2026 · [Published planner tested](https://github.com/gsongg1/footsteps/commit/3f82c829081a55c418842c76bd580c0a5d5c1c44)

**Keep the simplified version experimental.** It recovered one more case than the current planner and two fewer than direct AI. With 11 direct successes, a 20% relative improvement requires at least 14 successes. The trial reached 9. All nine were also direct successes.

| Evidence available for one matching person | Direct AI | Current | Simplified |
| --- | ---: | ---: | ---: |
| Requested current role | 11/25 | 8/25 | 9/25 |
| Dated earlier role | 0/25 | 0/25 | 0/25 |
| **Verified total** | **11/50** | **8/50** | **9/50** |
| Earlier role without sufficient dates, excluded from total | 5 | 5 | 3 |
| Tasks with no page selected | 25 | 27 | 25 |
| Query calls | 100 | 100 | 100 |
| Page slots used | 45 | 43 | 44 |

The trial gained Waterloo → Google and MIT → Stanford relative to current Footsteps. It lost UBC → Microsoft. Direct AI also found Columbia Law → Latham & Watkins and UC Berkeley → Stanford. These are small differences in one run.

## Where the searches failed

- **Coverage.** For 17 tasks, none of the three approaches produced a page eligible for opening. On 15 of those tasks the search service did return results, but none survived the shared selection process. The host rules exclude unlisted subdomains, including university departments. This does not establish that qualified alumni were absent.
- **Chronology.** Across the three approaches, five distinct path tasks produced a partial lead. For example, a biography can identify a judicial clerkship and its dates without saying when the current job began. We required a strictly earlier end and did not assume the order of same-year dates.
- **Retrieval before ranking.** Pooling all three sets of reviewed pages would cover only 12 of 50 tasks, even with six searches per task. No ranking change alone could reach 14 using the recorded evidence. This is a diagnostic upper bound for these pages, not an additional scored approach.

The next experiment should evaluate approved department and staff-directory hosts chosen independently of these results. Keep the same reader isolation and measure the number of supported leads separately from verified dates. Test question usefulness with people who have actually tried the product.

## Design

We selected [25 new school–employer pairs](cases.json) outside the previous discovery, benchmark and holdout lists. Tasks 1–25 ask for current work in a job family. Tasks 26–50 ask for any current job at the employer and a specified prior job. Both require evidence of attendance at the specified institution. The school, employer and requested public title were the only personal search criteria. No user history was sent.

Two independent agents each drafted two queries per task before seeing any results. The direct agent had the task and search limits. The simplified agent also had the opening search guidance in [the trial](../../skills/footsteps/references/trial.md). The current arm used the first two queries from the published public planner. All three used the same exact host lists. We ran the current batch first, then direct, then simplified. Each query requested five results and a response budget of 1,800 tokens. Only exact approved HTTPS hosts passed the URL check. URLs with parameters, fragments, credentials, unusual ports, certain unsafe characters, downloads or common personal, login and community paths were excluded.

[The shared selector](reader.mjs) ranked eligible hits using school, directory, job, employer and year indicators in the title, URL and first 1,200 characters of search text. It chose up to two distinct pages per task and method. One page was preferred per query. We pooled repeated URLs before opening, leaving 98 distinct URLs and 101 page–task combinations. A separate AI reviewer saw task labels and URLs without the methods. It checked each source with a 3,600-token page budget. Review and cross-check reads are separate from the retrieval budgets. Different URLs can describe one individual. At most one success counts per task.

The reviewer accepted current official staff biographies or directory entries and evidence of attendance. Job listings, teaching alone, stale events, summer placements for full-time jobs, inaccessible sources and unrelated titles did not qualify. The dated path test required start and end dates for the prior role and a later current-role start. The same blinded verdicts apply across all methods. Page availability varied on cross-check. An extra accessible clerkship record ended in the same year the person returned to the firm, so it could not add a verified path.

**Scope.** This compares discovery under common restrictions. It does not measure unrestricted chat, a whole autonomous session, ranking quality across a large candidate pool, or whether a user likes the suggested questions. The reader and reviewer are shared. The two task types reuse the same 25 destinations. The sample is small, the reviewer can err and directory pages can go stale. Earlier results used other cases and broader sources and cannot establish a performance trend.

## Replay

From the project root with Node.js 20 or newer, run

```sh
node tests/three-way/replay.mjs
node --test tests/three-way.test.mjs
```

[Recorded runs](runs.json) contain exact queries, counts before and after URL filtering per search, anonymous page numbers, domains and verdicts. We retained no names, profile URLs or page text. The replay checks the published queries, uses structured stand-ins for reviewed evidence to exercise both rankers, and recomputes paired totals and the release threshold. It cannot independently verify a citation or reproduce past search rankings. A fresh test requires live searches and a new blinded review. Reserve new tasks before further tuning.
