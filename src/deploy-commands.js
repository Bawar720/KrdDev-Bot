import { config } from './config.js';
import { REST, Routes } from 'discord.js';
import { commandData } from './commands/definitions.js';
import { logger } from './utils/logger.js';

const rest = new REST({ version: '10' }).setToken(config.token);

try {
  const route = config.guildId
    ? Routes.applicationGuildCommands(config.clientId, config.guildId)
    : Routes.applicationCommands(config.clientId);
  const result = await rest.put(route, { body: commandData });
  logger.info(`Registered ${result.length} slash commands`, { scope: config.guildId ? `guild ${config.guildId}` : 'global' });
} catch (error) {
  logger.error('Slash command registration failed', { error });
  process.exitCode = 1;
}
