# ڕێبەرا KRD.DEV Bot v2.4.0

## فەرمانێن ئەندامان

ئەندامان فەرمانان ب پەیاما ئاسایی و prefix ـا `krd` بکار دئینن؛ نە slash. وەڵاما بۆتێ د هەمان چەنێ دا دێتە نڤیسین و هەمی ئەندامێن دبینن چەنێ دکارن ببینن.

```text
krd help
krd h
krd p <SoundCloud URL یان ناڤێ گۆرانی>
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

`krd help` تەنها فەرمانێن ئەندامان نیشان ددەت؛ فەرمانێن moderator تێدا نینن.

## فەرمانێن moderator

ئەم فەرمانە تەنها Slash ـن و ب prefix ـا `krd` ناکارکن:

- `/ban`، `/kick`، `/timeout`، `/untimeout`
- `/warn`، `/warnings`
- `/purge`، `/clear`
- `/config`
- `/role`، `/rolepanel`
- `/broadcast`، `/giveaway`، `/ticketpanel`

## CV ـا ئەندام

`krd cv` پەیامەکێ ددەت و داوا دکەت زانیارییێن خۆ ب ئەڤ ڕیزبەندییێ بنێری:

```text
Display name | Work | Device (optional) | Spoken languages | Programming languages | Country/region (optional) | Bio (optional)
```

نموونە:

```text
Bawar | Web Developer | GT30 Pro | Kurdish, English | HTML, CSS, JavaScript | Kurdistan | I build websites.
```

CV د PostgreSQL دا دهێتە پاراستن و د چەنێ دا ب Embed ـەکا گشتی دهێتە نیشاندان. `krd profile` CV و باڵانسا KRD ـێ نیشان ددەت؛ `krd profile @member` CV ـا ئەندامەکێ دی نیشان ددەت. وێنەیا Discord ـێ ئەندام د thumbnail ـێ سەر-ڕاست دا دهێتە نیشاندان.

بۆ پاراستنا تایبەتمەندیێ، CV ناڤێ یاسایی تەواو، تەمەنێ ورد، ڕۆژا لەدایکبوونێ، ژمارەیا تەلەفونێ یان ناڤونیشانا مالێ داوا ناکەت. تەنها زانیارییێن گشتی بنێرە.

## یاری و KRD Coins

- `krd trivia`: سێ هەلبژاردن؛ وەڵاما ڕاست +25 KRD.
- `krd riddle`: سێ هەلبژاردن؛ وەڵاما ڕاست +20 KRD.
- `krd guess`: پێنج هەلبژاردن؛ وەڵاما ڕاست +15 KRD.
- `krd cf` / `krd coinflip`: دوو ئەنجام، تەنها بۆ خۆشی.
- `krd dice`: تاس، تەنها بۆ خۆشی.

هیچ پارەدانێ بۆ چوونە ناڤ یارییان، wager یان کەمکرنا KRD بۆ وەڵاما خەلەت نینە. `krd daily` و `krd work` بەپێی cooldown پارە ددەن. `krd pay @member amount` پارە ب transaction ـا database دگوازیتەڤە و باڵانسا نێرەر دپشکنیت.

## موزیک

د کەناڵا دەنگی دا بچۆ و بنڤیسە:

```text
krd p <SoundCloud URL یان ناڤێ گۆرانی>
```

فەرمانێن دی: `krd pause`، `krd resume`، `krd skip`، `krd stop`، `krd queue`، `krd nowplaying`، `krd volume 1-100`، `krd leave`.

Discord Player v7 ب extractor ـێن فەرمی SoundCloud و direct audio URL پشتگیری دکەت. YouTube playback ژ extractor ـێن فەرمی v7 هاتیە ژێبرن؛ بۆیە YouTube و TikTok ل ڤێ build ـێ دا ناکارکن. موزیک هەر پێدڤی ب مۆڵەتێن Connect/Speak، سەرچاوەیا کارا و FFmpeg هەیە. Dockerfile ـا پڕۆژە FFmpeg دادمەزرێنیت. پشکنینا Syntax بەس نینە بۆ پشتڕاستکرنا پەخشکرنا ڕاستەقینە؛ پێویستە د کەناڵەکا دەنگی دا تاقی بکرێت.

## Role Panel

`/rolepanel` تا 20 ڕۆڵ، Header/Title، Description، Footer و Thumbnail ـا ل سەر-ڕاست دروست دکەت. تەنها ڕۆڵێن ئاسایی یێن ژ ڕۆڵا بۆتێ نزم دهێنە قبوڵکرن.

## پێداویستی و دامەزراندن

- Node.js 20.11 یان نویتر
- PostgreSQL
- Discord Bot Token و Application ID
- چالاککرنا **Message Content Intent** و **Server Members Intent** د Discord Developer Portal دا
- FFmpeg (د Dockerfile دا هاتیە دانان)

Variables ـێن پێدڤی:

- `DISCORD_TOKEN`
- `DISCORD_CLIENT_ID`
- `DISCORD_GUILD_ID` (ئارەزوومەندانە)
- `DATABASE_URL`
- `PGSSL` (ئارەزوومەندانە)
- `LOG_LEVEL` (ئارەزوومەندانە)

دوای Deploy ل Railway، د Console ـا Bot Service دا تەنها جارێک ئەڤ فەرمانە جێبەجێ بکە:

```bash
npm run commands:deploy
```

ئەم فەرمانە مێنیویا Slash نوێ دکەت و تەنها فەرمانێن moderator تێدا ددەمینن. PostgreSQL مەسڕەوە و `DATABASE_URL` یان Variables ـێن Railway مەگۆڕە. `.env` و Discord Token ب GitHub ـێ ڤە مەکە.
