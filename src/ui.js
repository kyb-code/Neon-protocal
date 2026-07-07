// ui.js — DOM screens: title, menu, meta, cores, codex, settings, pause, levelup, path, results + HUD
import { t, L, setLang, getLang } from './i18n.js';
import { META_UPGRADES, DASH_CORES, SPECIAL_ITEMS, SHIP_COLORS, SHIP_SHAPES } from './meta.js';
import { Player } from './player.js';
import { ENEMY_TYPES } from './enemies.js';
import { BOSSES } from './bosses.js';
import { UPGRADES, CATEGORIES } from './upgrades.js';
import { formatTime } from './utils.js';

const NODE_ICONS = { combat: '▣', elite: '★', cache: '⬡', repair: '✚', boss: '☠', bonus: '◆' };

export class UI {
  constructor(game) {
    this.game = game;
    this.root = document.getElementById('ui-root');
    this.hud = document.getElementById('hud');
    this.currentScreen = null;
    this.announceTimeout = null;
    this.resetArmed = false;

    // cached HUD elements
    this.el = {
      shield: document.querySelector('#bar-shield .bar-fill'),
      hp: document.querySelector('#bar-hp .bar-fill'),
      xp: document.querySelector('#bar-xp .bar-fill'),
      level: document.getElementById('level-num'),
      pips: document.getElementById('dash-pips'),
      sector: document.getElementById('hud-sector'),
      wave: document.getElementById('hud-wave'),
      credits: document.getElementById('hud-credits'),
      bossWrap: document.getElementById('boss-bar-wrap'),
      bossName: document.getElementById('boss-name'),
      bossBar: document.querySelector('#boss-bar .bar-fill'),
      combo: document.getElementById('combo-display'),
      hint: document.getElementById('hud-hint'),
      announce: document.getElementById('announce'),
      damageFlash: document.getElementById('damage-flash'),
    };
  }

  // ---------- helpers ----------
  clear() {
    this.root.innerHTML = '';
    this.currentScreen = null;
    this.resetArmed = false;
  }

  screen(id, inner) {
    this.clear();
    const div = document.createElement('div');
    div.className = 'screen';
    div.id = id;
    div.innerHTML = inner;
    this.root.appendChild(div);
    this.currentScreen = id;
    // hover sfx on buttons/cards
    div.querySelectorAll('.btn, .card, .meta-node, .core-card').forEach((b) => {
      b.addEventListener('mouseenter', () => this.game.audio.sfx('uiHover'));
    });
    return div;
  }

  bind(el, selector, fn) {
    el.querySelectorAll(selector).forEach((node) => {
      node.addEventListener('click', (ev) => { this.game.audio.sfx('uiClick'); fn(node, ev); });
    });
  }

  showHUD(show) { this.hud.classList.toggle('hidden', !show); }

  // ---------- TITLE ----------
  showTitle() {
    const s = this.screen('screen-title', `
      <h1 class="logo">NEON<span class="accent">_</span>PROTOCOL</h1>
      <div class="tagline">${t('tagline')}</div>
      <div class="hint" style="animation: pulse 1.6s infinite;">${t('menu.press_any')}</div>
      <style>@keyframes pulse { 0%,100%{opacity:0.4} 50%{opacity:1} }</style>
    `);
    const go = () => {
      window.removeEventListener('keydown', go);
      s.removeEventListener('click', go);
      this.game.audio.ensure();
      this.game.audio.sfx('uiClick');
      this.game.afterTitle();
    };
    window.addEventListener('keydown', go, { once: true });
    s.addEventListener('click', go, { once: true });
  }

  // ---------- MAIN MENU ----------
  showMenu() {
    const st = this.game.meta.data.stats;
    const s = this.screen('screen-menu', `
      <h1 class="logo" style="font-size:clamp(30px,5vw,60px)">NEON<span class="accent">_</span>PROTOCOL</h1>
      <div class="tagline">${t('tagline')}</div>
      <button class="btn" data-act="start">${t('menu.start')}</button>
      <button class="btn" data-act="coop" style="border-color:rgba(255,94,138,0.45)">⚔ ${t('menu.coop')}</button>
      <button class="btn" data-act="meta">${t('menu.meta')}</button>
      <button class="btn" data-act="shop">◆ ${t('menu.shop')}</button>
      <button class="btn" data-act="cores">${t('menu.cores')}</button>
      <button class="btn" data-act="customize">${t('menu.customize')}</button>
      <button class="btn" data-act="archive">${t('menu.archive')}</button>
      <button class="btn" data-act="codex">${t('menu.codex')}</button>
      <button class="btn" data-act="story">${t('menu.story')}</button>
      <button class="btn" data-act="settings">${t('menu.settings')}</button>
      <div class="hint mono">
        ⬡ ${this.game.meta.data.credits} &nbsp;|&nbsp; <span style="color:#ff5e8a">◆ ${this.game.meta.data.rubies}</span>
        &nbsp;|&nbsp; ${t('stats.runs')}: ${st.runs}
        &nbsp;|&nbsp; ${t('stats.bestSector')}: ${st.bestSector || '—'}
        &nbsp;|&nbsp; ${t('stats.victories')}: ${st.victories}
      </div>
    `);
    this.bind(s, '.btn', (b) => {
      const act = b.dataset.act;
      if (act === 'start') this.game.requestStartRun();
      else if (act === 'coop') this.showCoopMenu();
      else if (act === 'meta') this.showMeta();
      else if (act === 'shop') this.showShop();
      else if (act === 'cores') this.showCores();
      else if (act === 'customize') this.showCustomize();
      else if (act === 'archive') this.showArchive();
      else if (act === 'codex') this.showCodex();
      else if (act === 'story') this.game.startStory(true);
      else if (act === 'settings') this.showSettings('menu');
    });
  }

