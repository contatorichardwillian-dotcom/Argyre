import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';

export const data = new SlashCommandBuilder()
  .setName('say')
  .setDescription('Send a message as the bot')
  .addStringOption(option =>
    option
      .setName('message')
      .setDescription('The message to send')
      .setRequired(true)
  )
  .addChannelOption(option =>
    option
      .setName('channel')
      .setDescription('Channel to send the message in (defaults to current channel)')
      .setRequired(false)
  )
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages);

export async function execute(interaction) {
  const message = interaction.options.getString('message');
  const target = interaction.options.getChannel('channel') ?? interaction.channel;

  await target.send(message);

  await interaction.reply({
    content: `✅ Message sent in ${target}.`,
    ephemeral: true,
  });
}
