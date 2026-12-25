import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, PermissionFlagsBits } from 'discord.js';
import { updateGuildSetting } from '../database.js';
import { hasSensitivePermissions } from '../utils/roles.js';

export async function runRolesAndConfig(interaction) {
  const name = interaction.commandName;
  if (!['config', 'role', 'rolepanel'].includes(name)) return false;

  if (name === 'config') {
    if (!interaction.memberPermissions.has(PermissionFlagsBits.ManageGuild)) return interaction.reply({ content: 'You need Manage Server permission.', ephemeral: true });
    const sub = interaction.options.getSubcommand();
    if (sub === 'logs' || sub === 'welcome' || sub === 'goodbye') {
      const channel = interaction.options.getChannel('channel', true);
      const column = { logs: 'log_channel_id', welcome: 'welcome_channel_id', goodbye: 'goodbye_channel_id' }[sub];
      await updateGuildSetting(interaction.guildId, column, channel.id);
      return interaction.reply({ content: `${sub[0].toUpperCase()}${sub.slice(1)} channel set to ${channel}.`, ephemeral: true });
    }
    if (sub === 'autorole') {
      const role = interaction.options.getRole('role', true);
      const botMember = interaction.guild.members.me;
      const actorMember = await interaction.guild.members.fetch(interaction.user.id);
      if (!botMember.permissions.has(PermissionFlagsBits.ManageRoles) || role.managed || role.id === interaction.guild.id || role.position >= botMember.roles.highest.position || role.position >= actorMember.roles.highest.position || hasSensitivePermissions(role)) {
        return interaction.reply({ content: 'I cannot use that autorole. Choose a regular, non-staff role below your highest role and the bot role.', ephemeral: true });
      }
      await updateGuildSetting(interaction.guildId, 'autorole_id', role.id);
      return interaction.reply({ content: `New members will receive ${role}.`, ephemeral: true });
    }
    if (sub === 'antispam') {
      const enabled = interaction.options.getBoolean('enabled', true);
      const limit = interaction.options.getInteger('limit') ?? 6;
      await updateGuildSetting(interaction.guildId, 'antispam_enabled', enabled);
      await updateGuildSetting(interaction.guildId, 'antispam_limit', limit);
      return interaction.reply({ content: `Anti-spam protection is now **${enabled ? 'enabled' : 'disabled'}**. Threshold: ${limit} messages per 7 seconds.`, ephemeral: true });
    }
  }

  if (name === 'role') {
    if (!interaction.memberPermissions.has(PermissionFlagsBits.ManageRoles)) return interaction.reply({ content: 'You need Manage Roles permission.', ephemeral: true });
    const sub = interaction.options.getSubcommand();
    const user = interaction.options.getUser('user', true);
    const member = await interaction.guild.members.fetch(user.id).catch(() => null);
    const role = interaction.options.getRole('role', true);
    if (!member) return interaction.reply({ content: 'That member is not in this server.', ephemeral: true });
    const botHighest = interaction.guild.members.me.roles.highest.position;
    const actorMember = await interaction.guild.members.fetch(interaction.user.id);
    const actorHighest = actorMember.roles.highest.position;
    if (!interaction.guild.members.me.permissions.has(PermissionFlagsBits.ManageRoles) || role.managed || role.position >= botHighest || (interaction.user.id !== interaction.guild.ownerId && role.position >= actorHighest)) {
      return interaction.reply({ content: 'Your highest role and the bot’s highest role must both be above the selected role.', ephemeral: true });
    }
    if (sub === 'add') {
      await member.roles.add(role, `Role added by ${interaction.user.tag}`);
      return interaction.reply({ content: `Added ${role} to **${user.tag}**.`, ephemeral: true });
    }
    await member.roles.remove(role, `Role removed by ${interaction.user.tag}`);
    return interaction.reply({ content: `Removed ${role} from **${user.tag}**.`, ephemeral: true });
  }

  if (name === 'rolepanel') {
    if (!interaction.memberPermissions.has(PermissionFlagsBits.ManageRoles)) return interaction.reply({ content: 'پێویستە مۆڵەتی Manage Roles هەبێت.', ephemeral: true });
    const roles = Array.from({ length: 20 }, (_, index) => interaction.options.getRole(`role${index + 1}`)).filter(Boolean);
    const uniqueRoles = [...new Map(roles.map(role => [role.id, role])).values()];
    if (!uniqueRoles.length) return interaction.reply({ content: 'لانیکەم ڕۆڵەکێ هەلبژێرە.', ephemeral: true });
    const actorMember = await interaction.guild.members.fetch(interaction.user.id);
    const botMember = interaction.guild.members.me;
    if (!botMember.permissions.has(PermissionFlagsBits.ManageRoles)) return interaction.reply({ content: 'بۆت پێویستی بە مۆڵەتی Manage Roles هەیە.', ephemeral: true });
    const invalid = uniqueRoles.find(role => role.managed || role.id === interaction.guild.id || role.position >= botMember.roles.highest.position || role.position >= actorMember.roles.highest.position || hasSensitivePermissions(role));
    if (invalid) return interaction.reply({ content: `ڕۆڵا ${invalid.name} ناتوانرێت ل پانێلا خۆ-ڕۆڵێ دا بکاربهێنرێت؛ ڕۆڵێن staff یان بەرز مەهەلبژێرە.`, ephemeral: true });
    const title = interaction.options.getString('title') || 'KRD.DEV • Role Selection';
    const description = interaction.options.getString('description') || 'دوگمەی ڕۆڵێ هەلبژێرە بۆ وەرگرتن یان ژێبرنێ.';
    const footer = interaction.options.getString('footer');
    const imageUrl = interaction.options.getString('image_url');
    if (imageUrl) { try { const parsed = new URL(imageUrl); if (parsed.protocol !== 'https:') throw new Error('https required'); } catch { return interaction.reply({ content: 'لینکا وێنەیێ پێویستە HTTPS بیت.', ephemeral: true }); } }
    const embed = new EmbedBuilder().setColor(0x5865F2).setTitle(title).setDescription(description);
    embed.setFooter({ text: footer || `KRD.DEV • ${uniqueRoles.length} ڕۆڵ` });
    if (imageUrl) embed.setThumbnail(imageUrl);
    const rows = [];
    for (let index = 0; index < uniqueRoles.length; index += 5) {
      rows.push(new ActionRowBuilder().addComponents(uniqueRoles.slice(index, index + 5).map(role => new ButtonBuilder().setCustomId(`role:toggle:${role.id}`).setLabel(role.name.slice(0, 80)).setStyle(ButtonStyle.Secondary))));
    }
    await interaction.channel.send({ embeds: [embed], components: rows });
    return interaction.reply({ content: `پانێلا ڕۆڵان ب ${uniqueRoles.length} ڕۆڵ دروست بوو.`, ephemeral: true });
  }

  return false;
}
