// =============================================================
// title.js — Boot(그림 준비) → Title(캐릭터 선택 화면의 배경)
// 캐릭터 선택 UI 자체는 HTML(src/ui/select.js)이 맡고, 여기는 움직이는 배경과 미리보기만 그린다.
// =============================================================
(function () {
  const U = BW.util;

  class Boot extends Phaser.Scene {
    constructor() { super('Boot'); }
    create() {
      BW.tex.build(this);           // 도형 그림 전부 만들기
      this.scene.start('Title');
    }
  }

  class Title extends Phaser.Scene {
    constructor() { super('Title'); }
    create() {
      BW.world = null;
      // 하늘 그라데이션
      const key = 'sky_title';
      if (!this.textures.exists(key)) {
        const tex = this.textures.createCanvas(key, 4, 720), ctx = tex.getContext();
        const gr = ctx.createLinearGradient(0, 0, 0, 720);
        gr.addColorStop(0, '#020812'); gr.addColorStop(0.65, '#06264a'); gr.addColorStop(1, '#0b4a7a');
        ctx.fillStyle = gr; ctx.fillRect(0, 0, 4, 720); tex.refresh();
      }
      const VW = BW.VW || 1280;   // 휴대폰 넓은 화면이면 1280보다 넓다
      this.add.image(880, 360, key).setDisplaySize(1760, 720);
      // 네온 지평선 + 격자
      const g = this.add.graphics();
      g.lineStyle(2, 0x7fe3ff, 0.9); g.lineBetween(0, 560, 1760, 560);
      for (let i = 0; i <= 16; i++) { g.lineStyle(1, 0x7fe3ff, 0.18); g.lineBetween(VW / 2 + (i - 8) * 40, 560, VW / 2 + (i - 8) * 220, 720); }
      for (let i = 0; i < 6; i++) { g.lineStyle(1, 0x7fe3ff, 0.12 + i * 0.02); g.lineBetween(0, 570 + i * i * 5, 1760, 570 + i * i * 5); }
      // 떠다니는 빛
      for (let i = 0; i < 50; i++) {
        const d = this.add.image(U.rand(0, VW), U.rand(0, 540), 'fx_dot').setScale(U.rand(0.15, 0.5)).setAlpha(U.rand(0.2, 0.8)).setTint(0x9fe8ff);
        this.tweens.add({ targets: d, y: d.y - U.rand(30, 90), alpha: 0, duration: U.rand(2500, 5000), repeat: -1, delay: U.rand(0, 3000) });
      }
      // 미리보기 캐릭터 (선택한 직업 색으로 바뀜)
      this.glow = this.add.image(VW - 180, 560, 'fx_glow').setTint(0x7fe3ff).setScale(2.2, 0.7).setAlpha(0.6);
      this.hero = this.add.image(VW - 180, 560, 'player_warrior').setScale(2.2).setOrigin(0.5, 1).setVisible(false);
      this.tweens.add({ targets: this.hero, y: 552, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.onPreview = job => {
        if (!job) { this.hero.setVisible(false); return; }
        this.hero.setTexture('player_' + job).setVisible(true);
        this.glow.setTint(U.hex(BW.data.jobs[job].color));
      };
      BW.bus.on('preview', this.onPreview);
      this.events.once('shutdown', () => BW.bus.off('preview', this.onPreview));
      BW.ui.hud.show(false);
      BW.ui.select.show();
      BW.sys.audio && BW.sys.audio.mapBgm('title');
    }
  }

  BW.scenes.Boot = Boot;
  BW.scenes.Title = Title;
})();
