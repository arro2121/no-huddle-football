// Copies the game from ../site into www for the app, so it plays with no connection. Nothing is downloaded when the app runs.
import { cpSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
cpSync('../site', 'www', { recursive: true, force: true });
let h = readFileSync('www/index.html', 'utf8');
const outside = [...h.matchAll(/<(?:script|link)[^>]+(?:src|href)="(https?:[^"]+)"/g)].map(m => m[1]);
if (outside.length) throw new Error('The app must carry everything itself, but the page loads ' + outside.join(', '));
// only for the automatic check on GitHub: plays through the game by itself and says what it sees
if (process.env.SELF_TEST) { cpSync('selftest.js', 'www/selftest.js'); h = h.replace('</body>', '<script src="selftest.js"></script></body>'); }
writeFileSync('www/index.html', h);
for (const f of ['three.min.js', 'player.js', 'moves.js', 'native.js']) if (!existsSync('www/' + f)) throw new Error('Missing ' + f);
console.log('Game version', readFileSync('www/version.txt', 'utf8').trim());
