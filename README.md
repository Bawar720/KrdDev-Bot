# KRD.DEV Discord Bot

A modular Discord community bot for `Bawar720/KrdDev-Bot`. It is designed for one or more Discord servers and uses slash commands, PostgreSQL persistence, and Railway-compatible Docker deployment.

## Features

| Area | Features |
|---|---|
| Moderation | `/ban`, `/kick`, `/timeout`, `/untimeout`, `/warn`, `/warnings`, `/purge` |
| Roles & setup | `/config`, `/role add`, `/role remove`, `/rolepanel`, automatic member roles |
| Community | `/broadcast`, `/poll`, `/giveaway`, `/suggest`, `/ticketpanel` |
| Logs | Message edits/deletes and bulk deletes, member joins/leaves, role changes, voice-channel movement, moderation actions, anti-spam actions |
| Welcome | Configurable welcome and goodbye channels |
| Protection | Optional basic anti-spam with automatic 5-minute timeout after the configured threshold |
| Games & activity | `/daily`, `/work`, `/profile`, `/leaderboard`, `/trivia`, message XP and levels |
| Music | `/play`, `/pause`, `/resume`, `/skip`, `/stop`, `/queue`, `/nowplaying`, `/volume`, `/leave` |
| Operations | PostgreSQL storage, structured logs, Dockerfile, Railway configuration, environment-based secrets |

Giveaways are free community promotions: the bot does not take payments, entry fees, or wagers.

## Important music-source note

The included music module supports SoundCloud links and direct audio-file URLs (for example, a permitted `.mp3` URL). Spotify and Apple Music links are not themselves audio streams. **YouTube playback is not included**: Discord Player v7 removed its official YouTube extractor because upstream extraction kept breaking. Do not assume a YouTube URL will play. See the official Discord Player documentation:

- https://discord-player.js.org/docs/v7/migrating/migrating_to_v7/
- https://discord-player.js.org/docs/v7/creating-a-music-bot/02_extractors_integration/

Always respect the source platform's terms and the rights attached to audio you play.

## Requirements

- Node.js 20.11+ (Node.js 22 LTS is recommended)
- A Discord application and bot token
- A PostgreSQL database
- FFmpeg (included in the Docker image; install it separately when running outside Docker)

## 1. Create the Discord application

1. Open https://discord.com/developers/applications and create an application.
2. Open **Bot**, create the bot user, and copy its token. Keep this token private.
3. Under **Bot → Privileged Gateway Intents**, enable:
   - **Server Members Intent** (welcome, goodbye and autorole)
   - **Message Content Intent** (anti-spam, activity XP and message logs)
4. Copy the **Application ID** from **General Information**.
5. Invite the bot using OAuth2 URL Generator with the scopes `bot` and `applications.commands`.
6. Grant only the permissions it needs: View Channels, Send Messages, Embed Links, Read Message History, Add Reactions, Manage Messages, Manage Roles, Moderate Members, Kick Members, Ban Members, Connect, Speak, and Manage Channels. Do not grant Administrator unless you have a separate reason and understand the risk.
7. Move the bot's highest role above the roles it must assign or moderate.

## 2. Configure environment variables

Copy `.env.example` to `.env`, then fill in:

```env
DISCORD_TOKEN=your_bot_token
DISCORD_CLIENT_ID=your_application_id
DISCORD_GUILD_ID=your_test_server_id
DATABASE_URL=postgresql://user:password@host:5432/database
PGSSL=false
LOG_LEVEL=info
```

`DISCORD_GUILD_ID` is optional. Set it during initial testing so slash commands are registered in one server quickly. Leave it blank when you are ready to register commands globally.

**Never commit `.env` or paste your bot token into a chat, screenshot, or public repository.** `.gitignore` already excludes it.

## 3. Run locally

From the project folder:

```bash
npm install
npm run check
npm run commands:deploy
npm start
```

Run `npm run commands:deploy` again after changing slash-command definitions. Global command registration may take time to appear; a guild-specific test registration is usually easier during development.

## 4. Deploy on Railway

1. Upload the project files to the root of your GitHub repository, `Bawar720/KrdDev-Bot`.
2. In Railway, create a project and deploy the GitHub repository as a service. Railway will use the included `Dockerfile` and `railway.json`.
3. Add a **PostgreSQL** service to the same Railway project.
4. Open the bot service's **Variables** and add:
   - `DISCORD_TOKEN` = your Discord bot token
   - `DISCORD_CLIENT_ID` = your Discord application ID
   - `DATABASE_URL` = reference the PostgreSQL service's `DATABASE_URL` variable
   - `DISCORD_GUILD_ID` = optional test server ID; remove or leave blank for global commands
   - `PGSSL` = `false` unless your database provider requires TLS
   - `LOG_LEVEL` = `info`
