import { Events, ActivityType } from 'discord.js';

export const name = Events.ClientReady;
export const once = true;

export async function execute(client) {
  console.log(`[Bot] Logged in as ${client.user.tag}`);
  console.log(`[Bot] Serving ${client.guilds.cache.size} server(s)`);

  client.user.setPresence({
    activities: [{ name: '/help', type: ActivityType.Listening }],
    status: 'online',
  });
}
