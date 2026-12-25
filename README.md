# KRD.DEV Discord Bot

KRD.DEV Bot v2.4.0 — Discord.js v14, Discord Player v7 and PostgreSQL. Designed for Railway deployment with the included Dockerfile.

## How members use the bot

Member commands are **normal messages with the `krd` prefix**. They are not registered as slash commands, so the bot replies in the channel and every member who can view that channel can see the response.

Examples:

```text
krd help
krd h
krd p <SoundCloud URL or song name>
krd cv
krd profile
krd trivia
krd riddle
krd guess
krd cf
krd balance
krd daily
krd work
krd pay @member 100
krd leaderboard
```

The help response intentionally lists only public member commands. It does not list staff commands.

## Moderator commands

Staff tools remain slash-only and are not accepted with the `krd` prefix:

- `/ban`, `/kick`, `/timeout`, `/untimeout`
- `/warn`, `/warnings`
- `/purge`, `/clear`
- `/config`
- `/role`, `/rolepanel`
- `/broadcast`, `/giveaway`, `/ticketpanel`

Discord command permissions are set on the moderator commands. The bot's role must also be high enough and have the relevant permissions.

## CV profiles

`krd cv` asks the member to send one message using this format:

```text
Display name | Work | Device (optional) | Spoken languages | Programming languages | Country/region (optional) | Bio (optional)
```

Example:

```text
Bawar | Web Developer | GT30 Pro | Kurdish, English | HTML, CSS, JavaScript | Kurdistan | I build websites.
```

The bot saves the CV in PostgreSQL and publishes it in the channel. `krd profile` shows the saved CV and KRD balance; `krd profile @member` shows another member's public CV. The Discord avatar is shown as the profile thumbnail. The CV intentionally does not request legal full name, exact age, date of birth, phone number, or precise home address. Members should only share information they are comfortable making public.

## Games and KRD coins

- `krd trivia`: three choices; correct answer awards 25 KRD.
- `krd riddle`: three choices; correct answer awards 20 KRD.
- `krd guess`: five choices; correct answer awards 15 KRD.
- `krd cf` / `krd coinflip`: two outcomes, for fun only.
- `krd dice`: a dice roll, for fun only.

There are no entry fees, wagers, or coin deductions for wrong answers. `krd daily` and `krd work` provide cooldown-based rewards. `krd pay @member amount` transfers existing KRD coins through a database transaction and checks the sender's balance.

## Music

Use `krd p <SoundCloud URL or song name>` while connected to a voice channel. Also available: `krd pause`, `krd resume`, `krd skip`, `krd stop`, `krd queue`, `krd nowplaying`, `krd volume 1-100`, and `krd leave`.

The included Discord Player v7 default extractors support SoundCloud and direct audio URLs. YouTube playback was removed from Discord Player v7's official extractors; YouTube and TikTok URLs are therefore rejected in this build. Music playback still depends on the source being playable, the bot's Connect/Speak permissions, and the host's FFmpeg installation. The supplied Dockerfile installs FFmpeg. A successful source-code check does not replace a live voice-channel test.

A small domain blocklist rejects several known adult-content domains. It is not a complete content filter.

## Role panel and server tools

`/rolepanel` can publish a self-role panel with up to 20 roles, a title/header, description, footer, and a thumbnail image shown at the top-right of the embed. Only safe, non-staff roles below the bot's highest role are accepted.

## Requirements and setup

- Node.js 20.11+
- PostgreSQL
- Discord bot token and application ID
- Discord Developer Portal **Message Content Intent** and **Server Members Intent** enabled
- FFmpeg (installed by the included Dockerfile)

Environment variables:

- `DISCORD_TOKEN`
- `DISCORD_CLIENT_ID`
- `DISCORD_GUILD_ID` (optional; registers commands to one test server)
- `DATABASE_URL`
- `PGSSL` (optional)
- `LOG_LEVEL` (optional)

Install and validate:

```bash
npm install
npm run check
npm test
npm run commands:deploy
npm start
```

For Railway, keep the existing PostgreSQL service and `DATABASE_URL` reference. After a code deployment, run `npm run commands:deploy` once in the bot service console. This updates the slash command set so only moderator tools remain in the slash menu. Do not delete the database or change existing Railway variables for this update.

Never commit `.env` or share the Discord bot token. If a token has been exposed, rotate it in the Discord Developer Portal and update the Railway variable.
