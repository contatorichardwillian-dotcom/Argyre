import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';

export const data = new SlashCommandBuilder()
  .setName('purge')
  .setDescription('Bulk-delete recent messages in this channel')
  .addIntegerOption(option =>
    option
      .setName('amount')
      .setDescription('Number of messages to delete (1–100)')
      .setRequired(true)
      .setMinValue(1)
      .setMaxValue(100)
  )
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages);

export async function execute(interaction) {
  const amount = interaction.options.getInteger('amount');

  // Guard: bot must have Manage Messages in this channel
  const botMember = interaction.guild?.members.me;
  if (!botMember?.permissionsIn(interaction.channel).has(PermissionFlagsBits.ManageMessages)) {
    return interaction.reply({
      content: '❌ I need the **Manage Messages** permission in this channel to delete messages.',
      ephemeral: true,
    });
  }

  // discord.js enforces 1-100 via setMinValue/setMaxValue, but guard anyway
  if (amount < 1 || amount > 100) {
    return interaction.reply({
      content: '❌ Amount must be between **1** and **100**.',
      ephemeral: true,
    });
  }

  let deleted;
  try {
    deleted = await interaction.channel.bulkDelete(amount, true); // true = skip messages older than 14 days
  } catch (error) {
    console.error('[purge] bulkDelete failed:', error);
    return interaction.reply({
      content: '❌ Failed to delete messages. This can happen if all selected messages are older than 14 days (Discord API limitation).',
      ephemeral: true,
    });
  }

  const count = deleted.size;
  const skipped = amount - count;
  let reply = `✅ Deleted **${count}** message${count !== 1 ? 's' : ''}.`;
  if (skipped > 0) {
    reply += ` (${skipped} skipped — messages older than 14 days cannot be bulk-deleted.)`;
  }

  await interaction.reply({ content: reply, ephemeral: true });
}
