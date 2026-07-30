import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';

export const data = new SlashCommandBuilder()
  .setName('unban')
  .setDescription('Unban a user from the server')
  .addStringOption(option =>
    option
      .setName('user_id')
      .setDescription('The Discord user ID of the banned user')
      .setRequired(true)
  )
  .addStringOption(option =>
    option
      .setName('reason')
      .setDescription('Reason for the unban (shown in audit log)')
      .setRequired(false)
  )
  .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers);

export async function execute(interaction) {
  const userId = interaction.options.getString('user_id').trim();
  const reason = interaction.options.getString('reason') ?? 'No reason provided';

  // Validate the user ID looks like a snowflake
  if (!/^\d{17,20}$/.test(userId)) {
    return interaction.reply({
      content: `❌ \`${userId}\` is not a valid Discord user ID. It must be a 17–20 digit number.`,
      ephemeral: true,
    });
  }

  // Bot permission check
  const botMember = interaction.guild.members.me;
  if (!botMember.permissions.has(PermissionFlagsBits.BanMembers)) {
    return interaction.reply({
      content: '❌ I need the **Ban Members** permission to unban users.',
      ephemeral: true,
    });
  }

  // Confirm the user is actually banned
  const banEntry = await interaction.guild.bans.fetch(userId).catch(() => null);
  if (!banEntry) {
    return interaction.reply({
      content: `❌ No active ban found for user ID \`${userId}\`.`,
      ephemeral: true,
    });
  }

  // Execute the unban
  try {
    await interaction.guild.members.unban(userId, reason);
  } catch (error) {
    console.error(`[unban] Failed to unban ${userId}:`, error);
    return interaction.reply({
      content: `❌ Failed to unban user \`${userId}\`. Check my permissions.`,
      ephemeral: true,
    });
  }

  const username = banEntry.user?.username ?? userId;
  console.log(
    `[unban] ${interaction.user.tag} unbanned ${banEntry.user?.tag ?? userId} | Reason: ${reason} | Guild: ${interaction.guild.name}`
  );

  await interaction.reply({
    content: `✅ **${username}** (\`${userId}\`) has been unbanned.\n> **Reason:** ${reason}`,
  });
}
