# NEON PROTOCOL

**Dash through the machine.** A neon arcade dash-action roguelite. You are a rogue process
infiltrating a hostile network — your dash is both your weapon and your escape.

네온 아케이드 대시 액션 로그라이트. 당신은 적대적 네트워크에 침투한 프로그램이며,
**대시가 곧 공격이자 회피**입니다.

## Play / 실행

No build step required. Serve the folder with any static server and open it:

```
python -m http.server 8137 --directory .
# then open http://localhost:8137
```

(ES modules cannot load from `file://`, so a local server is required.)

## Controls / 조작

| Input | Action |
|---|---|
| `WASD` / Arrows | Move / 이동 |
| `Space` / `Left Click` / `Shift` | Dash toward cursor / 커서 방향 대시 |
| `1` `2` `3` | Select cards / 카드 선택 |
| `Esc` | Pause / 일시정지 |

## Game Structure / 게임 구조

- **Animated story intro** on first launch (replayable from the menu).
- **5 sectors** (Datastream → Firewall → Archive → Kernel → Core), each with its own
  **story briefing + objective**, palette, enemy pool, and environmental hazard.
  Difficulty rises steeply every sector.
- Each sector: **combat nodes → path choices (elite / cache / repair) → sector boss
  → reward stage (minigame)**.
- **Reward stages: 10 different minigames** (rhythm, catcher, memory, mouse-maze, typing,
  breakout, flappy, bullet-dodge, reaction test, stacker). Win → **3+ rubies ◆ + coins**;
  even a loss pays 1 ruby.
- **Two currencies**: coins ⬡ (permanent augments) and rubies ◆ (special hardware shop,
  10 unique items + ship color unlocks).
- **Ship customization**: 8 hull colors (4 unlockable with rubies) × 3 chassis shapes.
- **CO-OP RAID (2–4 players)** — *Overclock Protocol*: host a raid, share the 5-letter
  code, friends join in real time (P2P via WebRTC). 12 brutal waves ending in a
  **double-boss finale**, shared team levels, per-player upgrade drafts, and a
  down-but-not-out revive system. Difficulty scales with party size.
- **20 enemy types**, **9 bosses** (2 variants per sector, fixed final boss).
- **46 in-run upgrade cards** in 5 categories (dash/defense/mobility/weapon/economy),
  fully documented in the in-game **Protocol Archive**.
- **12 permanent augments** bought with coins between runs.
- **4 dash cores** (Vector / Blink / Phantom / Surge) unlocked by milestones.
- Shield regenerates (slowly — guard it); integrity does not. Kills refund dash charge.
- English / 한국어, synthesized SFX + procedural synthwave music (no asset files).

### Multiplayer notes / 멀티플레이 참고

- Both players need internet access (uses the free public PeerJS signaling relay).
- Host clicks **Co-op Raid → Host a Raid**, reads out the 5-letter code; friends enter it
  under **Join with Code**. Up to 4 players.
- 두 플레이어 모두 인터넷 연결이 필요합니다. 호스트가 코드를 공유하면 친구가 입력해
  실시간 접속합니다.

## Tech

- Vanilla ES modules, Canvas 2D, Web Audio. Zero dependencies, zero external assets.
- Save data in `localStorage` (`neon_protocol_save_v1`).
- `src/` layout: `main.js` (state machine/loop), `world.js` (run director),
  `player.js`, `enemies.js`, `bosses.js`, `upgrades.js`, `meta.js` (persistence),
  `audio.js`, `effects.js`, `ui.js`, `i18n.js`, `input.js`, `utils.js`.

## Steam packaging (next step)

The game is a fully static web app, designed to be wrapped with
[Tauri](https://tauri.app) (or Electron) for a Windows/Steam build:
point the wrapper at this directory as its frontend, add Steamworks
integration (e.g. `steamworks.js`) for achievements/leaderboards later.
