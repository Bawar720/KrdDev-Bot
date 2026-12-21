import { Events } from 'discord.js';
import { executeCommand, handlePersistentButton } from '../commands/execute.js';
import { logger } from '../utils/logger.js';

export function registerInteractionEvents(client, player) {
  client.on(Events.InteractionCreate, async (interaction) => {
    try {
      if (interaction.isButton()) {
        const handled = await handlePersistentButton(interaction, { client, player });
        if (handled) return;
      }

      if (!interaction.isChatInputCommand()) return;
      if (!interaction.inGuild()) {
        return interaction.reply({ content: 'Use this command inside a server.', ephemeral: true });
      }

      const context = { client, player };
      await player.context.provide({ guild: interaction.guild }, () => executeCommand(interaction, context));
    } catch (error) {
      logger.error(`Interaction failed: ${interaction.commandName ?? interaction.customId}`, { error });
      const payload = { content: 'Something went wrong while handling that action. Please check the bot logs or try again.', ephemeral: true };
      if (interaction.deferred || interaction.replied) await interaction.followUp(payload).catch(() => {});
      else await interaction.reply(payload).catch(() => {});
    }
  });
}
