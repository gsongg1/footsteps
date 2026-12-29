# Do targeted staff directories help?

December 28, 2026 · [Parent experiment](../three-way/README.md)

Searching specific directories produced seven verified role matches across twelve fresh school–employer pairs. Five came from university faculty profiles and two from Google Research. Neither product manager task succeeded. No method established a dated career move. Keep the change experimental.

| Result | Original hosts | Expanded hosts | Targeted directories |
| --- | ---: | ---: | ---: |
| Tasks with at least one selected page | 5/24 | 10/24 | 19/24 |
| Selected page slots | 6 | 14 | 35 |
| Current role verified | 0/12 | 2/12 | 7/12 |
| Dated prior role verified | 0/12 | 0/12 | 0/12 |
| Prior role supported without sufficient dates | 1 | 1 | 0 |

The first two columns filter **the same search results**. Adding 23 exact catalog hosts across six schools and eight employers gave the selector five more tasks with pages to check. The last column is a separate exploratory run. It changed the search wording and targeted one directory per query, after seeing coverage counts and before reviewing pages. It gained five verified roles over broad expanded search and lost the one undated lead.

The sample intentionally concentrates on employers with relevant directories. The original-host column measures filtering of a shared result pool, not a fresh run of the published planner. These results cannot establish an advantage over unaided AI or satisfy the earlier release gate. A future comparison should give both approaches the same directories and use new cases, including more nonacademic roles.

## What we checked

- [Twelve pairs](cases.json) outside the previous four sets, each tested for a current job family and separately for a dated prior role at any current title. The six university tasks allow assistant, associate and full professors. Endowed titles use their underlying rank. Adjunct titles are excluded.
- [Fixed plans](plan.mjs) and a [catalog](../../skills/footsteps/data/directories.json) selected before benchmark retrieval. The broad run requested the expanded host list. The targeted run used one exact host filter plus a site term per query. Each run used two queries per task, five results requested per query and a 1,800-token response budget. The scored sample uses 96 searches. An initial parsing attempt read only the first hit per response and was discarded before reviewing any pages.
- The [shared selector](../three-way/reader.mjs) filtered URLs and selected up to two pages per task per column. We pooled repeated URLs, yielding 46 distinct pages. The reviewer checked relevant passages from official pages, including extra reads on long or ambiguous pages. One AI reviewer knew the methods. No independent blinded review was performed.
- A current official biography or staff listing must establish employment and attendance. Dated news and events are leads only. Teaching, research appointments and employment at a school alone do not establish attendance. The dated task also needs the earlier role's start and end before the current role began. Missing dates earn no credit. One profile can support a current job and fail the earlier-role test.
- The opt-in trial uses the same exact host checks for planning and ranking. See [trial instructions](../../skills/footsteps/references/trial.md). The public planner and default trial stay unchanged.

## Replay

Run `node tests/directories/replay.mjs` and `node --test tests/directories.test.mjs` from the project root with Node 20 or later.

[Recorded counts and verdicts](results.json) use task IDs 1–12 for roles and 13–24 for paths. Each broad hit tuple counts parsed results, original-host eligible results and expanded-host eligible results. Targeted tuples count parsed and eligible results. Page numbers are anonymous and verdicts are task-specific. The replay checks scope, budgets and scoring with synthetic stand-ins for reviewed evidence. It cannot recover names, citations, page contents or previous search rankings.
