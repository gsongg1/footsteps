# Footsteps

Find up to three alumni at companies you’re curious about. Footsteps shows where your careers overlap and suggests a question you can ask each person.

## Install

```sh
npx skills add gsongg1/footsteps -g
```

Choose your assistant when prompted. Use [Node.js](https://nodejs.org/) 20+ and enable web search for live results.

<details>
<summary>Commands for Codex, Claude Code, Cursor, Copilot, Gemini CLI, OpenCode and Windsurf</summary>

| Assistant | Command |
| --- | --- |
| Codex | `npx skills add gsongg1/footsteps -g -a codex` |
| Claude Code | `npx skills add gsongg1/footsteps -g -a claude-code` |
| Cursor | `npx skills add gsongg1/footsteps -g -a cursor` |
| GitHub Copilot | `npx skills add gsongg1/footsteps -g -a github-copilot` |
| Gemini CLI | `npx skills add gsongg1/footsteps -g -a gemini-cli` |
| OpenCode | `npx skills add gsongg1/footsteps -g -a opencode` |
| Windsurf | `npx skills add gsongg1/footsteps -g -a windsurf` |

</details>

To try it without installing, paste [this prompt](skills/footsteps/references/prompt.txt) into a chat with web search.

## Who should I talk to first?

Start a new chat and try either request. Footsteps picks the search from your wording.

**I know the job I want**

> Use Footsteps. I went to UBC and moved from QA to backend engineering. Find UBC alumni who work as software engineers at Anthropic. Who took a similar route?

**I know the companies, but I’m open to different roles**

> Use Footsteps. I studied statistics at Waterloo and moved from analytics to product management. Which Waterloo alumni at Anthropic, OpenAI, or Google DeepMind have a background like mine? What should I ask them?

## Why look beyond job titles?

A search for current product managers would miss Kai, the first recommendation in the fictional path demo.

> **Kai Lane · Partnerships Lead at Cedar AI**
>
> You both went from data engineering into product management. Kai then moved into partnerships.
>
> “What’s one decision you made differently as a PM because you’d worked as a data engineer?”

Try it in your assistant with `Use Footsteps to show me the fictional path demo.`

## How it works

- **Role search** keeps the current job fixed. If nobody from your school qualifies, you may see other schools in a separate section. Say “UBC only” to keep it strict.
- **Path search** keeps your school and companies fixed. Shared jobs in the same order rank first. A related project or field can also qualify, with an explanation of where your paths differ.
- **Check the evidence.** Your assistant opens public bios and links to sources for school, work, and career history. Missing dates limit what it can compare. You can refine the shortlist in the same chat.

Footsteps runs in your assistant. It needs no separate account or API key. It doesn’t log into LinkedIn or message anyone. When a public bio links to someone’s LinkedIn profile, you can open it yourself.
