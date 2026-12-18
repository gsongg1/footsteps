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

A good prompt can find people too. Footsteps gives your agent a reusable search plan and a local script that applies the same ranking rules every time. You can see why someone came first and correct your work history without repeating the research.

1. **Find people.** The [search planner](skills/footsteps/scripts/discovery.mjs) starts with one query per company. Your agent checks public bios and staff directories, then tries the full school name or personal sites to fill gaps.
2. **Check the fit.** Your agent cites sources for each person’s school and current job. Role search keeps the job fixed. Say “UBC only” to exclude other schools. Path search keeps the school fixed and requires a shared role or a specific connection, like work on a similar project.
3. **Compare career paths.** The [ranking script](skills/footsteps/scripts/search.mjs) checks the order of past jobs. If you went from QA to backend, someone who made the same move ranks ahead of someone who held those jobs in reverse. Jobs with missing or overlapping dates stay out of the sequence.

**Try changing one detail.** In the fictional role demo, Rowan ranks first because you both moved from data analysis into AI product management. Change your first job to sales operations and Jules moves to the top. No new web search needed.

<details>
<summary>Run this example in your agent</summary>

> Use Footsteps to run the fictional role demo. Show me who comes first and why. Then change my first job to Sales Operations and rerank the same people.

</details>

## Why look beyond job titles?

A search for current product managers would miss Kai, the first recommendation in the fictional path demo.

> **Kai Lane · Partnerships Lead at Cedar AI**
>
> You both went from data engineering into product management. Kai then moved into partnerships.
>
> “What’s one decision you made differently as a PM because you’d worked as a data engineer?”

Ask your agent for a preview with `Use Footsteps to show me the fictional path demo.`

Footsteps needs no separate account or API key. It can show a LinkedIn link published in a public bio. It never signs in to LinkedIn or contacts anyone.