5. Deploy the bot service.
6. From a trusted local computer, with the same environment values in `.env`, run `npm run commands:deploy` once to register slash commands. You can also run that command in a one-off Railway shell if available.
7. Check the Railway deployment logs. A successful startup logs `Database schema is ready` and `Logged in as ...`.

The PostgreSQL database stores settings, warnings, economy balances, XP, and giveaway schedules. The schema is created automatically at startup.

## 5. Configure the server

Use these commands in Discord (you need the matching server permissions):

```text
/config logs channel:#bot-logs
/config welcome channel:#welcome
/config goodbye channel:#goodbye
/config autorole role:@Member
/config antispam enabled:true limit:6
/rolepanel role:@Announcements title:Choose your role description:Press the button to toggle this role.
/ticketpanel
```

To set a channel, the bot must be able to view and send messages there. For autoroles and role panels, move your highest role and the bot's highest role above the selected role. Self-assignable and automatic roles cannot grant staff or server-management permissions.

## Command overview

- `/help` — command categories
- `/ping` — latency
- `/serverinfo`, `/userinfo` — server and member information
- `/ban`, `/kick`, `/timeout`, `/untimeout`, `/warn`, `/warnings`, `/purge` — moderation
- `/config` — server settings
- `/role add`, `/role remove`, `/rolepanel` — role management and self-roles
- `/broadcast`, `/poll`, `/giveaway start`, `/giveaway end`, `/suggest`, `/ticketpanel` — community tools
- `/daily`, `/work`, `/profile`, `/leaderboard`, `/trivia` — non-wagering community activity and XP
- `/play`, `/pause`, `/resume`, `/skip`, `/stop`, `/queue`, `/nowplaying`, `/volume`, `/leave` — music

## Troubleshooting

**Slash commands do not appear:** Check `DISCORD_CLIENT_ID`, bot invite scopes, and run `npm run commands:deploy` again. For a test server, set `DISCORD_GUILD_ID` to that server's ID.

**Bot starts then exits:** Check Railway logs and confirm `DISCORD_TOKEN`, `DISCORD_CLIENT_ID`, and `DATABASE_URL` are present and correct.

**PostgreSQL connection fails:** Confirm the `DATABASE_URL` reference points to the PostgreSQL service in the same Railway project. Set `PGSSL=true` only if your provider requires TLS.

**Music does not play:** Make sure the bot has Connect and Speak permissions, FFmpeg is installed, and the link is a supported SoundCloud or direct audio source. YouTube links are not supported by the official v7 extractor.

**A role cannot be assigned:** Move the bot role above the role it needs to assign. Discord role hierarchy also limits moderation actions.

## Project structure

```text
KrdDev-Bot/
├── src/
│   ├── commands/
│   │   ├── community.js
│   │   ├── definitions.js
│   │   ├── economy.js
│   │   ├── execute.js
│   │   ├── moderation.js
│   │   ├── music.js
│   │   └── roles.js
│   ├── events/
│   │   ├── guild.js
│   │   ├── interactions.js
│   │   ├── messages.js
│   │   └── player.js
│   ├── utils/
│   │   ├── embeds.js
│   │   ├── logger.js
│   │   ├── logging.js
│   │   ├── permissions.js
│   │   └── time.js
│   ├── config.js
│   ├── database.js
│   ├── deploy-commands.js
│   └── index.js
├── .env.example
├── .gitignore
├── Dockerfile
├── package.json
├── railway.json
└── README.md
```

## Security notes

- Bot credentials are environment variables; never store them in source files.
- Moderation actions respect Discord role hierarchy and require matching permissions.
- Announcement messages disable mass mentions.
- PostgreSQL queries use parameters rather than interpolating user-provided values.
- This starter is a strong foundation, but test each feature in a private test server before enabling it in a large community.

## KRD.DEV v2.1 update

- Added `/clear` as an alias of `/purge`.
- Added `/balance` and safe, transaction-based `/pay` coin transfers.
- Leaderboard now ranks by KRD coins first and displays coins, XP, and level.
- Added Kurdish trivia, `/riddle`, `/dice`, `/guess`, and `/coinflip`.
- Expanded event logs for channel, role, nickname, ban, and unban changes.
- Music accepts a search phrase or supported source URL and blocks a set of adult-content domains. Playback still depends on the extractors available in the installed Discord Player setup; a URL being accepted does not guarantee that YouTube or TikTok can be streamed.

After deploying the new code, run `npm run commands:deploy` once from the Railway service Console to publish the updated slash commands. Keep your existing `DATABASE_URL` and PostgreSQL service; the update adds no destructive database migration.
