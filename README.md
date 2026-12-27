# No Huddle Football

A 3D American football game for your phone, live at https://nohuddlefootball.com

- `site/` is the whole game. Every file in it is served as is, with no build step.
- `wrangler.jsonc` tells Cloudflare which folder to put online.

Pushing to `main` updates the website once this repository is connected in Cloudflare (Workers & Pages, no-huddle-football, Settings, Builds).
