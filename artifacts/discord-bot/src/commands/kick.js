import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';

export const data = new SlashCommandBuilder()
  .setName('kick')
  .setDescription('Kick a member from the server')
  .addUserOption(option =>
    option
      .setName('user')
      .setDescription('The member to kick')
      .setRequired(true)
  )
  .addStringOption(option =>
    option
      .setName('reason')
      .setDescription('Reason for the kick (shown in audit log and DM)')
      .setRequired(false)
  )
  .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers);

export async function execute(interaction) {
  const targetUser = interaction.options.getUser('user');
  const reason     = interaction.options.getString('reason') ?? 'No reason provided';

  // Prevent self-kick
  if (targetUser.id === interaction.user.id) {
    return interaction.reply({
      content: '❌ You cannot kick yourself.',
      ephemeral: true,
    });
  }

  // Bot permission check
  const botMember = interaction.guild.members.me;
  if (!botMember.permissions.has(PermissionFlagsBits.KickMembers)) {
    return interaction.reply({
      content: '❌ I need the **Kick Members** permission to kick members.',
      ephemeral: true,
    });
  }

  // Fetch the guild member — must be in the server to be kicked
  const target = await interaction.guild.members.fetch(targetUser.id).catch(() => null);
  if (!target) {
    return interaction.reply({
      content: `❌ **${targetUser.username}** is not in this server.`,
      ephemeral: true,
    });
  }

  // Prevent kicking administrators
  if (target.permissions.has(PermissionFlagsBits.Administrator)) {
    return interaction.reply({
      content: `❌ **${target.user.username}** is an administrator and cannot be kicked.`,
      ephemeral: true,
    });
  }

  // Prevent kicking members whose highest role is >= bot's highest role
  if (target.roles.highest.position >= botMember.roles.highest.position) {
    return interaction.reply({
      content: `❌ I cannot kick **${target.user.username}** — their highest role is equal to or above mine.`,
      ephemeral: true,
    });
  }

  // Prevent moderators from kicking members with a higher or equal role
  const moderator = interaction.guild.members.cache.get(interaction.user.id);
  if (
    moderator &&
    target.roles.highest.position >= moderator.roles.highest.position &&
    interaction.guild.ownerId !== interaction.user.id
  ) {
    return interaction.reply({
      content: `❌ You cannot kick **${target.user.username}** — their highest role is equal to or above yours.`,
      ephemeral: true,
    });
  }

  // Attempt to DM the user before kicking
  try {
    await target.send(
      `👢 You have been **kicked** from **${interaction.guild.name}**.\n> **Reason:** ${reason}`
    );
  } catch {
    // DMs may be closed — silently continue
  }

  // Execute the kick
  try {
    await target.kick(reason);
  } catch (error) {
    console.error(`[kick] Failed to kick ${target.user.tag}:`, error);
    return interaction.reply({
      content: `❌ Failed to kick **${target.user.username}**. Check my role position and permissions.`,
      ephemeral: true,
    });
  }

  console.log(
    `[kick] ${interaction.user.tag} kicked ${target.user.tag} | Reason: ${reason} | Guild: ${interaction.guild.name}`
  );

  await interaction.reply({
    content: `✅ **${target.user.username}** has been kicked.\n> **Reason:** ${reason}`,
    ephemeral: true,
  });
}
