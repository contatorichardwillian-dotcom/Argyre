# Discord Bot

A Discord bot built with Node.js and discord.js v14. Supports slash commands with a modular command/event handler system.

## Run & Operate

- `pnpm --filter @workspace/discord-bot run dev` — run the bot in watch mode (auto-restarts on file changes)
- `pnpm --filter @workspace/discord-bot run start` — run the bot (production)
- `pnpm --filter @workspace/discord-bot run deploy-commands` — register slash commands with Discord
  - Set `GUILD_ID` secret for instant guild-scoped registration (dev)
  - Omit `GUILD_ID` for global registration (up to 1 hour to propagate)

## Required Secrets (Replit Secrets)

| Key | Where to get it |
|-----|----------------|
| `DISCORD_TOKEN` | Discord Developer Portal → Bot → Token |
| `CLIENT_ID` | Discord Developer Portal → General Information → Application ID |
| `GUILD_ID` | (optional) Right-click your server in Discord → Copy Server ID (enable Dev Mode first) |

## Stack

- Node.js 24, JavaScript (ESM)
- discord.js v14
- dotenv for local secret loading

## Where things live

- `artifacts/discord-bot/src/index.js` — bot entry point, loads commands & events
- `artifacts/discord-bot/src/commands/` — slash command files (one export per file)
- `artifacts/discord-bot/src/events/` — event handler files (one export per file)
- `artifacts/discord-bot/src/deploy-commands.js` — registers slash commands with Discord API

## Adding a new command

1. Create `artifacts/discord-bot/src/commands/<name>.js`
2. Export `data` (SlashCommandBuilder) and `execute(interaction)` 
3. Re-run `deploy-commands` to register it with Discord

## Adding a new event

1. Create `artifacts/discord-bot/src/events/<event>.js`
2. Export `name` (Events.X), `once` (boolean), and `execute(...args)`

## Built-in commands

| Command | Description |
|---------|-------------|
| `/ping` | Shows bot and API latency |
| `/help` | Lists all available commands |
| `/serverinfo` | Shows server details |
| `/userinfo [user]` | Shows user account info |

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Always run `deploy-commands` after adding, renaming, or removing a slash command
- Guild-scoped commands appear instantly; global commands can take up to 1 hour
- `MessageContent` intent requires enabling "Message Content Intent" in the Developer Portal under Bot → Privileged Gateway Intents
