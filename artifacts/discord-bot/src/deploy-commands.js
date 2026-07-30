/**
 * deploy-commands.js
 *
 * Run this script once whenever you add, edit, or remove slash commands
 * so Discord registers the latest definitions.
 *
 * Usage:
 *   node src/deploy-commands.js              # global (takes ~1 hour to propagate)
 *   GUILD_ID=<id> node src/deploy-commands.js  # guild-specific (instant)
 */

import 'dotenv/config';
import { REST, Routes } from 'discord.js';
import { readdirSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import { join, dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const token = process.env.DISCORD_TOKEN;
const clientId = process.env.CLIENT_ID;
const guildId = process.env.GUILD_ID; // optional — set for instant guild-scoped deploy

if (!token) {
  console.error('[Error] DISCORD_TOKEN is not set. Add it to your Replit Secrets.');
  process.exit(1);
}
if (!clientId) {
  console.error('[Error] CLIENT_ID is not set. Add it to your Replit Secrets.');
  console.error('Find your Application (Client) ID at https://discord.com/developers/applications');
  process.exit(1);
}

// Collect command JSON bodies from all command files
const commands = [];
const commandsPath = join(__dirname, 'commands');
const commandFiles = readdirSync(commandsPath).filter(f => f.endsWith('.js'));

for (const file of commandFiles) {
  const filePath = join(commandsPath, file);
  const command = await import(pathToFileURL(filePath).href);
  if ('data' in command) {
    commands.push(command.data.toJSON());
    console.log(`[Deploy] Queued: /${command.data.name}`);
  }
}

const rest = new REST().setToken(token);

try {
  console.log(`\n[Deploy] Registering ${commands.length} command(s)...`);

  let data;
  if (guildId) {
    data = await rest.put(Routes.applicationGuildCommands(clientId, guildId), { body: commands });
    console.log(`[Deploy] ✅ Registered ${data.length} command(s) to guild ${guildId} (instant)`);
  } else {
    data = await rest.put(Routes.applicationCommands(clientId), { body: commands });
    console.log(`[Deploy] ✅ Registered ${data.length} global command(s) (may take up to 1 hour to appear)`);
  }
} catch (error) {
  console.error('[Deploy] Failed:', error);
}
