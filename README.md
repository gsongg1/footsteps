# Footsteps

Find people from your school who took a similar path to the job you want. Footsteps uses your AI assistant’s web search and suggests what to ask each person.

## Install

```sh
npx skills add gsongg1/footsteps -g
```

Choose your assistant when prompted. The `-g` flag makes Footsteps available across projects.

<details>
<summary>Install for Codex, Claude Code, Cursor, or another assistant</summary>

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

You’ll need [Node.js](https://nodejs.org/) 20+ for the installer and local ranking. You can also [copy the prompt](skills/footsteps/references/prompt.txt) into a chat with web search. No Footsteps account or API key required.

## Try it

Open a new chat with web search enabled and ask something like this.

> Use Footsteps. I studied at UBC and went from QA engineer to backend engineer. Who else from UBC took a similar path and now works as a software engineer at Anthropic? Who should I talk to first, and what should I ask?

## How it works

1. **Find alumni.** Your assistant searches for your target role at up to three companies and checks personal sites if the first results are sparse.
2. **Verify the details.** It checks employer pages, university records, and personal sites for the current job and school. If it can’t verify both, it skips that person.
3. **Compare career paths.** Footsteps ranks people by the roles you share in the same order. In this example, someone who went from QA to backend ranks ahead of someone who only worked in backend.
4. **Pick a conversation.** You get up to three people, links to the evidence, and a question tailored to each person. When someone’s website links to LinkedIn, you get that link too. Footsteps never contacts anyone.

For someone who made both moves, you might ask *“What’s one habit from your QA days that still helps you debug code at Anthropic?”*

You can change your past roles in the same chat to rerank the people already found. If a completed search finds no match from your school, Footsteps lists other schools separately. Say “UBC only” to keep the search strict.
