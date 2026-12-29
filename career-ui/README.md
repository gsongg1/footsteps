# Footsteps career planner

Download [Footsteps-Profiles.html](./Footsteps-Profiles.html) and open it in a browser. Start in **Compare** to see which skills two profiles list. **Routes** shows the evidence behind a possible career move. **Ask** helps you prepare a question. Choose **Original** for the previous list or **All four** for the gallery.

The designs share one project in the current tab. Use **Project** to start a new analysis or reopen a saved one. Export before reloading. Copy draft questions separately.

Rebuild the comparison or the original preview with Node 22 or newer from the repository root.

```sh
node career-ui/compare/build.mjs career-ui/Footsteps-Profiles.html
node career-ui/build.mjs /tmp/Footsteps.html
node --test tests/*.mjs
```

Open the HTML file in a browser. It bundles the existing career analyzer, a fictional example, the local font and its license. The build is separate from the public site. No package install, network access or account is needed.

Choose **New analysis** to enter a goal and your titles in chronological order. Add one anonymous timeline per person. Use explicit dates and consistent labels. Paste earlier jobs in this format.

```text
2018–2020 Data Analyst | Product analytics
2021-01 – 2023-12 Product Analyst | Customer interviews, Product analytics
```

Only complete, unambiguous earlier timelines count. Titles and employers match after case, spacing and Unicode normalization. A shared sequence can skip intervening jobs. Missing mentions tell us nothing about a person's proficiency. The sample cannot establish employer requirements or hiring odds.

Export a JSON project to resume from **New analysis**. Reloading clears the tab. Editing timelines or goals can reset the checklist. Keep downloaded projects private. Text reports are for reading and cannot be imported.

## First usability check

Ask someone considering a job change to work without coaching. Can they identify the most similar paths and explain why one example was omitted? Can they compare two timelines of their own, change their self assessment, and resume a saved plan? Ask what they would actually do next and check back in a week. Record confusion and follow-through with permission, without collecting profile details.