  // ---------- RUBY SHOP ----------
  showShop() {
    const meta = this.game.meta;
    const nodes = SPECIAL_ITEMS.map((item) => {
      const owned = meta.hasItem(item.id);
      const afford = meta.data.rubies >= item.cost;
      return `<div class="meta-node ${owned ? 'maxed' : ''} ${!owned && !afford ? 'locked' : ''}" data-id="${item.id}">
        <div class="mn-name">${item.icon} ${L(item.name)}</div>
        <div class="mn-desc">${L(item.desc)}</div>
        <div class="mn-cost" style="color:#ff5e8a">${owned ? '✓ ' + t('shop.owned') : '◆ ' + item.cost}</div>
      </div>`;
    }).join('');
    const s = this.screen('screen-shop', `
      <div class="panel" style="width:min(880px,94vw)">
        <h2 style="color:#ff5e8a;text-shadow:0 0 10px rgba(255,94,138,0.6)">${t('shop.title')}</h2>
        <div class="mono" style="text-align:center;color:#ff5e8a;margin-bottom:6px;letter-spacing:0.15em">
          ${t('shop.rubies')}: ◆ ${meta.data.rubies}
        </div>
        <div class="hint" style="margin:0 0 16px">${t('shop.hint')}</div>
        <div class="meta-grid">${nodes}</div>
        <div style="text-align:center;margin-top:20px">
          <button class="btn small" data-act="back">${t('menu.back')}</button>
        </div>
      </div>
    `);
    this.bind(s, '.meta-node', (node) => {
      const item = SPECIAL_ITEMS.find((d) => d.id === node.dataset.id);
      if (meta.buyItem(item)) { this.game.audio.sfx('purchase'); this.showShop(); }
      else this.game.audio.sfx('denied');
    });
    this.bind(s, '.btn', () => this.showMenu());
  }

  // ---------- PROTOCOL ARCHIVE (card compendium) ----------
  showArchive() {
    const rarOrder = { epic: 0, rare: 1, common: 2 };
    const sections = Object.keys(CATEGORIES).map((catKey) => {
      const cat = CATEGORIES[catKey];
      const cards = UPGRADES.filter((u) => u.cat === catKey)
        .sort((a, b) => rarOrder[a.rarity] - rarOrder[b.rarity])
        .map((u) => `
          <div class="meta-node" style="cursor:default;border-color:${u.rarity === 'epic' ? 'rgba(255,47,214,0.5)' : u.rarity === 'rare' ? 'rgba(0,240,255,0.5)' : 'var(--panel-border)'}">
            <div class="mn-name">${u.icon} ${L(u.name)}
              <span class="mn-level" style="color:${u.rarity === 'epic' ? 'var(--neon-magenta)' : u.rarity === 'rare' ? 'var(--neon-cyan)' : 'var(--text-dim)'}">${u.rarity.toUpperCase()}</span>
            </div>
            <div class="mn-desc">${L(u.desc)}</div>
            <div class="mn-cost" style="color:${cat.color}">${L(cat.name)} · ${t('archive.max')} ${u.max}</div>
          </div>`).join('');
      return `<div class="mono" style="color:${cat.color};font-size:13px;letter-spacing:0.25em;margin:18px 0 10px;text-shadow:0 0 8px ${cat.color}">
          ■ ${L(cat.name)}</div>
        <div class="meta-grid">${cards}</div>`;
    }).join('');
    const s = this.screen('screen-archive', `
      <div class="panel" style="width:min(920px,94vw)">
        <h2>${t('archive.title')}</h2>
        <div class="hint" style="margin:0 0 4px">${t('archive.hint')} (${UPGRADES.length})</div>
        ${sections}
        <div style="text-align:center;margin-top:20px">
          <button class="btn small" data-act="back">${t('menu.back')}</button>
        </div>
      </div>
    `);
    this.bind(s, '.btn', () => this.showMenu());
  }

