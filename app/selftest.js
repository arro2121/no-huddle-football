// Only added to the automatic check on GitHub, never to the app people download. It plays the game by itself and prints what it finds.
(async () => {
  const say = (...a) => console.log('SELFTEST ' + a.join(' ')), wait = ms => new Promise(r => setTimeout(r, ms));
  const until = async (f, ms = 60000) => { const t = Date.now(); while (Date.now() - t < ms) { let v; try { v = f() } catch (e) {} if (v) return v; await wait(60) } throw new Error('Waited too long for ' + f) };
  const shot = async (n, ms = 9000) => { await wait(500); say('SHOT', n); await wait(ms) };
  addEventListener('error', e => say('ERROR', e.message, (e.error && e.error.stack || '').slice(0, 300))); addEventListener('unhandledrejection', e => say('ERROR', e.reason && (e.reason.stack || e.reason)));
  const fps = async n => { let k = 0, on = 1, worst = 0, l = 0; const f = t => { k++; if (l) worst = Math.max(worst, t - l); l = t; if (on) requestAnimationFrame(f) }; requestAnimationFrame(f); await wait(4000); on = 0; say('FPS', n, (k / 4).toFixed(1), 'worst', worst.toFixed(0), 'ms, picture', quality.toFixed(2)) };
  const press = (type, x, y) => $('c').dispatchEvent(new PointerEvent(type, { pointerId: 7, clientX: x, clientY: y, bubbles: true, isPrimary: true, pointerType: 'touch' }));
  try {
    say('SHOT', '00-loading'); await until(() => !document.getElementById('ld'), 90000);
    await until(() => document.getElementById('c_y') || document.getElementById('st')); say('START', performance.now().toFixed(0), 'ms');
    const gl = R3.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); say('GPU', x && gl.getParameter(x.UNMASKED_RENDERER_WEBGL), 'webgl2', R3.capabilities.isWebGL2, 'film', !!fx);
    say('APP', isApp, Object.keys(Capacitor.Plugins).join()); const st = getComputedStyle(document.documentElement);
    const sf = document.createElement('div'); sf.style.cssText = 'position:fixed;top:env(safe-area-inset-top);bottom:env(safe-area-inset-bottom)'; document.body.append(sf); const r = sf.getBoundingClientRect(); say('SCREEN', innerWidth, innerHeight, 'safe', r.top, innerHeight - r.bottom, 'dpr', devicePixelRatio); sf.remove();
    await shot('01-welcome'); if ($('c_n')) $('c_n').click(); await until(() => $('st')); await fps('home');
    save.gq = 1; setQ(); await shot('02-home');
    hap('MEDIUM'); store(); natSave(1); await wait(600); const p = await Capacitor.Plugins.Preferences.get({ key: 'save' }); say('BACKUP', p.value && JSON.parse(p.value).camp === save.camp);
    say('SHARE', !!capP('Share'), !!capP('Filesystem'), 'video', rpVid(), rpType());
    const down = (los, play) => { LV = null; MODE = 'run'; save.run = { wins: 0, loss: 0, ups: {} }; LDIF = -1; home = false; RP.on = 0; save.seen = { off: 1, def: 1, thrown: 1, run: 1, ctap: 9, hr: 9, scr: 9 }; begin(); intro = 0; $('vs').hidden = true; $('bug').hidden = false; Object.assign(G, { poss: 0, ko: 0, pat: 0, los, first: Math.min(100, los + 10), down: 1, wx: 2 }); G.st.fl = 9; S.ph = 'pre'; presnap(); if (play) { S.play = PLAYS.find(q => q.n == play); lineup(S.play, 'c3') } call(''); tip('') };
    down(35, 'Smash'); await wait(1500); await shot('03-play-call');
    $('hike').click(); await until(() => S.ph == 'pass'); await until(() => S.t > .8); press('pointerdown', 200, 480); for (let i = 1; i < 10; i++) { press('pointermove', 200 - i * 3, 480 + i * 15); await wait(16) } say('AIM', !!S.aim); await fps('passing'); press('pointerup', 173, 615);
    await until(() => S.ph == 'dead' || S.ph == 'run', 20000).catch(() => {}); say('AFTER THROW', S.ph, S.res && S.res.type);
    down(92, 'Slants'); await wait(600); $('hike').click(); await until(() => S.ph == 'pass'); await wait(400); S.run = S.wr[0]; S.run.x = 4; S.run.y = 98; S.run.vy = 5; S.ph = 'run'; await until(() => S.ph == 'dead', 9000).catch(() => end('td', 101, {})); await wait(600); await shot('04-touchdown', 1200);
    await until(() => RP.on == 1, 15000); await wait(1200); rpHold(); RP.pz = 1; RP.a += .8; RP.el = .25; rpUI(); await shot('05-replay'); rpEnd();
    title(); mtOpen(); document.querySelector('[data-mk]').click(); await shot('05-myteam', 7000);
    title(); newFr(HT); save.fr = FR; saveFr(); { const t0 = performance.now(); hub('home'); const t1 = performance.now(); let k = 0, worst = 0, l = t1; while (k++ < 40) { await new Promise(r => requestAnimationFrame(r)); const n = performance.now(); worst = Math.max(worst, n - l); l = n } const B = document.querySelector('#sheet .body'), r = B.getBoundingClientRect(); say('SEASON built in', (t1 - t0).toFixed(0), 'ms, worst frame after', worst.toFixed(0), 'ms, see-through', getComputedStyle(B).opacity, 'height', r.height.toFixed(0), 'play button', !!$('fp') && $('fp').getBoundingClientRect().height.toFixed(0)); if (getComputedStyle(B).opacity != '1' || r.height < 400 || !$('fp')) say('ERROR the season screen is empty') } await shot('06-season');
    levels(); await shot('07-levels'); title(); settings(); await shot('08-settings'); title();
    if (location.search != '#') { online(); await until(() => OL && OL.me, 15000).then(() => say('ONLINE', OL.me.name, OL.me.r), () => say('ONLINE could not connect')); await shot('09-online'); if (OL && OL.me) say('FORGET', await olForget()); olStop() }
    say('DONE');
  } catch (e) { say('ERROR', e.stack || e); say('SHOT', 'error'); await wait(4000); say('DONE') }
})();
