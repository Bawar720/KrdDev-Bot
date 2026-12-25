# KRD.DEV Discord Bot

KRD.DEV Bot v2.3.0 — A Discord community bot built with **discord.js v14**, **Discord Player v7**, and **PostgreSQL**. It is designed for deployment on Railway or any Node.js 20.11+ host.

## Features

| Area | Commands / features |
|---|---|
| Moderation | `/ban`, `/kick`, `/timeout`, `/untimeout`, `/warn`, `/warnings`, `/purge`, `/clear` |
| Server setup | `/config logs`, `/config welcome`, `/config goodbye`, `/config autorole`, `/config antispam` |
| Roles | `/role add`, `/role remove`, multi-role `/rolepanel` with up to 20 roles, header, footer, and top-right thumbnail |
| Community | `/help`, `/krd help`, `/cv`, `/serverinfo`, `/userinfo`, `/broadcast`, `/poll`, `/giveaway`, `/ticketpanel`, `/suggest` |
| Economy | `/daily`, `/work`, `/balance`, `/pay`, `/profile`, `/leaderboard` |
| Games | Kurdish Badini trivia, multi-choice `/riddle`, `/dice`, `/guess`, `/coinflip`; correct trivia/riddle/guess answers award KRD coins; dice and coinflip are non-wager fun commands with no coin loss |
| Music | `/play`, `/pause`, `/resume`, `/skip`, `/stop`, `/queue`, `/nowplaying`, `/volume`, `/leave` |
| Logs | Message create/edit/delete/bulk delete, member join/leave/role/nickname/timeout, voice activity, channel create/update/delete, ban/unban, moderation and anti-spam actions |

Economy games are free to play: no paid entry, wagers, or gambling payments are implemented. `/pay` transfers existing KRD coins with a PostgreSQL transaction and refuses transfers when the sender's balance is insufficient.

## Music source limitations

The music command accepts SoundCloud track/playlist URLs, SoundCloud text searches (via `/play`), and direct audio-file URLs. **YouTube and TikTok playback are not supported by the official default extractors in this build**; those links are rejected. Discord Player v7 extractor availability can change, so a supported URL still depends on the upstream source being playable. Do not advertise YouTube or TikTok playback as a working feature unless a compatible, maintained extractor is separately integrated and tested.

A small domain blocklist rejects several known adult-content domains before attempting playback. This is a basic safeguard, not a complete content filter: it cannot identify adult material hosted on otherwise permitted services or guarantee that every new domain is blocked.

## Requirements

- Node.js 20.11 or newer
- PostgreSQL database
- Discord application and bot token
- FFmpeg (included in the supplied Dockerfile)

## Environment variables

Copy `.env.example` to `.env` for local development and fill in your own values. Never commit `.env` or share your bot token.

- `DISCORD_TOKEN` — bot token from Discord Developer Portal
- `DISCORD_CLIENT_ID` — application ID
- `DISCORD_GUILD_ID` — optional test server ID for instant guild command registration; leave blank for global commands
- `DATABASE_URL` — PostgreSQL connection URL
- `PGSSL` — optional; set `true` only if your database provider requires TLS
- `LOG_LEVEL` — optional (`info`, `warn`, `error`, `debug`)

## Install and run

```bash
npm install
npm run check
npm test
npm run commands:deploy
npm start
```

For Railway, connect the repository and set the variables in the Railway service. Keep your existing PostgreSQL service and `DATABASE_URL` reference. After deploying command changes, run `npm run commands:deploy` once in the Railway service shell. If `DISCORD_GUILD_ID` is configured, commands are registered to that server; otherwise they are registered globally and may take longer to appear.

## Discord permissions and intents

Enable the required privileged intents in the Discord Developer Portal: **Server Members Intent** and **Message Content Intent**. The bot needs appropriate server permissions for each feature, including View Channels, Send Messages, Embed Links, Read Message History, Manage Messages, Manage Roles, Manage Channels, Moderate Members, Ban Members, Kick Members, Connect, and Speak as applicable. Give only the permissions needed for the features you enable.

## Notes

- PostgreSQL stores economy balances, XP, warnings, server settings, and giveaways.
- The database schema is initialized automatically at startup; existing data is preserved.
- `/purge` and `/clear` are aliases. Discord cannot bulk-delete messages older than 14 days.
- The `/leaderboard` ranks members by KRD coin balance and displays coins, level, and XP.
- Slash-command descriptions are written in Badini Kurdish where practical; command identifiers remain English for Discord compatibility. `/help` is public. Short aliases include `/krd help`, `/krd p`, `/krd cf`, `/krd trivia`, `/krd riddle`, `/krd dice`, and `/krd guess`, `/krd cv`. `/cv` publishes an optional member profile card; avoid posting full legal names, exact birth dates, or precise location details.
