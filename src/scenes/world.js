// =============================================================
// world.js — 마을·사냥터 장면 (맵 하나 = 이 장면을 데이터만 바꿔 다시 시작)
// 2026-12-08 DIR-005: 이동기·펫·해방·미니맵은 world_ext.js, 보스 원정 기믹은 world_raid.js 에 나눠 둔다
// 하는 일: 지형·NPC·포털 배치, 플레이어 조작, 몬스터 AI, 전투, 드랍, 퀘스트 신호
// 숫자는 전부 src/data 에서 읽는다 (여기에는 '어떻게'만 있다)
// =============================================================
(function () {
  const U = BW.util;
  const B = () => BW.data.balance;
  const C = () => BW.sys.char;
  const I = () => BW.sys.input;
  const now = () => performance.now();
  const GROUND = 640;                       // 땅 윗면 y (maps.js 주석과 같은 값)
  const CAM_Y = 70;                         // 카메라를 이만큼 내려서 땅을 화면 위쪽으로 (하단 HUD에 캐릭터가 가리지 않게)
  const FONT = '"Pretendard","Malgun Gothic","Apple SD Gothic Neo",sans-serif';
  const JOB_PROJ = { mage: 'proj_orb', archer: 'proj_arrow', pirate: 'proj_wave', thief: 'proj_star' };
  const SLOT_TINT = { attack: null, skill1: 0xffd34d, skill3: 0x7fe3ff };
  const SND = n => BW.sys.audio && BW.sys.audio.play(n);
  // 직업별 발사 소리 (근접은 swing/blade)
  const JOB_SND = { mage: 'magic', archer: 'bow', pirate: 'punch', thief: 'throw' };

  class World extends Phaser.Scene {
    constructor() { super('World'); }

    init(data) {
      this.mapId = (data && data.map) || 'village';
      this.spawnX = data && data.x != null ? data.x : 150;
      this.spawnY = data && data.y != null ? data.y : null;     // 도착 높이 (지하 맵의 '지상' 도착 등, DIR-017)
    }

    create() {
      if (BW.sys.medals) setTimeout(() => { if (BW.state) BW.sys.medals.check(); }, 2500);   // 접속·맵 이동 때 훈장 조건 확인 (DIR-006)
      const st = BW.state, M = BW.data.maps[this.mapId];
      this.M = M; st.map = this.mapId; BW.world = this;
      this.leaving = false; this.dead = false; this.facing = 1;
      this.actionUntil = 0; this.invulnUntil = 0; this.knockUntil = 0; this.dashUntil = 0; this.dropUntil = 0;
      this.nextPick = 0; this.regenT = 0; this.saveT = 0; this.derT = 0; this.platT = 0;
      this.der = C().derived();
      this.listeners = [];
      I().clear();
      this.closeNpcUi();

      // DEC-10: 맵 높이(M.height, 기본 720). 1080이면 위쪽으로 360px 넓어진다 (바닥 좌표는 그대로, 위층은 y가 음수)
      const MH = M.height || 720, TOP = 720 - MH;
      // T43: 높은 맵은 꼭대기 위로 하늘(skyHeadroom)을 더 비워 둔다 → 꼭대기 층에서 2단 점프·텔레포트가 천장에 막히지 않고, 카메라도 따라 올라감
      //      (720 맵은 0 → 마을·보스 원정 화면은 그대로)
      const HEAD = MH > 720 ? (B().movement.skyHeadroom || 0) : 0;
      this.topY = TOP; this.ceilY = TOP - HEAD;
      this.physics.world.setBounds(0, TOP - HEAD, M.width, MH + HEAD);
      this.cameras.main.setBounds(0, CAM_Y + TOP - HEAD, M.width, MH + HEAD);
      this.cameras.main.fadeIn(250, 5, 8, 20);

      this.drawBackground(M);
      this.buildTerrain(M);
      this.buildHomeSteps(M);               // 사냥터 왼쪽 위 '마을 귀환 포털' 발판 (world_ext.js)
      this.buildPortals(M);
      this.buildNpcs(M);
      this.createPlayer();
      this.buildMobs(M);
      BW.sys.fx.clearRuntime();             // 보스 디버프는 맵을 나가면 풀린다 (해방은 유지)
      this.extInit(M);                      // 이동기 · 펫 · 해방 · 미니맵 (world_ext.js)

      // 드랍 아이템 · 투사체
      this.dropGroup = this.physics.add.group();
      this.projGroup = this.physics.add.group({ allowGravity: false });
      if (this.fxInit) this.fxInit();          // 스킬 이펙트용 빛 텍스처 (world_fx.js)
      this.physics.add.collider(this.dropGroup, this.ground);
      this.physics.add.collider(this.dropGroup, this.platList, null, (d, pf) => this.oneWay(d, pf), this);
      this.physics.add.overlap(this.projGroup, this.mobGroup, (pr, m) => this.projHit(pr, m));
      this.physics.add.overlap(this.player, this.mobGroup, (p, m) => this.touchMob(m));
      if (this.t3Init) this.t3Init(M);         // 지하 지각(단단한 땅) · 지하 배경 · 스페셜 몬스터 (world_t3.js, DIR-017)

      this.barG = this.add.graphics().setDepth(20);       // 몬스터 HP 바
      this.prompt = this.add.text(0, 0, '', { fontFamily: FONT, fontSize: '18px', fontStyle: 'bold', color: '#e8fbff', stroke: '#06223a', strokeThickness: 5 }).setOrigin(0.5, 1).setDepth(40);

      // 방송 듣기 (장면이 끝나면 자동 해제)
      this.listen('levelup', () => this.levelFx());
      this.listen('advance', () => this.advanceFx());
      this.listen('warp', to => this.changeMap(to, to === 'village' ? 1100 : 140));
      this.listen('potion', e => { SND('potion'); this.burst(this.player.x, this.player.y, e.hp ? 0xff6b7a : 0x6b9bff, 10, 50); });
      this.listen('stats', () => { this.der = C().derived(); });
      this.listen('pet', () => this.buildPet());
      this.listen('liberate', c => this.libStart(c));
      this.listen('liberateEnd', () => this.libStop());
      this.events.once('shutdown', () => { this.listeners.forEach(([e, f]) => BW.bus.off(e, f)); if (BW.world === this) BW.world = null; });

      BW.ui.hud.show(true);
      BW.ui.hud.mapTitle(M.name, M.lv);
      this.bossNear = false; this.buffKey = '';
      BW.sys.audio && BW.sys.audio.mapBgm(this.mapId);   // 맵 분위기에 맞는 BGM (data/audio.js mapBgm)
      if (M.arena) this.raidStart(); else BW.sys.raid.leave();   // 보스 원정 방 (world_raid.js)
      if (BW.sys.fx.libActive()) this.libStart(BW.sys.fx.libCfg(), true);
      BW.sys.quest.check();                 // '맵 이동' 퀘스트 등 즉시 판정
      // DIR-019: 시련을 깼는데 퀘스트가 앞에 멈춰 있으면 정리 · 못 읽은 전직 서신이 있으면 다시 (원정 방 밖에서만)
      if (!M.arena) this.time.delayedCall(1200, () => { if (BW.world === this && !BW.sys.quest.syncTrial()) BW.sys.quest.letterDue(); });
      if (U.isTest()) this.debugTools();
    }

    listen(ev, fn) { BW.bus.on(ev, fn); this.listeners.push([ev, fn]); }

    // ---------------------------------------------------------
    // 배경 · 지형
    // ---------------------------------------------------------
    drawBackground(M) {
      const key = 'sky_' + this.mapId;
      if (!this.textures.exists(key)) {
        const tex = this.textures.createCanvas(key, 4, 720), ctx = tex.getContext();
        const gr = ctx.createLinearGradient(0, 0, 0, 720);
        gr.addColorStop(0, M.sky[0]); gr.addColorStop(1, M.sky[1]);
        ctx.fillStyle = gr; ctx.fillRect(0, 0, 4, 720); tex.refresh();
      }
      this.add.image(880, 360, key).setDisplaySize(1760, 720).setScrollFactor(0).setDepth(-100);   // 휴대폰 넓은 화면(최대 1760)까지 덮기
      const rnd = new Phaser.Math.RandomDataGenerator([this.mapId]);
      const sky1 = U.hex(M.sky[1]), sh = BW.tex.shade;

      // 반짝이는 점 (별 / 포자 / 먼지)
      for (let i = 0; i < 40; i++) {
        const d = this.add.image(rnd.between(0, 1760), rnd.between(20, 420), 'fx_dot').setScrollFactor(0.05).setDepth(-95)
          .setScale(rnd.realInRange(0.15, 0.4)).setAlpha(rnd.realInRange(0.2, 0.7)).setTint(U.hex(M.groundTop));
        this.tweens.add({ targets: d, alpha: 0.1, duration: rnd.between(1200, 2600), yoyo: true, repeat: -1, delay: rnd.between(0, 2000) });
      }
      // 먼 산 (천천히 움직여서 깊이감)
      const farW = M.width * 0.25 + 1400;
      const far = this.add.graphics().setScrollFactor(0.25).setDepth(-90);
      far.fillStyle(sh(sky1, -0.45), 1);
      let x = -100; const pts = [{ x: -100, y: 720 }];
      while (x < farW) { pts.push({ x, y: rnd.between(330, 470) }); x += rnd.between(120, 260); }
      pts.push({ x: farW, y: 720 }); far.fillPoints(pts, true);
      // 중간 장식
      const mid = this.add.graphics().setScrollFactor(0.55).setDepth(-80);
      const midW = M.width * 0.55 + 1300;
      this.decorate(mid, midW, rnd, M);
    }

    decorate(g, W, rnd, M) {
      const sh = BW.tex.shade, base = U.hex(M.sky[1]);
      const col = sh(base, -0.6), lit = U.hex(M.groundTop);
      // 장식 종류는 maps.js의 deco 값으로 고른다 (없으면 예전 맵 ID 기준)
      const deco = M.deco || { village: 'village', field1: 'bush', field2: 'tree' }[this.mapId] || 'mine';
      if (this['deco_' + deco]) { this['deco_' + deco](g, W, rnd, col, lit); return; }
      for (let x = 0; x < W; x += rnd.between(140, 260)) {
        if (deco === 'village') {             // 집 + 가로등
          const w = rnd.between(110, 170), h = rnd.between(90, 140), y = GROUND - h;
          g.fillStyle(col, 1); g.fillRect(x, y, w, h);
          g.fillTriangle(x - 12, y, x + w + 12, y, x + w / 2, y - rnd.between(50, 80));
          g.fillStyle(0xffe08a, 0.75); g.fillRect(x + 18, y + 26, 18, 18); g.fillRect(x + w - 38, y + 26, 18, 18);
          g.fillStyle(col, 1); g.fillRect(x + w + 30, GROUND - 120, 5, 120);
          g.fillStyle(lit, 0.9); g.fillCircle(x + w + 32, GROUND - 124, 7);
          g.fillStyle(lit, 0.15); g.fillCircle(x + w + 32, GROUND - 124, 22);
        } else if (deco === 'bush') {      // 덤불 + 꽃
          g.fillStyle(col, 1); const r = rnd.between(30, 60);
          g.fillCircle(x, GROUND - r * 0.6, r); g.fillCircle(x + r, GROUND - r * 0.4, r * 0.8);
          g.fillStyle(lit, 0.6); g.fillCircle(x + 10, GROUND - r * 1.1, 4); g.fillCircle(x + r, GROUND - r * 0.9, 3);
        } else if (deco === 'tree') {      // 큰 나무
          const h = rnd.between(220, 380);
          g.fillStyle(col, 1); g.fillRect(x, GROUND - h, rnd.between(22, 34), h);
          g.fillCircle(x + 14, GROUND - h, rnd.between(60, 95)); g.fillCircle(x - 30, GROUND - h + 50, rnd.between(40, 60));
          g.fillStyle(lit, 0.08); g.fillCircle(x + 14, GROUND - h, 110);
        } else {                                   // 광산: 나무 기둥 + 광석
          g.fillStyle(col, 1); g.fillRect(x, GROUND - 260, 18, 260); g.fillRect(x + 150, GROUND - 260, 18, 260); g.fillRect(x - 10, GROUND - 270, 190, 16);
          g.fillStyle(0x7fe3ff, 0.55); g.fillTriangle(x + 60, GROUND - 10, x + 74, GROUND - 50, x + 88, GROUND - 10);
          g.fillStyle(0xffb070, 0.8); g.fillCircle(x + 84, GROUND - 230, 6); g.fillStyle(0xffb070, 0.15); g.fillCircle(x + 84, GROUND - 230, 26);
        }
      }
    }

    // ---- 2026-12-08: Lv 15~60 맵 장식 (도형으로 분위기만, v0.5에서 그림으로 교체) ----
    deco_rock(g, W, rnd, col, lit) {          // 협곡: 깎아지른 바위 기둥 + 지층 줄무늬
      for (let x = 0; x < W; x += rnd.between(120, 220)) {
        const w = rnd.between(60, 130), h = rnd.between(180, 360), y = GROUND - h;
        g.fillStyle(col, 1); g.fillRect(x, y, w, h); g.fillTriangle(x, y, x + w, y, x + w * 0.6, y - rnd.between(20, 50));
        g.fillStyle(lit, 0.18); for (let k = y + 30; k < GROUND - 10; k += rnd.between(28, 46)) g.fillRect(x, k, w, 5);
      }
    }
    deco_swamp(g, W, rnd, col, lit) {         // 늪: 죽은 나무 + 갈대 + 안개
      for (let x = 0; x < W; x += rnd.between(150, 250)) {
        const h = rnd.between(160, 300);
        g.lineStyle(10, col, 1); g.lineBetween(x, GROUND, x + rnd.between(-20, 20), GROUND - h);
        g.lineStyle(5, col, 1); g.lineBetween(x, GROUND - h * 0.6, x + 50, GROUND - h * 0.8); g.lineBetween(x, GROUND - h * 0.45, x - 40, GROUND - h * 0.7);
        g.fillStyle(col, 1); for (let k = 0; k < 5; k++) g.fillRect(x + 60 + k * 7, GROUND - rnd.between(30, 60), 3, 60);
        g.fillStyle(lit, 0.07); g.fillEllipse(x + 40, GROUND - 40, rnd.between(220, 340), 70);
      }
    }
    deco_ice(g, W, rnd, col, lit) {           // 얼음 동굴: 결정 + 고드름
      for (let x = 0; x < W; x += rnd.between(110, 200)) {
        const h = rnd.between(80, 220);
        g.fillStyle(col, 1); g.fillTriangle(x, GROUND, x + 26, GROUND - h, x + 52, GROUND); g.fillTriangle(x + 30, GROUND, x + 52, GROUND - h * 0.6, x + 74, GROUND);
        g.fillStyle(lit, 0.35); g.fillTriangle(x + 20, GROUND - 6, x + 26, GROUND - h + 10, x + 32, GROUND - 6);
        g.fillStyle(col, 1); g.fillTriangle(x + 90, 0, x + 104, rnd.between(90, 180), x + 118, 0);
        g.fillStyle(lit, 0.12); g.fillCircle(x + 26, GROUND - h * 0.6, 40);
      }
    }
    deco_ruin(g, W, rnd, col, lit) {          // 성채: 무너진 성벽(톱니) + 묘비 + 보랏빛 창
      for (let x = 0; x < W; x += rnd.between(200, 320)) {
        const w = rnd.between(140, 220), h = rnd.between(170, 280), y = GROUND - h;
        g.fillStyle(col, 1); g.fillRect(x, y, w, h);
        for (let k = 0; k < w; k += 28) g.fillRect(x + k, y - 18, 16, 18);
        g.fillStyle(lit, 0.5); g.fillRect(x + w / 2 - 8, y + 40, 16, 30);
        g.fillStyle(col, 1); g.fillRoundedRect(x + w + 30, GROUND - 46, 26, 46, 8); g.fillRect(x + w + 76, GROUND - 34, 20, 34);
      }
    }
    deco_lava(g, W, rnd, col, lit) {          // 용암: 화산 + 갈라진 용암 줄기 + 불티
      for (let x = 0; x < W; x += rnd.between(260, 400)) {
        const w = rnd.between(240, 360), h = rnd.between(220, 320);
        g.fillStyle(col, 1); g.fillTriangle(x, GROUND, x + w / 2 - 30, GROUND - h, x + w, GROUND);
        g.fillStyle(lit, 0.85); g.fillTriangle(x + w / 2 - 40, GROUND - h + 6, x + w / 2 - 20, GROUND - h + 6, x + w / 2 - 34, GROUND - h * 0.45);
        g.fillStyle(lit, 0.18); g.fillCircle(x + w / 2 - 30, GROUND - h, 60);
        g.fillStyle(lit, 0.7); for (let k = 0; k < 4; k++) g.fillCircle(x + rnd.between(0, w), GROUND - rnd.between(h * 0.4, h * 1.3), 3);
      }
    }
    deco_temple(g, W, rnd, col, lit) {        // 하늘 신전: 기둥 + 구름
      for (let x = 0; x < W; x += rnd.between(170, 260)) {
        const h = rnd.between(240, 340);
        g.fillStyle(col, 1); g.fillRect(x, GROUND - h, 30, h); g.fillRect(x - 10, GROUND - h - 14, 50, 14); g.fillRect(x - 10, GROUND - 14, 50, 14);
        g.fillStyle(lit, 0.25); g.fillRect(x + 6, GROUND - h, 5, h);
        g.fillStyle(0xffffff, 0.12); g.fillEllipse(x + 110, GROUND - rnd.between(320, 460), rnd.between(160, 260), 40);
      }
    }

    buildTerrain(M) {
      const gcol = U.hex(M.ground), top = U.hex(M.groundTop);
      this.ground = this.add.rectangle(M.width / 2, GROUND + 80, M.width, 160, gcol).setDepth(-10);
      this.physics.add.existing(this.ground, true);
      // DIR-009: 도트 타일이 켜져 있으면 땅·발판을 타일 그림으로 깔고, 충돌용 사각형은 숨긴다 (판정은 그대로)
      const TK = this.tiles = BW.tex.terrain ? BW.tex.terrain(this, gcol, top) : null;
      if (TK) {
        this.ground.setVisible(false);
        this.add.tileSprite(M.width / 2, GROUND + 80, M.width, 160, TK.dirt).setDepth(-10);
        this.add.tileSprite(M.width / 2, GROUND + 4, M.width, 16, TK.grass).setDepth(-9);
      } else {
        this.add.rectangle(M.width / 2, GROUND + 1, M.width, 4, top).setDepth(-9).setAlpha(0.9);
        // 땅 무늬 (움직임이 느껴지도록)
        const deco = this.add.graphics().setDepth(-9);
        const rnd = new Phaser.Math.RandomDataGenerator([this.mapId + 'g']);
        for (let x = 0; x < M.width; x += 64) { deco.fillStyle(BW.tex.shade(gcol, -0.18), 1); deco.fillRect(x, GROUND + 14, 30, 6); deco.fillRect(x + 32, GROUND + 40, 26, 6); }
        for (let x = 0; x < M.width; x += rnd.between(40, 110)) { deco.fillStyle(top, 0.7); deco.fillTriangle(x, GROUND, x + 4, GROUND - rnd.between(6, 14), x + 8, GROUND); }
      }
      // 발판 (아래에서 뚫고 올라갈 수 있음)
      this.platList = [];
      M.platforms.forEach(([x, y, w]) => this.platList.push(this.makePlat(x, y, w, BW.tex.shade(gcol, 0.1), top, TK && TK.plat)));
      // 마을 깃발 (첫 퀘스트 목표)
      if (M.flagX) {
        const f = this.add.graphics().setDepth(-6);
        f.fillStyle(0xd8f6ff, 1); f.fillRect(M.flagX, GROUND - 110, 4, 110);
        f.fillStyle(0x7fe3ff, 1); f.fillTriangle(M.flagX + 4, GROUND - 110, M.flagX + 50, GROUND - 95, M.flagX + 4, GROUND - 80);
        this.add.text(M.flagX + 2, GROUND - 118, '깃발', { fontFamily: FONT, fontSize: '15px', color: '#bff3ff', stroke: '#06223a', strokeThickness: 4 }).setOrigin(0.5, 1).setDepth(-6);
      }
    }

    // 발판 하나: 그림자 + (도트 타일 또는 색 사각형) + 충돌 판정용 사각형 (DIR-009)
    makePlat(x, y, w, fill, edge, tileKey) {
      this.add.rectangle(x + w / 2, y + 14, w - 6, 20, 0x000000, 0.25).setDepth(-8);
      const r = this.add.rectangle(x + w / 2, y + 8, w, 16, fill).setStrokeStyle(2, edge, 0.9).setDepth(-7);
      if (tileKey) { r.setVisible(false); this.add.tileSprite(x + w / 2, y + 8, w, 16, tileKey).setDepth(-7); }
      this.physics.add.existing(r, true);
      return r;
    }

    buildPortals(M) {
      this.portals = M.portals.map(po => {
        const locked = BW.state.lv < po.reqLv, py = po.y || GROUND;
        const img = this.add.image(po.x, py - 68, 'portal').setDepth(3).setAlpha(0.85);
        if (locked) img.setTint(0x7a8299);
        if (po.home) img.setTint(0xffe08a);
        this.tweens.add({ targets: img, scaleX: 1.08, alpha: 1, duration: 900, yoyo: true, repeat: -1 });
        const label = this.add.text(po.x, py - 150, po.label + (locked ? `  (Lv ${po.reqLv})` : ''), { fontFamily: FONT, fontSize: '16px', fontStyle: 'bold', color: locked ? '#9aa3bd' : '#d8f6ff', stroke: '#041426', strokeThickness: 5 }).setOrigin(0.5).setDepth(3);
        return { def: po, img, label };
      });
    }

    buildNpcs(M) {
      this.npcs = (M.npcs || []).map(n => {
        const s = this.add.image(n.x, GROUND - 37, 'npc_' + n.id).setDepth(4).setFlipX(true);
        this.tweens.add({ targets: s, y: s.y - 2, duration: 1200, yoyo: true, repeat: -1 });
        this.add.text(n.x, GROUND + 6, n.name, { fontFamily: FONT, fontSize: '15px', fontStyle: 'bold', color: '#ffffff', backgroundColor: 'rgba(4,20,38,.75)', padding: { x: 6, y: 2 } }).setOrigin(0.5, 0).setDepth(4);
        const mark = this.add.text(n.x, GROUND - 92, '!', { fontFamily: FONT, fontSize: '30px', fontStyle: 'bold', color: '#ffe14d', stroke: '#3a2a00', strokeThickness: 5 }).setOrigin(0.5, 1).setDepth(5).setVisible(false);
        this.tweens.add({ targets: mark, y: mark.y - 8, duration: 500, yoyo: true, repeat: -1 });
        return { def: n, sprite: s, mark };
      });
    }

    // 지금 퀘스트와 관련 있는 NPC 머리 위에 '!' 표시
    updateNpcMarks() {
      const q = BW.sys.quest.current();
      this.npcs.forEach(n => {
        let on = false;
        if (q) {
          if (q.type === 'talk' && q.npc === n.def.id) on = true;
          if (q.type === 'buy' && n.def.role === 'shop') on = true;
          if (q.type === 'advance' && n.def.role === 'advance' && C().canAdvance()) on = true;
        }
        if (n.def.role === 'advance' && C().canAdvance()) on = true;
        n.mark.setVisible(on);
      });
    }

    // ---------------------------------------------------------
    // 플레이어
    // ---------------------------------------------------------
    createPlayer() {
      const st = BW.state;
      const p = this.physics.add.sprite(U.clamp(this.spawnX, 40, this.M.width - 40), (this.spawnY != null ? this.spawnY : GROUND) - 40, 'player_' + st.job);
      p.body.setSize(24, 56, false).setOffset(12, 12);
      p.setCollideWorldBounds(true).setDepth(10);
      this.player = p;
      this.physics.add.collider(p, this.ground);
      this.physics.add.collider(p, this.platList, () => { this.platT = this.time.now; }, (pl, pf) => this.oneWay(pl, pf), this);
      this.nameTag = this.add.text(p.x, p.y + 40, st.name, { fontFamily: FONT, fontSize: '14px', fontStyle: 'bold', color: '#ffffff', backgroundColor: 'rgba(10,40,70,.8)', padding: { x: 6, y: 1 } }).setOrigin(0.5, 0).setDepth(11);
      this.auraImg = this.add.image(p.x, p.y, 'fx_glow').setDepth(9).setVisible(false).setScale(0.9);
      const cam = this.cameras.main;
      cam.startFollow(p, true, 0.14, 0.14);
      cam.setDeadzone(140, 100);
    }

    // 발판: 위에서 떨어질 때만 밟힌다 (↓+점프면 아래로 내려가기)
    oneWay(a, c) {
      // Phaser는 그룹↔배열 충돌에서 두 물체의 순서를 바꿔 넘길 때가 있다 → 발판이 어느 쪽인지 직접 확인
      const isPlat = this.platList.includes(a);
      const obj = isPlat ? c : a, plat = isPlat ? a : c;
      const b = obj.body;
      if (!b || !b.prev) return false;
      if (obj === this.player && this.time.now < this.dropUntil) return false;
      return b.velocity.y >= 0 && (b.prev.y + b.height) <= plat.body.top + 8;
    }
    // NPC와 대화하던 창(대화 · 상점 · 펫 · 원정 안내)은 맵이 바뀌면 남아 있을 이유가 없다
    closeNpcUi() { BW.ui.closeAll && BW.ui.closeAll(['npc', 'shop', 'petshop']); }
    onGround() { const b = this.player.body; return b.blocked.down || b.touching.down; }
    onPlatform() { return this.onGround() && this.time.now - this.platT < 120; }

    updatePlayer(dt) {
      const p = this.player, st = BW.state, d = this.der, P = B().physics, inp = I(), t = now();
      const ground = this.onGround();
      let vx = 0;
      if (inp.isDown('left')) vx -= 1;
      if (inp.isDown('right')) vx += 1;
      if (this.confused) vx = -vx;                       // 보스 디버프 '혼돈': 좌우 반대
      this.moveInput(inp, t, ground);                    // 이동기: ←← →→ 대시 · 공중 ↑ 2단 점프 (world_ext.js)
      if (this.frozen) { p.setVelocityX(0); vx = 0; }   // 보스 디버프 '빙결': 이동 불가
      else if (t < this.dashUntil) { /* 돌진 중: 속도 유지 */ }
      else if (t < this.knockUntil) { /* 넉백 중 */ }
      else {
        p.setVelocityX(vx * P.speed * d.speed);
        if (vx) { this.facing = vx; p.setFlipX(vx < 0); }
      }
      // 걷는 느낌 (몸을 살짝 흔든다)
      p.setAngle(ground && vx ? Math.sin(this.time.now / 70) * 4 : 0);

      // ↑ 하나로: 포털·NPC 앞이면 입장·대화, 아니면 점프 (2026-12-08 운영자 지시)
      const near = this.nearInteract();
      if (inp.justPressed('up') && near) this.interact();
      else if (inp.justPressed('jump') && ground && !this.frozen) { p.setVelocityY(-P.jump * d.jump); SND('jump'); }
      // ↓ : 발판 위에서 누르면 아래로 내려가기
      if (inp.justPressed('down') && this.onPlatform()) { this.dropUntil = this.time.now + 260; p.setVelocityY(60); }
      ['attack'].concat(B().skillSlots || ['skill1', 'skill2', 'skill3']).forEach(slot => { if (inp.isDown(slot)) this.useSlot(slot, inp.justPressed(slot)); });   // 스킬 칸 6개 (DIR-017)
      if (inp.isDown('pickup') && this.time.now > this.nextPick) { this.tryPickup(); this.nextPick = this.time.now + 110; }
      if (inp.justPressed('hpPotion')) BW.sys.inv.quickPotion('hp');
      if (inp.justPressed('mpPotion')) BW.sys.inv.quickPotion('mp');
      if (inp.justPressed('liberate')) BW.sys.fx.liberate();      // 스페이스 = 해방 (게이지 100%)

      // 무적 시간 깜빡임
      p.setAlpha(t < this.invulnUntil ? (Math.floor(t / 80) % 2 ? 0.35 : 1) : 1);
      this.nameTag.setPosition(p.x, p.y + 38);
      // 버프 오라
      const buffs = Object.keys(C().runtime.buffs).length;
      this.auraImg.setVisible(buffs > 0).setPosition(p.x, p.y).setTint(U.hex(BW.data.jobs[st.job].color)).setAlpha(0.25 + Math.sin(this.time.now / 200) * 0.08);
      // 상호작용 안내 말풍선
      let hint = '';
      for (const po of this.portals) if (this.atPortal(po)) hint = st.lv < po.def.reqLv ? `🔒 Lv ${po.def.reqLv}` : `↑ ${po.def.label}`;
      for (const n of this.npcs) if (Math.abs(p.x - n.def.x) < B().interactRange) hint = `↑ ${U.josa(n.def.name, '과', '와')} 대화`;
      this.prompt.setText(hint).setPosition(p.x, p.y - 46).setVisible(!!hint && !this.dead);
    }

    nearInteract() {
      const p = this.player;
      return this.portals.some(po => this.atPortal(po)) || this.npcs.some(n => Math.abs(p.x - n.def.x) < B().interactRange && p.y > GROUND - 120);
    }

    interact() {
      const p = this.player;
      for (const po of this.portals) if (this.atPortal(po)) return this.usePortal(po.def);
      for (const n of this.npcs) if (Math.abs(p.x - n.def.x) < B().interactRange && p.y > GROUND - 120) return BW.ui.npc.open(n.def);
    }

    // 포털 앞인가? (가로 60px 안 + 같은 높이 — 발판 위 귀환 포털과 땅 포털을 구분)
    atPortal(po) { const p = this.player; return Math.abs(p.x - po.def.x) < 60 && Math.abs(p.y - ((po.def.y || GROUND) - 37)) < 70; }

    usePortal(po) {
      if (BW.state.lv < po.reqLv) { SND('error'); BW.bus.emit('toast', `Lv ${po.reqLv}부터 입장할 수 있습니다`, 'warn'); return; }
      if (this.raid && !this.raid.ended && !confirm('원정을 포기하고 마을로 돌아갈까요? (입장 횟수는 돌려받지 못합니다)')) return;
      if (this.raid && !this.raid.ended) this.raidFail('leave', true);
      SND('portal');
      this.changeMap(po.to, po.toX, po.toY);
    }

    changeMap(to, x, y) {
      if (this.leaving) return;
      this.leaving = true;
      this.closeNpcUi();                    // 맵을 나가면 NPC 대화창 · NPC가 연 창 자동 종료 (2026-12-11)
      const st = BW.state; st.map = to; st.x = x;
      BW.sys.save.persist();
      BW.ui.closeAll && BW.ui.closeAll(['inven', 'stat', 'skill', 'quest']);
      this.cameras.main.fadeOut(220, 5, 8, 20);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.restart({ map: to, x, y }));
    }

    // ---------------------------------------------------------
    // 스킬 사용
    // ---------------------------------------------------------
    // sk: 칸 대신 스킬을 직접 지정 (자동사냥이 키 칸에 없는 스킬도 쓸 수 있게 · world_auto.js)
    useSlot(slot, fresh, sk) {
      const s = sk || C().skillBySlot(slot); if (!s) return;
      const st = BW.state, t = now(), rt = C().runtime;
      const lv = st.skills[s.id] || 0;
      if (s.maxLv > 0 && lv <= 0) {
        if (fresh) {
          const why = st.adv < s.tier ? `${s.name}: ${s.tier}차 전직 후 배울 수 있습니다` : st.lv < s.unlockLv ? `${s.name}: Lv ${s.unlockLv}부터 배울 수 있습니다` : `${s.name}: K 스킬창에서 먼저 배우세요`;
          BW.bus.emit('toast', why, 'info');
        }
        return;
      }
      if (t < (rt.cd[s.id] || 0) || t < this.actionUntil) return;
      if (st.mp < (s.mp || 0)) { if (fresh) BW.bus.emit('toast', `MP가 부족합니다 — ${BW.sys.input.keyName('mpPotion')} 키로 MP 포션`, 'warn'); return; }
      st.mp -= s.mp || 0;
      if (this.frozen && s.form === 'dash') return;       // 빙결 중에는 돌진 불가
      // 공격 속도 1단계마다 딜레이 감소 (balance.atkSpeedCdStep)
      const cdMs = s.cd * 1000 * (1 - (this.der.atkSpeed || 0) * (B().atkSpeedCdStep || 0));
      rt.cd[s.id] = t + cdMs; (rt.cdTotal = rt.cdTotal || {})[s.id] = cdMs;
      this.actionUntil = t + Math.min(cdMs, 380);
      const bySkill = slot !== 'attack';

      if (s.type === 'buff') {
        C().applyBuff(s);
        SND('buff');
        this.der = C().derived();
        if (this.skillCast) this.skillCast(s, slot); else this.ringFx(this.player.x, this.player.y, U.hex(BW.data.jobs[st.job].color), 1.4);
        this.floatText(this.player.x, this.player.y - 60, s.name + '!', '#bff3ff', 22);
        BW.sys.quest.notify('buff');
        return;
      }
      if (this.skillCast && s.form !== 'projectile') this.skillCast(s, slot);   // 스킬 쓸 때 연출 (world_fx.js)
      switch (s.form) {
        case 'melee': SND(slot === 'attack' ? 'swing' : 'blade'); this.slashFx(s, slot); this.meleeHit(s, bySkill); break;
        case 'projectile': for (let i = 0; i < (s.hits || 1); i++) this.time.delayedCall(i * 90, () => this.fireProj(s, i, bySkill)); break;
        case 'dash': SND('blade'); this.dashAttack(s, bySkill); break;
        case 'area': SND(s.around ? 'blade' : 'bolt'); this.areaHit(s, bySkill); break;
        case 'pillar': this.pillarHit(s, bySkill); break;        // 2차 스킬: 위·아래 층까지 (world_t3.js)
      }
    }

    targetsIn(box, max) {
      const p = this.player;
      return this.mobs.filter(m => !m.dead && Phaser.Geom.Intersects.RectangleToRectangle(box, m.getBounds()))
        .sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x)).slice(0, max || 1);
    }

    meleeHit(s, bySkill) {
      const p = this.player, f = this.facing, r = s.range;
      const box = new Phaser.Geom.Rectangle(f > 0 ? p.x - 24 : p.x - r, p.y - 80, r + 24, 140);
      const targets = this.targetsIn(box, s.targets);
      const mult = C().skillDamage(s);
      for (let h = 0; h < (s.hits || 1); h++) {
        this.time.delayedCall(h * 120, () => targets.forEach(m => this.damageMob(m, mult, { bySkill, stack: h, fx: s.id })));
        if (h > 0) this.time.delayedCall(h * 120, () => this.slashFx(s, 'skill3', true));
      }
    }

    fireProj(s, i, bySkill) {
      if (!this.player.active) return;
      const p = this.player, f = this.facing, key = JOB_PROJ[BW.state.job] || 'proj_orb';
      SND(JOB_SND[BW.state.job] || 'magic');
      const pr = this.projGroup.create(p.x + f * 24, p.y - 6 + (s.hits > 1 ? (i % 2 ? 8 : -8) : 0), key);
      pr.body.setAllowGravity(false);
      pr.setVelocityX(f * s.speed).setFlipX(f < 0).setDepth(9);
      pr.mult = C().skillDamage(s); pr.pierce = s.pierce || 1; pr.hitSet = new Set();
      pr.startX = pr.x; pr.range = s.range; pr.bySkill = bySkill;
      const tint = SLOT_TINT[s.slot];
      if (tint) pr.setTint(tint).setScale(1.3);
      pr.sid = s.id; pr.hitIdx = i; pr.hitsTotal = s.hits || 1;
      if (this.projFx) { if (i === 0) this.skillCast(s, s.slot || 'attack'); this.projFx(pr, s, i); }   // 꼬리 빛 · 잔상 (world_fx.js)
    }

    projHit(pr, m) {
      if (!pr.active || m.dead || pr.hitSet.has(m)) return;
      pr.hitSet.add(m);
      this.damageMob(m, pr.mult, { bySkill: pr.bySkill, fx: pr.sid, ghostRest: (pr.hitsTotal || 1) - 1 - (pr.hitIdx || 0) });
      if (!this.hitFx) this.burst(pr.x, pr.y, 0xffffff, 4, 30);
      if (--pr.pierce <= 0) pr.destroy();
    }

    dashAttack(s, bySkill) {
      const p = this.player, f = this.facing, t = now();
      this.dashUntil = t + 140;
      this.invulnUntil = Math.max(this.invulnUntil, t + 220);
      p.setVelocityX(f * s.dash / 0.14);
      for (let i = 0; i < 3; i++) this.time.delayedCall(i * 40, () => {
        const g = this.add.image(p.x, p.y, p.texture.key).setFlipX(p.flipX).setAlpha(0.4).setTint(0xffd34d).setDepth(9);
        this.tweens.add({ targets: g, alpha: 0, duration: 220, onComplete: () => g.destroy() });
      });
      this.time.delayedCall(140, () => { this.slashFx(s, 'skill1'); this.meleeHit(s, bySkill); });
    }

    areaHit(s, bySkill) {
      const p = this.player, f = this.facing, r = s.range;
      const box = s.around ? new Phaser.Geom.Rectangle(p.x - r, p.y - 100, r * 2, 170) : new Phaser.Geom.Rectangle(f > 0 ? p.x : p.x - r, p.y - 130, r, 200);
      const targets = this.targetsIn(box, s.targets);
      const mult = C().skillDamage(s);
      if (s.around && !this.skillCast) this.ringFx(p.x, p.y, 0xffd34d, 2.6);
      for (let h = 0; h < (s.hits || 1); h++) {
        this.time.delayedCall(h * 140, () => {
          targets.forEach(m => { if (!s.around) this.boltFx(m.x, m.y); this.damageMob(m, mult, { bySkill, stack: h, fx: s.id }); });
          if (!targets.length && !s.around) this.boltFx(p.x + f * r * 0.6, p.y);
        });
      }
    }

    // ---------------------------------------------------------
    // 피해 계산 (character-stats-spec.md 2장)
    //   스탯 공격력×(1+공격력%) × 스킬 배율 × 랜덤 × (1+데미지%+[보스]보스 공격력%)
    //   × (1 − 몬스터 방어율×(1−방어율 무시)) × [치명타](1+치명타 데미지%) × (1+최종 데미지%) − 몬스터 방어력 (최소 1)
    // ---------------------------------------------------------
    damageMob(m, mult, opt) {
      opt = opt || {};
      if (m.dead) { this.ghostHit(m, mult, opt); return; }
      const { dmg, crit } = this.calcHit(m, mult, opt);
      SND(crit ? 'crit' : 'hit');
      m.hp -= dmg;
      this.onDealt(m, dmg, crit, opt);       // 해방 게이지(보스전) · 펫 패시브 · 원정 기록 (world_ext.js)
      this.showDmg(m, dmg, crit, opt.stack);
      if (opt.fx && this.hitFx) this.hitFx(m, opt.fx, crit);   // 맞을 때 연출 (world_fx.js)
      m.setTintFill(0xffffff);
      this.time.delayedCall(70, () => { if (m.active) m.clearTint(); });
      this.aggroOn(m);                        // 맞으면 쫓아온다 → 3초 동안 서로 피해가 없으면 풀림
      if (m.hp <= 0) {
        this.killMob(m, opt.bySkill);
        // DIR-021: 이 한 방으로 쓰러졌어도 남은 타수(투사체 연사 등)의 숫자는 끝까지 보여 준다
        for (let i = 1; i <= (opt.ghostRest || 0); i++) this.time.delayedCall(i * 90, () => this.ghostHit(m, mult, Object.assign({}, opt, { stack: (opt.stack || 0) + i, ghost: true })));
        return;
      }
      if (!m.D.boss) {
        m.stunUntil = now() + 200;
        m.setVelocity((Math.sign(m.x - this.player.x) || this.facing) * 150, m.D.fly ? -40 : -140);
      }
    }
    // 피해 숫자 위치: 몬스터 머리 위 headGap(10px)에서 숫자 아랫변 시작 · 연타는 한 줄(stackGap × 크기)씩 위로 (DIR-016)
    showDmg(m, dmg, crit, stack) {
      const DS = BW.data.dmgskins;
      this.dmgText(m.dmgX != null ? m.dmgX : m.x, (m.dmgY != null ? m.dmgY : m.y - m.displayHeight / 2) - DS.headGap - (stack || 0) * DS.stackGap * (BW.dmgFont ? BW.dmgFont.size() : 1), dmg, crit);
    }
    // DIR-021: 몬스터가 앞 타수에 쓰러져도 스킬의 남은 기본 타수 숫자는 전부 표시 (센 캐릭터는 2타부터 숫자를 못 봤음)
    //   쓰러진 지 1.5초 안 · 같은 스킬의 2타 이후(stack ≥ 1)만 — 실제 HP·보상에는 영향 없음
    ghostHit(m, mult, opt) {
      if (!(opt.stack > 0 || opt.ghost) || !m.deadAt || now() - m.deadAt > 1500) return;
      if (m.dmgY == null) { m.dmgY = m.y - m.displayHeight / 2; m.dmgX = m.x; }
      const { dmg, crit } = this.calcHit(m, mult, opt);
      this.showDmg(m, dmg, crit, opt.stack);
    }
    calcHit(m, mult, opt) {
      const b = B(), d = this.der, D = m.D;
      let dmg = d.atk * mult * U.rand(b.damageRandom[0], b.damageRandom[1]);
      dmg *= 1 + (d.dmgPct || 0) + (D.boss ? (d.bossDmg || 0) : 0);
      dmg *= 1 - (D.defRate || 0) * (1 - (d.ignoreDef || 0));
      const crit = Math.random() < d.crit;
      if (crit) dmg *= 1 + (d.critDmg != null ? d.critDmg : b.critMult - 1);
      dmg *= 1 + (d.finalDmg || 0);
      dmg -= D.def;
      if ((m.shieldUntil || 0) > now()) dmg *= 1 - (m.shieldReduce || 0);   // 수정 수호자의 보호막 (world_t3.js)
      dmg = Math.max(1, Math.round(dmg));
      if (opt.flat) dmg = Math.max(1, Math.round(opt.flat));   // 펫 패시브 등 고정 피해
      return { dmg, crit };
    }

    killMob(m, bySkill) {
      const st = BW.state, b = B(), D = m.D;
      m.dead = true; m.body.enable = false; m.deadAt = now(); m.dmgY = m.y - m.displayHeight / 2; m.dmgX = m.x;
      if (m.warnImg) { m.warnImg.destroy(); m.warnImg = null; }
      if (m.tag) m.tag.setVisible(false);
      this.tweens.add({ targets: m, alpha: 0, y: m.y - 14, duration: 320, onComplete: () => m.setVisible(false) });
      this.burst(m.x, m.y, U.hex(D.color), D.boss ? 30 : 10, D.boss ? 160 : 70);
      SND(D.shape === 'slime' ? 'slimedie' : 'mobdie');
      // 경험치 (나보다 많이 약한 몬스터는 감소)
      let exp = D.exp;
      if (st.lv - D.lv >= b.expPenaltyGap) exp = Math.round(exp * b.expPenaltyMult);
      exp = Math.round(exp * (1 + (this.der.expPct || 0) / 100));        // 경험치 쿠폰 · 펫 경험치%
      if (exp > 0) { BW.ui.expLog && BW.ui.expLog(exp, D.name); C().gainExp(exp); }   // DIR-011: 데미지 숫자 대신 오른쪽 아래 글씨
      // 스틸 · 아이템 드랍 (펫 스틸% · 드랍률%)
      const steel = Math.round(U.randInt(D.steel[0], D.steel[1]) * (1 + (this.der.steelPct || 0) / 100));
      if (steel > 0) this.spawnDrop(m.x, m.y, 'steel', null, steel);
      const dropMul = 1 + (this.der.dropPct || 0) / 100;
      D.drops.forEach(dr => {
        if (Math.random() >= Math.min(dr.chance < 1 ? 0.95 : 1, dr.chance * dropMul)) return;
        const id = dr.group ? this.pickGroup(dr.group) : dr.item;
        this.spawnDrop(m.x, m.y, 'item', id, dr.n || 1);
      });
      // 마을귀환서: 모든 몬스터 1% (balance.returnScroll)
      const RS = b.returnScroll;
      if (RS && !D.minion && Math.random() < RS.dropChance) this.spawnDrop(m.x, m.y, 'item', RS.item, 1);
      this.onKill(m);                          // 해방 게이지(일반 맵) · 원정 클리어 (world_ext.js)
      st.record.kills = (st.record.kills || 0) + 1;
      BW.sys.quest.notify('kill', { mob: m.mid, bySkill: !!bySkill, special: !!D.special });
      if (D.boss && !D.raid) st.record.bossKills = (st.record.bossKills || 0) + 1;   // 훈장 '보스 사냥꾼' 조건
      if (BW.sys.medals && (D.boss || st.record.kills % 10 === 0)) BW.sys.medals.check();
      if (D.boss) {
        this.cameras.main.shake(300, 0.012);
        SND('gong'); this.time.delayedCall(350, () => SND('v_youwin'));
        if (!D.raid) BW.bus.emit('banner', '보스 처치!', `${U.josa(D.name, '을', '를')} 쓰러뜨렸습니다`, 'boss');
      }
      if (!D.raid && !D.minion) this.time.delayedCall((D.respawn || b.respawnSec) * 1000, () => this.respawn(m));
      if (D.special && this.specialDeath) this.specialDeath(m);          // 분열 등 (world_t3.js)
      if (D.minion && !this.raid) this.time.delayedCall(500, () => { const i = this.mobs.indexOf(m); if (i >= 0) this.mobs.splice(i, 1); if (m.shieldImg) m.shieldImg.destroy(); m.destroy(); });   // 분열 조각은 정리
    }

    pickGroup(gid) {
      const items = BW.data.items.groups[gid].items, job = BW.state.job;
      if (Math.random() < B().jobDropBias) return items[job];
      return items[U.pick(Object.keys(items).filter(j => j !== job))];
    }

    // ---------------------------------------------------------
    // 몬스터
    // ---------------------------------------------------------
    buildMobs(M) {
      this.mobs = [];
      this.mobGroup = this.physics.add.group();
      this.physics.add.collider(this.mobGroup, this.ground);
      // 층 몬스터(spawns.y)만 발판을 밟는다 — 바닥 보스가 점프해서 발판에 올라가지 않도록
      this.physics.add.collider(this.mobGroup, this.platList, null, (a, b) => {
        const mob = this.platList.includes(a) ? b : a;
        return !!(mob.sp && mob.sp.y != null) && this.oneWay(a, b);
      }, this);
      M.spawns.forEach(sp => { for (let i = 0; i < sp.n; i++) this.spawnMob(sp.mob, sp); });
    }

    // Dover: 보스 원정처럼 난이도별 능력치로 덮어쓸 때
    spawnMob(id, sp, Dover) {
      const D = Dover ? Object.assign({}, BW.data.monsters[id], Dover) : BW.data.monsters[id];
      const extraTop = (D.shape === 'slime' && D.boss) ? 22 : 0;
      const baseY = sp.y != null ? sp.y : GROUND;          // 층 몬스터는 자기 발판 위에서 태어난다 (DEC-10)
      const m = this.mobGroup.create(U.rand(sp.x[0], sp.x[1]), baseY - (D.h + extraTop) / 2 - 2, 'mob_' + id);
      m.body.setSize(D.w * 0.8, D.h * 0.85, false).setOffset(D.w * 0.1, extraTop + D.h * 0.15);
      m.setCollideWorldBounds(true).setDepth(D.boss ? 6 : 5);
      Object.assign(m, { mid: id, D, sp, hp: D.hp, maxHp: D.hp, dead: false, dir: U.pick([-1, 1]), nextThink: 0, aggroUntil: 0, stunUntil: 0, nextHop: 0, state: 'walk', nextSkill: now() + 3000, extraTop });
      // 공중 몬스터: 바닥이면 y 440~560, 층이면 그 발판 위 50~110px 높이에서 난다
      m.flyLo = sp.y != null ? sp.y - 170 : 380; m.flyHi = sp.y != null ? sp.y - 30 : 600;
      if (D.fly) { m.body.setAllowGravity(false); m.y = sp.y != null ? U.rand(sp.y - 110, sp.y - 50) : U.rand(440, 560); m.baseY = m.y; }
      if (D.boss) m.tag = this.add.text(m.x, m.y, `${D.tagPrefix || ''}Lv.${D.lv} ${D.name}`, { fontFamily: FONT, fontSize: '16px', fontStyle: 'bold', color: '#ffd1dc', backgroundColor: 'rgba(60,0,20,.75)', padding: { x: 6, y: 2 } }).setOrigin(0.5, 0).setDepth(7);
      this.mobs.push(m);
      return m;
    }

    respawn(m) {
      if (!this.sys.isActive() || !m.scene) return;
      const D = m.D;
      m.x = U.rand(m.sp.x[0], m.sp.x[1]);
      const fy = m.sp.y != null ? m.sp.y : GROUND;
      m.y = D.fly ? (m.baseY = m.sp.y != null ? U.rand(fy - 110, fy - 50) : U.rand(440, 560)) : fy - (D.h + m.extraTop) / 2 - 2;
      Object.assign(m, { hp: m.maxHp, dead: false, deadAt: 0, dmgY: null, dmgX: null, state: 'walk', aggroUntil: 0, chasing: false, calmUntil: 0, stunUntil: 0, nextSkill: now() + 3000 });
      m.body.enable = true; m.body.reset(m.x, m.y);
      m.setVisible(true).setAlpha(0).clearTint();
      this.tweens.add({ targets: m, alpha: 1, duration: 400 });
      if (m.tag) m.tag.setVisible(true);
    }

    updateMobs() {
      const p = this.player, t = now();
      this.barG.clear();
      let boss = null;
      for (const m of this.mobs) {
        if (m.dead) continue;
        const D = m.D, dx = p.x - m.x, adx = Math.abs(dx), ady = Math.abs(p.y - m.y);
        const aggro = this.aggroCheck(m, t, adx, ady);       // 선공·추적 규칙 (world_ext.js, balance.aggro)
        const ground = m.body.blocked.down || m.body.touching.down;
        if (t < m.stunUntil) { /* 맞고 밀려나는 중 */ }
        else if (D.seeker) this.seekerAI(m, t);                 // 끝까지 따라오는 알갱이 (world_t3.js)
        else if (D.raid) this.raidAI(m, t, dx, adx, ground);
        else if (D.boss) this.bossAI(m, t, dx, adx, aggro, ground);
        else if (D.fly) {
          let vx, ty;
          if (aggro) { vx = adx > 10 ? Math.sign(dx) * D.speed : 0; ty = p.y - 18; }
          else {
            if (t > m.nextThink) { m.dir = U.pick([-1, 1]); m.nextThink = t + U.rand(1500, 3000); }
            if (m.x < m.sp.x[0] - 80) m.dir = 1; if (m.x > m.sp.x[1] + 80) m.dir = -1;
            vx = m.dir * D.speed * 0.5; ty = m.baseY + Math.sin(t / 380 + m.sp.x[0]) * 18;
          }
          if (m.sp.y != null && ((m.x < m.sp.x[0] && vx < 0) || (m.x > m.sp.x[1] && vx > 0))) vx = 0;   // 층 몬스터는 자기 구역 밖으로 안 나감
          m.setVelocity(vx, (U.clamp(ty, m.flyLo, m.flyHi) - m.y) * 2.4);
        } else {
          let vx = 0;
          if (aggro) vx = adx > 14 ? Math.sign(dx) * D.speed * 1.35 : 0;
          else {
            if (t > m.nextThink) { m.dir = U.pick([-1, 0, 1, 1, -1]); m.nextThink = t + U.rand(1200, 3200); }
            const pad = m.sp.y != null ? 0 : 60;
            if (m.x < m.sp.x[0] - pad) m.dir = 1; if (m.x > m.sp.x[1] + pad) m.dir = -1;
            vx = m.dir * D.speed;
          }
          // 층 몬스터는 쫓아오다가도 발판 끝에서 멈춘다 (떨어지지 않게)
          if (m.sp.y != null && ((m.x <= m.sp.x[0] && vx < 0) || (m.x >= m.sp.x[1] && vx > 0))) vx = 0;
          m.setVelocityX(vx);
          if (D.shape === 'slime' && vx !== 0 && ground && t > m.nextHop) { m.setVelocityY(-230); m.nextHop = t + U.rand(500, 1000); }
        }
        if (D.special && this.specialAI) this.specialAI(m, t, dx, adx);   // 스페셜 몬스터 기믹 (world_t3.js)
        if (t < (m.slowUntil || 0)) m.setVelocityX(m.body.velocity.x * (1 - m.slowPct));   // 펫 '서리 걸음' 감속
        if (aggro && Math.abs(m.body.velocity.x) < 5) m.setFlipX(dx < 0);
        else if (m.body.velocity.x < -5) m.setFlipX(true); else if (m.body.velocity.x > 5) m.setFlipX(false);
        if (m.warnImg) m.warnImg.setPosition(m.x, GROUND);
        // HP 바
        const top = m.y - m.displayHeight / 2 - 10;
        if (D.boss) { m.tag.setPosition(m.x, m.y + m.displayHeight / 2 + 2); if (adx < 950 || D.raid) boss = m; }
        else if (m.hp < m.maxHp) {
          this.barG.fillStyle(0x000000, 0.7); this.barG.fillRect(m.x - 25, top, 50, 7);
          this.barG.fillStyle(0xff4d6d, 1); this.barG.fillRect(m.x - 24, top + 1, 48 * Math.max(0, m.hp / m.maxHp), 5);
        }
      }
      BW.ui.hud.boss(boss ? { name: (boss.D.tagPrefix || '') + boss.D.name, lv: boss.D.lv, hp: boss.hp, max: boss.maxHp, color: boss.D.modeColor } : null);
      // 보스 가까이 가면 보스 BGM + "Prepare yourself!" 보이스, 멀어지면 맵 BGM으로 복귀
      const near = !!boss && !this.dead;
      if (near !== this.bossNear) {
        this.bossNear = near;
        if (BW.sys.audio && !BW.sys.fx.libActive()) { if (near) { BW.sys.audio.bgm('boss'); SND('v_boss'); SND('roar'); } else BW.sys.audio.mapBgm(this.mapId); }
      }
    }

    // 보스 패턴: slam = 뛰어올라 내려찍기 / charge = 웅크렸다 돌진
    bossAI(m, t, dx, adx, aggro, ground) {
      const D = m.D;
      if (D.pattern === 'slam') {
        if (m.state === 'air') {
          if (t > m.airSince + 200 && ground) { m.state = 'walk'; m.nextSkill = t + U.rand(3200, 5200); this.shockwave(m); }
          return;
        }
        if (aggro && ground && t > m.nextSkill) {
          m.state = 'air'; m.airSince = t;
          m.setVelocity(Math.sign(dx) * Math.min(adx, 280) * 1.3, -820);
          m.warnImg = this.add.image(m.x, GROUND, 'fx_glow').setTint(0xff3355).setScale(4.2, 0.5).setAlpha(0.55).setDepth(2);
          this.tweens.add({ targets: m.warnImg, alpha: 0.9, duration: 200, yoyo: true, repeat: 3 });
          return;
        }
      } else if (D.pattern === 'charge') {
        if (m.state === 'windup') {
          m.setVelocityX(0); m.x += Math.sin(t / 25) * 1.5;
          if (t > m.stateUntil) { m.state = 'charge'; m.stateUntil = t + 1100; m.chargeDir = Math.sign(dx) || 1; if (m.warnImg) { m.warnImg.destroy(); m.warnImg = null; } }
          return;
        }
        if (m.state === 'charge') {
          m.setVelocityX(m.chargeDir * 560); m.setFlipX(m.chargeDir < 0);
          if (t > m.stateUntil || m.body.blocked.left || m.body.blocked.right) { m.state = 'walk'; m.nextSkill = t + U.rand(3500, 5500); }
          return;
        }
        if (aggro && ground && t > m.nextSkill && adx < 700) {
          m.state = 'windup'; m.stateUntil = t + 900; m.setVelocityX(0);
          m.warnImg = this.add.image(m.x, GROUND, 'fx_glow').setTint(0xff3355).setScale(3.4, 0.6).setAlpha(0.7).setDepth(2);
          SND('roar');
          this.floatText(m.x, m.y - m.displayHeight / 2 - 20, '!!', '#ff5c7a', 34);
          return;
        }
      }
      // 평소: 천천히 다가온다
      if (aggro) m.setVelocityX(adx > 40 ? Math.sign(dx) * D.speed : 0);
      else {
        if (t > m.nextThink) { m.dir = U.pick([-1, 0, 1]); m.nextThink = t + U.rand(1500, 3000); }
        if (m.x < m.sp.x[0] - 40) m.dir = 1; if (m.x > m.sp.x[1] + 40) m.dir = -1;
        m.setVelocityX(m.dir * D.speed * 0.6);
      }
    }

    shockwave(m) {
      if (m.warnImg) { m.warnImg.destroy(); m.warnImg = null; }
      this.cameras.main.shake(220, 0.01);
      SND('slam');
      const ring = this.add.image(m.x, GROUND, 'fx_ring').setTint(0xff6b8a).setScale(0.6, 0.15).setDepth(2);
      this.tweens.add({ targets: ring, scaleX: 6, scaleY: 0.6, alpha: 0, duration: 420, onComplete: () => ring.destroy() });
      // 착지 순간 땅에 서 있으면 맞는다 (공중이면 회피)
      if (!this.dead && this.onGround() && Math.abs(this.player.x - m.x) < 380) this.hurt(m.D.atk * 1.5, m.x);
    }

    touchMob(m) {
      if (m.dead || this.dead || now() < this.invulnUntil) return;
      if (m.D.seeker) { this.seedPop(m); return; }          // 알갱이는 닿으면 터진다
      this.aggroOn(m);                        // 서로 피해를 주고받는 동안은 추적 유지
      this.hurt(m.D.atk * (m.state === 'charge' ? 1.6 : 1) * (m.atkMult || 1), m.x);
      if (m.D.minion && this.raid) this.raidDebuff(m.D.hitDebuff || 'cursedPotion');    // 하수인: 데이터의 hitDebuff (역병 구울 = 썩은 물약 · 마계 사도 = 마기 침식)
    }

    // 받는 피해 = 공격 × (1 − 방어/(방어+defK)) × (1 − 피해감소 버프)
    hurt(raw, fromX) {
      const st = BW.state, d = this.der, b = B(), t = now();
      if (this.dead || t < this.invulnUntil) return;
      let dmg = raw * (1 - d.def / (d.def + b.defK)) * (1 - d.dmgReduce) * U.rand(0.9, 1.1);
      dmg = Math.max(1, Math.round(dmg));
      if (d.manaGuard > 0) { const mg = Math.min(st.mp, Math.round(dmg * d.manaGuard)); st.mp -= mg; dmg -= mg; }
      dmg = this.absorb(dmg);                 // 펫 '수호의 빛' 보호막 (world_ext.js)
      st.hp = Math.max(0, st.hp - dmg);
      this.dmgText(this.player.x, this.player.y - 50, dmg, false, true);
      SND('hurt');
      const P = b.physics;
      // 넉백 저항: 확률만큼 밀려나지 않는다
      if (Math.random() >= (d.stance || 0)) {
        this.player.setVelocity((Math.sign(this.player.x - fromX) || -this.facing) * P.knockback, -260);
        this.knockUntil = t + 260;
      }
      this.invulnUntil = t + P.invulnMs;
      if (st.hp <= 0) this.die();
    }

    die() {
      this.dead = true;
      BW.state.hp = 0;
      if (this.raid && !this.raid.ended) this.raidFail('death');
      SND('v_gameover');
      this.player.setTint(0x555566).setVelocity(0, -200).setAngle(90);
      BW.ui.closeAll && BW.ui.closeAll();
      this.time.delayedCall(700, () => BW.ui.death.show());
    }

    revive() {
      const st = BW.state, d = C().derived();
      st.hp = Math.max(1, Math.round(d.maxHp * 0.5)); st.mp = Math.round(d.maxMp * 0.5);
      st.exp = Math.max(0, Math.round(st.exp * (1 - B().deathExpLoss)));
      this.leaving = false;
      this.changeMap('village', 300);
    }

    // ---------------------------------------------------------
    // 드랍 · 줍기
    // ---------------------------------------------------------
    spawnDrop(x, y, kind, id, n) {
      const key = kind === 'steel' ? 'drop_steel' : BW.tex.dropKey(id);
      const d = this.dropGroup.create(x, y - 10, key);
      d.body.setSize(22, 22).setBounce(0.25).setDrag(160, 0);
      d.setVelocity(U.rand(-110, 110), U.rand(-420, -280)).setDepth(8);
      Object.assign(d, { kind, id, n, born: now() });
      const it = id && BW.data.items.list[id];
      if (it && it.type === 'equip' && (it.job === 'all' || it.job === BW.state.job)) {
        this.tweens.add({ targets: d, alpha: 0.6, duration: 450, yoyo: true, repeat: -1 });
      }
      return d;
    }

    // byPet: 펫 자동 줍기 (줍기 범위 = 펫 등급, 아이템이 펫에게 날아간다)
    tryPickup(byPet) {
      const p = this.player, R = byPet ? BW.sys.pets.pickupRange() : B().pickupRange, st = BW.state, t0 = now();
      let best = null, bd = Infinity;
      this.dropGroup.getChildren().forEach(d => {
        if (!d.active || d.picking) return;
        if (byPet && (t0 - d.born < 600 || d.skipPet)) return;          // 막 떨어진 것은 잠깐 기다렸다가
        const dist = Phaser.Math.Distance.Between(p.x, p.y + 20, d.x, d.y);
        if (dist < R && dist < bd) { best = d; bd = dist; }
      });
      if (!best) return false;
      if (best.kind === 'steel') {
        st.steel += best.n; SND('coin');
        BW.bus.emit('log', `+${U.fmt(best.n)} ${BW.data.items.currency.name}`, 'steel');
      } else {
        const it = BW.data.items.list[best.id];
        if (!BW.sys.inv.add(best.id, best.n)) { if (byPet) { best.skipPet = true; return false; } BW.bus.emit('toast', '가방이 가득 찼습니다 — 상점에 팔거나 정리하세요', 'warn'); return false; }
        BW.bus.emit('log', `${it.name}${best.n > 1 ? ' ×' + best.n : ''} 획득`, it.type);
        SND(it.type === 'equip' ? 'rare' : 'pickup');
      }
      best.picking = true; best.body.enable = false;
      this.tweens.killTweensOf(best);
      const to = byPet && this.pet ? this.pet : p;
      this.tweens.add({ targets: best, x: to.x, y: to.y - 20, alpha: 0, scale: 0.4, duration: byPet ? 260 : 180, onComplete: () => best.destroy() });
      BW.sys.quest.notify('pickup');
      BW.bus.emit('stats');
      return true;
    }

    // ---------------------------------------------------------
    // 효과 (그림 대신 도형과 트윈으로)
    // ---------------------------------------------------------
    dmgText(x, y, n, crit, mine) {
      const style = { fontFamily: FONT, fontSize: crit ? '34px' : '26px', fontStyle: 'bold', color: mine ? '#c77dff' : crit ? '#ffe14d' : '#ffffff', stroke: mine ? '#2a0040' : crit ? '#7a3a00' : '#1a2a4a', strokeThickness: 6 };
      const tx = this.add.text(x + U.rand(-8, 8), y, (crit ? '★' : '') + U.fmt(n), style).setOrigin(0.5).setDepth(50);
      if (crit) tx.setScale(1.4);
      this.tweens.add({ targets: tx, y: y - 56, scale: 1, alpha: 0, duration: 850, ease: 'Cubic.easeOut', onComplete: () => tx.destroy() });
    }
    floatText(x, y, s, color, size) {
      const tx = this.add.text(x, y, s, { fontFamily: FONT, fontSize: (size || 20) + 'px', fontStyle: 'bold', color, stroke: '#061a2e', strokeThickness: 5 }).setOrigin(0.5).setDepth(50);
      this.tweens.add({ targets: tx, y: y - 40, alpha: 0, duration: 1100, ease: 'Cubic.easeOut', onComplete: () => tx.destroy() });
    }
    burst(x, y, tint, n, spread) {
      for (let i = 0; i < n; i++) {
        const d = this.add.image(x, y, 'fx_dot').setTint(tint).setScale(U.rand(0.4, 0.9)).setDepth(45);
        const a = Math.random() * Math.PI * 2, r = U.rand(spread * 0.4, spread);
        this.tweens.add({ targets: d, x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, alpha: 0, scale: 0.1, duration: U.rand(300, 600), onComplete: () => d.destroy() });
      }
    }
    ringFx(x, y, tint, scale) {
      const r = this.add.image(x, y, 'fx_ring').setTint(tint).setScale(0.3).setDepth(44);
      this.tweens.add({ targets: r, scale: scale || 1.5, alpha: 0, duration: 450, onComplete: () => r.destroy() });
    }
    slashFx(s, slot, extra) {
      const p = this.player, f = this.facing;
      const tint = SLOT_TINT[slot] || U.hex(BW.data.jobs[BW.state.job].color);
      const sc = (s.range || 90) / 90;
      const fx = this.add.image(p.x + f * 34 * sc, p.y - 4, 'fx_slash').setTint(tint).setFlipX(f < 0).setScale(0.7 * sc).setDepth(44).setAlpha(0.95);
      if (extra) fx.setAngle(f * 25);
      this.tweens.add({ targets: fx, scale: 0.95 * sc, alpha: 0, duration: 200, onComplete: () => fx.destroy() });
    }
    boltFx(x, y) {
      const g = this.add.graphics().setDepth(46);
      g.lineStyle(5, 0xbfe9ff, 1); g.beginPath(); g.moveTo(x + U.rand(-30, 30), y - 260);
      let yy = y - 260; while (yy < y) { yy += U.rand(30, 55); g.lineTo(x + U.rand(-22, 22), Math.min(yy, y)); }
      g.strokePath();
      this.burst(x, y, 0xbfe9ff, 6, 40);
      this.tweens.add({ targets: g, alpha: 0, duration: 260, onComplete: () => g.destroy() });
    }
    levelFx() {
      const p = this.player;
      SND('levelup'); this.time.delayedCall(250, () => SND('v_levelup'));
      const col = this.add.image(p.x, p.y - 120, 'fx_glow').setTint(0x7fe3ff).setScale(0.8, 4).setAlpha(0.9).setDepth(43);
      this.tweens.add({ targets: col, alpha: 0, scaleX: 1.6, duration: 1100, onComplete: () => col.destroy() });
      this.ringFx(p.x, p.y, 0x7fe3ff, 2.4);
      this.burst(p.x, p.y, 0xd8f6ff, 24, 140);
      this.floatText(p.x, p.y - 70, 'LEVEL UP!', '#7fe3ff', 30);
    }
    advanceFx() {
      const p = this.player;
      SND('gong'); this.time.delayedCall(300, () => SND('v_powerup'));
      this.cameras.main.flash(500, 180, 230, 255);
      for (let i = 0; i < 3; i++) this.time.delayedCall(i * 200, () => this.ringFx(p.x, p.y, 0xc58bff, 3 + i));
      this.burst(p.x, p.y, 0xe8d8ff, 40, 200);
      // 2차 이상 (DIR-019): 하늘에서 내려오는 빛기둥 + 직업 색 고리 + 흔들림 — 전직에 '의식'의 무게를
      if (BW.state.adv >= 2) {
        const col = Phaser.Display.Color.HexStringToColor(BW.data.jobs[BW.state.job].color || '#c58bff').color;
        const top = this.cameras.main.worldView.y - 40, h = p.y - top + 40;
        const beam = this.add.rectangle(p.x, top + h / 2, 30, h, 0xffffff, 0.85).setDepth(60).setBlendMode(Phaser.BlendModes.ADD);
        const glow = this.add.rectangle(p.x, top + h / 2, 140, h, col, 0.35).setDepth(59).setBlendMode(Phaser.BlendModes.ADD);
        beam.scaleX = 0.1; glow.scaleX = 0.1;
        this.tweens.add({ targets: [beam, glow], scaleX: 1, duration: 260, ease: 'Cubic.easeOut' });
        this.tweens.add({ targets: [beam, glow], alpha: 0, delay: 1400, duration: 900, onComplete: () => { beam.destroy(); glow.destroy(); } });
        this.cameras.main.shake(380, 0.006);
        for (let i = 0; i < 5; i++) this.time.delayedCall(250 + i * 180, () => this.ringFx(p.x, p.y, col, 4 + i));
        this.time.delayedCall(500, () => this.burst(p.x, p.y - 40, col, 50, 260));
      }
    }

    // ---------------------------------------------------------
    // 매 프레임
    // ---------------------------------------------------------
    update(time, delta) {
      const dt = Math.min(delta, 50) / 1000, st = BW.state;
      if (!st) return;
      if (this.time.now - this.derT > 200) {
        this.der = C().derived(); this.derT = this.time.now;
        // 버프 · 쿠폰 · 해방 · 디버프가 바뀌면 스탯창·전투력이 바로 바뀌도록 방송
        const bk = Object.keys(C().runtime.buffs).join() + '|' + BW.sys.fx.stateKey();
        if (bk !== this.buffKey) { this.buffKey = bk; BW.bus.emit('stats'); }
      }
      if (!this.dead && !this.leaving) this.updatePlayer(dt);
      this.updateMobs();
      if (this.t3Update) this.t3Update(dt);    // 보호막 표시 · 지하 안내 (world_t3.js)
      this.extUpdate(dt);                     // 펫 · 해방 · 디버프 · 원정 · 미니맵 (world_ext.js / world_raid.js)
      // 투사체 사거리
      this.projGroup.getChildren().slice().forEach(pr => { if (Math.abs(pr.x - pr.startX) > pr.range) pr.destroy(); });
      if (this.fxProjTick) this.fxProjTick();
      // 오래된 드랍 정리 (90초)
      const t = now();
      this.dropGroup.getChildren().slice().forEach(d => { if (!d.picking && t - d.born > 90000) d.destroy(); });
      // 퀘스트 신호 (이동형)
      const q = BW.sys.quest.current();
      if (q && !this.dead) {
        if (q.type === 'reach' && this.M.flagX && this.player.x >= this.M.flagX - 30) BW.sys.quest.notify('reach');
        if (q.type === 'platform' && this.onPlatform()) BW.sys.quest.notify('platform');
      }
      this.updateNpcMarks();
      // 자연 회복
      this.regenT += dt;
      if (this.regenT >= B().regenEverySec) {
        this.regenT = 0;
        if (!this.dead) {
          const d = this.der, r = B().regenPct;
          st.hp = Math.min(d.maxHp, st.hp + Math.ceil(d.maxHp * r.hp));
          st.mp = Math.min(d.maxMp, st.mp + Math.ceil(d.maxMp * r.mp));
        }
      }
      // 자동 저장
      st.record.playSec = (st.record.playSec || 0) + dt;
      if (BW.sys.idle) BW.sys.idle.tick();   // 출시 지표: 플레이 5분 시점 레벨
      this.saveT += dt;
      if (this.saveT >= B().autoSaveSec) { this.saveT = 0; if (!this.dead) { st.x = Math.round(this.player.x); BW.sys.save.persist(); } }
      BW.ui.hud.tick(this.der);
      I().endFrame();
    }

    // 테스트 모드 전용 도구 (?test 주소일 때만)
    debugTools() {
      this.dbg = {
        tp: (x, y) => { this.player.setPosition(x, y || GROUND - 40); this.player.body.reset(x, y || GROUND - 40); },
        killNear: (r) => this.mobs.filter(m => !m.dead && Math.abs(m.x - this.player.x) < (r || 400)).forEach(m => this.damageMob(m, 9999, { bySkill: true })),
        give: (id, n) => BW.sys.inv.add(id, n || 1),
        exp: n => C().gainExp(n),
        drops: () => this.dropGroup.getChildren().length,
        mobs: () => this.mobs.filter(m => !m.dead).length,
        lib: n => BW.sys.fx.gainLib(n || 100),
        raid: () => this.raid
      };
    }
  }

  BW.scenes.World = World;
})();
