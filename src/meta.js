// meta.js — persistent save: credits, permanent augments, dash cores, unlocks, stats, settings
const SAVE_KEY = 'neon_protocol_save_v1';

export const META_UPGRADES = [
  { id: 'hp', icon: '♥', max: 5, baseCost: 40, costMul: 1.7,
    name: { en: 'Reinforced Kernel', ko: '강화 커널' },
    desc: { en: '+15 max integrity per level.', ko: '레벨당 최대 무결성 +15.' } },
  { id: 'shield', icon: '◈', max: 5, baseCost: 40, costMul: 1.7,
    name: { en: 'Shield Capacitor', ko: '실드 축전기' },
    desc: { en: '+12 max shield per level.', ko: '레벨당 최대 실드 +12.' } },
  { id: 'shieldRegen', icon: '↻', max: 4, baseCost: 60, costMul: 1.8,
    name: { en: 'Fast Reboot', ko: '고속 리부트' },
    desc: { en: 'Shield regen starts 0.35s sooner per level.', ko: '레벨당 실드 재생 시작 0.35초 단축.' } },
  { id: 'dashCharge', icon: '⚡', max: 2, baseCost: 220, costMul: 2.6,
    name: { en: 'Charge Bank', ko: '충전 뱅크' },
    desc: { en: '+1 dash charge per level.', ko: '레벨당 대시 충전 +1.' } },
  { id: 'dashDmg', icon: '✦', max: 5, baseCost: 55, costMul: 1.75,
    name: { en: 'Sharpened Vector', ko: '예리한 벡터' },
    desc: { en: '+10% dash damage per level.', ko: '레벨당 대시 피해 +10%.' } },
  { id: 'dashCd', icon: '≫', max: 4, baseCost: 70, costMul: 1.8,
    name: { en: 'Overclock', ko: '오버클럭' },
    desc: { en: 'Dash recharges 8% faster per level.', ko: '레벨당 대시 재충전 8% 가속.' } },
  { id: 'speed', icon: '➤', max: 4, baseCost: 50, costMul: 1.7,
    name: { en: 'Optimized Runtime', ko: '최적화 런타임' },
    desc: { en: '+6% move speed per level.', ko: '레벨당 이동 속도 +6%.' } },
  { id: 'magnet', icon: '◎', max: 3, baseCost: 45, costMul: 1.6,
    name: { en: 'Data Magnet', ko: '데이터 자석' },
    desc: { en: '+30% pickup radius per level.', ko: '레벨당 획득 반경 +30%.' } },
  { id: 'credits', icon: '⬡', max: 4, baseCost: 80, costMul: 1.9,
    name: { en: 'Mining Subroutine', ko: '채굴 서브루틴' },
    desc: { en: '+12% credits earned per level.', ko: '레벨당 크레딧 획득 +12%.' } },
  { id: 'xp', icon: '▲', max: 4, baseCost: 80, costMul: 1.9,
    name: { en: 'Learning Model', ko: '학습 모델' },
    desc: { en: '+10% data shards value per level.', ko: '레벨당 데이터 조각 가치 +10%.' } },
  { id: 'reroll', icon: '⟳', max: 3, baseCost: 100, costMul: 2.0,
    name: { en: 'Fork Process', ko: '포크 프로세스' },
    desc: { en: '+1 upgrade reroll per run per level.', ko: '레벨당 런마다 업그레이드 리롤 +1.' } },
  { id: 'revive', icon: '✚', max: 1, baseCost: 600, costMul: 1,
    name: { en: 'Backup Instance', ko: '백업 인스턴스' },
    desc: { en: 'Once per run, survive fatal damage with 30% integrity.', ko: '런당 1회, 치명상을 무결성 30%로 버텨냅니다.' } },
];

