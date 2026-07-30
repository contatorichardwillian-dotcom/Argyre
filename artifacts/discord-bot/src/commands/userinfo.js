import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';

export const data = new SlashCommandBuilder()
  .setName('userinfo')
  .setDescription('Show information about a user')
  .addUserOption(option =>
    option
      .setName('user')
      .setDescription('The user to look up (defaults to yourself)')
      .setRequired(false)
  );

export async function execute(interaction) {
  const target = interaction.options.getUser('user') ?? interaction.user;
  const member = interaction.guild?.members.cache.get(target.id);

  const embed = new EmbedBuilder()
    .setTitle(target.username)
    .setThumbnail(target.displayAvatarURL({ dynamic: true, size: 256 }))
    .setColor(member?.displayColor ?? 0x5865f2)
    .addFields(
      { name: '🆔 User ID', value: target.id, inline: true },
      { name: '🤖 Bot', value: target.bot ? 'Yes' : 'No', inline: true },
      { name: '📅 Account Created', value: `<t:${Math.floor(target.createdTimestamp / 1000)}:D>`, inline: false },
    );

  if (member) {
    embed.addFields(
      { name: '📥 Joined Server', value: `<t:${Math.floor(member.joinedTimestamp / 1000)}:D>`, inline: true },
      { name: '🎭 Highest Role', value: member.roles.highest.toString(), inline: true },
      { name: '🏷️ Nickname', value: member.nickname ?? 'None', inline: true },
    );
  }

  embed.setTimestamp().setFooter({ text: `Requested by ${interaction.user.username}` });

  await interaction.reply({ embeds: [embed] });
}
