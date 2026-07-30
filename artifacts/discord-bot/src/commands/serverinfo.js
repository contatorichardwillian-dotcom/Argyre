import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';

export const data = new SlashCommandBuilder()
  .setName('serverinfo')
  .setDescription('Show information about this server');

export async function execute(interaction) {
  const guild = interaction.guild;
  if (!guild) {
    return interaction.reply({ content: 'This command can only be used in a server.', ephemeral: true });
  }

  const owner = await guild.fetchOwner();
  const totalMembers = guild.memberCount;
  const channels = guild.channels.cache;
  const textChannels = channels.filter(c => c.type === 0).size;
  const voiceChannels = channels.filter(c => c.type === 2).size;
  const roles = guild.roles.cache.size - 1; // exclude @everyone

  const embed = new EmbedBuilder()
    .setTitle(guild.name)
    .setColor(0x5865f2)
    .setThumbnail(guild.iconURL({ dynamic: true }))
    .addFields(
      { name: '👑 Owner', value: owner.user.username, inline: true },
      { name: '🆔 Server ID', value: guild.id, inline: true },
      { name: '📅 Created', value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:D>`, inline: true },
      { name: '👥 Members', value: `${totalMembers}`, inline: true },
      { name: '💬 Text Channels', value: `${textChannels}`, inline: true },
      { name: '🔊 Voice Channels', value: `${voiceChannels}`, inline: true },
      { name: '🏷️ Roles', value: `${roles}`, inline: true },
      { name: '💎 Boost Level', value: `Level ${guild.premiumTier}`, inline: true },
      { name: '🚀 Boosts', value: `${guild.premiumSubscriptionCount}`, inline: true },
    )
    .setTimestamp();

  await interaction.reply({ embeds: [embed] });
}
