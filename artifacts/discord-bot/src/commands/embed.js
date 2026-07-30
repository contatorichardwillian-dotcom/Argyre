import { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } from 'discord.js';

const DEFAULT_COLOR = 0x0e2e59;
const HEX_RE = /^#([0-9a-fA-F]{6})$$/;
const URL_RE = /^https?:\/\/.+/i;

function parseColor(hex) {
  if (!hex) return DEFAULT_COLOR;
  const match = hex.trim().match(HEX_RE);
  if (!match) return null;
  return parseInt(match[1], 16);
}

function isValidUrl(url) {
  if (!url) return true; // optional fields that were omitted are fine
  return URL_RE.test(url.trim());
}

export const data = new SlashCommandBuilder()
  .setName('embed')
  .setDescription('Send a formatted embed as the bot')
  .addStringOption(option =>
    option
      .setName('description')
      .setDescription('Main body text of the embed')
      .setRequired(true)
  )
  .addStringOption(option =>
    option
      .setName('title')
      .setDescription('Title of the embed')
      .setRequired(false)
  )
  .addStringOption(option =>
    option
      .setName('color')
      .setDescription('Border color in HEX format (e.g. #ff0000) — defaults to #0e2e59')
      .setRequired(false)
  )
  .addChannelOption(option =>
    option
      .setName('channel')
      .setDescription('Channel to send the embed in (defaults to current channel)')
      .setRequired(false)
  )
  .addStringOption(option =>
    option
      .setName('image')
      .setDescription('URL of a large image shown at the bottom of the embed')
      .setRequired(false)
  )
  .addStringOption(option =>
    option
      .setName('thumbnail')
      .setDescription('URL of a small thumbnail shown at the top-right of the embed')
      .setRequired(false)
  )
  .addStringOption(option =>
    option
      .setName('footer')
      .setDescription('Footer text shown at the bottom of the embed')
      .setRequired(false)
  )
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages);

export async function execute(interaction) {
  const description = interaction.options.getString('description');
  const title       = interaction.options.getString('title');
  const colorInput  = interaction.options.getString('color');
  const target      = interaction.options.getChannel('channel') ?? interaction.channel;
  const imageUrl    = interaction.options.getString('image');
  const thumbUrl    = interaction.options.getString('thumbnail');
  const footer      = interaction.options.getString('footer');

  // Validate color
  const color = parseColor(colorInput);
  if (color === null) {
    return interaction.reply({
      content: `❌ Invalid HEX color \`${colorInput}\`. Use the format \`#rrggbb\` (e.g. \`#ff0000\`).`,
      ephemeral: true,
    });
  }

  // Validate image URL
  if (imageUrl && !isValidUrl(imageUrl)) {
    return interaction.reply({
      content: `❌ Invalid image URL \`${imageUrl}\`. It must start with \`http://\` or \`https://\`.`,
      ephemeral: true,
    });
  }

  // Validate thumbnail URL
  if (thumbUrl && !isValidUrl(thumbUrl)) {
    return interaction.reply({
      content: `❌ Invalid thumbnail URL \`${thumbUrl}\`. It must start with \`http://\` or \`https://\`.`,
      ephemeral: true,
    });
  }

  const embed = new EmbedBuilder()
    .setDescription(description)
    .setColor(color);

  if (title)    embed.setTitle(title);
  if (imageUrl) embed.setImage(imageUrl.trim());
  if (thumbUrl) embed.setThumbnail(thumbUrl.trim());
  if (footer)   embed.setFooter({ text: footer });

  await target.send({ embeds: [embed] });

  await interaction.reply({
    content: `✅ Embed sent in ${target}.`,
    ephemeral: true,
  });
}
