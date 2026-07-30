import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';

// Maximum Discord allows: 28 days
const MAX_MS = 28 * 24 * 60 * 60 * 1000;

const UNIT_MAP = {
  s: 1_000,
  m: 60_000,
  h: 3_600_000,
  d: 86_400_000,
};

/**
 * Parse a duration string such as "10m", "1h", "2d" into milliseconds.
 * Returns null if the format is invalid or out of range.
 */
function parseDuration(input) {
  const match = input.trim().match(/^(\d+)(s|m|h|d)$/i);
  if (!match) return null;

  const value = parseInt(match[1], 10);
  const unit  = match[2].toLowerCase();
  if (value <= 0) return null;

  const ms = value * UNIT_MAP[unit];
  if (ms < 1_000 || ms > MAX_MS) return null;
  return ms;
}

/** Format milliseconds into a human-readable string for confirmations. */
function formatDuration(ms) {
  const d = Math.floor(ms / 86_400_000);
  const h = Math.floor((ms % 86_400_000) / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  const s = Math.floor((ms % 60_000) / 1_000);
  const parts = [];
  if (d) parts.push(`${d}d`);
  if (h) parts.push(`${h}h`);
  if (m) parts.push(`${m}m`);
  if (s) parts.push(`${s}s`);
  return parts.join(' ');
}

export const data = new SlashCommandBuilder()
  .setName('timeout')
  .setDescription('Put a member in timeout')
  .addUserOption(option =>
    option
      .setName('user')
      .setDescription('The member to time out')
      .setRequired(true)
  )
  .addStringOption(option =>
    option
      .setName('duration')
      .setDescription('How long (e.g. 10m, 1h, 1d, 7d — max 28d)')
      .setRequired(true)
  )
  .addStringOption(option =>
    option
      .setName('reason')
      .setDescription('Reason for the timeout (shown in audit log)')
      .setRequired(false)
  )
  .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers);

export async function execute(interaction) {
  const targetUser = interaction.options.getUser('user');
  const durationInput = interaction.options.getString('duration');
  const reason = interaction.options.getString('reason') ?? 'No reason provided';

  // Parse and validate duration
  const durationMs = parseDuration(durationInput);
  if (durationMs === null) {
    return interaction.reply({
      content:
        `❌ Invalid duration \`${durationInput}\`. Use a number followed by \`s\`, \`m\`, \`h\`, or \`d\` (e.g. \`10m\`, \`1h\`, \`7d\`). Maximum is \`28d\`.`,
      ephemeral: true,
    });
  }

  // Fetch the guild member
  const target = await interaction.guild?.members.fetch(targetUser.id).catch(() => null);
  if (!target) {
    return interaction.reply({
      content: `❌ Could not find **${targetUser.username}** in this server.`,
      ephemeral: true,
    });
  }

  // Prevent timing out bots
  if (target.user.bot) {
    return interaction.reply({
      content: `❌ Bots cannot be timed out.`,
      ephemeral: true,
    });
  }

  // Prevent timing out administrators
  if (target.permissions.has(PermissionFlagsBits.Administrator)) {
    return interaction.reply({
      content: `❌ **${target.user.username}** is an administrator and cannot be timed out.`,
      ephemeral: true,
    });
  }

  // Prevent timing out members whose highest role is above or equal to the bot's
  const botMember = interaction.guild.members.me;
  if (!botMember.permissions.has(PermissionFlagsBits.ModerateMembers)) {
    return interaction.reply({
      content: `❌ I need the **Moderate Members** permission to time out members.`,
      ephemeral: true,
    });
  }

  if (target.roles.highest.position >= botMember.roles.highest.position) {
    return interaction.reply({
      content: `❌ I cannot time out **${target.user.username}** — their highest role is equal to or above mine.`,
      ephemeral: true,
    });
  }

  // Prevent moderators from timing out members with a higher or equal role
  const moderator = interaction.guild.members.cache.get(interaction.user.id);
  if (
    moderator &&
    target.roles.highest.position >= moderator.roles.highest.position &&
    interaction.guild.ownerId !== interaction.user.id
  ) {
    return interaction.reply({
      content: `❌ You cannot time out **${target.user.username}** — their highest role is equal to or above yours.`,
      ephemeral: true,
    });
  }

  // Apply the timeout
  try {
    await target.timeout(durationMs, reason);
  } catch (error) {
    console.error(`[timeout] Failed to time out ${target.user.tag}:`, error);
    return interaction.reply({
      content: `❌ Failed to time out **${target.user.username}**. Check my role position and permissions.`,
      ephemeral: true,
    });
  }

  const humanDuration = formatDuration(durationMs);
  const until = `<t:${Math.floor((Date.now() + durationMs) / 1000)}:R>`;

  console.log(
    `[timeout] ${interaction.user.tag} timed out ${target.user.tag} for ${humanDuration} | Reason: ${reason} | Guild: ${interaction.guild.name}`
  );

  await interaction.reply({
    content:
      `✅ **${target.user.username}** has been timed out for **${humanDuration}** (expires ${until}).\n> **Reason:** ${reason}`,
    ephemeral: true,
  });
}