export const DASH_CORES = [
  { id: 'standard', icon: '▶',
    name: { en: 'VECTOR CORE', ko: '벡터 코어' },
    desc: { en: 'Balanced dash. 3 charges. Kills refund 40% of a charge.', ko: '균형 잡힌 대시. 충전 3회. 처치 시 충전 40% 환급.' },
    unlock: null },
  { id: 'blink', icon: '✧',
    name: { en: 'BLINK CORE', ko: '블링크 코어' },
    desc: { en: 'Teleport instead of dashing. Arrival detonation. 2 charges, faster recharge.', ko: '대시 대신 순간이동. 도착 지점 폭발. 충전 2회, 재충전 빠름.' },
    unlock: { type: 'bestSector', value: 2, text: { en: 'Reach Sector 2', ko: '섹터 2 도달' } } },
  { id: 'phantom', icon: '◇',
    name: { en: 'PHANTOM CORE', ko: '팬텀 코어' },
    desc: { en: 'Longer dash with lingering damage wake. Slower recharge, wider hits.', ko: '더 긴 대시와 잔류 피해 항적. 재충전 느림, 판정 넓음.' },
    unlock: { type: 'kills', value: 800, text: { en: 'Purge 800 hostiles', ko: '적 800기 정화' } } },
  { id: 'surge', icon: '✹',
    name: { en: 'SURGE CORE', ko: '서지 코어' },
    desc: { en: 'Short dash that ends in a shockwave blast. 4 charges.', ko: '짧은 대시 후 충격파 폭발. 충전 4회.' },
    unlock: { type: 'bestSector', value: 3, text: { en: 'Reach Sector 3', ko: '섹터 3 도달' } } },
];

// ---- special items: bought with rubies, permanent, unique ----
export const SPECIAL_ITEMS = [
  { id: 'backup_core', icon: '✚', cost: 12,
    name: { en: 'BACKUP CORE', ko: '백업 코어' },
    desc: { en: '+1 revive every run (stacks with Backup Instance).', ko: '매 런마다 부활 +1 (백업 인스턴스와 중첩).' } },
  { id: 'head_start', icon: '▲', cost: 8,
    name: { en: 'BOOT LOADER', ko: '부트 로더' },
    desc: { en: 'Start every run at level 3 — pick 2 upgrades immediately.', ko: '매 런을 레벨 3으로 시작 — 즉시 업그레이드 2개 선택.' } },
  { id: 'golden_router', icon: '⬡', cost: 6,
    name: { en: 'GOLDEN ROUTER', ko: '골든 라우터' },
    desc: { en: '+50% coins from all sources.', ko: '모든 코인 획득 +50%.' } },
  { id: 'prism_shard', icon: '◆', cost: 5,
    name: { en: 'PRISM SHARD', ko: '프리즘 샤드' },
    desc: { en: '+1 ruby from every minigame victory.', ko: '미니게임 승리 보상 루비 +1.' } },
  { id: 'overdrive_chip', icon: '✦', cost: 7,
    name: { en: 'OVERDRIVE CHIP', ko: '오버드라이브 칩' },
    desc: { en: '+15% dash damage, permanently.', ko: '대시 피해 영구 +15%.' } },
  { id: 'nano_plating', icon: '♥', cost: 6,
    name: { en: 'NANO PLATING', ko: '나노 도금' },
    desc: { en: '+25 max integrity, permanently.', ko: '최대 무결성 영구 +25.' } },
  { id: 'aegis_loop', icon: '↻', cost: 9,
    name: { en: 'AEGIS LOOP', ko: '이지스 루프' },
    desc: { en: 'Shield regenerates 50% faster.', ko: '실드 재생 속도 +50%.' } },
  { id: 'lucky_protocol', icon: '★', cost: 10,
    name: { en: 'LUCKY PROTOCOL', ko: '럭키 프로토콜' },
    desc: { en: 'Epic cards appear twice as often.', ko: '에픽 카드 등장 확률 2배.' } },
  { id: 'time_dilator', icon: '◔', cost: 5,
    name: { en: 'TIME DILATOR', ko: '타임 딜레이터' },
    desc: { en: 'Minigame timers run 25% slower.', ko: '미니게임 제한시간 25% 여유.' } },
  { id: 'sector_key', icon: '⌘', cost: 15,
    name: { en: 'SECTOR KEY', ko: '섹터 키' },
    desc: { en: 'Option to start runs from Sector 2.', ko: '런을 섹터 2부터 시작 가능.' } },
];

// ---- ship customization ----
export const SHIP_COLORS = [
  { c: '#00f0ff', cost: 0 }, { c: '#4aff8f', cost: 0 }, { c: '#ffe94a', cost: 0 }, { c: '#ff2fd6', cost: 0 },
  { c: '#ff7b00', cost: 4 }, { c: '#ff3b5c', cost: 4 }, { c: '#c084fc', cost: 4 }, { c: '#ffffff', cost: 6 },
];
export const SHIP_SHAPES = [
  { id: 'vector', name: { en: 'VECTOR', ko: '벡터' } },
  { id: 'arrow', name: { en: 'ARROW', ko: '애로우' } },
  { id: 'delta', name: { en: 'DELTA', ko: '델타' } },
];

