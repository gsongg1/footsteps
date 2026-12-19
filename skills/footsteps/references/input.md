# Search request

One JSON object on stdin. A complete fictional example follows.

```json
{
  "school":"UBC", "schoolAliases":["The University of British Columbia"],
  "roles":["Data Analyst","AI PM"], "target":"PM",
  "companies":["Cedar AI"], "equivalents":[["PM","Product Manager"]],
  "asOf":"2026-12", "incomplete":false,
  "people":[{"id":"p01","name":"Rowan Lee",
    "education":[{"school":"UBC"}],
    "experience":[
      {"title":"Product Manager","company":"Cedar AI","startDate":"2025-06","endDate":null},
      {"title":"AI PM","company":"Elm","startDate":"2022","endDate":"2024"},
      {"title":"Data Analyst","company":"Ash","startDate":"2020","endDate":"2021"}
    ]}]
}
```

- Use the user's confirmed roles oldest first. Group only user-approved equivalent titles. School aliases and equivalents are optional. Preserve original job titles. Companies require exact names. The default asOf is the current UTC month.
- Assign stable, distinct opaque IDs. Optional selfUrl and linkedinUrl allow deduplication. Flag self or conflict true on a person to exclude a disputed identity. An optional hit contains the search preview name, company and title for checking against the detailed record.
- For experience use YYYY or YYYY-MM. Only use explicit null for an ongoing role supported by evidence. Omit endDate if unknown. Never fill missing dates. Unknown education is an empty array. Omit teaching, employment and guest appearances or flag them with `attended: false`. Preserve internship titles in full. Set incomplete true for failed retrieval, missing coverage or interrupted searches. A successful limited sample is not exhaustive.
- Compare up to five recent user steps against ten dated earlier roles, excluding ambiguous overlaps. Sort by most shared roles in order, then most consecutive shared transitions, then inclusion of the last user step, then ID. All pair indices are zero-based. Do not present the count as a probability.

## Public web evidence

For web results set mode to "web". Add a source property containing an opened HTTPS URL on **each** education and experience entry. Use only URLs that support the corresponding fact. Use public sources outside LinkedIn. Optionally set a person's linkedinUrl and linkedinSource when an opened personal or employer page at linkedinSource publishes that exact profile link. The link is for navigation only. Never use it as evidence. If the current job has no known start, use current true and endDate null only when present employment is explicitly supported. The matcher can confirm eligibility but will omit ordered comparisons without a start date. Use returned sources to cite evidence. The script checks URL format only. Verify the contents yourself. Set schoolOnly true for an explicit school restriction. For supplied records without web research, omit mode.

For a broad role family, list relevant seniority variants under targetVariants, for example ["Staff Research Scientist"] for a research scientist search. Explain the scope in chat. For an exact-title request set `exactTitle: true` and omit variants. This flag ignores equivalents and variants when testing the destination title. The role and employer terms bundled for discovery never grant eligibility. Confirm the school before using a known short name like UBC. Keep internships and co-ops distinct from full-time jobs unless the user explicitly groups them. Describe partial overlaps in prose without adding them to the computed count.

Use a single record per person where possible. To join partial records, reuse the same ID or supply the same `identityUrl` on both records. Use only an opened HTTPS page dedicated to that individual. Never use a shared staff directory, a fragment on a group page, or a search result as an identity. A published LinkedIn URL can also connect records when each has a public `linkedinSource`. Check independent details before linking records. Names alone never trigger a merge. Resolve inconsistent names, roles, dates or previews before ranking, or mark the disputed person with `conflict: true`. Use the same identity when marking `self` across sources.

The coverage object counts reviewed records after exclusions. unverifiedJob counts records without a supported current destination. unverifiedSchool counts the remaining records without documented education. eligible includes people at other schools before filtering and the three-person limit. For an interrupted search set incomplete even if there are some results. Set expanded after one broader search to stop further queries.

When a bio explicitly names past employers but lacks dates or titles, optionally include `previousEmployers` on that person. Each item needs `company` and `source` from an opened public bio. List the most relevant employer first. Returned `context` can support a question when there are no shared dated roles. It never changes ranking or establishes the order of jobs.

## Choose one intent per request

`intent` selects the search. `mode: "web"` separately requires public evidence. Existing requests with a target and no intent use role matching. Pass the whole pool together so the matcher can compare people across employers.

- **Role** requires `target`. Keep its current title constraint and order eligible people by shared earlier work. Other schools are a fallback only after a completed miss and only when the school is not strict.
- **Path** requires `intent: "path"`. Omit `target` and `targetVariants`. Keep the user's school and one to three employers. Include `roles` in order, `topics` or both. Use an empty role list if only topics are known. Never silently switch intents.

### Path example with fictional evidence

```json
{
  "intent":"path", "mode":"web", "school":"Harbour University",
  "roles":["Data Engineer","Product Manager"], "topics":["Biology","Data pipelines"],
  "companies":["Cedar AI"],
  "people":[{
    "id":"p01", "name":"Reese Ray",
    "education":[{"school":"Harbour University","source":"https://example.org/alumni"}],
    "experience":[{"title":"Research Scientist","company":"Cedar AI","current":true,
      "endDate":null,"source":"https://example.org/team"}],
    "connections":[{"topic":"Biology","detail":"Built a tool to inspect DNA sequencing errors",
      "source":"https://example.org/project"}]
  }]
}
```

Choose distinct, specific topics from the user's confirmed education and work before reviewing candidates. Use a short field or activity such as “product management” or “building data pipelines”. Avoid broad labels such as “tech”, the company, the school, personal attributes or a generic interest in AI. Do not split one similarity into synonyms.

Each connection must use one of those topics, a concrete supporting fact in `detail`, and, in web mode, its opened public `source`. Verify that the fact actually supports the topic. The matcher checks the topic label and URL syntax. It cannot check the page's contents. Keep unsupported, contradictory or merely inferred connections out. For supplied histories, omit `mode` and use only facts the user supplied.

A person needs a known current job at a selected company, attendance at the selected school, and either a shared earlier role in the dated comparison or a supported connection. Dated alignment takes priority, followed by the number of distinct supported topics, then ID. Report `basis` accurately. `sequence` means at least two aligned roles, `role` means one and `background` means topics alone. Missing or overlapping dates never establish a sequence. The example qualifies through biology alone. In web mode `coverage.otherSchool` and `coverage.noOverlap` count exclusions before `eligible`.
