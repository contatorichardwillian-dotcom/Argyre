import { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } from 'discord.js';
import { addWarning, removeWarning, getWarnings, countWarnings } from '../lib/warningStore.js';

export const data = new SlashCommandBuilder()
  .setName('warn')
  .setDescription('Manage member warnings')
  .addSubcommand(sub =>
    sub
      .setName('add')
      .setDescription('Issue a warning to a member')
      .addUserOption(o =>
        o.setName('user').setDescription('The member to warn').setRequired(true)
      )
      .addStringOption(o =>
        o.setName('reason').setDescription('Reason for the warning').setRequired(true)
      )
  )
  .addSubcommand(sub =>
    sub
      .setName('remove')
      .setDescription('Remove a warning by its ID')
      .addStringOption(o =>
        o.setName('id').setDescription('Warning ID (from /warn list)').setRequired(true)
      )
  )
  .addSubcommand(sub =>
    sub
      .setName('list')
      .setDescription('List all warnings for a member')
      .addUserOption(o =>
        o.setName('user').setDescription('The member to look up').setRequired(true)
      )
  )
  .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers);

// ─── /warn add ────────────────────────────────────────────────────────────────

async function handleAdd(interaction) {
  const targetUser = interaction.options.getUser('user');
  const reason     = interaction.options.getString('reason');

  if (targetUser.id === interaction.user.id) {
    return interaction.reply({ content: '❌ You cannot warn yourself.', ephemeral: true });
  }
  if (targetUser.bot) {
    return interaction.reply({ content: '❌ Bots cannot be warned.', ephemeral: true });
  }

  const botMember = interaction.guild.members.me;
  if (!botMember.permissions.has(PermissionFlagsBits.ModerateMembers)) {
    return interaction.reply({
      content: '❌ I need the **Moderate Members** permission to issue warnings.',
      ephemeral: true,
    });
  }

  const target = await interaction.guild.members.fetch(targetUser.id).catch(() => null);
  if (target) {
    if (target.permissions.has(PermissionFlagsBits.Administrator)) {
      return interaction.reply({
        content: `❌ **${target.user.username}** is an administrator and cannot be warned.`,
        ephemeral: true,
      });
    }
    if (target.roles.highest.position >= botMember.roles.highest.position) {
      return interaction.reply({
        content: `❌ I cannot warn **${target.user.username}** — their highest role is equal to or above mine.`,
        ephemeral: true,
      });
    }
  }

  const entry = addWarning({
    userId:      targetUser.id,
    moderatorId: interaction.user.id,
    reason,
    guildId:     interaction.guild.id,
  });

  const total = countWarnings(targetUser.id, interaction.guild.id);

  console.log(
    `[warn:add] ${interaction.user.tag} warned ${targetUser.tag} (warning #${total}) | Reason: ${reason} | Guild: ${interaction.guild.name} | ID: ${entry.id}`
  );

  await interaction.reply({
    content: `⚠️ **${targetUser.username}** has been warned (warning **#${total}** in this server).\n> **Reason:** ${reason}\n> **ID:** \`${entry.id}\``,
  });
}

// ─── /warn remove ────────────────────────────────────────────────────────────

async function handleRemove(interaction) {
  const warningId = interaction.options.getString('id').trim();

  const removed = removeWarning(warningId);
  if (!removed) {
    return interaction.reply({
      content: `❌ No warning found with ID \`${warningId}\`. Use \`/warn list\` to find valid IDs.`,
      ephemeral: true,
    });
  }

  console.log(
    `[warn:remove] ${interaction.user.tag} removed warning ${removed.id} for user ${removed.userId} | Guild: ${interaction.guild.name}`
  );

  await interaction.reply({
    content: `✅ Warning \`${removed.id}\` has been removed.`,
  });
}

// ─── /warn list ──────────────────────────────────────────────────────────────

async function handleList(interaction) {
  const targetUser = interaction.options.getUser('user');
  const warnings   = getWarnings(targetUser.id, interaction.guild.id);

  if (warnings.length === 0) {
    return interaction.reply({
      content: `✅ **${targetUser.username}** has no warnings in this server.`,
      ephemeral: true,
    });
  }

  const embed = new EmbedBuilder()
    .setTitle(`⚠️ Warnings — ${targetUser.username}`)
    .setColor(0xf0a500)
    .setThumbnail(targetUser.displayAvatarURL({ dynamic: true }))
    .setFooter({ text: `${warnings.length} warning${warnings.length !== 1 ? 's' : ''} total` })
    .setTimestamp();

  // Show the 10 most recent warnings to stay within embed limits
  const recent = warnings.slice(-10).reverse();
  for (const w of recent) {
    const ts = Math.floor(new Date(w.createdAt).getTime() / 1000);
    embed.addFields({
      name: `ID: \`${w.id}\``,
      value: `**Reason:** ${w.reason}\n**Moderator:** <@${w.moderatorId}> • <t:${ts}:D>`,
      inline: false,
    });
  }

  if (warnings.length > 10) {
    embed.setDescription(`Showing the 10 most recent of ${warnings.length} warnings.`);
  }

  await interaction.reply({ embeds: [embed], ephemeral: true });
}

// ─── Router ──────────────────────────────────────────────────────────────────

export async function execute(interaction) {
  const sub = interaction.options.getSubcommand();
  if (sub === 'add')    return handleAdd(interaction);
  if (sub === 'remove') return handleRemove(interaction);
  if (sub === 'list')   return handleList(interaction);
}