function defaultSave() {
  return {
    credits: 0,
    rubies: 0,
    meta: {},           // id -> level
    items: [],          // special item ids purchased
    custom: { color: 0, shape: 0 },
    unlockedColors: [0, 1, 2, 3],
    core: 'standard',
    unlockedCores: ['standard'],
    seenEnemies: [],
    seenBosses: [],
    playedMinigames: [],
    storySeen: false,
    stats: { kills: 0, runs: 0, bestSector: 0, bestWaves: 0, victories: 0, dashes: 0, bestKillsRun: 0, minigameWins: 0 },
    settings: { lang: 'en', master: 0.8, sfx: 0.8, music: 0.6, shake: true, quality: 'high' },
  };
}

export class Meta {
  constructor() {
    this.data = defaultSave();
    this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        this.data = Object.assign(defaultSave(), parsed);
        this.data.stats = Object.assign(defaultSave().stats, parsed.stats || {});
        this.data.settings = Object.assign(defaultSave().settings, parsed.settings || {});
      }
    } catch (e) { /* corrupted save -> fresh */ }
  }

  save() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.data)); } catch (e) { /* storage unavailable */ }
  }

  reset() {
    this.data = defaultSave();
    this.save();
  }

  metaLevel(id) { return this.data.meta[id] || 0; }

  metaCost(def) {
    const lv = this.metaLevel(def.id);
    return Math.round(def.baseCost * Math.pow(def.costMul, lv));
  }

  canBuy(def) {
    return this.metaLevel(def.id) < def.max && this.data.credits >= this.metaCost(def);
  }

  buy(def) {
    if (!this.canBuy(def)) return false;
    this.data.credits -= this.metaCost(def);
    this.data.meta[def.id] = this.metaLevel(def.id) + 1;
    this.save();
    return true;
  }

  hasItem(id) { return this.data.items.includes(id); }

  canBuyItem(item) {
    return !this.hasItem(item.id) && this.data.rubies >= item.cost;
  }

  buyItem(item) {
    if (!this.canBuyItem(item)) return false;
    this.data.rubies -= item.cost;
    this.data.items.push(item.id);
    this.save();
    return true;
  }

  addRubies(n) {
    this.data.rubies += n;
    this.save();
  }

  // check & apply unlocks; returns list of newly unlocked core defs
  checkUnlocks() {
    const newly = [];
    for (const core of DASH_CORES) {
      if (!core.unlock || this.data.unlockedCores.includes(core.id)) continue;
      const u = core.unlock;
      const s = this.data.stats;
      const ok = (u.type === 'bestSector' && s.bestSector >= u.value)
              || (u.type === 'kills' && s.kills >= u.value)
              || (u.type === 'victories' && s.victories >= u.value);
      if (ok) {
        this.data.unlockedCores.push(core.id);
        newly.push(core);
      }
    }
    if (newly.length) this.save();
    return newly;
  }

  markSeen(kind, id) {
    const arr = kind === 'boss' ? this.data.seenBosses : this.data.seenEnemies;
    if (!arr.includes(id)) { arr.push(id); this.save(); }
  }

  // aggregate permanent bonuses applied to a new run (meta upgrades + special items)
  bonuses() {
    const lv = (id) => this.metaLevel(id);
    const has = (id) => this.hasItem(id);
    return {
      hp: lv('hp') * 15 + (has('nano_plating') ? 25 : 0),
      shield: lv('shield') * 12,
      shieldRegenDelay: lv('shieldRegen') * 0.35,
      shieldRegenMul: has('aegis_loop') ? 1.5 : 1,
      dashCharges: lv('dashCharge'),
      dashDmg: (1 + lv('dashDmg') * 0.10) * (has('overdrive_chip') ? 1.15 : 1),
      dashCd: 1 - lv('dashCd') * 0.08,
      speed: 1 + lv('speed') * 0.06,
      magnet: 1 + lv('magnet') * 0.30,
      credits: (1 + lv('credits') * 0.12) * (has('golden_router') ? 1.5 : 1),
      xp: 1 + lv('xp') * 0.10,
      rerolls: lv('reroll'),
      revives: (lv('revive') > 0 ? 1 : 0) + (has('backup_core') ? 1 : 0),
      startLevel: has('head_start') ? 3 : 1,
      epicLuck: has('lucky_protocol') ? 2 : 1,
      minigameTime: has('time_dilator') ? 1.25 : 1,
      minigameRubyBonus: has('prism_shard') ? 1 : 0,
      sectorKey: has('sector_key'),
    };
  }
}
