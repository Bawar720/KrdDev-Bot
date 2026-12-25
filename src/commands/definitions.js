import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType,
} from 'discord.js';

const commands = [
  new SlashCommandBuilder().setName('ping').setDescription('خێرایا وەڵاما بۆتێ بپشکنە.'),
  new SlashCommandBuilder().setName('help').setDescription('فەرمانێن بۆتا KRD.DEV ببینە.'),
  new SlashCommandBuilder().setName('serverinfo').setDescription('زانیاریێن ڤێ سێرڤەرێ ببینە.'),
  new SlashCommandBuilder().setName('userinfo').setDescription('زانیاریێن ئەندامەکێ ببینە.')
    .addUserOption(o => o.setName('user').setDescription('ئەندامێ بۆ پشکنینێ.')),

  new SlashCommandBuilder().setName('ban').setDescription('ئەندامەکێ ژ ڤێ سێرڤەرێ دووربخە.')
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
    .addUserOption(o => o.setName('user').setDescription('ئەندامێ بۆ دوورخستنێ.').setRequired(true))
    .addStringOption(o => o.setName('reason').setDescription('ئەگەرێ دوورخستنێ.').setMaxLength(500))
    .addIntegerOption(o => o.setName('delete_days').setDescription('مێژوویا پەیامێن دوماهی ژێببە (0–7 ڕۆژ).').setMinValue(0).setMaxValue(7)),
  new SlashCommandBuilder().setName('kick').setDescription('ئەندامەکێ ژ ڤێ سێرڤەرێ دەربکە.')
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers)
    .addUserOption(o => o.setName('user').setDescription('ئەندامێ بۆ دەركرنێ.').setRequired(true))
    .addStringOption(o => o.setName('reason').setDescription('ئەگەرێ دەركرنێ.').setMaxLength(500)),
  new SlashCommandBuilder().setName('timeout').setDescription('بۆ ماوەیەکێ ئەندامەکێ ژ نڤیسینێ ڕابگرە.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption(o => o.setName('user').setDescription('ئەندامێ بۆ timeout.').setRequired(true))
    .addStringOption(o => o.setName('duration').setDescription('نموونە: 10m، 2h، 1d (زۆرترین 28d).').setRequired(true))
    .addStringOption(o => o.setName('reason').setDescription('ئەگەرێ timeout ـێ.').setMaxLength(500)),
  new SlashCommandBuilder().setName('untimeout').setDescription('timeout ـێ ژ ئەندامەکێ راکە.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption(o => o.setName('user').setDescription('ئەندامێ بۆ راکرنا timeout ـێ.').setRequired(true))
    .addStringOption(o => o.setName('reason').setDescription('ئەگەرێ راکرنا timeout ـێ.').setMaxLength(500)),
  new SlashCommandBuilder().setName('warn').setDescription('ئاگەهدارییەکا ڕێکخستنێ بۆ ئەندامەکێ تۆمار بکە.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addUserOption(o => o.setName('user').setDescription('ئەندامێ بۆ ئاگەهداری.').setRequired(true))
    .addStringOption(o => o.setName('reason').setDescription('ئەگەرێ ئاگەهداریێ.').setRequired(true).setMaxLength(500)),
  new SlashCommandBuilder().setName('warnings').setDescription('ئاگەهدارییێن دوماهی یێن ئەندامەکێ ببینە.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addUserOption(o => o.setName('user').setDescription('ئەندامێ کو دڤێت ئاگەهدارییێن وی ببینی.').setRequired(true)),
  new SlashCommandBuilder().setName('purge').setDescription('پەیامێن دوماهی ژڤێ چەنێ ژێببە.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addIntegerOption(o => o.setName('amount').setDescription('ژمارا پەیامانێن ژێببە (1–100).').setRequired(true).setMinValue(1).setMaxValue(100)),
  new SlashCommandBuilder().setName('clear').setDescription('هەمان کارێ /purge دکەت.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addIntegerOption(o => o.setName('amount').setDescription('ژمارا پەیامانێن ژێببە (1–100).').setRequired(true).setMinValue(1).setMaxValue(100)),

  new SlashCommandBuilder().setName('config').setDescription('تایبەتمەندییێن سێرڤەرێ ڕێکبخە.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand(s => s.setName('logs').setDescription('کەناڵا تۆمارکرنا ڕوودان و چاڤدێریێ دیاری بکە.')
      .addChannelOption(o => o.setName('channel').setDescription('کەناڵا تۆماران.').addChannelTypes(ChannelType.GuildText).setRequired(true)))
    .addSubcommand(s => s.setName('welcome').setDescription('کەناڵا بەخێرهاتنێ دیاری بکە.')
      .addChannelOption(o => o.setName('channel').setDescription('کەناڵا بەخێرهاتنێ.').addChannelTypes(ChannelType.GuildText).setRequired(true)))
    .addSubcommand(s => s.setName('goodbye').setDescription('کەناڵا ماڵئاڤاییێ دیاری بکە.')
      .addChannelOption(o => o.setName('channel').setDescription('کەناڵا ماڵئاڤاییێ.').addChannelTypes(ChannelType.GuildText).setRequired(true)))
    .addSubcommand(s => s.setName('autorole').setDescription('ڕۆڵا ئەندامێن نوی دیاری بکە.')
      .addRoleOption(o => o.setName('role').setDescription('ڕۆڵا بۆ دانانا خۆکار.').setRequired(true)))
    .addSubcommand(s => s.setName('antispam').setDescription('پاراستنا بنەڕەتی یا دژی سپام چالاک یان ناچالاک بکە.')
      .addBooleanOption(o => o.setName('enabled').setDescription('پاراستنا دژی سپام چالاک یان ناچالاک بکە.').setRequired(true))
      .addIntegerOption(o => o.setName('limit').setDescription('ژمارا پەیامێن ڕێپێدراو د ناڤ ماوەیێ دا (3–12).').setMinValue(3).setMaxValue(12))),

  new SlashCommandBuilder().setName('role').setDescription('ڕۆڵەکێ بۆ ئەندامەکێ زێدە بکە یان ژێببە.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addSubcommand(s => s.setName('add').setDescription('ڕۆڵەکێ بدە ئەندامەکێ.')
      .addUserOption(o => o.setName('user').setDescription('ئەندامێ مەبەست.').setRequired(true))
      .addRoleOption(o => o.setName('role').setDescription('ڕۆڵا بۆ دانانێ.').setRequired(true)))
    .addSubcommand(s => s.setName('remove').setDescription('ڕۆڵەکێ ژ ئەندامەکێ راکە.')
      .addUserOption(o => o.setName('user').setDescription('ئەندامێ مەبەست.').setRequired(true))
      .addRoleOption(o => o.setName('role').setDescription('ڕۆڵا بۆ راکرنێ.').setRequired(true))),
  new SlashCommandBuilder().setName('rolepanel').setDescription('دوگمەیەکێ دروست بکە بۆ گۆڕینا ڕۆڵێ ژلایێ ئەندامانڤە.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addRoleOption(o => o.setName('role').setDescription('ڕۆڵا کو ئەندام دکارن خۆ بدەنێ.').setRequired(true))
    .addStringOption(o => o.setName('title').setDescription('سەردێڕا پانێلێ.').setMaxLength(100))
    .addStringOption(o => o.setName('description').setDescription('ڕوونکرنا پانێلێ.').setMaxLength(800)),

  new SlashCommandBuilder().setName('broadcast').setDescription('ئاگەهدارییەکێ ل کەناڵەکا دیاریکری بڵاو بکە.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addChannelOption(o => o.setName('channel').setDescription('کەناڵا نڤیسینێ یا مەبەست.').addChannelTypes(ChannelType.GuildText).setRequired(true))
    .addStringOption(o => o.setName('message').setDescription('دەقێ ئاگەهداریێ.').setRequired(true).setMaxLength(1800)),
  new SlashCommandBuilder().setName('poll').setDescription('ڕاپرسییەکا هەڵبژاردنان دروست بکە (2–5 هەڵبژاردن).')
    .addStringOption(o => o.setName('question').setDescription('پرسیارا ڕاپرسیێ.').setRequired(true).setMaxLength(250))
    .addStringOption(o => o.setName('option1').setDescription('هەڵبژاردنا ئێکێ.').setRequired(true).setMaxLength(80))
    .addStringOption(o => o.setName('option2').setDescription('هەڵبژاردنا دووێ.').setRequired(true).setMaxLength(80))
    .addStringOption(o => o.setName('option3').setDescription('هەڵبژاردنا سێیێ (ئارەزوومەندانە).').setMaxLength(80))
    .addStringOption(o => o.setName('option4').setDescription('هەڵبژاردنا چارێ (ئارەزوومەندانە).').setMaxLength(80))
    .addStringOption(o => o.setName('option5').setDescription('هەڵبژاردنا پێنجێ (ئارەزوومەندانە).').setMaxLength(80)),
  new SlashCommandBuilder().setName('giveaway').setDescription('خەڵاتێن بەلاش یێن کۆمەڵگەهێ بەڕێڤە ببە.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand(s => s.setName('start').setDescription('خەڵاتەکا بەلاش دەستپێبکە؛ کرین یان پارەدان پێدڤی نینە.')
      .addStringOption(o => o.setName('duration').setDescription('نموونە: 30m، 2h، 1d (زۆرترین 7d).').setRequired(true))
      .addStringOption(o => o.setName('prize').setDescription('خەڵاتێ.').setRequired(true).setMaxLength(150))
      .addIntegerOption(o => o.setName('winners').setDescription('ژمارا براوەیان (1–5).').setMinValue(1).setMaxValue(5)))
    .addSubcommand(s => s.setName('end').setDescription('خەڵاتەکێ ب زووترین کاتێ کۆتایی پێبهێنە.')
      .addStringOption(o => o.setName('message_id').setDescription('ناسناما پەیاما خەڵاتێ.').setRequired(true))),
  new SlashCommandBuilder().setName('ticketpanel').setDescription('دوگمەیەکێ بۆ داواکارییێن پشتەڤانیێ یێن تایبەت دابنێ.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  new SlashCommandBuilder().setName('suggest').setDescription('پێشنیارەکێ بۆ کۆمەڵگەهێ بنێرە.')
    .addStringOption(o => o.setName('idea').setDescription('پێشنیارا تە.').setRequired(true).setMaxLength(1200)),

  new SlashCommandBuilder().setName('daily').setDescription('پارێن ڕۆژانە یێن KRD وەربگرە.'),
  new SlashCommandBuilder().setName('work').setDescription('کارەکێ بچووک بکە و پارێن KRD وەربگرە.'),
  new SlashCommandBuilder().setName('profile').setDescription('پرۆفایلا خۆ یان ئەندامەکێ ببینە.')
    .addUserOption(o => o.setName('user').setDescription('پرۆفایلا ئەندامێ بۆ بینینێ.')),
  new SlashCommandBuilder().setName('leaderboard').setDescription('لیستا پێشەنگان ببینە؛ پارە و XP تێدایە.'),
  new SlashCommandBuilder().setName('trivia').setDescription('پرسیارەکا زانیاریێ وەڵام بدە و پارە وەربگرە.'),
  new SlashCommandBuilder().setName('balance').setDescription('بڕێ پارێن خۆ ببینە.'),
  new SlashCommandBuilder().setName('pay').setDescription('پارە بۆ ئەندامەکێ دی بنێرە.')
    .addUserOption(o => o.setName('user').setDescription('ئەندامێ وەرگر.').setRequired(true))
    .addIntegerOption(o => o.setName('amount').setDescription('بڕێ پارێن بنێردراو.').setRequired(true).setMinValue(1).setMaxValue(1000000)),
  new SlashCommandBuilder().setName('riddle').setDescription('مەتەڵەکێ کوردی چارەسەر بکە.'),
  new SlashCommandBuilder().setName('dice').setDescription('تاسێ بخە و ژمارەکێ ببینە.'),
  new SlashCommandBuilder().setName('guess').setDescription('ژمارەکا نهێنی ل ناڤبەرا 1 و 5 بزانە.')
    .addIntegerOption(o => o.setName('number').setDescription('ژمارا تەخمینکری.').setRequired(true).setMinValue(1).setMaxValue(5)),
  new SlashCommandBuilder().setName('coinflip').setDescription('پارەکێ بخە و ئەنجامێ ببینە.'),

  new SlashCommandBuilder().setName('play').setDescription('موزیکا SoundCloud یان لینکا دەنگێ راستەوخۆ ل ڤۆیسێ بلەیزە.')
    .addStringOption(o => o.setName('query').setDescription('لینکا SoundCloud یان فایلێ دەنگێ راستەوخۆ.').setRequired(true).setMaxLength(500)),
  new SlashCommandBuilder().setName('pause').setDescription('موزیکا ئێستا بوەستێنە.'),
  new SlashCommandBuilder().setName('resume').setDescription('موزیکا ئێستا بەردەوام بکە.'),
  new SlashCommandBuilder().setName('skip').setDescription('گۆرانییا ئێستا ببەزێنە.'),
  new SlashCommandBuilder().setName('stop').setDescription('موزیک بوەستێنە و ڕیزا گۆرانییان پاک بکە.'),
  new SlashCommandBuilder().setName('queue').setDescription('ڕیزا موزیکا ئێستا ببینە.'),
  new SlashCommandBuilder().setName('nowplaying').setDescription('گۆرانییا ئێستا یا لێدانا ببینە.'),
  new SlashCommandBuilder().setName('volume').setDescription('دەنگێ موزیکێ ڕێکبخە (1–100).')
    .addIntegerOption(o => o.setName('amount').setDescription('ڕێژا دەنگێ.').setRequired(true).setMinValue(1).setMaxValue(100)),
  new SlashCommandBuilder().setName('leave').setDescription('بۆت ژ کەناڵا دەنگێ دەربکە.'),
];

export const commandData = commands.map(command => command.toJSON());
