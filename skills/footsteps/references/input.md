# Ranking input

Use structured JSON stdin. For supplied histories run `node scripts/run.mjs` with the goal fields and `people` in one object. For public discovery run `node scripts/run.mjs web` with separate `goal` and `people` fields as below. Only the array of records may come from the reader. Assign IDs yourself. Use short single-line names and titles (120 characters), factual details (180 characters) and opaque alphanumeric IDs with hyphens or underscores (64 characters). Keep each request within 256,000 UTF-8 bytes, 10 nesting levels, 128 entries per array and 2,048 characters per string. Limit school aliases to 12. This web example is fictional.

```json
{
  "goal":{"intent":"path","school":"UBC","companies":["Cedar AI"],"sourceHosts":["example.org"],
  "roles":["Analyst","Engineer"],"schoolOnly":true},
  "people":[{"id":"p1","name":"Rowan Lee",
    "education":[{"school":"University of British Columbia","source":"https://example.org/bio"}],
    "experience":[
      {"title":"Lead","company":"Cedar AI","startDate":"2025-06","endDate":null,"source":"https://example.org/bio"},
      {"title":"Engineer","startDate":"2022","endDate":"2024","source":"https://example.org/cv"},
      {"title":"Analyst","startDate":"2019","endDate":"2021","source":"https://example.org/cv"}
    ]}]
}
```

## Goals

- **Role** is the default. Supply `target` and prior `roles` oldest first. For a role family list seniority and specialization in `targetVariants`. For an exact request set `exactTitle:true`. Never turn discovery aliases into matches. Set `schoolOnly:true` for a strict school.
- **Path** omits target and variants. Provide roles, specific `topics`, or both. School is always strict. Use `requireDated:true` for requests requiring dated shared work. Set `roles:[]` if comparing only topics.
- Use exact company names, 1–3 employers. Confirm ambiguous abbreviations. Optional `schoolAliases` and disjoint user-approved `equivalents` such as `[["PM","Product Manager"]]` support matching. Preserve titles. Keep internships distinct.
- For web, cite every education, job and connection with a plain HTTPS `source` from an exact approved host. Omit links with queries, fragments or credentials. The script checks syntax and host membership. Only the isolated reader can verify the destination and supporting facts. Omit unknowns. Use empty arrays for missing history or school. Exclude teaching and guest appearances or use `attended:false`.

## Dates and evidence

Use YYYY or YYYY-MM, never invent precision. Optional `asOf` defaults to the current UTC month. Only a confirmed ongoing job has `endDate:null`. If its start is unknown in web mode, also set `current:true`. The person can qualify for the destination but no ordered comparison is possible.

Keep the user's five most recent steps and compare up to ten earlier dated jobs, collapsing consecutive equivalent titles. Include intervening jobs. A fully enclosed internship or co-op leaves the enclosing job eligible, never a second step. Other concurrent jobs and uncertain boundaries stay out of ordered comparisons. Do not infer adjacency across omitted jobs. Ranking uses shared roles in order, consecutive steps, then inclusion of the user's last step. Pair indices are zero-based. Counts are not probabilities.

- `sequence` requires two or more aligned jobs. `role` means one. Only claim adjacency where supported by `direct` and the source.
- `partial` means a shared title with unresolved order. Use `previous:true` only for a source explicitly naming a past job with missing dates. Omit unknown end dates. The matcher also flags same-month handoffs and conflicting schedules. Cite the reason. These contribute zero dated steps.
- `background` requires a preselected topic and a supported fact, e.g. `"connections":[{"topic":"Biology","detail":"Built a tissue imaging pipeline","source":"https://example.org/project"}]`. Skip broad labels, personal attributes, synonyms and the school or employer itself.
- Role results may use `previousEmployers:[{"company":"Ash","source":"https://example.org/bio"}]` to tailor questions without influencing rank.

## Identity and coverage

Prefer one record per person. Use distinct opaque IDs. Merge only confirmed identities by reusing an ID or `identityUrl` for an opened individual page. Never use a team directory, shared URL or name alone. Set `self:true` or `conflict:true` to exclude records. Optional `selfUrl` and `linkedinUrl` support deduplication. A public LinkedIn link requires an approved employer page in `linkedinSource` publishing the exact URL. Use it for navigation only. An optional `hit` with preview name, company and title must agree with the record.

`coverage` counts reviewed records after exclusions. Eligible counts precede the three-person cap and role fallback. Report unresolved jobs, schools and missing overlap separately. Use `incomplete:true` for interruptions or unchecked employers, and `expanded:true` after one allowed broader search.
