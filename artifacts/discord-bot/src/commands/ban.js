import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';

export const data = new SlashCommandBuilder()
  .setName('ban')
  .setDescription('Ban a member from the server')
  .addUserOption(option =>
    option
      .setName('user')
      .setDescription('The member to ban')
      .setRequired(true)
  )
  .addStringOption(option =>
    option
      .setName('reason')
      .setDescription('Reason for the ban (shown in audit log and DM)')
      .setRequired(false)
  )
  .addIntegerOption(option =>
    option
      .setName('delete_messages')
      .setDescription('Days of message history to delete (0–7, default 0)')
      .setRequired(false)
      .setMinValue(0)
      .setMaxValue(7)
  )
  .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers);

export async function execute(interaction) {
  const targetUser     = interaction.options.getUser('user');
  const reason         = interaction.options.getString('reason') ?? 'No reason provided';
  const deleteDays     = interaction.options.getInteger('delete_messages') ?? 0;

  // Prevent self-ban
  if (targetUser.id === interaction.user.id) {
    return interaction.reply({
      content: '❌ You cannot ban yourself.',
      ephemeral: true,
    });
  }

  // Bot permission check
  const botMember = interaction.guild.members.me;
  if (!botMember.permissions.has(PermissionFlagsBits.BanMembers)) {
    return interaction.reply({
      content: '❌ I need the **Ban Members** permission to ban users.',
      ephemeral: true,
    });
  }

  // Fetch guild member (may not be in the server — ban still works via user ID)
  const target = await interaction.guild.members.fetch(targetUser.id).catch(() => null);

  if (target) {
    // Prevent banning administrators
    if (target.permissions.has(PermissionFlagsBits.Administrator)) {
      return interaction.reply({
        content: `❌ **${target.user.username}** is an administrator and cannot be banned.`,
        ephemeral: true,
      });
    }

    // Prevent banning members whose highest role is >= bot's highest role
    if (target.roles.highest.position >= botMember.roles.highest.position) {
      return interaction.reply({
        content: `❌ I cannot ban **${target.user.username}** — their highest role is equal to or above mine.`,
        ephemeral: true,
      });
    }

    // Prevent moderators from banning members with a higher or equal role
    const moderator = interaction.guild.members.cache.get(interaction.user.id);
    if (
      moderator &&
      target.roles.highest.position >= moderator.roles.highest.position &&
      interaction.guild.ownerId !== interaction.user.id
    ) {
      return interaction.reply({
        content: `❌ You cannot ban **${target.user.username}** — their highest role is equal to or above yours.`,
        ephemeral: true,
      });
    }

    // Attempt to DM the user before banning
    try {
      await target.send(
        `⛔ You have been **banned** from **${interaction.guild.name}**.\n> **Reason:** ${reason}`
      );
    } catch {
      // DMs may be closed — silently continue
    }
  }

  // Execute the ban
  try {
    await interaction.guild.members.ban(targetUser.id, {
      reason,
      deleteMessageSeconds: deleteDays * 86400,
    });
  } catch (error) {
    console.error(`[ban] Failed to ban ${targetUser.tag}:`, error);
    return interaction.reply({
      content: `❌ Failed to ban **${targetUser.username}**. Check my role position and permissions.`,
      ephemeral: true,
    });
  }

  console.log(
    `[ban] ${interaction.user.tag} banned ${targetUser.tag} | Reason: ${reason} | Delete history: ${deleteDays}d | Guild: ${interaction.guild.name}`
  );

  const deleteNote = deleteDays > 0 ? ` (last ${deleteDays} day${deleteDays !== 1 ? 's' : ''} of messages deleted)` : '';
  await interaction.reply({
    content: `✅ **${targetUser.username}** has been banned.\n> **Reason:** ${reason}${deleteNote}`,
    ephemeral: true,
  });
}
