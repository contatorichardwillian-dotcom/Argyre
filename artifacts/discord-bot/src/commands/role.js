import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';

export const data = new SlashCommandBuilder()
  .setName('role')
  .setDescription('Add or remove a role from a member')
  .addSubcommand(sub =>
    sub
      .setName('add')
      .setDescription('Assign a role to a member')
      .addUserOption(option =>
        option.setName('user').setDescription('The member to assign the role to').setRequired(true)
      )
      .addRoleOption(option =>
        option.setName('role').setDescription('The role to assign').setRequired(true)
      )
  )
  .addSubcommand(sub =>
    sub
      .setName('remove')
      .setDescription('Remove a role from a member')
      .addUserOption(option =>
        option.setName('user').setDescription('The member to remove the role from').setRequired(true)
      )
      .addRoleOption(option =>
        option.setName('role').setDescription('The role to remove').setRequired(true)
      )
  )
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles);

export async function execute(interaction) {
  const subcommand = interaction.options.getSubcommand();
  const targetUser = interaction.options.getUser('user');
  const role       = interaction.options.getRole('role');
  const action     = subcommand === 'add' ? 'add' : 'remove';

  // Prevent modifying own roles
  if (targetUser.id === interaction.user.id) {
    return interaction.reply({
      content: '❌ You cannot modify your own roles.',
      ephemeral: true,
    });
  }

  // Bot permission check
  const botMember = interaction.guild.members.me;
  if (!botMember.permissions.has(PermissionFlagsBits.ManageRoles)) {
    return interaction.reply({
      content: '❌ I need the **Manage Roles** permission to modify roles.',
      ephemeral: true,
    });
  }

  // Prevent managing @everyone
  if (role.id === interaction.guild.id) {
    return interaction.reply({
      content: '❌ The **@everyone** role cannot be assigned or removed.',
      ephemeral: true,
    });
  }

  // Prevent managing managed/integration roles (e.g. bot roles, booster role)
  if (role.managed) {
    return interaction.reply({
      content: `❌ **@${role.name}** is a managed role (integration or bot role) and cannot be modified.`,
      ephemeral: true,
    });
  }

  // Prevent acting on roles at or above the bot's highest role
  if (role.position >= botMember.roles.highest.position) {
    return interaction.reply({
      content: `❌ I cannot manage **@${role.name}** — it is equal to or above my highest role.`,
      ephemeral: true,
    });
  }

  // Fetch target guild member
  const target = await interaction.guild.members.fetch(targetUser.id).catch(() => null);
  if (!target) {
    return interaction.reply({
      content: `❌ **${targetUser.username}** is not in this server.`,
      ephemeral: true,
    });
  }

  // Prevent modifying the server owner's roles
  if (target.id === interaction.guild.ownerId) {
    return interaction.reply({
      content: `❌ You cannot modify the server owner's roles.`,
      ephemeral: true,
    });
  }

  // Execute the role change
  try {
    if (action === 'add') {
      if (target.roles.cache.has(role.id)) {
        return interaction.reply({
          content: `❌ **${target.user.username}** already has the **@${role.name}** role.`,
          ephemeral: true,
        });
      }
      await target.roles.add(role, `Role added by ${interaction.user.tag}`);
    } else {
      if (!target.roles.cache.has(role.id)) {
        return interaction.reply({
          content: `❌ **${target.user.username}** does not have the **@${role.name}** role.`,
          ephemeral: true,
        });
      }
      await target.roles.remove(role, `Role removed by ${interaction.user.tag}`);
    }
  } catch (error) {
    console.error(`[role] Failed to ${action} role ${role.name} for ${target.user.tag}:`, error);
    return interaction.reply({
      content: `❌ Failed to ${action} **@${role.name}**. Check my role position and permissions.`,
      ephemeral: true,
    });
  }

  const verb = action === 'add' ? 'given' : 'removed from';
  console.log(
    `[role] ${interaction.user.tag} ${action === 'add' ? 'added' : 'removed'} @${role.name} ${action === 'add' ? 'to' : 'from'} ${target.user.tag} | Guild: ${interaction.guild.name}`
  );

  await interaction.reply({
    content: `✅ **@${role.name}** has been ${verb} **${target.user.username}**.`,
    ephemeral: true,
  });
}
