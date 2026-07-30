import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';

export const data = new SlashCommandBuilder()
  .setName('help')
  .setDescription('Show all available commands');

export async function execute(interaction) {
  const commands = interaction.client.commands;

  const embed = new EmbedBuilder()
    .setTitle('📖 Available Commands')
    .setColor(0x5865f2)
    .setDescription('Here are all the commands you can use:')
    .setTimestamp()
    .setFooter({ text: `Requested by ${interaction.user.username}` });

  for (const [, command] of commands) {
    embed.addFields({
      name: `/${command.data.name}`,
      value: command.data.description,
      inline: false,
    });
  }

  await interaction.reply({ embeds: [embed], ephemeral: true });
}
