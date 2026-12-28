# Footsteps

**Who at your dream company started where you are today?**

Imagine you went from data engineering into product. So did Kai, who now leads partnerships. Searching for current PMs would miss someone who made your exact move.

Footsteps finds up to three alumni at companies you care about, compares the jobs you’ve held and suggests a question for each person. Compare supplied histories offline. Live discovery requires an isolated search reader with host restrictions.

[Build an alumni search prompt](https://gsongg1.github.io/footsteps/) · [Copy the chat prompt](skills/footsteps/references/prompt.txt) · [Install](#install) · [Security and privacy](SECURITY.md)

[![Fictional demo. Kai shares two past roles. In a separate PM search, changing your first job from data analysis to sales operations moves Jules ahead of Rowan.](docs/footsteps.gif)](https://gsongg1.github.io/footsteps/)

[Still image](docs/preview.png) · [Download the offline demo](https://github.com/gsongg1/footsteps/raw/refs/heads/main/docs/Footsteps.html) · [See the two searches](#who-should-i-talk-to-first)

## Try it without installing

On a phone or computer, open the [free generator](https://gsongg1.github.io/footsteps/#try), clear the example and enter your school and up to three employers. Choose **Career path** to compare past jobs, or **Current role** to require a title today. Copy the preview into a chat with web search and check its citations. No résumé or account is required on the generator. Your chat provider may have its own access or usage limits.

The [offline HTML](docs/Footsteps.html) also builds prompts and includes a fictional example. It cannot run a web search. [Inspect the code](docs/demo.js) or read the guides on [finding alumni](https://gsongg1.github.io/footsteps/find-alumni.html) and [informational interviews](https://gsongg1.github.io/footsteps/informational-interview.html).

[Release notes](CHANGELOG.md) · [50-case retrieval check](tests/holdout/README.md)

## Install

Review the [skill folder](skills/footsteps/) first. Start in a trusted project. The command below uses the skills CLI and defaults to project scope.

```sh
npx skills add gsongg1/footsteps --skill footsteps
```

Choose your agent when prompted. Use [Node.js](https://nodejs.org/) 20 or newer. If your agent cannot isolate web results, Footsteps gives you the search queries and can compare facts you supply.

<details>
<summary>Commands for Codex, Claude Code, Cursor, Copilot, Gemini CLI, OpenCode and Windsurf</summary>

| Agent | Command |
| --- | --- |
| Codex | `npx skills add gsongg1/footsteps --skill footsteps -a codex` |
| Claude Code | `npx skills add gsongg1/footsteps --skill footsteps -a claude-code` |
| Cursor | `npx skills add gsongg1/footsteps --skill footsteps -a cursor` |
| GitHub Copilot | `npx skills add gsongg1/footsteps --skill footsteps -a github-copilot` |
| Gemini CLI | `npx skills add gsongg1/footsteps --skill footsteps -a gemini-cli` |
| OpenCode | `npx skills add gsongg1/footsteps --skill footsteps -a opencode` |
| Windsurf | `npx skills add gsongg1/footsteps --skill footsteps -a windsurf` |

</details>

For one search, paste [the standalone prompt](skills/footsteps/references/prompt.txt) into a chat with web search and add your goal. For an offline preview with Node.js, run `node skills/footsteps/scripts/run.mjs path-demo` from this repository.

## Who should I talk to first?

Start a new chat and try either request. You can name up to three companies.

**Role search · I know the job I want**

> Use Footsteps. I went to UBC and moved from QA to backend engineering. Find UBC alumni who work as software engineers at Anthropic. Who took a similar route?

**Path search · I’m open to different roles**

> Use Footsteps. I studied statistics at Waterloo and moved from analytics to product management. Which Waterloo alumni at Anthropic, OpenAI, or Google DeepMind have a background like mine? Search for former analysts. What should I ask them?

## How it works

**Why install Footsteps if you can ask Claude or ChatGPT directly?**

A good prompt can find people too. Footsteps fixes the public search terms before reading results and compares career paths with the same rules each time. Correct your work history in the same chat and it can rerank the people you found without searching again.

1. **Search from either end.** Ask for a specific job or ask who used to do work like yours. Say “search for former analysts” to use that term in a web search. Your private job history stays out of the queries.
2. **Check the timeline.** Footsteps plans queries before searching and checks evidence from approved school and employer directories. This can miss jobs listed only on personal sites or CVs. An internship during a research appointment can leave the longer job eligible. It never creates an extra step in that sequence.
3. **Rank by evidence.** A shared sequence ranks ahead of one shared role. A bio naming a former job without dates gets a partial label. Ask for “dated matches only” to leave those out.

The quick search allows up to four queries for a job or five for a path at one employer. Your agent can stop early and reuse sources in the same chat.

**Try changing one detail.** In the fictional role demo, Rowan ranks first because you both moved from data analysis into AI product management. Change your first job to sales operations and Jules moves to the top. No new web search needed.

<details>
<summary>Run this example in your agent</summary>

> Use Footsteps to run the fictional role demo. Show me who comes first and why. Then change my first job to Sales Operations and rerank the same people.

</details>

## Benchmarks

These historical results used a broader set of sources, including personal CVs. We have not measured coverage under the current directory restrictions.

We tried 25 school and employer combinations twice, once for a specific role and once for a shared career path.

| Searches with at least one verified match | Footsteps | Direct ChatGPT |
| --- | ---: | ---: |
| Current role | 15/25 | 15/25 |
| At least one dated prior job in common | 7/25 | 2/25 |

**Where the extra matches came from.** In the Stanford-to-Anthropic search, a dated CV established a previous software engineering job. A short bio alone can leave that move unverified. One earlier job counts here. A complete shared sequence is a higher bar.

These are exploratory results. We tuned Footsteps on these cases and replayed selected searches with manual source checks. ChatGPT used one shared conversation. Neither partial matches nor shared interests counted. Most path searches still came up empty. [See the case counts, search budgets and limitations](tests/README.md#assisted-50-case-comparison).

## Share a question

Ask for a shareable card to preview the shared job types and one question. Check that the combination won’t identify anyone before you share it. Here’s a fictional example.

> **Data engineering → Product management**
>
> “What’s one decision you made differently as a PM because you’d worked as a data engineer?”

Ask your agent for a preview with `Use Footsteps to show me the fictional path demo.`

Footsteps needs no separate account or API key. It can show a LinkedIn link published by an approved employer directory. It never signs in to LinkedIn or contacts anyone.
