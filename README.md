# KRD.DEV Discord Bot v2.5.0

Discord.js v14, Discord Player v7 and PostgreSQL. Built for Railway deployment.

## Prefix groups

- `kd`: games, KRD Coins and game profile.
- `krd`: CV, server/member information, polls and suggestions.
- `kr`: music controls.

Member commands are normal public messages, not slash commands. Moderator tools remain slash-only.

### Games and coins (`kd`)

| Command | Alias | Result |
|---|---|---|
| `kd coinflip` | `kd cf` | Free coinflip game |
| `kd trivia` | `kd tr` | +25 KRD for a correct answer |
| `kd riddle` | `kd rd` | +20 KRD for a correct answer |
| `kd guess` | `kd gs` | +15 KRD for a correct answer |
| `kd dice` | `kd dc` | Free dice roll |
| `kd leaderboard` | `kd ld` | Server coin leaderboard |
| `kd balance` | `kd bal` | Current KRD balance |
| `kd profile` | `kd prf` | Game profile, coins, XP and rank |
| `kd math` | `kd mt` | +20 KRD for a correct answer |
| `kd word` | `kd wd` | +20 KRD for a correct answer |
| `kd daily`, `kd work` | | Cooldown rewards |
| `kd pay @member amount` | | Transfer existing coins |

Games do not use wagers or deduct coins for wrong answers. Coinflip and dice are for fun only and do not affect balances.

### CV and server tools (`krd`)

- `krd cv`: interactive step-by-step CV builder.
- `krd profile [@member]` / `krd prf`: public CV profile.
- `krd serverinfo` / `krd si`: redesigned server overview embed.
- `krd userinfo [@member]` / `krd ui`: member card.
- `krd suggest`, `krd sugg`, `krd peshnyar`, `krd py`: suggestion.
- `krd poll question | option 1 | option 2`: public poll.

CV fields: display name, title, work, device, spoken languages, programming languages, region and bio. The title appears at the top of the embed; bio appears at the bottom. Discord avatar is used as the thumbnail. `krd profile` is the CV profile; `kd profile` is a separate game/economy profile. The CV builder does not request legal full name, exact age, date of birth, phone number or precise home address.

### Music (`kr`)

- Play: `kr play <song>` or `kr p <song>`
- Queue: `kr queue` / `kr q`
- Now playing: `kr nowplaying` / `kr np`
- Volume: `kr volume 1-100` / `kr vol 1-100`
- Pause: `kr pause` / `kr ps`
- Resume: `kr resume` / `kr rs`
- Also: `kr skip`, `kr stop`, `kr leave`

`kr p` means Play; Pause uses `kr pause` or `kr ps` to avoid an alias collision. Default Discord Player v7 extractors support SoundCloud and direct audio URLs, not YouTube/TikTok playback. Voice playback requires Connect/Speak permissions and FFmpeg.

### Moderator slash commands

`/ban`, `/kick`, `/timeout`, `/untimeout`, `/warn`, `/warnings`, `/purge`, `/clear`, `/config`, `/role`, `/rolepanel`, `/broadcast`, `/giveaway`, and `/ticketpanel` remain slash-only and are not shown in member prefix help.

## Deploy

1. Upload the ZIP contents to the root of the existing GitHub repository.
2. Commit and push; allow Railway to deploy.
3. Enable Discord Developer Portal **Message Content Intent**.
4. Run `npm run commands:deploy` once in the Railway bot service console.

Keep the existing PostgreSQL service, `DATABASE_URL`, and Railway variables. The database startup migration adds the CV title field without deleting existing CV data or economy balances.

```bash
npm install
npm run check
npm test
```

Never commit `.env` or share the Discord bot token. If a token was exposed, rotate it in the Discord Developer Portal and update the Railway variable.


## Prefix help menus (v2.6)
- `kd help` shows game and KRD Coins commands.
- `krd help` shows CV, server, member, and community commands.
- `kr help` shows music commands.
- YouTube URLs are not converted to audio by this build. Use supported SoundCloud searches/URLs or direct audio URLs that you have permission to play.
- Games award coins for correct answers/wins; they do not accept coin wagers or deduct coins for losses.
