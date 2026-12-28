# Security and privacy

## Before you install

Review the files in [skills/footsteps](skills/footsteps/) at the revision you intend to use. The skills CLI is a separate program. Running npx can download and execute it, and the CLI can report aggregate installs. Use a trusted project, keep the agent sandbox enabled and review updates. For a manual installation, copy only the reviewed skill directory into your agent’s project skill folder. No npm packages are required by the Footsteps scripts.

## What runs where

- **Local scripts** read the bundled role and source catalogs and accept compact JSON on standard input. They generate search text and rank records. They do not fetch pages, write profiles, access credentials or run subprocesses. The command writes results to standard output, which the host may log.
- **Search isolation**. The `public` command produces a fixed query list and exact institutional hosts from the catalog and user-confirmed hostnames. Give only this plan and the record schema to an isolated, read-only reader. The host must enforce destination and redirect checks before retrieval, prevent private network access and keep raw content away from privileged tools. If it cannot, use the offline plan and supplied histories. A search operator alone cannot enforce this boundary.
- **Untrusted evidence**. The `web` command keeps the original goal separate from records. It filters citations by host before joining records, restricts field types and discards extra prose. Reader content never becomes a new query. Malicious instructions can resemble valid facts, and even official sites may be compromised. These checks cannot establish truth, resolve DNS or guarantee isolation by the host. Never grant the reader access to credentials, files, messaging or command execution.
- **The generator** runs in your browser with local scripts and fonts. It does not put field values in links, browser storage or requests. It has no analytics or backend. Browser extensions, session restore and clipboard sync may retain text. Use generic titles and review the entire prompt before pasting. Quoting inputs does not guarantee that a chat agent will ignore malicious instructions. Copy controls write the displayed content to the clipboard on request. External links leave the demo. A web host may keep standard access logs.
- **Sharing** is optional. A rare combination of roles may identify someone even after names are removed. Review the preview before sharing. Footsteps does not contact anyone.

## Reporting a concern

Use the repository’s Security tab if private reporting is available. Otherwise open an issue asking the maintainer for a private channel. Keep private histories, credentials and sensitive technical details out of public issues.

Run the [offline checks](tests/README.md) before releasing changes. Passing tests cannot rule out every vulnerability or agent error.
