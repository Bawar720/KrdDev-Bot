import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType,
} from 'discord.js';

const commands = [
  new SlashCommandBuilder().setName('ping').setDescription('خێرایی وەڵامدانی بۆتەکە بپشکنە.'),
  new SlashCommandBuilder().setName('help').setDescription('فرمانێن بۆتا KRD.DEV ببینە.'),
  new SlashCommandBuilder().setName('serverinfo').setDescription('زانیارییەکانی ئەم سێرڤەرە ببینە.'),
  new SlashCommandBuilder().setName('userinfo').setDescription('زانیارییەکانی ئەندامێک ببینە.')
    .addUserOption(o => o.setName('user').setDescription('ئەو ئەندامەی دەتەوێت بپشکنیت.')),

  new SlashCommandBuilder().setName('ban').setDescription('ئەندامێک لەم سێرڤەرە دوور بخەرەوە.')
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
    .addUserOption(o => o.setName('user').setDescription('ئەو ئەندامێ کو دڤێت Ban بکەی.').setRequired(true))
    .addStringOption(o => o.setName('reason').setDescription('ئەگەر هەیە، هۆکارێ Ban بنڤیسە.').setMaxLength(500))
    .addIntegerOption(o => o.setName('delete_days').setDescription('نامەکانی ئەم ماوەیە بسڕەوە (٠ تا ٧ ڕۆژ).').setMinValue(0).setMaxValue(7)),
  new SlashCommandBuilder().setName('kick').setDescription('ئەندامێک لە سێرڤەر دەربکە.')
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers)
    .addUserOption(o => o.setName('user').setDescription('ئەو ئەندامەی دەریدەکەیت.').setRequired(true))
    .addStringOption(o => o.setName('reason').setDescription('هۆکاری دەربکردن.').setMaxLength(500)),
  new SlashCommandBuilder().setName('timeout').setDescription('بۆ ماوەیەک قسەکردنی ئەندامێک ڕابگرە.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption(o => o.setName('user').setDescription('ئەو ئەندامێ کو Timeout دکەی.').setRequired(true))
    .addStringOption(o => o.setName('duration').setDescription('نموونە: 10m، 2h، 1d (زۆرترین ٢٨ ڕۆژ).').setRequired(true))
    .addStringOption(o => o.setName('reason').setDescription('ئەگەر هەیە، هۆکارێ Timeout بنڤیسە.').setMaxLength(500)),
  new SlashCommandBuilder().setName('untimeout').setDescription('Timeout ژ ئەندامەکێ رابکە.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption(o => o.setName('user').setDescription('ئەو ئەندامێ کو Timeout ژێ رابکەی.').setRequired(true))
    .addStringOption(o => o.setName('reason').setDescription('ئەگەر هەیە، هۆکارێ رابردنا Timeout بنڤیسە.').setMaxLength(500)),
  new SlashCommandBuilder().setName('warn').setDescription('ئاگادارکردنەوەیەک بۆ ئەندامێک تۆمار بکە.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addUserOption(o => o.setName('user').setDescription('ئەو ئەندامەی ئاگاداری دەکەیتەوە.').setRequired(true))
    .addStringOption(o => o.setName('reason').setDescription('هۆکاری ئاگادارکردنەوە.').setRequired(true).setMaxLength(500)),
  new SlashCommandBuilder().setName('warnings').setDescription('ئاگادارکردنەوەکانی ئەندامێک ببینە.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addUserOption(o => o.setName('user').setDescription('ئەو ئەندامەی ئاگادارکردنەوەکانی دەبینیت.').setRequired(true)),
  new SlashCommandBuilder().setName('purge').setDescription('ژمارەیەک نامەی دوا پاک بکەرەوە.')

    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addIntegerOption(o => o.setName('amount').setDescription('ژمارەی نامەکان (١ تا ١٠٠).').setRequired(true).setMinValue(1).setMaxValue(100)),

  new SlashCommandBuilder().setName('clear').setDescription('نامەی دوا لەم چەنەڵە پاک بکەرەوە.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addIntegerOption(o => o.setName('amount').setDescription('ژمارەی نامەکان (١ تا ١٠٠).').setRequired(true).setMinValue(1).setMaxValue(100)),

  new SlashCommandBuilder().setName('config').setDescription('تایبەتمەندییەکانی سێرڤەر ڕێکبخە.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand(s => s.setName('logs').setDescription('چەنەڵی تۆمارکردنی ڕووداو و چاودێری دیاری بکە.')
      .addChannelOption(o => o.setName('channel').setDescription('چەنەڵی تۆمارکردن.').addChannelTypes(ChannelType.GuildText).setRequired(true)))
    .addSubcommand(s => s.setName('welcome').setDescription('چەنەڵی بەخێرهاتن دیاری بکە.')
      .addChannelOption(o => o.setName('channel').setDescription('چەنەڵی بەخێرهاتن.').addChannelTypes(ChannelType.GuildText).setRequired(true)))
    .addSubcommand(s => s.setName('goodbye').setDescription('چەنەڵی ماڵئاوایی دیاری بکە.')
      .addChannelOption(o => o.setName('channel').setDescription('چەنەڵی ماڵئاوایی.').addChannelTypes(ChannelType.GuildText).setRequired(true)))
    .addSubcommand(s => s.setName('autorole').setDescription('ڕۆڵی ئەندامانی نوێ دیاری بکە.')
      .addRoleOption(o => o.setName('role').setDescription('ئەو ڕۆڵەی خۆکارانە دەدرێت.').setRequired(true)))
    .addSubcommand(s => s.setName('antispam').setDescription('پاراستنی دژە سپام چالاک یان ناچالاک بکە.')
      .addBooleanOption(o => o.setName('enabled').setDescription('دژە سپام چالاک یان ناچالاک بکە.').setRequired(true))
      .addIntegerOption(o => o.setName('limit').setDescription('ژمارەی نامەکان لە ماوەکەدا (٣ تا ١٢).').setMinValue(3).setMaxValue(12))),

  new SlashCommandBuilder().setName('role').setDescription('ڕۆڵێک زیاد بکە بۆ ئەندامێک یان لێی بسڕەوە.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addSubcommand(s => s.setName('add').setDescription('ڕۆڵێک بدە بە ئەندامێک.')
      .addUserOption(o => o.setName('user').setDescription('ئەندامی مەبەست.').setRequired(true))
      .addRoleOption(o => o.setName('role').setDescription('ئەو ڕۆڵەی دەیدەیت.').setRequired(true)))
    .addSubcommand(s => s.setName('remove').setDescription('ڕۆڵێک لە ئەندامێک بسڕەوە.')
      .addUserOption(o => o.setName('user').setDescription('ئەندامی مەبەست.').setRequired(true))
      .addRoleOption(o => o.setName('role').setDescription('ئەو ڕۆڵەی دەیسڕیتەوە.').setRequired(true))),
  new SlashCommandBuilder().setName('rolepanel').setDescription('دوگمەیەک دروست بکە بۆ زیادکردن یان لابردنی ڕۆڵ.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addRoleOption(o => o.setName('role').setDescription('ئەو ڕۆڵەی ئەندامان خۆیان هەڵیدەبژێرن.').setRequired(true))
    .addStringOption(o => o.setName('title').setDescription('ناونیشانی پانێڵ.').setMaxLength(100))
    .addStringOption(o => o.setName('description').setDescription('ڕوونکردنەوەی پانێڵ.').setMaxLength(800)),

  new SlashCommandBuilder().setName('broadcast').setDescription('ڕاگەیاندنێک لە چەنەڵی دیاریکراو بڵاو بکەرەوە.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addChannelOption(o => o.setName('channel').setDescription('چەنەڵی نووسین.').addChannelTypes(ChannelType.GuildText).setRequired(true))
    .addStringOption(o => o.setName('message').setDescription('دەقی ڕاگەیاندن.').setRequired(true).setMaxLength(1800)),
  new SlashCommandBuilder().setName('poll').setDescription('ڕاپرسییەک بە هەڵبژاردنی ٢ تا ٥ دروست بکە.')
    .addStringOption(o => o.setName('question').setDescription('پرسیاری ڕاپرسی.').setRequired(true).setMaxLength(250))
    .addStringOption(o => o.setName('option1').setDescription('هەڵبژاردەی یەکەم.').setRequired(true).setMaxLength(80))
    .addStringOption(o => o.setName('option2').setDescription('هەڵبژاردەی دووەم.').setRequired(true).setMaxLength(80))
    .addStringOption(o => o.setName('option3').setDescription('هەڵبژاردەی سێیەم (ئارەزوومەندانە).').setMaxLength(80))
    .addStringOption(o => o.setName('option4').setDescription('هەڵبژاردەی چوارەم (ئارەزوومەندانە).').setMaxLength(80))
    .addStringOption(o => o.setName('option5').setDescription('هەڵبژاردەی پێنجەم (ئارەزوومەندانە).').setMaxLength(80)),
  new SlashCommandBuilder().setName('giveaway').setDescription('خەڵاتدانی بەخۆڕایی بەڕێوەببە.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand(s => s.setName('start').setDescription('خەڵاتدانێکی بەخۆڕایی دەستپێبکە؛ پارەدان پێویست نییە.')
      .addStringOption(o => o.setName('duration').setDescription('نموونە: 30m، 2h، 1d (زۆرترین ٧ ڕۆژ).').setRequired(true))
      .addStringOption(o => o.setName('prize').setDescription('خەڵاتی خەڵاتدان.').setRequired(true).setMaxLength(150))
      .addIntegerOption(o => o.setName('winners').setDescription('ژمارەی براوەکان (١ تا ٥).').setMinValue(1).setMaxValue(5)))
    .addSubcommand(s => s.setName('end').setDescription('خەڵاتدانێک پێشوەختە کۆتایی پێبهێنە.')
      .addStringOption(o => o.setName('message_id').setDescription('ناسنامەی نامەی خەڵاتدان.').setRequired(true))),
  new SlashCommandBuilder().setName('ticketpanel').setDescription('دوگمەی داواکاریی یارمەتیی تایبەت بڵاو بکەرەوە.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  new SlashCommandBuilder().setName('suggest').setDescription('پێشنیارێک بۆ کۆمەڵگا بنێرە.')
    .addStringOption(o => o.setName('idea').setDescription('پێشنیارەکەت.').setRequired(true).setMaxLength(1200)),

  new SlashCommandBuilder().setName('balance').setDescription('باڵانسی کۆینی خۆت ببینە.'),
  new SlashCommandBuilder().setName('pay').setDescription('کۆین بنێرە بۆ ئەندامێکی تر.')
    .addUserOption(o => o.setName('user').setDescription('ئەو ئەندامەی کۆینی بۆ دەنێریت.').setRequired(true))
    .addIntegerOption(o => o.setName('amount').setDescription('ژمارەی کۆینەکان.').setRequired(true).setMinValue(1).setMaxValue(1000000)),
  new SlashCommandBuilder().setName('riddle').setDescription('مەتەلێکی کوردی چارەسەر بکە و کۆین بەدەست بهێنە.'),
  new SlashCommandBuilder().setName('dice').setDescription('تاس بخەرە و ژمارەیەکی هەڕەمەکی ببینە.'),
  new SlashCommandBuilder().setName('guess').setDescription('ژمارەی نهێنی حدس بدە و ئەگەر ڕاست بوو کۆین وەربگرە.')
    .addIntegerOption(o => o.setName('number').setDescription('ژمارەیەک لە ١ تا ٦ هەڵبژێرە.').setRequired(true).setMinValue(1).setMaxValue(6)),
  new SlashCommandBuilder().setName('coinflip').setDescription('پارەی مەجازی فڕێبدە و ئەنجامەکە ببینە.'),

  new SlashCommandBuilder().setName('daily').setDescription('کۆینێن ڕۆژانەی KRD وەربگرە.'),
  new SlashCommandBuilder().setName('work').setDescription('کارەکێ بچووک بکە و کۆینێن KRD قازانج بکە.'),
  new SlashCommandBuilder().setName('profile').setDescription('پرۆفایلی کۆمەڵگایی خۆت ببینە.')
    .addUserOption(o => o.setName('user').setDescription('پرۆفایلی ئەو ئەندامەی دەیبینیت.')),
  new SlashCommandBuilder().setName('leaderboard').setDescription('پیشەنگی کۆین و ئاستی ئەندامان ببینە.'),
  new SlashCommandBuilder().setName('trivia').setDescription('پرسیاری زانیاری وەڵام بدەرەوە و کۆین بەدەست بهێنە.'),

  new SlashCommandBuilder().setName('play').setDescription('گۆرانی لە سەرچاوە پشتگیریکراوەکانەوە لە ڤۆیس پەخش بکە.')
    .addStringOption(o => o.setName('query').setDescription('بەستەر یان ناوی گۆرانی بنووسە.').setRequired(true).setMaxLength(500)),
  new SlashCommandBuilder().setName('pause').setDescription('میوزیکی ئێستا بوەستێنە.'),
  new SlashCommandBuilder().setName('resume').setDescription('میوزیکەکە بەردەوام بکە.'),
  new SlashCommandBuilder().setName('skip').setDescription('گۆرانیی ئێستا بازبدە.'),
  new SlashCommandBuilder().setName('stop').setDescription('میوزیک بوەستێنە و ڕیزبەندی پاک بکەرەوە.'),
  new SlashCommandBuilder().setName('queue').setDescription('ڕیزبەندی میوزیکی ئێستا ببینە.'),
  new SlashCommandBuilder().setName('nowplaying').setDescription('گۆرانیی ئێستا پەخشکراو ببینە.'),
  new SlashCommandBuilder().setName('volume').setDescription('دەنگی میوزیک ڕێکبخە (١ تا ١٠٠).')
    .addIntegerOption(o => o.setName('amount').setDescription('ڕێژەی دەنگ.').setRequired(true).setMinValue(1).setMaxValue(100)),
  new SlashCommandBuilder().setName('leave').setDescription('بۆتەکە لە چەنەڵی دەنگی جێبهێڵە.'),
];

export const commandData = commands.map(command => command.toJSON());
