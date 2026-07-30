import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';

export const data = new SlashCommandBuilder()
  .setName('untimeout')
  .setDescription('Remove an active timeout from a member')
  .addUserOption(option =>
    option
      .setName('user')
      .setDescription('The member to remove the timeout from')
      .setRequired(true)
  )
  .addStringOption(option =>
    option
      .setName('reason')
      .setDescription('Reason for removing the timeout (shown in audit log)')
      .setRequired(false)
  )
  .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers);

export async function execute(interaction) {
  const targetUser = interaction.options.getUser('user');
  const reason     = interaction.options.getString('reason') ?? 'No reason provided';

  // Bot permission check
  const botMember = interaction.guild.members.me;
  if (!botMember.permissions.has(PermissionFlagsBits.ModerateMembers)) {
    return interaction.reply({
      content: '❌ I need the **Moderate Members** permission to remove timeouts.',
      ephemeral: true,
    });
  }

  // Fetch the guild member
  const target = await interaction.guild.members.fetch(targetUser.id).catch(() => null);
  if (!target) {
    return interaction.reply({
      content: `❌ **${targetUser.username}** is not in this server.`,
      ephemeral: true,
    });
  }

  // Confirm the member is actually timed out
  if (!target.communicationDisabledUntil || target.communicationDisabledUntil <= new Date()) {
    return interaction.reply({
      content: `❌ **${target.user.username}** does not have an active timeout.`,
      ephemeral: true,
    });
  }

  // Role hierarchy: bot cannot act on members at or above its highest role
  if (target.roles.highest.position >= botMember.roles.highest.position) {
    return interaction.reply({
      content: `❌ I cannot remove the timeout from **${target.user.username}** — their highest role is equal to or above mine.`,
      ephemeral: true,
    });
  }

  // Role hierarchy: moderator cannot act on members at or above their own highest role
  const moderator = interaction.guild.members.cache.get(interaction.user.id);
  if (
    moderator &&
    target.roles.highest.position >= moderator.roles.highest.position &&
    interaction.guild.ownerId !== interaction.user.id
  ) {
    return interaction.reply({
      content: `❌ You cannot remove the timeout from **${target.user.username}** — their highest role is equal to or above yours.`,
      ephemeral: true,
    });
  }

  // Remove the timeout by setting communicationDisabledUntil to null
  try {
    await target.timeout(null, reason);
  } catch (error) {
    console.error(`[untimeout] Failed to remove timeout for ${target.user.tag}:`, error);
    return interaction.reply({
      content: `❌ Failed to remove timeout from **${target.user.username}**. Check my role position and permissions.`,
      ephemeral: true,
    });
  }

  console.log(
    `[untimeout] ${interaction.user.tag} removed timeout from ${target.user.tag} | Reason: ${reason} | Guild: ${interaction.guild.name}`
  );

  await interaction.reply({
    content: `✅ Timeout removed from **${target.user.username}**.\n> **Reason:** ${reason}`,
  });
}
