// =============================================================
// world_auto.js — 자동사냥 '판단' (T11 · 2026-12-14 · docs/auto-hunt-plan.md)
// 자동사냥 = 사람 대신 키를 눌러 주는 손. 매 프레임 updatePlayer 바로 앞에서
//   ① 물약 ② 버프 ③ 표적 고르기 ④ 큰 기술(하이퍼 · 해방 · 설치 · 키다운) ⑤ 공격 ⑥ 이동 ⑦ 줍기
// 순서로 판단한다.
// - 이동 · 점프 · ↓ · 대시는 input.js의 '가상 키'로 누른다 → 2단 점프 · 텔레포트 · 디버프가 손으로 할 때와 같다
// - 스킬은 useSlot(칸, false, 스킬)로 직접 쓴다 → 키 칸에 올리지 않은 스킬(예: 3차 버프)도 쓴다
// - 쿨타임 · MP · 키다운 최대 시간 같은 규칙은 원래 코드가 그대로 막는다 (여기서 따로 계산하지 않는다)
// 숫자는 전부 balance.js의 autoHunt
// =============================================================
(function () {
  const U = BW.util;
  const B = () => BW.data.balance;
  const A = () => BW.data.balance.autoHunt;
  const C = () => BW.sys.char;
  const I = () => BW.sys.input;
  const AU = () => BW.sys.auto;
  const now = () => performance.now();
  const GROUND = 640;
  const FLOOR_GAP = 220;                    // 층 간격 (maps.js DEC-10)
  const Rect = Phaser.Geom.Rectangle;
  const hit = (box, m) => !!box && Phaser.Geom.Intersects.RectangleToRectangle(box, m.getBounds());
  const ATTACK_FORMS = { melee: 1, projectile: 1, dash: 1, area: 1, pillar: 1 };
  const P = BW.scenes.World.prototype;

  // ---------- 매 프레임: updatePlayer 앞에서 가상 키를 정한다 ----------
  const baseUpd = P.updatePlayer;
  P.updatePlayer = function (dt) {
    this.autoTick();
    baseUpd.call(this, dt);
  };

  // 맵이 바뀌면(장면 재시작) 기억을 새로
  P.autoState = function () {
    if (!this.au || this.au.player !== this.player) {
      this.au = { player: this.player, target: null, pickT: 0, skip: new Map(), prog: null, potT: { hp: 0, mp: 0 },
        held: {}, pressT: {}, dashT: 0, lootT: 0, lootBlockUntil: 0, toggle: false, last: '', chHold: null, downT: 0, jumpT: 0 };
    }
    return this.au;
  };

  P.autoTick = function () {
    const inp = I(), auto = AU();
    if (!auto || !auto.on() || this.dead || this.leaving) { inp.setVirtual([]); if (this.au) this.au.chHold = null; return; }
    const au = this.autoState(), t = now(), a = A(), st = BW.state;
    this.autoPotion(au, t);                                   // 물약은 유저가 조작하는 중에도 (위험 방지)
    const busy = inp.realActive(a.yieldSec);                  // 유저가 직접 조작 → 잠깐 손을 뗀다
    const live = this.mobs.filter(m => this.autoAlive(m));
    if (busy || !live.length || (this.raid && !a.allowRaid)) {
      au.chHold = null; au.last = busy ? '유저 조작 중' : '몬스터 없음';
      inp.setVirtual([]); au.held = {}; return;
    }
    const acts = [];
    // 빙결: 방향키를 번갈아 눌러 빨리 푼다
    if (this.frozen) { au.toggle = !au.toggle; inp.setVirtual(au.toggle ? ['left'] : ['right']); au.last = '빙결 풀기'; return; }

    // 키다운 스킬을 누르고 있는 중 → 표적이 남아 있으면 계속 누른다 (손을 떼면 원래 코드가 끝낸다)
    if (this.ch && au.chHold && this.ch.s.id === au.chHold.s.id) {
      if (this.autoCount(this.chBox(this.ch.s)) > 0) { this.useSlot(au.chHold.slot, false, au.chHold.s); au.last = '키다운 ' + this.ch.s.name; }
      else au.chHold = null;
      inp.setVirtual([]); au.held = {}; return;
    }
    if (!this.ch) au.chHold = null;

    // 표적: 0.4초마다 다시 고른다 (지금 표적이 죽었거나 너무 멀어졌으면 바로)
    if (!au.target || !this.autoAlive(au.target) || t > au.pickT) { au.target = this.autoPickTarget(live, au, t); au.pickT = t + 400; }
    const tg = au.target;
    const ready = this.autoSkills().filter(s => this.autoReady(s, t));

    // 버프: 꺼졌거나 곧 끝날 버프 (근처에 몬스터가 있을 때만 — 마을 · 빈 곳에서 MP 낭비 방지)
    if (t >= this.actionUntil) {
      const near = live.some(m => Math.abs(m.x - this.player.x) < a.buffNear && Math.abs(m.y - this.player.y) < 400);
      const rt = C().runtime;
      const buff = near && ready.find(s => s.type === 'buff' && (!rt.buffs[s.id] || rt.buffs[s.id].until - t < a.buffRenewSec * 1000));
      if (buff) { this.autoCast(buff); au.last = '버프 ' + buff.name; inp.setVirtual([]); au.held = {}; return; }
    }

    // 해방 (풀오토): 게이지 100% + 보스 또는 근처 몬스터 많음
    if (auto.allow('liberate') && BW.sys.fx.gauge() >= 100 && !BW.sys.fx.libActive()) {
      const around = live.filter(m => Math.abs(m.x - this.player.x) < 600 && Math.abs(m.y - this.player.y) < 300);
      if (around.some(m => m.D.boss) || around.length >= a.bigMobs) { BW.sys.fx.liberate(); au.last = '해방'; }
    }

    if (!tg) { this.autoLoot(au, t, acts, null); inp.setVirtual(acts); this.autoHold(au, acts); return; }
    const f = Math.sign(tg.x - this.player.x) || this.facing;
    const pick = t >= this.actionUntil ? this.autoChoose(ready, f, live) : null;
    if (pick) {
      this.autoFace(f);
      if (pick.form === 'channel') au.chHold = { s: pick, slot: this.autoSlot(pick) };
      this.autoCast(pick);
      au.prog = null; au.last = pick.name;
      inp.setVirtual(acts); this.autoHold(au, acts); return;
    }
    // 공격할 게 없으면: 주울 것이 가까우면 먼저 줍고, 아니면 표적에게 다가간다
    if (this.autoLoot(au, t, acts, tg)) { inp.setVirtual(acts); this.autoHold(au, acts); return; }
    this.autoApproach(au, t, tg, f, acts);
    inp.setVirtual(acts); this.autoHold(au, acts);
  };

  // ---------- 판단 재료 ----------
  P.autoAlive = function (m) { return m && !m.dead && m.active && m.visible !== false && !(m.D && m.D.seeker); };
  P.autoFeet = function () { return this.player.body.bottom; };
  // 몬스터의 '층' 높이: 나는 몬스터는 자기 발판(또는 땅) 높이로 본다
  P.autoMobFeet = function (m) { return m.D.fly ? (m.sp && m.sp.y != null ? m.sp.y : GROUND) : m.body.bottom; };
  // 자동사냥이 쓸 수 있는 스킬 = 배웠고(기본공격 포함) 패시브 · 이동기가 아닌 것 — 키 칸에 없어도 쓴다
  P.autoSkills = function () {
    const st = BW.state;
    return C().jobSkills().filter(s => s.type !== 'passive' && s.type !== 'move' && st.adv >= (s.tier || 0)
      && (s.maxLv === 0 ? !!st.skills[s.id] || s.slot === 'attack' : (st.skills[s.id] || 0) > 0));
  };
  P.autoCost = function (s) { return s.form === 'channel' ? (s.mpTick || 0) : (s.mp || 0); };
  P.autoReady = function (s, t) {
    const st = BW.state, rt = C().runtime;
    if (t < (rt.cd[s.id] || 0) || this.ch) return false;
    if (s.form === 'dash' && this.frozen) return false;
    if (s.form === 'hyper' && !AU().allow('hyper')) return false;      // 세미오토: 하이퍼는 유저가 직접
    const cost = this.autoCost(s);
    if (st.mp < cost) return false;
    // MP 아끼기: 공격 스킬은 MP가 mpReserve 이하이면 쓰지 않는다 (하이퍼 · 버프 · MP 0 스킬은 예외)
    if (s.type === 'attack' && cost > 0 && s.form !== 'hyper' && st.mp - cost < this.der.maxMp * A().mpReserve) return false;
    return true;
  };
  // 스킬 s를 f 방향으로 썼을 때 맞는 범위 (각 스킬 코드의 판정 상자와 같은 모양)
  P.autoBox = function (s, f) {
    const p = this.player, r = s.range || 0, keep = this.facing;
    this.facing = f;
    let box = null;
    switch (s.form) {
      case 'melee': box = new Rect(f > 0 ? p.x - 24 : p.x - r, p.y - 80, r + 24, 140); break;
      case 'dash': { const d = (s.dash || 0) + r; box = new Rect(f > 0 ? p.x - 24 : p.x - d, p.y - 80, d + 24, 140); break; }
      case 'projectile': box = new Rect(f > 0 ? p.x : p.x - r, p.y - 50, r, 90); break;
      case 'area': box = s.around ? new Rect(p.x - r, p.y - 100, r * 2, 170) : new Rect(f > 0 ? p.x : p.x - r, p.y - 130, r, 200); break;
      case 'pillar': box = this.pillarBox ? this.pillarBox(s) : null; break;
      case 'hyper': box = this.hyperBox ? this.hyperBox(s) : null; break;
      case 'channel': box = this.chBox ? this.chBox(s) : null; break;
      case 'install': box = new Rect(p.x - s.radius, p.y - 220, s.radius * 2, 340); break;
    }
    this.facing = keep;
    return box;
  };
  P.autoCount = function (box, list) { return box ? (list || this.mobs).filter(m => this.autoAlive(m) && hit(box, m)).length : 0; };
  P.autoBossIn = function (box, list) { return !!box && (list || this.mobs).some(m => this.autoAlive(m) && m.D.boss && hit(box, m)); };
  // 다가갈 거리: 이 스킬이 앞쪽으로 닿는 거리(px)
  P.autoReach = function (s) {
    switch (s.form) {
      case 'dash': return (s.dash || 0) + (s.range || 0);
      case 'install': return s.radius || 200;
      case 'hyper': return (s.look === 'nova' || s.look === 'eclipse') ? (s.range || 0) * 0.6 : (s.range || 0);
      default: return s.range || 80;
    }
  };
  P.autoSlot = function (s) { return s.slot === 'attack' ? 'attack' : (C().slotOf(s.id) || s.slot || 'skill1'); };
  P.autoFace = function (f) { if (f && f !== this.facing) { this.facing = f; this.player.setFlipX(f < 0); } };
  P.autoCast = function (s) { this.useSlot(this.autoSlot(s), false, s); };

  // 표적: 가까운 몬스터 (다른 층은 층마다 floorCost px 벌점 · 보스 우선 · 못 간 몬스터는 skipSec초 제외)
  P.autoPickTarget = function (live, au, t) {
    const p = this.player, a = A(), feet = this.autoFeet();
    let best = null, bc = Infinity;
    for (const m of live) {
      if ((au.skip.get(m) || 0) > t) continue;
      const dy = Math.abs(this.autoMobFeet(m) - feet);
      const floors = dy < a.sameFloorY ? 0 : Math.ceil(dy / FLOOR_GAP);
      const c = Math.abs(m.x - p.x) + floors * a.floorCost - (m.D.boss ? 400 : 0);
      if (c < bc) { bc = c; best = m; }
    }
    if (best !== au.target) au.prog = null;
    return best;
  };

  // 지금 쓸 스킬 고르기 (없으면 null → 이동)
  //   하이퍼(풀오토) → 설치형 → 키다운 → 공격 스킬('배율 × 타수 × 맞는 마리 수'가 가장 큰 것)
  P.autoChoose = function (ready, f, live) {
    const a = A();
    for (const s of ready) {
      if (s.form !== 'hyper') continue;
      const box = this.autoBox(s, f);
      if (this.autoBossIn(box, live) || this.autoCount(box, live) >= a.bigMobs) return s;
    }
    for (const s of ready) {
      if (s.form !== 'install') continue;
      const box = this.autoBox(s, f);
      if (this.autoBossIn(box, live) || this.autoCount(box, live) >= a.installMobs) return s;
    }
    for (const s of ready) {
      if (s.form !== 'channel') continue;
      const box = this.autoBox(s, f);
      if (this.autoBossIn(box, live) || this.autoCount(box, live) >= a.channelMobs) return s;
    }
    let best = null, bs = 0;
    for (const s of ready) {
      if (s.type !== 'attack' || !ATTACK_FORMS[s.form]) continue;
      const n = Math.min(this.autoCount(this.autoBox(s, f), live), s.targets || 1);
      if (!n) continue;
      const score = C().skillDamage(s) * (s.hits || 1) * n;
      if (score > bs) { bs = score; best = s; }
    }
    return best;
  };

  // ---------- 물약 ----------
  P.autoPotion = function (au, t) {
    const st = BW.state, d = this.der, a = A();
    [['hp', st.hp / d.maxHp], ['mp', st.mp / d.maxMp]].forEach(([k, r]) => {
      if (r >= a.potion[k] || t - au.potT[k] < a.potionGapMs) return;
      if (!(BW.sys.inv.potShown(k).n > 0)) return;          // 물약이 없으면 경고 알림을 계속 띄우지 않게 조용히 넘어간다
      au.potT[k] = t;
      BW.sys.inv.quickPotion(k);
    });
  };

  // ---------- 이동 ----------
  // 방향키 누르기: 방금 뗀 방향을 doubleTapMs 안에 다시 누르면 '대시'가 되므로 잠깐 기다린다
  P.autoDir = function (au, t, dir, acts) {
    const want = this.confused ? (dir === 'left' ? 'right' : 'left') : dir;     // 혼돈: 좌우가 반대
    if (!au.held[want] && t - (au.pressT[want] || 0) < B().movement.doubleTapMs + 60) return;
    acts.push(want);
  };
  // 이번 프레임에 누른 키를 기억 (다음 프레임에 '새로 누름'인지 알려고)
  P.autoHold = function (au, acts) {
    const t = now(), next = {};
    acts.forEach(k => { next[k] = true; if (!au.held[k]) au.pressT[k] = t; });
    au.held = next;
  };
  // 한 번만 누르는 키 (점프 · ↓ · 대시): 지난 프레임에 누르고 있었으면 이번엔 떼서 다음에 다시 누를 수 있게
  P.autoTap = function (au, k, acts) { if (!au.held[k]) acts.push(k); };

  P.autoApproach = function (au, t, tg, f, acts) {
    const a = A(), p = this.player, feet = this.autoFeet(), ground = this.onGround();
    const dx = tg.x - p.x, adx = Math.abs(dx), dy = this.autoMobFeet(tg) - feet;
    // 지금(또는 곧) 쓸 수 있는 가장 멀리 닿는 공격 스킬의 사거리까지만 다가간다
    const soon = this.autoSkills().filter(s => s.type === 'attack' && ATTACK_FORMS[s.form] && this.autoReady(s, t + 250));
    const reach = Math.max(40, soon.reduce((r, s) => Math.max(r, this.autoReach(s)), 0) * 0.8);
    // 세로로 닿는 스킬(2차 기둥 등)이 있으면 다른 층이어도 가로만 맞추면 된다
    const vCover = soon.some(s => { const b = this.autoBox(s, f); return b && this.autoMobY(tg) > b.y && this.autoMobY(tg) < b.y + b.height; });
    const sameFloor = Math.abs(dy) < a.sameFloorY;
    let dist;
    if (sameFloor || vCover) {
      dist = adx;
      if (adx > reach) {
        this.autoDir(au, t, dx > 0 ? 'right' : 'left', acts);
        // 멀면 대시(이동기) — 같은 층에서만, 1초에 한 번
        if (sameFloor && adx > a.dashDist && ground && t - au.dashT > 1000 && f === this.facing && this.autoCanAir()) { au.dashT = t; this.autoTap(au, 'dash', acts); }
      } else { this.autoFace(f); au.prog = null; }        // 사거리 안: 쿨타임을 기다리는 중 (끼임 아님)
      au.last = adx > reach ? '접근' : '대기';
    } else if (dy < 0) {
      dist = adx + -dy;
      this.autoClimb(au, t, tg, acts, feet, ground);
    } else {
      dist = adx + dy;
      // 아래층: 발판 위면 ↓ (0.4초마다) · 땅으로 걸어 내려가도 되게 표적 쪽으로 걷는다
      if (adx > 40) this.autoDir(au, t, dx > 0 ? 'right' : 'left', acts);
      if (this.onPlatform() && t - au.downT > 400) { au.downT = t; this.autoTap(au, 'down', acts); }
      au.last = '아래층으로';
    }
    this.autoStuck(au, t, tg, dist, acts);
  };
  P.autoMobY = function (m) { return m.y; };

  // 위층으로: 오를 수 있는 높이의 발판 중 가장 가까운 곳 밑으로 가서 점프 (모자라면 공중에서 한 번 더)
  P.autoClimb = function (au, t, tg, acts, feet, ground) {
    const a = A(), p = this.player, air = this.autoCanAir();
    const reach = air ? a.airReach : a.jumpReach;
    let spot = null, bc = Infinity;
    for (const pl of this.platList) {
      const b = pl.body, h = feet - b.y;
      if (h < 20 || h > reach) continue;
      const x = U.clamp(p.x, b.x + 24, b.x + b.width - 24);
      const c = Math.abs(x - p.x) + Math.abs(U.clamp(tg.x, b.x, b.x + b.width) - tg.x) * 0.5 + (h > a.jumpReach ? 60 : 0);
      if (c < bc) { bc = c; spot = { x, top: b.y, need: h }; }
    }
    if (!spot) {                               // 오를 발판이 없음 → 표적 아래까지 가서 점프해 본다
      const dx = tg.x - p.x;
      if (Math.abs(dx) > 30) this.autoDir(au, t, dx > 0 ? 'right' : 'left', acts);
      else if (ground && t - au.jumpT > 500) { au.jumpT = t; this.autoTap(au, 'jump', acts); }
      au.last = '위층 (발판 없음)';
      return;
    }
    const dx = spot.x - p.x;
    if (ground) {
      if (Math.abs(dx) > 24) this.autoDir(au, t, dx > 0 ? 'right' : 'left', acts);
      else if (t - au.jumpT > 350) { au.jumpT = t; this.autoTap(au, 'jump', acts); }
    } else if (spot.need > a.jumpReach && air && !this.airUsed && p.body.velocity.y > -120 && this.autoFeet() > spot.top) {
      // 꼭대기 근처인데 아직 발판보다 낮다 → 2단 점프 (법사는 위로 텔레포트) · 방향키는 떼야 위로 간다
      this.autoTap(au, 'jump', acts);
    }
    au.last = '위층으로';
  };
  // 공중 이동기(2단 점프 · 텔레포트)를 쓸 수 있나? (1차 전직 후)
  P.autoCanAir = function () {
    const s = this.moveSkill && this.moveSkill();
    return !!(s && BW.state.adv >= (s.tier || 0) && BW.state.lv >= (s.unlockLv || 0));
  };

  // 끼임: stuckJumpSec초 동안 가까워지지 못하면 점프, stuckGiveUpSec초면 그 몬스터는 skipSec초 동안 빼고 다른 표적
  P.autoStuck = function (au, t, tg, dist, acts) {
    const a = A();
    if (!au.prog || au.prog.m !== tg || dist < au.prog.best - 20) { au.prog = { m: tg, best: dist, t, jumped: false }; return; }
    const el = (t - au.prog.t) / 1000;
    if (el > a.stuckGiveUpSec) { au.skip.set(tg, t + a.skipSec * 1000); au.target = null; au.prog = null; au.last = '표적 변경 (끼임)'; return; }
    if (el > a.stuckJumpSec && !au.prog.jumped && this.onGround()) { au.prog.jumped = true; this.autoTap(au, 'jump', acts); }
  };

  // ---------- 줍기 ----------
  // 근처(lootRange)에 떨어진 아이템이 있고 표적이 멀면 주우러 간다 (가방이 가득이면 5초 쉰다)
  P.autoLoot = function (au, t, acts, tg) {
    const a = A(), p = this.player;
    if (t < au.lootBlockUntil || !this.dropGroup) return false;
    if (t - au.lootT > 150) {
      const inRange = this.dropGroup.getChildren().some(d => d.active && !d.picking && Phaser.Math.Distance.Between(p.x, p.y + 20, d.x, d.y) < B().pickupRange);
      if (inRange) { au.lootT = t; if (!this.tryPickup()) au.lootBlockUntil = t + 5000; return true; }
    }
    if (tg && Math.abs(tg.x - p.x) < a.lootRange) return false;         // 몬스터가 가까우면 싸움이 먼저
    let best = null, bd = Infinity;
    this.dropGroup.getChildren().forEach(d => {
      if (!d.active || d.picking) return;
      const dist = Math.abs(d.x - p.x);
      if (dist < a.lootRange && Math.abs(d.y - p.y) < 90 && dist < bd) { bd = dist; best = d; }
    });
    if (!best) return false;
    this.autoDir(au, t, best.x > p.x ? 'right' : 'left', acts);
    au.last = '줍기';
    return true;
  };

  // 테스트 모드(?test)에서 지금 상태 보기
  P.autoDbg = function () {
    const au = this.au || {};
    return { mode: AU().mode(), last: au.last || '', target: au.target ? au.target.mid : null, ch: this.ch ? this.ch.s.id : null };
  };
})();
