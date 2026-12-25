import { EmbedBuilder } from 'discord.js';

export const BRAND_COLOR = 0x5865F2;

export function successEmbed(title, description) {
  return new EmbedBuilder().setColor(0x2ECC71).setTitle(title).setDescription(description).setTimestamp();
}

export function errorEmbed(description) {
  return new EmbedBuilder().setColor(0xE74C3C).setDescription(`⚠️ ${description}`).setTimestamp();
}

export function infoEmbed(title, description) {
  return new EmbedBuilder().setColor(BRAND_COLOR).setTitle(title).setDescription(description).setTimestamp();
}
