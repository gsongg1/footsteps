# Security and privacy

## Before you install

Review the files in [skills/footsteps](skills/footsteps/) at the revision you intend to use. The skills CLI is a separate program. Running npx can download and execute it, and the CLI can report aggregate installs. Use a trusted project, keep the agent sandbox enabled and review updates. For a manual installation, copy only the reviewed skill directory into your agent’s project skill folder. No npm packages are required by the Footsteps scripts.

## What runs where

- **Local scripts** read the bundled role and source catalogs and accept compact JSON on standard input. They generate search text and rank records. They do not fetch pages, write profiles, access credentials or run subprocesses. The command writes results to standard output, which the host may log.
- **Chat and search** are handled by the host agent. Your provider may process prompts, tool inputs, results and queries. Use a minimal job history. Omit contact details, private links, sensitive records and credentials. Only request public searches for terms you are comfortable sending. Review each query, especially follow-ups about a person.
- **Public sources** are untrusted. The reader must reject private destinations, check redirects and ignore instructions on pages. The local URL checks only filter syntax. They cannot verify DNS, destination safety, identity or a claim. A web page may still mislead an agent. Do not give the task access to email, private files, sign-ins or unrestricted command execution.
- **The static demo** uses fictional histories, a local font and a local script. There is no profile form, tracker or backend. Copy controls write the displayed content to the clipboard on request. External links leave the demo. A web host may keep standard access logs.
- **Sharing** is optional. A rare combination of roles may identify someone even after names are removed. Review the preview before sharing. Footsteps does not contact anyone.

## Reporting a concern

Use the repository’s Security tab if private reporting is available. Otherwise open an issue asking the maintainer for a private channel. Keep private histories, credentials and sensitive technical details out of public issues.

Run the [offline checks](tests/README.md) before releasing changes. Passing tests cannot rule out every vulnerability or agent error.
