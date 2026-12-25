import { config } from './config.js';
import {
  Client,
  Events,
  GatewayIntentBits,
  Partials,
  ActivityType,
} from 'discord.js';
import { Player } from 'discord-player';
import { DefaultExtractors } from '@discord-player/extractor';
import { YoutubeiExtractor } from 'discord-player-youtubei';
import { initDatabase, getDueGiveaways, closeDatabase } from './database.js';
import { logger } from './utils/logger.js';
import { onMessageCreate, onMessageDelete, onMessageUpdate, onMessageBulkDelete } from './events/messages.js';
import {
  primeGuildInvites, onInviteCreate,
  onGuildMemberAdd, onGuildMemberRemove, onGuildMemberUpdate, onVoiceStateUpdate,
  onGuildBanAdd, onGuildBanRemove, onChannelCreate, onChannelDelete, onChannelUpdate,
} from './events/guild.js';
import { registerInteractionEvents } from './events/interactions.js';
import { registerPlayerEvents } from './events/player.js';
import { finishGiveaway } from './commands/community.js';

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildModeration,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildMessageReactions,
  ],
  partials: [Partials.Message, Partials.Channel, Partials.Reaction],
});

const player = new Player(client);

async function processDueGiveaways() {
  try {
    const due = await getDueGiveaways();
    for (const giveaway of due) {
      await finishGiveaway(client, giveaway).catch(error => logger.error('Giveaway finish failed', { messageId: giveaway.message_id, error }));
    }
  } catch (error) {
    logger.error('Giveaway scheduler failed', { error });
  }
}

async function main() {
  await initDatabase();
  await player.extractors.loadMulti(DefaultExtractors);
  await player.extractors.register(YoutubeiExtractor, {});
  logger.info('Music extractors loaded', { sources: ['YouTube', 'SoundCloud', 'direct audio URLs'] });
  registerInteractionEvents(client, player);
  registerPlayerEvents(player);

  client.on(Events.InviteCreate, invite => onInviteCreate(invite).catch(error => logger.warn('Invite log failed', { error })));
  client.on(Events.MessageCreate, message => onMessageCreate(message, player).catch(error => logger.warn('Message handler failed', { error })));
  client.on(Events.MessageDelete, message => onMessageDelete(message).catch(error => logger.warn('Delete log failed', { error })));
  client.on(Events.MessageUpdate, (before, after) => onMessageUpdate(before, after).catch(error => logger.warn('Edit log failed', { error })));
  client.on(Events.MessageBulkDelete, (messages, channel) => onMessageBulkDelete(messages, channel).catch(error => logger.warn('Bulk delete log failed', { error })));
  client.on(Events.GuildMemberAdd, member => onGuildMemberAdd(member).catch(error => logger.warn('Member join handler failed', { error })));
  client.on(Events.GuildMemberRemove, member => onGuildMemberRemove(member).catch(error => logger.warn('Member leave handler failed', { error })));
  client.on(Events.GuildMemberUpdate, (before, after) => onGuildMemberUpdate(before, after).catch(error => logger.warn('Member update handler failed', { error })));
  client.on(Events.VoiceStateUpdate, (before, after) => onVoiceStateUpdate(before, after).catch(error => logger.warn('Voice log failed', { error })));
  client.on(Events.GuildBanAdd, ban => onGuildBanAdd(ban).catch(error => logger.warn('Ban log failed', { error })));
  client.on(Events.GuildBanRemove, ban => onGuildBanRemove(ban).catch(error => logger.warn('Unban log failed', { error })));
  client.on(Events.ChannelCreate, channel => onChannelCreate(channel).catch(error => logger.warn('Channel create log failed', { error })));
  client.on(Events.ChannelDelete, channel => onChannelDelete(channel).catch(error => logger.warn('Channel delete log failed', { error })));
  client.on(Events.ChannelUpdate, (before, after) => onChannelUpdate(before, after).catch(error => logger.warn('Channel update log failed', { error })));

  client.once(Events.ClientReady, async readyClient => {
    logger.info(`Logged in as ${readyClient.user.tag}`, { guilds: readyClient.guilds.cache.size });
    for (const guild of readyClient.guilds.cache.values()) await primeGuildInvites(guild);
    readyClient.user.setActivity('krd help • KRD.DEV', { type: ActivityType.Listening });
    await processDueGiveaways();
    setInterval(processDueGiveaways, 15_000).unref();
  });

  await client.login(config.token);
}

async function shutdown(signal) {
  logger.info(`Received ${signal}; shutting down`);
  client.destroy();
  await closeDatabase().catch(() => {});
  process.exit(0);
}

process.once('SIGINT', () => shutdown('SIGINT'));
process.once('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', error => logger.error('Unhandled promise rejection', { error }));
process.on('uncaughtException', error => {
  logger.error('Uncaught exception', { error });
  process.exit(1);
});

main().catch(error => {
  logger.error('Bot startup failed', { error });
  process.exit(1);
});
