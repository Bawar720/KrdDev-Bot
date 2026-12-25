# ڕێنمایی KRD.DEV Discord Bot (بە کوردی)

## 1. پێش Upload

1. فایلە ZIP ـەکە لە مۆبایلەکەت Extract بکە.
2. بچۆ ناو فۆڵدەری `KrdDev-Bot` ـی Extract کراوە.
3. ناوەڕۆکی ئەو فۆڵدەرە هەڵبژێرە: `src`، `package.json`، `Dockerfile`، `README.md` و فایلەکانی تر.
4. لە GitHub بچۆ بۆ Repository ـی `Bawar720/KrdDev-Bot`.
5. `Add file` → `Upload files` هەڵبژێرە و ناوەڕۆکی فۆڵدەری پرۆژەکە Upload بکە؛ فایلەکان دەبێت لە root ـی Repository بن، نەک لە ناو فۆڵدەری دووەمی `KrdDev-Bot`.
6. `Commit changes` بکە.

> فایلە ZIP ـەکە بە تەنها لە GitHub ـدا Extract نابێت؛ پێویستە سەرەتا لە مۆبایلەکەت Extract بکەیت، پاشان ناوەڕۆکەکە Upload بکەیت.

## 2. دروستکردنی Discord Bot

1. بچۆ بۆ https://discord.com/developers/applications و Application ـێکی نوێ دروست بکە.
2. لە بەشی Bot، Bot ـەکە دروست بکە و Token ـەکە وەربگرە؛ Token ـەکەت بە هیچ کەس مەدە.
3. لە Privileged Gateway Intents ئەمانە Enable بکە:
   - Server Members Intent
   - Message Content Intent
4. Application ID لە General Information کۆپی بکە.
5. Bot ـەکە بە scope ـەکانی `bot` و `applications.commands` بانگهێشتی Server ـەکەت بکە.

## 3. Railway

1. لە Railway پڕۆژەیەک دروست بکە و GitHub Repository ـەکەت Deploy بکە.
2. PostgreSQL Service زیاد بکە.
3. لە Variables ـی Bot Service ئەمانە دابنێ:
   - `DISCORD_TOKEN` = Token ـی Bot
   - `DISCORD_CLIENT_ID` = Application ID
   - `DATABASE_URL` = Reference ـی `DATABASE_URL` ـی PostgreSQL Service
   - `DISCORD_GUILD_ID` = ID ـی Server ـی تاقیکردنەوە (ئارەزوومەندانە)
   - `PGSSL` = `false`، مەگەر Database ـەکەت TLS داوا بکات
   - `LOG_LEVEL` = `info`
4. Deploy بکە و Logs ببینە. دەبێت `Database schema is ready` و `Logged in as ...` ببینیت.

## 4. Register ـکردنی Slash Commands

لە Terminal ـێک کە Node.js و npm ـی تێدایە:

```bash
npm install
npm run commands:deploy
```

پێشتر `.env` دروست بکە و Token، Application ID، و Database URL تێدا دابنێ. ئەگەر لە مۆبایلەکەت Terminal بەکار دەهێنیت، دەتوانیت ئەم هەنگاوە لە Ubuntu/Termux جێبەجێ بکەیت.

## 5. ڕێکخستنی Server

لە Discord ئەم فرمانانە بەکاربهێنە:

```text
/config logs channel:#bot-logs
/config welcome channel:#welcome
/config goodbye channel:#goodbye
/config autorole role:@Member
/config antispam enabled:true limit:6
/rolepanel role:@Announcements
/ticketpanel
```

## ئاگاداریی موزیک

بەشی موزیک تەنها SoundCloud و بەستەری ڕاستەوخۆی فایلە دەنگییەکان وەک سەرچاوەی پشتگیریکراو وەردەگرێت. YouTube و TikTok لەم وەشانەدا بۆ playback پشتگیری ناکرێن. چەند دۆمەینی ناوەڕۆکی گەورەساڵان لە blocklist ـێکی سادەدا ڕەت دەکرێنەوە؛ ئەمە فلتەرێکی تەواو نییە. FFmpeg لە Docker image ـەکەدا دانراوە.

## پاراستنی نهێنییەکان

- `.env` هەرگیز Upload مەکە.
- Token ـی Discord لە GitHub، Screenshot یان Chat بڵاو مەکەرەوە.
- ئەگەر Token ـەکەت بڵاو بوو، لە Discord Developer Portal نوێی بکەرەوە.

## فەرمانە نوێکان
- `/clear amount` و `/purge amount`: پاککردنەوەی نامەکانی دوا.
- `/balance`: بینینی باڵانسی کۆین.
- `/pay user amount`: ناردنی کۆین بۆ ئەندامێکی تر.
- `/leaderboard`: پێشەنگی کۆین، XP و ئاست.
- `/trivia`، `/riddle`، `/dice`، `/guess`، `/coinflip`: یارییەکانی کۆمەڵگا.

دوای Deploy، لە Railway > Console ئەم فەرمانە تەنها جارێک جێبەجێ بکە:
`npm run commands:deploy`

تێبینی: بەستەرەکانی YouTube و TikTok لەم وەشانەدا سەرچاوەی پشتگیریکراو نین و پەخشیان ناکرێت. هەر سەرچاوەیەکی نوێ پێویستی بە extractor ـێکی بەردەوام و تاقیکراوە هەیە.
