# SoloPewPew

SoloPewPew is the home of solo founders. It tells you whether your websites and services are working. You keep them in projects, and each project has health checks: web addresses that SoloPewPew checks, recording how each one answered.

This app lets you look after them by asking your AI. Ask how your services are doing, which projects you have, or which checks fail. Your AI can also make changes for you: create a project, add a health check, run your checks now, rename or archive a project, and change or delete a check.

To use it, sign in with your SoloPewPew account and allow your AI to read and change your projects and health checks. Then ask in your own words.

What it sends: your AI receives the data it asks for, such as your projects, your health checks and their results. That data then goes to your AI tool's provider, under that provider's own privacy policy. You can disconnect it at any time, and its sign-in ends within 30 days of its last use.

You need a SoloPewPew account. Signing in with Google creates one.

## What the plugin adds

- The SoloPewPew server, `https://mcp.solopewpew.com/mcp`, with the tools that read and change your projects and health checks.
- One skill, **solopewpew-assistant**, which tells Claude which SoloPewPew tools to use for common requests, and in what order.

## Connect

- On claude.ai and in Cowork: open the plugin's SoloPewPew entry under Connectors and sign in with your SoloPewPew account.
- In Claude Code: run `/mcp`, choose `solopewpew` and sign in with your SoloPewPew account.

Allow the access the sign-in page asks for: reading and changing your projects and health checks.

## What it runs, sends and fetches

- **Sends:** the plugin connects to one server, `https://mcp.solopewpew.com/mcp`. Claude receives the data it asks for, as described above.
- **Runs:** nothing on your computer.
- **Checks:** when you ask Claude to run or try a health check, SoloPewPew's own servers send one request to that check's web address. Your computer sends nothing to it.
- **Fetches:** nothing else.

## Help

- Documentation: https://solopewpew.com/help/agents.md
- Questions and help: our Discord community, https://discord.gg/YQySmNrT2T
- Security reports: contact@solopewpew.com
