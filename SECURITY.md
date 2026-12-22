# Security policy

SF Copilot is a dashboard file: no server, no account, no request to an outside server. It reads the history of your Home Assistant and, when an administrator asks for it, creates or deletes its own automations (ids `sf_copilot_…`), nothing else. What it refuses to propose by default (unlocking, opening a cover, driving a gate) is described in the README. Every name coming from Home Assistant is escaped before it is written into the page.

## Reporting a vulnerability
Please **do not open a public issue** for a security problem. Use GitHub's private reporting: **Security → Report a vulnerability** on this repository. Say which version you use, the configuration or entity state that triggers it, and what you observed. SF Copilot is maintained by one person: expect an answer as soon as possible, not a guaranteed delay. Fixes are made on the latest version only.

## Out of scope
Anyone who can edit your dashboards or automations can already call any service: this is how Home Assistant works, not a vulnerability of SF Copilot.
