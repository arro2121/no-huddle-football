# Putting No Huddle Football on the App Store

Everything below is ready to copy into App Store Connect.

## What only you can do

1. **Join the Apple Developer Program** at developer.apple.com/programs. It costs 99 US dollars a year. Apple asks for an adult, so if you are under 18 a parent or guardian signs up, and the app is published under their name.
2. **Pick a support email.** Apple needs a way to reach you, and it has to be on the support page.
3. **Use a Mac with Xcode 26 or newer** to sign and upload the app.

## Uploading it from a Mac

1. Install Node 24 or newer and Xcode 26 or newer.
2. In Terminal, go to the `app` folder and run `npm ci`, then `npm run open`. Xcode opens with the game inside.
3. Click App on the left, then Signing & Capabilities, and pick your team.
4. Plug in an iPhone, choose it at the top, and press the play button. Play a few games.
5. Choose Product, then Archive, then Distribute App, then App Store Connect.
6. In App Store Connect, try it with TestFlight first. When you are happy, add the text and pictures below and press Submit for Review.

For every later update, raise the Build number in Xcode by one before you archive.

## The page

**Name** (30 letters at most)
No Huddle Football

**Subtitle** (30 letters at most)
Call it, throw it, win it

**Promotional text**
Build one team for 20 years, live a whole career from high school to the pros, climb 320 levels, or draft a team and play people online.

**Description**
Take the snap, read the defense and make the throw.

No Huddle Football is a 3D football game made for one thumb. Pull back to aim, let go to throw, then drag and swipe to break tackles. Every pass is your skill, not a dice roll.

DYNASTY
Build one team for 20 years. Draft, trade, hire coaches and handle the phones on deadline day. Coach the All-Star Game, chase titles and leave a legacy.

CAREER
Start in high school as a quarterback, running back, receiver, linebacker or cornerback. Earn offers, run the combine, get drafted and play your way to a statue. Then play as your son and try to beat your own numbers.

MY TEAM
Win games, open packs and build a lineup from more than 3,000 cards of fictional players in 45 sets, each with its own art. Beat 45 showdown teams, finish daily goals, climb ten divisions and trade cards and play your lineup against anyone online. Points only come from playing, and every pack shows its odds.

320 LEVELS
Short challenges in 32 stadiums. They get hard. Most people will not finish them all.

PLAY PEOPLE
Tap three cards at a time to draft a team, or jump into a match where every player is a 99 or an 80. Climb the rankings, enter the online playoffs, add friends and watch their games live. If nobody is around, a computer opponent steps in.

YOUR PLAYBOOK
Draw your own plays, change routes at the line, run options, flea flickers and fakes. Careful: the defense learns what you like.

REPLAYS YOU DIRECT
Spin the camera around your best plays and share them as a video.

No ads. No purchases. No account. Everything except online play works with no connection.

**Keywords** (100 letters at most)
quarterback,touchdown,dynasty,career,playbook,gridiron,sports,offline,multiplayer,draft,3d,american

**Pictures** The `store` folder next to this file has seven, already in the size Apple asks for on large iPhones (1320 by 2868). Upload them in order. Apple shrinks them for smaller phones.

**Category** Games, then Sports. Second choice: Action.

**Support link** https://nohuddlefootball.com/support.html

**Privacy link** https://nohuddlefootball.com/privacy.html

**Copyright** 2026, then the name on the developer account

**Price** Free

## App privacy answers

Do you collect data? Yes. Is any of it used to track people? No, for every one of these.

- **User ID**: a random code for online play. App functionality. Linked to the player.
- **Gameplay content**: online rating, wins and losses, friends list. App functionality. Linked to the player.
- **Customer support**: what someone writes in a bug report. App functionality. Not linked.
- **Other diagnostic data**: phone type and errors, only sent with a bug report. App functionality. Not linked.

## Age rating answers

- Violence: none beyond normal football tackles. Everything else: none.
- Gambling and contests: none.
- Loot boxes: decide this one with an adult. My Team has random card packs. They cost points earned by playing and can never be bought with money. Apple describes loot boxes as random items "for purchase" and does not say whether earned points count. Answering Yes is the careful choice and raises the age rating to at least 13. If you answer No, explain it in the review notes: "Card packs are bought only with points earned in games. No real money, no in-app purchases. Odds are shown before opening."
- Messages or chat between players: none. Names in online play are made up by the game. Someone who joins with an invite code sees the name you type.
- Players can swap cards in My Team by leaving an offer. There is no message and no money, only the card and a name the game made up.
- Friends can watch each other's online games. They see the game and nothing else.
- Web browsing: none.

## Notes for the reviewer

No sign in is needed. All single player modes work offline. To see online play, tap Play online on the home screen, then Find a match. If nobody is waiting, a computer opponent of the same level steps in. To delete all online data, open Settings and tap Delete everything and start over.
