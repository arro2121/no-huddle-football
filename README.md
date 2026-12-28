# No Huddle Football

A 3D American football game for your phone, live at https://nohuddlefootball.com

- `site/` is the whole game. Every file in it is served as is, with no build step.
- `server/index.js` connects two phones for friend games, and runs matchmaking and rankings for online draft.
- `wrangler.jsonc` tells Cloudflare which folder to put online.

Pushing to `main` updates the website once this repository is connected in Cloudflare (Workers & Pages, no-huddle-football, Settings, Builds).
