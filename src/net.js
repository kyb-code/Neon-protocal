// net.js — P2P networking via PeerJS (public signaling relay). Host-authoritative.
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I confusion
const ID_PREFIX = 'neonprotocol-raid-';

export function genCode() {
  let s = '';
  for (let i = 0; i < 5; i++) s += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  return s;
}

export class Net {
  constructor() {
    this.peer = null;
    this.conns = [];     // host: guest connections; guest: [conn to host]
    this.isHost = false;
    this.code = null;
    this.onMessage = null;   // (msg, conn) => {}
    this.onPeerJoin = null;  // host: (conn) => {}
    this.onPeerLeave = null; // (conn) => {}
    this.onError = null;     // (err) => {}
    this.destroyed = false;
  }

  available() { return typeof window.Peer !== 'undefined'; }

  host(onReady) {
    if (!this.available()) { this.onError && this.onError('peerjs-missing'); return; }
    this.isHost = true;
    this.code = genCode();
    this.peer = new window.Peer(ID_PREFIX + this.code);
    this.peer.on('open', () => onReady && onReady(this.code));
    this.peer.on('connection', (conn) => {
      if (this.conns.length >= 3) { conn.close(); return; } // max 4 players total
      conn.on('open', () => {
        this.conns.push(conn);
        this.onPeerJoin && this.onPeerJoin(conn);
      });
      conn.on('data', (data) => this.onMessage && this.onMessage(data, conn));
      conn.on('close', () => {
        const i = this.conns.indexOf(conn);
        if (i !== -1) this.conns.splice(i, 1);
        this.onPeerLeave && this.onPeerLeave(conn);
      });
      conn.on('error', () => {});
    });
    this.peer.on('error', (e) => this.onError && this.onError(e.type || 'error'));
  }

  join(code, onReady) {
    if (!this.available()) { this.onError && this.onError('peerjs-missing'); return; }
    this.isHost = false;
    this.code = code.toUpperCase().trim();
    this.peer = new window.Peer();
    let opened = false;
    this.peer.on('open', () => {
      const conn = this.peer.connect(ID_PREFIX + this.code, { reliable: true });
      const failTimer = setTimeout(() => { if (!opened) this.onError && this.onError('timeout'); }, 9000);
      conn.on('open', () => {
        opened = true;
        clearTimeout(failTimer);
        this.conns = [conn];
        onReady && onReady();
      });
      conn.on('data', (data) => this.onMessage && this.onMessage(data, conn));
      conn.on('close', () => { if (opened) this.onPeerLeave && this.onPeerLeave(conn); });
      conn.on('error', () => { if (!opened) this.onError && this.onError('connect'); });
    });
    this.peer.on('error', (e) => {
      if (!opened) this.onError && this.onError(e.type || 'error');
    });
  }

  send(msg, conn) {
    try { (conn || this.conns[0]) && (conn || this.conns[0]).send(msg); } catch (e) { /* dropped */ }
  }

  broadcast(msg) {
    for (const c of this.conns) {
      try { c.send(msg); } catch (e) { /* dropped */ }
    }
  }

  destroy() {
    this.destroyed = true;
    this.onMessage = this.onPeerJoin = this.onPeerLeave = this.onError = null;
    try { if (this.peer) this.peer.destroy(); } catch (e) { /* already gone */ }
    this.peer = null;
    this.conns = [];
  }
}
