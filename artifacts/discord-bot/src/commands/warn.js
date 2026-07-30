import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import { addWarning, countWarnings } from '../lib/warningStore.js';

export const data = new SlashCommandBuilder()
  .setName('warn')
  .setDescription('Issue a warning to a member')
  .addUserOption(option =>
    option
      .setName('user')
      .setDescription('The member to warn')
      .setRequired(true)
  )
  .addStringOption(option =>
    option
      .setName('reason')
      .setDescription('Reason for the warning')
      .setRequired(true)
  )
  .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers);

export async function execute(interaction) {
  const targetUser = interaction.options.getUser('user');
  const reason     = interaction.options.getString('reason');

  // Prevent warning yourself
  if (targetUser.id === interaction.user.id) {
    return interaction.reply({
      content: '❌ You cannot warn yourself.',
      ephemeral: true,
    });
  }

  // Prevent warning bots
  if (targetUser.bot) {
    return interaction.reply({
      content: '❌ Bots cannot be warned.',
      ephemeral: true,
    });
  }

  // Bot permission check
  const botMember = interaction.guild.members.me;
  if (!botMember.permissions.has(PermissionFlagsBits.ModerateMembers)) {
    return interaction.reply({
      content: '❌ I need the **Moderate Members** permission to issue warnings.',
      ephemeral: true,
    });
  }

  // Fetch the guild member for role checks
  const target = await interaction.guild.members.fetch(targetUser.id).catch(() => null);

  if (target) {
    // Prevent warning administrators
    if (target.permissions.has(PermissionFlagsBits.Administrator)) {
      return interaction.reply({
        content: `❌ **${target.user.username}** is an administrator and cannot be warned.`,
        ephemeral: true,
      });
    }

    // Prevent warning members whose highest role is >= bot's highest role
    if (target.roles.highest.position >= botMember.roles.highest.position) {
      return interaction.reply({
        content: `❌ I cannot warn **${target.user.username}** — their highest role is equal to or above mine.`,
        ephemeral: true,
      });
    }
  }

  // Persist the warning
  const entry = addWarning({
    userId:      targetUser.id,
    moderatorId: interaction.user.id,
    reason,
    guildId:     interaction.guild.id,
  });

  const total = countWarnings(targetUser.id, interaction.guild.id);

  console.log(
    `[warn] ${interaction.user.tag} warned ${targetUser.tag} (warning #${total}) | Reason: ${reason} | Guild: ${interaction.guild.name} | ID: ${entry.id}`
  );

  await interaction.reply({
    content: `✅ **${targetUser.username}** has been warned (warning **#${total}** in this server).\n> **Reason:** ${reason}`,
    ephemeral: true,
  });
}
