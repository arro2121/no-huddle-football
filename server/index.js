// Friend games: each five character code opens one private room that holds two phones and passes messages between them.
// Nothing is stored. Everything else on the site is a plain file from ./site.
import { DurableObject } from 'cloudflare:workers';

export default {
  async fetch(req, env) {
    const url = new URL(req.url), m = /^\/room\/([BCDFGHJKMNPQRTVWXZ2-9]{5})$/.exec(url.pathname);
    if (!m) return env.ASSETS.fetch(req);
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('This address is only for live games.', { status: 426 });
    let from = ''; try { from = new URL(req.headers.get('Origin')).host } catch (e) {}
    if (from !== url.host) return new Response('Not allowed', { status: 403 });
    return env.ROOMS.get(env.ROOMS.idFromName(m[1])).fetch(req);
  }
};

export class Room extends DurableObject {
  rate = new Map();
  live(not) { return this.ctx.getWebSockets().filter(w => w !== not && w.readyState === 1 && !w.deserializeAttachment()?.gone) }
  tell(w, m) { try { w.send(m) } catch (e) {} }
  drop(w, code, why) { w.serializeAttachment({ ...w.deserializeAttachment(), gone: 1 }); try { w.close(code, why) } catch (e) {} }

  async fetch(req) {
    const q = new URL(req.url).searchParams, id = (q.get('t') || '').slice(0, 24), how = q.get('h');
    const [client, server] = Object.values(new WebSocketPair());
    const all = this.live(), old = all.filter(w => w.deserializeAttachment()?.id === id), others = all.filter(w => !old.includes(w));
    this.ctx.acceptWebSocket(server); server.serializeAttachment({ id });
    // new: the code must be unused. join: someone must be waiting. back: a phone that lost its connection returns.
    const no = !id || others.length > 1 || (how === 'new' && others.length) ? 4003 : how === 'join' && !others.length ? 4004 : 0;
    if (no) this.drop(server, no, no === 4003 ? 'full' : 'nobody');
    else { for (const w of old) this.drop(w, 4001, 'replaced'); for (const w of others) { this.tell(w, 'hi'); this.tell(server, 'hi') } }
    return new Response(null, { status: 101, webSocket: client });
  }
  webSocketMessage(ws, msg) {
    if (ws.deserializeAttachment()?.gone) return;
    if (typeof msg !== 'string' || msg.length > 6000) return this.drop(ws, 1009, 'too big');
    const now = Date.now(); let r = this.rate.get(ws); if (!r || now - r.t > 1000) this.rate.set(ws, r = { t: now, n: 0 });
    if (++r.n > 60) return;
    for (const w of this.live(ws)) this.tell(w, msg);
  }
  webSocketClose(ws, code) { this.left(ws); try { ws.close(code >= 3000 && code < 5000 ? code : 1000) } catch (e) {} }
  webSocketError(ws) { this.left(ws) }
  left(ws) { this.rate.delete(ws); if (!ws.deserializeAttachment()?.gone) for (const w of this.live(ws)) this.tell(w, 'by') }
}
