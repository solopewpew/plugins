# SoloPewPew plugins

The SoloPewPew plugin for Claude Code, Codex, Claude and ChatGPT. SoloPewPew
tells you whether your websites and services are working, and this plugin lets
your AI read and look after your projects and health checks.

- [`plugins/solopewpew`](plugins/solopewpew) is the plugin for Claude. Its
  [README](plugins/solopewpew/README.md) says what it does, what it runs and
  what data it sends.
- [`openai`](openai) holds ChatGPT's manifest, server settings and icons. Each
  release builds ChatGPT's package from them and the plugin's skills, README
  and licence.

## Install

In Claude Code:

```
/plugin marketplace add solopewpew/plugins
/plugin install solopewpew@solopewpew
```

Then run `/mcp`, choose `solopewpew` and sign in with your SoloPewPew account.

In Codex:

```
codex plugin marketplace add solopewpew/plugins
codex plugin add solopewpew@solopewpew
```

In Codex this adds the skill. Connect the SoloPewPew server once yourself,
through its Codex sign-in client, `solopewpew-codex`. The server's setup guide
gives the exact `~/.codex/config.toml` entry and sign-in command:

- to let your AI read your projects and health checks:
  https://mcp.solopewpew.com/mcp?guide=setup&permission=read
- to let it change them and run checks too:
  https://mcp.solopewpew.com/mcp?guide=setup&permission=manage

Start a new Codex conversation afterwards.

## Evaluations

[`evals`](evals) holds test cases for the skill, in the format
`claude plugin eval` runs. They sit outside the plugin folder, so they don't
ship with the plugin. Each case talks to stand-ins for the SoloPewPew tools
under [`evals/mocks`](evals/mocks), never to a real account.

Run them with Claude Code from the repo root. Each case also runs without the
plugin, so the report shows what the plugin adds. Results go to
`evals/results/`.

```
node scripts/eval.mjs --model haiku
```

## Releases

`VERSION` holds the plugin's version. When it changes on `main` and the checks
pass, a tag `v<version>` is made. A maintainer then runs the Release workflow
for that tag, which builds ChatGPT's package and attaches it to the release.
The notes for each version are in the [changelog](CHANGELOG.md).

## Help

- Documentation: https://solopewpew.com/help/agents.md
- Questions and help: our Discord community, https://discord.gg/YQySmNrT2T
- Security reports: contact@solopewpew.com

## Licence

[MIT](LICENSE)
