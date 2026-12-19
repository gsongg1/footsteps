# Footsteps

Find up to three alumni at companies you’re curious about. Footsteps compares the jobs you’ve held, shows where your paths overlap, and suggests a question to ask each person.

## Install

```sh
npx skills add gsongg1/footsteps -g
```

Choose your agent when prompted. Use [Node.js](https://nodejs.org/) 20+ and enable web search for live results.

<details>
<summary>Commands for Codex, Claude Code, Cursor, Copilot, Gemini CLI, OpenCode and Windsurf</summary>

| Agent | Command |
| --- | --- |
| Codex | `npx skills add gsongg1/footsteps -g -a codex` |
| Claude Code | `npx skills add gsongg1/footsteps -g -a claude-code` |
| Cursor | `npx skills add gsongg1/footsteps -g -a cursor` |
| GitHub Copilot | `npx skills add gsongg1/footsteps -g -a github-copilot` |
| Gemini CLI | `npx skills add gsongg1/footsteps -g -a gemini-cli` |
| OpenCode | `npx skills add gsongg1/footsteps -g -a opencode` |
| Windsurf | `npx skills add gsongg1/footsteps -g -a windsurf` |

</details>

For a one-off search, paste [this prompt](skills/footsteps/references/prompt.txt) into a chat with web search.

## Who should I talk to first?

Start a new chat and try either request. You can name up to three companies.

**Role search · I know the job I want**

> Use Footsteps. I went to UBC and moved from QA to backend engineering. Find UBC alumni who work as software engineers at Anthropic. Who took a similar route?

**Path search · I’m open to different roles**

> Use Footsteps. I studied statistics at Waterloo and moved from analytics to product management. Which Waterloo alumni at Anthropic, OpenAI, or Google DeepMind have a background like mine? What should I ask them?

## How it works

**Why install Footsteps if you can ask Claude or ChatGPT directly?**

A good prompt can find people too. Footsteps keeps track of what your agent has already checked, chooses the next search based on missing evidence and compares career paths with the same rules each time. Correct your work history in the same chat and it can rerank the people you found without searching again.

1. **Find people.** Your agent starts with one search per company. The [planner](skills/footsteps/scripts/next.mjs) can then try personal sites, [university and employer directories](skills/footsteps/data/sources.json), research papers or interviews. It also tries alternate job titles to find leads.
2. **Fill in the gaps.** Found an engineer with no school listed? Footsteps suggests a search for their university record. Found the same person twice? It can combine the evidence using a confirmed profile link. Your agent checks the sources and cites the school and current job. Say “UBC only” or “exact title” to keep those requirements strict.
3. **Compare career paths.** The [ranking script](skills/footsteps/scripts/search.mjs) checks the order of past jobs. If you went from QA to backend, someone who made the same move ranks ahead of someone who held those jobs in reverse. Jobs with missing or overlapping dates stay out of the sequence.

**Try changing one detail.** In the fictional role demo, Rowan ranks first because you both moved from data analysis into AI product management. Change your first job to sales operations and Jules moves to the top. No new web search needed.

<details>
<summary>Run this example in your agent</summary>

> Use Footsteps to run the fictional role demo. Show me who comes first and why. Then change my first job to Sales Operations and rerank the same people.

</details>

## Benchmarks

**One comparison with ChatGPT.** We asked for a UBC alum at Anthropic who had made the move from QA to backend engineering.

| What the sources supported | Footsteps | Direct ChatGPT prompt |
| --- | --- | --- |
| UBC and Anthropic | Yes | Yes |
| Current role | Software engineer | Member of Technical Staff, Platform Intelligence |
| Prior QA → backend move | Unverified | Unverified |

Both found someone relevant. Footsteps found an explicit software engineering match. Neither search established the same career transition. This single example can't tell us which method finds more people overall.

**Earlier live check.** An earlier version found a school and current-role match in 16 of 20 assisted searches. That check measured the destination only. It didn't compare against ChatGPT.

**Pending.** The new 50-case comparison has passed offline query checks only. Live results for discovery, career overlap, accuracy and speed are pending. [See the test prompts, targets and limitations](tests/README.md).

## Why look beyond job titles?

A search for current product managers would miss Kai, the first recommendation in the fictional path demo.

> **Kai Lane · Partnerships Lead at Cedar AI**
>
> You both went from data engineering into product management. Kai then moved into partnerships.
>
> “What’s one decision you made differently as a PM because you’d worked as a data engineer?”

Ask your agent for a preview with `Use Footsteps to show me the fictional path demo.`

Footsteps needs no separate account or API key. It can show a LinkedIn link published in a public bio. It never signs in to LinkedIn or contacts anyone.