  // ---------- CO-OP: menu / lobby / offer / result ----------
  showCoopMenu(errorMsg) {
    const s = this.screen('screen-coopmenu', `
      <div class="panel" style="text-align:center;min-width:min(560px,92vw)">
        <h2 style="color:#ff5e8a;text-shadow:0 0 12px rgba(255,94,138,0.6)">${t('coop.title')}</h2>
        <div class="hint" style="margin:0 0 18px">${t('coop.subtitle')}</div>
        ${errorMsg ? `<div class="mono" style="color:var(--neon-red);font-size:13px;margin-bottom:14px">${errorMsg}</div>` : ''}
        <button class="btn" data-act="host">⚑ ${t('coop.host')}</button>
        <div style="display:flex;gap:8px;justify-content:center;align-items:center;margin:7px auto;max-width:300px">
          <input id="coop-code-input" class="mono" maxlength="5" placeholder="${t('coop.enter_code')}"
            style="flex:1;background:rgba(0,240,255,0.05);border:1px solid var(--panel-border);color:#fff;
            padding:12px;font-size:16px;letter-spacing:0.4em;text-align:center;text-transform:uppercase;outline:none">
          <button class="btn small" style="min-width:auto;margin:0" data-act="join">${t('coop.join')}</button>
        </div>
        <div class="hint" style="margin-top:14px">${t('coop.online_note')}</div>
        <button class="btn small" style="margin-top:14px" data-act="back">${t('menu.back')}</button>
      </div>
    `);
    const inp = s.querySelector('#coop-code-input');
    inp.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') this.game.joinCoop(inp.value);
    });
    this.bind(s, '.btn', (b) => {
      const act = b.dataset.act;
      if (act === 'host') this.game.hostCoop();
      else if (act === 'join') this.game.joinCoop(inp.value);
      else this.game.toMenu();
    });
  }

  showLobby(opts) {
    // opts: {code, roster: [{name,color,shape}], isHost, canStart}
    const rows = opts.roster.map((r, i) => `
      <div class="srow"><span class="k" style="color:${r.color}">▶ ${r.name}${i === 0 ? ' — ' + t('coop.hostTag') : ''}${opts.youIndex === i ? ' (' + t('coop.you') + ')' : ''}</span>
      <span class="v" style="color:${r.color}">${r.shape.toUpperCase()}</span></div>`).join('');
    const s = this.screen('screen-lobby', `
      <div class="panel" style="text-align:center;min-width:min(560px,92vw)">
        <h2 style="color:#ff5e8a">${t('coop.title')}</h2>
        ${opts.code ? `
          <div class="mono" style="color:var(--text-dim);font-size:11px;letter-spacing:0.3em">${t('coop.code_label')}</div>
          <div class="mono" style="color:#fff;font-size:44px;letter-spacing:0.35em;text-shadow:0 0 18px #ff5e8a;margin:6px 0 18px">${opts.code}</div>
        ` : `<div class="mono" style="color:var(--text-dim);margin:10px 0 18px">${t('coop.waiting')}</div>`}
        <div class="mono" style="color:var(--text-dim);font-size:11px;letter-spacing:0.25em;margin-bottom:6px">${t('coop.players')} (${opts.roster.length}/4)</div>
        <div class="stats-table">${rows}</div>
        ${opts.isHost ? `<button class="btn" data-act="start" ${opts.roster.length < 2 ? 'disabled' : ''}>⚔ ${t('coop.start')}</button>
          ${opts.roster.length < 2 ? `<div class="hint">${t('coop.need2')}</div>` : ''}` : `<div class="hint">${t('coop.waiting')}</div>`}
        <button class="btn small danger" style="margin-top:10px" data-act="back">${t('menu.back')}</button>
      </div>
    `);
    this.bind(s, '.btn', (b) => {
      if (b.dataset.act === 'start') this.game.startCoopRaid();
      else this.game.leaveCoop();
    });
  }

  // non-blocking upgrade offer during co-op (game keeps running behind it)
  showCoopOffer(cards, cb) {
    this.hideCoopOffer();
    const div = document.createElement('div');
    div.id = 'coop-offer';
    div.style.cssText = 'position:absolute;bottom:26px;left:50%;transform:translateX(-50%);z-index:20;display:flex;gap:10px;pointer-events:auto';
    div.innerHTML = cards.map((u, i) => `
      <div class="card r-${u.rarity}" data-i="${i}" style="width:170px;min-height:150px;padding:12px 10px">
        <div class="rarity">${u.rarity}</div>
        <div class="icon" style="font-size:24px;margin:2px 0 6px">${u.icon}</div>
        <div class="name" style="font-size:12px;min-height:auto">${L(u.name)}</div>
        <div class="desc" style="font-size:10px">${L(u.desc)}</div>
        <div class="stacks">[${i + 1}]</div>
      </div>`).join('');
    document.getElementById('ui-root').appendChild(div);
    div.querySelectorAll('.card').forEach((c) => {
      c.addEventListener('click', () => {
        this.game.audio.sfx('uiClick');
        const u = cards[+c.dataset.i];
        this.hideCoopOffer();
        cb(u);
      });
    });
  }

  hideCoopOffer() {
    const el = document.getElementById('coop-offer');
    if (el) el.remove();
  }

  showCoopResult(victory, rewards, onDone) {
    const s = this.screen('screen-coopover', `
      <div class="panel" style="text-align:center;min-width:min(480px,92vw)">
        <div class="big-result ${victory ? 'victory' : 'defeat'}">${victory ? t('coop.victory') : t('coop.defeat')}</div>
        <div class="mono" style="font-size:18px;margin-bottom:22px">
          <span style="color:#ff5e8a">+${rewards.rubies} ◆</span> &nbsp;
          <span style="color:var(--neon-yellow)">+${rewards.credits} ⬡</span>
        </div>
        <button class="btn" data-act="menu">${t('menu.mainmenu')}</button>
      </div>
    `);
    this.bind(s, '.btn', () => onDone());
  }

  // ---------- CUSTOMIZE ----------
  drawShipPreview(canvas, colorHex, shapeId) {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const cx = canvas.width / 2, cy = canvas.height / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-Math.PI / 2);
    ctx.beginPath();
    Player.tracePath(ctx, 26, shapeId);
    ctx.fillStyle = '#0a1020';
    ctx.fill();
    ctx.strokeStyle = colorHex;
    ctx.lineWidth = 3;
    ctx.shadowColor = colorHex;
    ctx.shadowBlur = 18;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(26 * 0.15, 0, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  showCustomize() {
    const meta = this.game.meta;
    const cu = meta.data.custom;
    const colorBtns = SHIP_COLORS.map((col, i) => {
      const unlocked = meta.data.unlockedColors.includes(i);
      const sel = cu.color === i;
      return `<div data-ci="${i}" style="width:54px;height:54px;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;
        border:1px solid ${sel ? col.c : 'rgba(255,255,255,0.15)'};box-shadow:${sel ? '0 0 14px ' + col.c : 'none'};background:rgba(0,0,0,0.3)">
        <div style="width:22px;height:22px;background:${col.c};box-shadow:0 0 10px ${col.c};${unlocked ? '' : 'opacity:0.35'}"></div>
        <div class="mono" style="font-size:9px;color:${unlocked ? 'var(--text-dim)' : '#ff5e8a'}">${unlocked ? (sel ? '✓' : '&nbsp;') : '◆' + col.cost}</div>
      </div>`;
    }).join('');
    const shapeBtns = SHIP_SHAPES.map((sh, i) => `
      <div data-si="${i}" class="mono" style="cursor:pointer;padding:14px 10px;text-align:center;min-width:110px;
        border:1px solid ${cu.shape === i ? 'var(--neon-cyan)' : 'rgba(255,255,255,0.15)'};
        box-shadow:${cu.shape === i ? '0 0 14px rgba(0,240,255,0.4)' : 'none'};background:rgba(0,0,0,0.3)">
        <canvas width="80" height="64" data-shape-preview="${i}"></canvas>
        <div style="font-size:11px;letter-spacing:0.15em;color:${cu.shape === i ? '#fff' : 'var(--text-dim)'}">${L(sh.name)}</div>
      </div>`).join('');
    const s = this.screen('screen-custom', `
      <div class="panel" style="text-align:center;min-width:min(620px,92vw)">
        <h2>${t('custom.title')}</h2>
        <canvas id="custom-preview" width="180" height="130" style="margin:4px auto 14px;display:block"></canvas>
        <div class="mono" style="color:var(--text-dim);font-size:11px;letter-spacing:0.25em;margin:12px 0 8px">${t('custom.color')}</div>
        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">${colorBtns}</div>
        <div class="mono" style="color:var(--text-dim);font-size:11px;letter-spacing:0.25em;margin:20px 0 8px">${t('custom.shape')}</div>
        <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap">${shapeBtns}</div>
        <div class="mono" style="color:#ff5e8a;font-size:12px;margin-top:14px">◆ ${meta.data.rubies}</div>
        <button class="btn small" style="margin-top:16px" data-act="back">${t('menu.back')}</button>
      </div>
    `);
    // previews
    this.drawShipPreview(s.querySelector('#custom-preview'), SHIP_COLORS[cu.color].c, SHIP_SHAPES[cu.shape].id);
    s.querySelectorAll('[data-shape-preview]').forEach((c) => {
      this.drawShipPreview(c, SHIP_COLORS[cu.color].c, SHIP_SHAPES[+c.dataset.shapePreview].id);
    });
    this.bind(s, '[data-ci]', (node) => {
      const i = +node.dataset.ci;
      if (!this.game.meta.data.unlockedColors.includes(i)) {
        const col = SHIP_COLORS[i];
        if (meta.data.rubies >= col.cost) {
          meta.data.rubies -= col.cost;
          meta.data.unlockedColors.push(i);
          this.game.audio.sfx('purchase');
        } else { this.game.audio.sfx('denied'); return; }
      }
      cu.color = i;
      meta.save();
      this.showCustomize();
    });
    this.bind(s, '[data-si]', (node) => {
      cu.shape = +node.dataset.si;
      meta.save();
      this.showCustomize();
    });
    this.bind(s, '.btn', () => this.showMenu());
  }

  // ---------- SECTOR INTRO (story bridge between sectors) ----------
  showSectorIntro(sectorDef, onContinue) {
    const s = this.screen('screen-sectorintro', `
      <div class="panel" style="max-width:min(660px,92vw);text-align:center;border-color:${sectorDef.palette.accent}55">
        <div class="mono" style="color:var(--text-dim);font-size:11px;letter-spacing:0.35em;margin-bottom:10px">${t('intro.incoming')}</div>
        <h2 style="color:${sectorDef.palette.accent};text-shadow:0 0 14px ${sectorDef.palette.accent}">${L(sectorDef.name)}</h2>
        <div class="mono" style="color:var(--text);font-size:14px;line-height:1.9;margin:8px 0 20px;text-align:left">${L(sectorDef.lore)}</div>
        <div class="mono" style="border:1px solid ${sectorDef.palette.accent}44;background:${sectorDef.palette.accent}0d;padding:12px 16px;text-align:left">
          <span style="color:${sectorDef.palette.accent};font-size:11px;letter-spacing:0.25em">▸ ${t('intro.objective')}</span>
          <div style="color:var(--text);font-size:13px;line-height:1.7;margin-top:6px">${L(sectorDef.objective)}</div>
        </div>
        <button class="btn" style="margin-top:22px" data-act="go">${t('intro.continue')}</button>
      </div>
    `);
    this.bind(s, '.btn', () => onContinue());
  }

  // ---------- SECTOR START CHOICE (Sector Key owners) ----------
  showSectorStart() {
    const s = this.screen('screen-sectorstart', `
      <div class="panel" style="text-align:center">
        <h2>${t('sector_start.title')}</h2>
        <button class="btn" data-s="1">${t('sector_start.s1')}</button>
        <button class="btn" data-s="2">⌘ ${t('sector_start.s2')}</button>
        <button class="btn small" data-s="back">${t('menu.back')}</button>
      </div>
    `);
    this.bind(s, '.btn', (b) => {
      if (b.dataset.s === 'back') this.showMenu();
      else this.game.startRun(+b.dataset.s);
    });
  }

  // ---------- META (permanent augments) ----------
  showMeta() {
    const meta = this.game.meta;
    const nodes = META_UPGRADES.map((def) => {
      const lv = meta.metaLevel(def.id);
      const maxed = lv >= def.max;
      const cost = meta.metaCost(def);
      const afford = meta.data.credits >= cost;
      return `<div class="meta-node ${maxed ? 'maxed' : ''} ${!maxed && !afford ? 'locked' : ''}" data-id="${def.id}">
        <div class="mn-name">${def.icon} ${L(def.name)} <span class="mn-level">${t('meta.level')} ${lv}/${def.max}</span></div>
        <div class="mn-desc">${L(def.desc)}</div>
        <div class="mn-cost">${maxed ? t('meta.maxed') : '⬡ ' + cost}</div>
      </div>`;
    }).join('');
    const s = this.screen('screen-meta', `
      <div class="panel" style="width:min(880px,94vw)">
        <h2>${t('meta.title')}</h2>
        <div class="mono" style="text-align:center;color:var(--neon-yellow);margin-bottom:16px;letter-spacing:0.15em">
          ${t('meta.credits')}: ⬡ ${meta.data.credits}
        </div>
        <div class="meta-grid">${nodes}</div>
        <div style="text-align:center;margin-top:20px">
          <button class="btn small" data-act="back">${t('menu.back')}</button>
          <button class="btn small danger" data-act="reset">${t('meta.reset')}</button>
        </div>
      </div>
    `);
    this.bind(s, '.meta-node', (node) => {
      const def = META_UPGRADES.find((d) => d.id === node.dataset.id);
      if (meta.buy(def)) { this.game.audio.sfx('purchase'); this.showMeta(); }
      else this.game.audio.sfx('denied');
    });
    this.bind(s, '.btn', (b) => {
      if (b.dataset.act === 'back') this.showMenu();
      else if (b.dataset.act === 'reset') {
        if (!this.resetArmed) {
          this.resetArmed = true;
          b.textContent = t('meta.reset_confirm');
        } else {
          meta.reset();
          this.game.applySettings();
          this.game.audio.sfx('denied');
          this.showMenu();
        }
      }
    });
  }

  // ---------- CORES ----------
  showCores() {
    const meta = this.game.meta;
    const cards = DASH_CORES.map((core) => {
      const unlocked = meta.data.unlockedCores.includes(core.id);
      const selected = meta.data.core === core.id;
      return `<div class="core-card ${selected ? 'selected' : ''} ${!unlocked ? 'locked' : ''}" data-id="${core.id}">
        <div class="cc-icon">${core.icon}</div>
        <div class="cc-name">${L(core.name)}</div>
        <div class="cc-desc">${L(core.desc)}</div>
        ${!unlocked ? `<div class="cc-lock">🔒 ${L(core.unlock.text)}</div>` : selected ? `<div class="cc-lock" style="color:var(--neon-green)">✓ ${t('cores.equipped')}</div>` : ''}
      </div>`;
    }).join('');
    const s = this.screen('screen-cores', `
      <div class="panel" style="width:min(880px,94vw)">
        <h2>${t('cores.title')}</h2>
        <div class="hint" style="margin:0 0 18px">${t('cores.select')}</div>
        <div class="cores-row">${cards}</div>
        <div style="text-align:center;margin-top:20px">
          <button class="btn small" data-act="back">${t('menu.back')}</button>
        </div>
      </div>
    `);
    this.bind(s, '.core-card', (card) => {
      const id = card.dataset.id;
      if (!meta.data.unlockedCores.includes(id)) { this.game.audio.sfx('denied'); return; }
      meta.data.core = id;
      meta.save();
      this.showCores();
    });
    this.bind(s, '.btn', () => this.showMenu());
  }

  // ---------- CODEX ----------
  showCodex() {
    const meta = this.game.meta;
    const enemyRows = Object.entries(ENEMY_TYPES).map(([id, e]) => {
      const seen = meta.data.seenEnemies.includes(id);
      return `<div class="srow"><span class="k" style="color:${seen ? e.color : 'var(--text-dim)'}">${seen ? '◆' : '◇'} ${seen ? L(e.name) : '???'}</span>
        <span class="v" style="font-size:11px;color:var(--text-dim)">${seen ? 'HP ' + e.hp + ' · DMG ' + e.dmg : t('codex.locked')}</span></div>`;
    }).join('');
    const bossRows = Object.entries(BOSSES).map(([id, b]) => {
      const seen = meta.data.seenBosses.includes(id);
      return `<div class="srow"><span class="k" style="color:${seen ? b.color : 'var(--text-dim)'}">${seen ? '★' : '☆'} ${seen ? L(b.name) : '???'}</span>
        <span class="v" style="font-size:11px;color:var(--text-dim)">${seen ? 'HP ' + b.hp : t('codex.locked')}</span></div>`;
    }).join('');
    const s = this.screen('screen-codex', `
      <div class="panel" style="width:min(720px,94vw)">
        <h2>${t('codex.title')}</h2>
        <div class="mono" style="color:var(--neon-cyan);font-size:12px;letter-spacing:0.2em;margin:8px 0">${t('codex.enemies')}</div>
        <div class="stats-table">${enemyRows}</div>
        <div class="mono" style="color:var(--neon-red);font-size:12px;letter-spacing:0.2em;margin:16px 0 8px">${t('codex.bosses')}</div>
        <div class="stats-table">${bossRows}</div>
        <div style="text-align:center;margin-top:14px">
          <button class="btn small" data-act="back">${t('menu.back')}</button>
        </div>
      </div>
    `);
    this.bind(s, '.btn', () => this.showMenu());
  }

  // ---------- SETTINGS ----------
  showSettings(returnTo) {
    const st = this.game.meta.data.settings;
    const s = this.screen('screen-settings', `
      <div class="panel">
        <h2>${t('settings.title')}</h2>
        <div class="settings-row"><label>${t('settings.master')}</label><input type="range" min="0" max="100" value="${st.master * 100}" data-vol="master"></div>
        <div class="settings-row"><label>${t('settings.sfx')}</label><input type="range" min="0" max="100" value="${st.sfx * 100}" data-vol="sfx"></div>
        <div class="settings-row"><label>${t('settings.music')}</label><input type="range" min="0" max="100" value="${st.music * 100}" data-vol="music"></div>
        <div class="settings-row"><label>${t('settings.lang')}</label>
          <select id="lang-select">
            <option value="en" ${st.lang === 'en' ? 'selected' : ''}>English</option>
            <option value="ko" ${st.lang === 'ko' ? 'selected' : ''}>한국어</option>
          </select></div>
        <div class="settings-row"><label>${t('settings.shake')}</label>
          <button class="toggle-btn ${st.shake ? 'on' : ''}" data-tgl="shake">${st.shake ? t('settings.on') : t('settings.off')}</button></div>
        <div class="settings-row"><label>${t('settings.quality')}</label>
          <button class="toggle-btn ${st.quality === 'high' ? 'on' : ''}" data-tgl="quality">${st.quality === 'high' ? t('settings.high') : t('settings.low')}</button></div>
        <div class="settings-row"><label>${t('settings.fullscreen')}</label>
          <button class="toggle-btn" data-tgl="fs">⛶</button></div>
        <div style="text-align:center;margin-top:18px">
          <button class="btn small" data-act="back">${t('menu.back')}</button>
        </div>
      </div>
    `);
    s.querySelectorAll('input[type=range]').forEach((r) => {
      r.addEventListener('input', () => {
        const kind = r.dataset.vol;
        st[kind] = r.value / 100;
        this.game.audio.setVolume(kind, st[kind]);
        this.game.meta.save();
        if (kind !== 'music') this.game.audio.sfx('uiHover');
      });
    });
    s.querySelector('#lang-select').addEventListener('change', (e) => {
      st.lang = e.target.value;
      setLang(st.lang);
      this.game.meta.save();
      this.game.refreshStaticText();
      this.showSettings(returnTo);
    });
    this.bind(s, '.toggle-btn', (b) => {
      const k = b.dataset.tgl;
      if (k === 'shake') { st.shake = !st.shake; this.game.effects.shakeEnabled = st.shake; }
      else if (k === 'quality') { st.quality = st.quality === 'high' ? 'low' : 'high'; this.game.effects.quality = st.quality === 'high' ? 1 : 0.45; }
      else if (k === 'fs') {
        if (document.fullscreenElement) document.exitFullscreen();
        else document.documentElement.requestFullscreen().catch(() => {});
        return;
      }
      this.game.meta.save();
      this.showSettings(returnTo);
    });
    this.bind(s, '.btn', () => {
      if (returnTo === 'pause') this.showPause();
      else this.showMenu();
    });
  }

  // ---------- PAUSE ----------
  showPause() {
    const s = this.screen('screen-pause', `
      <div class="panel" style="text-align:center">
        <h2>${t('pause.title')}</h2>
        <button class="btn" data-act="resume">${t('menu.resume')}</button>
        <button class="btn" data-act="settings">${t('menu.settings')}</button>
        <button class="btn danger" data-act="quit">${t('menu.quit')}</button>
      </div>
    `);
    this.bind(s, '.btn', (b) => {
      const act = b.dataset.act;
      if (act === 'resume') this.game.togglePause();
      else if (act === 'settings') this.showSettings('pause');
      else if (act === 'quit') this.game.abortRun();
    });
  }

  // ---------- LEVEL UP ----------
  showLevelUp(choices, rerollsLeft) {
    const cards = choices.map((u, i) => {
      const count = this.game.player.upgradeCounts[u.id] || 0;
      const cat = CATEGORIES[u.cat];
      return `<div class="card r-${u.rarity}" data-i="${i}">
        <div class="rarity">${u.rarity} · <span style="color:${cat.color}">${L(cat.name)}</span></div>
        <div class="icon">${u.icon}</div>
        <div class="name">${L(u.name)}</div>
        <div class="desc">${L(u.desc)}</div>
        <div class="stacks">${count > 0 ? `${t('archive.max')} ${count}/${u.max} · [${i + 1}]` : `${t('archive.max')} ${u.max} · [${i + 1}]`}</div>
      </div>`;
    }).join('');
    const s = this.screen('screen-levelup', `
      <div style="text-align:center">
        <h2 class="mono" style="color:var(--neon-magenta);letter-spacing:0.3em;font-size:18px;text-shadow:0 0 12px rgba(255,47,214,0.7);margin-bottom:24px">
          ${t('levelup.title')}</h2>
        <div class="card-row">${cards}</div>
        <div style="margin-top:20px">
          <button class="btn small" data-act="reroll" ${rerollsLeft <= 0 ? 'disabled' : ''}>⟳ ${t('levelup.reroll', { n: rerollsLeft })}</button>
        </div>
      </div>
    `);
    this.bind(s, '.card', (card) => this.game.pickUpgrade(choices[+card.dataset.i]));
    this.bind(s, '.btn', () => this.game.rerollUpgrades());
  }

  // ---------- EPIC REWARD (elite node) ----------
  showEpicReward(u) {
    const s = this.screen('screen-epic', `
      <div style="text-align:center">
        <h2 class="mono" style="color:var(--neon-yellow);letter-spacing:0.3em;font-size:18px;text-shadow:0 0 12px rgba(255,233,74,0.7);margin-bottom:24px">
          ★ ELITE REWARD ★</h2>
        <div class="card-row">
          <div class="card r-${u.rarity}" data-i="0">
            <div class="rarity">${u.rarity}</div>
            <div class="icon">${u.icon}</div>
            <div class="name">${L(u.name)}</div>
            <div class="desc">${L(u.desc)}</div>
            <div class="stacks">✓</div>
          </div>
        </div>
      </div>
    `);
    this.bind(s, '.card', () => this.game.takeEpicReward(u));
  }

  // ---------- PATH SELECT ----------
  showPath(options) {
    const descKey = { combat: 'path.combat_desc', elite: 'path.elite_desc', cache: 'path.cache_desc', repair: 'path.repair_desc', boss: 'path.boss_desc', bonus: 'path.bonus_desc' };
    const nameKey = { combat: 'path.combat', elite: 'path.elite', cache: 'path.cache', repair: 'path.repair', boss: 'path.boss', bonus: 'path.bonus' };
    const colors = { combat: 'var(--neon-cyan)', elite: 'var(--neon-yellow)', cache: 'var(--neon-green)', repair: 'var(--neon-green)', boss: 'var(--neon-red)', bonus: '#ff5e8a' };
    const cards = options.map((o, i) => `
      <div class="card" data-t="${o}" style="min-height:200px">
        <div class="icon" style="color:${colors[o]}">${NODE_ICONS[o]}</div>
        <div class="name" style="color:${colors[o]}">${t(nameKey[o])}</div>
        <div class="desc">${t(descKey[o])}</div>
        <div class="stacks">[${i + 1}]</div>
      </div>`).join('');
    const s = this.screen('screen-path', `
      <div style="text-align:center">
        <h2 class="mono" style="color:var(--neon-cyan);letter-spacing:0.3em;font-size:18px;text-shadow:0 0 12px rgba(0,240,255,0.7);margin-bottom:24px">
          ${t('path.title')}</h2>
        <div class="card-row">${cards}</div>
      </div>
    `);
    this.bind(s, '.card', (card) => this.game.choosePath(card.dataset.t));
  }

  // ---------- GAME OVER / VICTORY ----------
  showResults(victory, data) {
    const rows = [
      [t('over.sector'), data.sector],
      [t('over.wave'), data.waves],
      [t('over.kills'), data.kills],
      [t('over.dashes'), data.dashes],
      [t('over.level'), data.level],
      [t('over.time'), formatTime(data.time)],
      [t('over.credits'), '⬡ ' + data.credits],
      [t('over.rubies'), '◆ ' + (data.rubies || 0)],
    ].map(([k, v]) => `<div class="srow"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
    const unlocks = (data.unlocks || []).map((c) =>
      `<div class="unlock-banner">✦ ${t('unlock.banner', { name: L(c.name) })}</div>`).join('');
    const s = this.screen('screen-over', `
      <div class="panel" style="text-align:center;min-width:min(520px,92vw)">
        <div class="big-result ${victory ? 'victory' : 'defeat'}">${victory ? t('over.victory') : t('over.defeat')}</div>
        ${data.newBest ? `<div class="unlock-banner">◆ ${t('over.newbest')} ◆</div>` : ''}
        ${unlocks}
        <div class="stats-table">${rows}</div>
        <button class="btn" data-act="retry">${t('menu.retry')}</button>
        <button class="btn" data-act="menu">${t('menu.mainmenu')}</button>
      </div>
    `);
    this.bind(s, '.btn', (b) => {
      if (b.dataset.act === 'retry') this.game.startRun();
      else this.game.toMenu();
    });
  }

  // ---------- HUD ----------
  buildPips(n) {
    this.el.pips.innerHTML = '';
    for (let i = 0; i < n; i++) {
      const d = document.createElement('div');
      d.className = 'pip';
      this.el.pips.appendChild(d);
    }
  }

  updateHUD(world) {
    const p = world.player;
    this.el.shield.style.transform = `scaleX(${Math.max(0, p.shield / p.maxShield)})`;
    this.el.hp.style.transform = `scaleX(${Math.max(0, p.hp / p.maxHp)})`;
    this.el.xp.style.transform = `scaleX(${world.isCoop ? Math.min(1, world.teamXp / world.teamXpNeed) : Math.min(1, p.xp / p.xpNeed)})`;
    this.el.level.textContent = `LV ${world.isCoop ? world.teamLevel : p.level}`;
    // pips
    const pips = this.el.pips.children;
    if (pips.length !== p.maxDashCharges) this.buildPips(p.maxDashCharges);
    for (let i = 0; i < pips.length; i++) {
      const full = p.dashCharges >= i + 1;
      const charging = !full && p.dashCharges > i;
      pips[i].className = 'pip' + (full ? ' full' : charging ? ' charging' : '');
    }
    if (world.isCoop) {
      this.el.sector.textContent = 'OVERCLOCK PROTOCOL';
      this.el.wave.textContent = `${t('coop.wave')} ${world.wave}/12 · LV ${world.teamLevel}`;
    } else {
      this.el.sector.textContent = L(world.sectorDef.name);
      this.el.wave.textContent = world.nodeType === 'boss'
        ? 'BOSS'
        : `${t('hud.wave')} ${world.wave}/${world.wavesInNode} · ${NODE_ICONS[world.nodeType]} ${world.nodeIndex + 1}/4`;
    }
    this.el.credits.innerHTML = `⬡ ${world.creditsEarned} &nbsp;<span style="color:#ff5e8a">◆ ${this.game.meta.data.rubies}</span>`;
    // boss bar
    const boss = world.boss && world.enemies.includes(world.boss) ? world.boss : null;
    this.el.bossWrap.classList.toggle('visible', !!boss);
    if (boss) {
      this.el.bossName.textContent = L(boss.def.name);
      this.el.bossBar.style.transform = `scaleX(${Math.max(0, boss.hp / boss.maxHp)})`;
    }
    // combo
    if (p.combo >= 3) {
      this.el.combo.classList.add('visible');
      this.el.combo.textContent = `${t('combo.label')} ×${p.combo}`;
    } else {
      this.el.combo.classList.remove('visible');
    }
  }

  setHint(text) { this.el.hint.textContent = text; }

  announce(text, color = '#ffffff') {
    const el = this.el.announce;
    el.textContent = text;
    el.style.color = color;
    el.style.textShadow = `0 0 20px ${color}, 0 0 60px ${color}`;
    el.style.transition = 'none';
    el.style.opacity = '1';
    if (this.announceTimeout) clearTimeout(this.announceTimeout);
    this.announceTimeout = setTimeout(() => {
      el.style.transition = 'opacity 0.8s';
      el.style.opacity = '0';
    }, 1300);
  }

  flashDamage() {
    const el = this.el.damageFlash;
    el.style.transition = 'none';
    el.style.opacity = '1';
    requestAnimationFrame(() => {
      el.style.transition = 'opacity 0.4s';
      el.style.opacity = '0';
    });
  }
}
