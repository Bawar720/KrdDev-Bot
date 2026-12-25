# ڕێبەرا KRD.DEV Bot v2.5.0

## جیاوازی Prefix ـەکان

- **`kd`**: یاری، KRD Coins و پرۆفایلی یاریزان.
- **`krd`**: CV، زانیاریی سێرڤەر/بەکارهێنەر و پێشنیار.
- **`kr`**: تەنها میوزیک.

هەموو وەڵامەکان لە هەمان چەنەڵدا بە شێوەی گشتی دەردەکەون.

## یاری و KRD Coins — Prefix: `kd`

| فەرمان | Alias | کار |
|---|---|---|
| `kd coinflip` | `kd cf` | شێر یان تاسەر |
| `kd trivia` | `kd tr` | پرسیاری زانیاری؛ بردن +25 KRD |
| `kd riddle` | `kd rd` | مەتەل؛ بردن +20 KRD |
| `kd guess` | `kd gs` | ژمارەی نهێنی؛ بردن +15 KRD |
| `kd dice` | `kd dc` | تاس بۆ خۆشی |
| `kd leaderboard` | `kd ld` | لیستی پێشەنگان |
| `kd balance` | `kd bal` | باڵانسی کۆین |
| `kd profile` | `kd prf` | پرۆفایلی یاریزان، کۆین، XP و پلە |
| `kd math` | `kd mt` | بیرکاری؛ بردن +20 KRD |
| `kd word` | `kd wd` | ڕێکخستنەوەی وشە؛ بردن +20 KRD |
| `kd daily` / `kd work` | — | پاداشتی بە cooldown |
| `kd pay @member 100` | — | گواستنەوەی کۆین |

یارییەکان بەبێ wager و بەبێ کەمکردنەوەی کۆین بۆ وەڵامی هەڵە کار دەکەن. Coinflip و Dice تەنها بۆ خۆشیین؛ کۆین نادەن و وەرناگرن.

## CV و زانیاریی سێرڤەر — Prefix: `krd`

- `krd cv`: CV بە پرسیاری یەک بە یەک دروست دەکات. لە هەر هەنگاوێکدا `skip` بۆ خانەی ئارەزوومەندانە و `cancel` بۆ هەلوەشاندنەوە بەکاربهێنە.
- `krd profile [@member]` یان `krd prf`: CV ـی ئەندام پیشان دەدات.
- `krd serverinfo` یان `krd si`: کارتی زانیاریی سێرڤەر.
- `krd userinfo [@member]` یان `krd ui`: کارتی ئەندام.
- `krd suggest`، `krd sugg`، `krd peshnyar` یان `krd py`: پێشنیار.
- `krd poll پرسیار | هەڵبژاردن 1 | هەڵبژاردن 2`: ڕاپرسی.

CV خانەکانی Display name، Title، Work، Device، Spoken languages، Programming languages، Region و Bio هەیە. Title لە سەرەوەی Embed و Bio لە خوارەوەی خانەکانە. وێنەی Discord لە Thumbnail ـدا دەردەکەوێت. `krd profile` تەنها CV ـە؛ `kd profile` تەنها پرۆفایلی یاریزانە.

## میوزیک — Prefix: `kr`

- `kr play <ناوی گۆرانی/لینک>` یان `kr p <ناو/لینک>`: Play.
- `kr queue` / `kr q`: ڕیزی گۆرانی.
- `kr nowplaying` / `kr np`: گۆرانیی ئێستا.
- `kr volume 1-100` / `kr vol 1-100`: دەنگ.
- `kr pause` / `kr ps`: وەستاندن.
- `kr resume` / `kr rs`: بەردەوامبوون.
- `kr skip`، `kr stop`، `kr leave`: کۆنترۆڵی تر.

**تێبینی alias:** `kr p` بۆ Play ـە. چونکە `p` ناتوانێت هەمان کات دوو مانا هەبێت، Pause بە `kr pause` یان `kr ps` کار دەکات.

ئەم build ـە SoundCloud و direct audio URL پشتگیری دەکات؛ YouTube/TikTok playback لە extractor ـی Discord Player v7 پشتگیری ناکرێت. بۆت پێویستی بە Connect/Speak و FFmpeg هەیە.

## فەرمانێن Moderator

ئەم فەرمانان هەر وەک خۆیان Slash-only دەمێنن و لە prefix help ـی ئەنداماندا نیشان نادرێن: `/ban`، `/kick`، `/timeout`، `/untimeout`، `/warn`، `/warnings`، `/purge`، `/clear`، `/config`، `/role`، `/rolepanel`، `/broadcast`، `/giveaway`، `/ticketpanel`.

## Deploy

1. ناوەڕۆکی ZIP ـەکە لە root ـی GitHub repository دابنێ، نەک لە فولدەرێکی زیادەی ناوەوە.
2. Commit و Push بکە و چاوەڕێی Deploy ـی Railway بکە.
3. لە Discord Developer Portal، **Message Content Intent** چالاک بێت.
4. لە Railway Console ی خزمەتگوزاریی Bot، جارێک `npm run commands:deploy` جێبەجێ بکە.

PostgreSQL و `DATABASE_URL` و Variables ـی Railway مەسڕەوە و مەگۆڕە. Migration ـی `title` خۆکارانە لە startup جێبەجێ دەبێت و داتای CV ـی کۆن دەپارێزێت.


## Prefix help menus (v2.6)
- `kd help` shows game and KRD Coins commands.
- `krd help` shows CV, server, member, and community commands.
- `kr help` shows music commands.
- YouTube URLs are not converted to audio by this build. Use supported SoundCloud searches/URLs or direct audio URLs that you have permission to play.
- Games award coins for correct answers/wins; they do not accept coin wagers or deduct coins for losses.
