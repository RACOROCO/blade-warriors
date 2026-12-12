// =============================================================
// audio.js — 효과음 · 보이스 · BGM 목록 (전부 CC0 무료 음원. 출처는 docs/sound-sourcing.md)
// sfx: 이름 → { files: [여러 개면 무작위], vol: 0~1, gap: 같은 소리 최소 간격(ms) }
// bgm: 트랙 이름 → 파일 · mapBgm: 맵 ID → 트랙 이름 (분위기가 바뀌는 맵만 다른 곡)
// liberate: 해방 모드 전용 (Chester01 'Epic Combat', CC0) — ogg를 못 트는 기기(일부 아이폰)는 fallback 곡을 rate배 빠르게
// 보스 원정 방(boss_cryo · boss_mortea)은 boss 곡
// 파일 경로는 blade-warriors/ 기준. 소리를 바꾸려면 이 파일의 파일 이름만 바꾸면 된다.
// =============================================================
BW.data.audio = {
  "sfx": {
    "swing": { "files": ["sfx/swing1.ogg", "sfx/swing2.ogg"], "vol": 0.45, "gap": 60 },
    "blade": { "files": ["sfx/blade1.ogg", "sfx/blade2.ogg"], "vol": 0.5, "gap": 60 },
    "magic": { "files": ["sfx/magic1.ogg"], "vol": 0.4, "gap": 60 },
    "bolt": { "files": ["sfx/bolt.ogg"], "vol": 0.5, "gap": 80 },
    "bow": { "files": ["sfx/bow.ogg"], "vol": 0.4, "gap": 60 },
    "throw": { "files": ["sfx/throw.ogg"], "vol": 0.35, "gap": 50 },
    "punch": { "files": ["sfx/hit1.ogg"], "vol": 0.45, "gap": 60 },
    "hit": { "files": ["sfx/hit2.ogg", "sfx/hit3.ogg", "sfx/hit4.ogg"], "vol": 0.35, "gap": 45 },
    "crit": { "files": ["sfx/crit.ogg"], "vol": 0.4, "gap": 70 },
    "mobdie": { "files": ["sfx/mobdie.ogg"], "vol": 0.35, "gap": 80 },
    "slimedie": { "files": ["sfx/slime1.ogg", "sfx/slime2.ogg", "sfx/slime3.ogg", "sfx/slime4.ogg"], "vol": 0.45, "gap": 80 },
    "hurt": { "files": ["sfx/hurt.ogg"], "vol": 0.45, "gap": 200 },
    "jump": { "files": ["sfx/jump.ogg"], "vol": 0.3, "gap": 120 },
    "coin": { "files": ["sfx/coin1.ogg", "sfx/coin2.ogg", "sfx/coin3.ogg", "sfx/coin4.ogg"], "vol": 0.35, "gap": 60 },
    "pickup": { "files": ["sfx/pickup.ogg"], "vol": 0.4, "gap": 60 },
    "rare": { "files": ["sfx/gem.ogg"], "vol": 0.5, "gap": 100 },
    "levelup": { "files": ["sfx/levelup.ogg"], "vol": 0.55, "gap": 500 },
    "quest": { "files": ["sfx/quest.ogg"], "vol": 0.5, "gap": 300 },
    "buff": { "files": ["sfx/buff.ogg"], "vol": 0.5, "gap": 200 },
    "potion": { "files": ["sfx/potion.ogg"], "vol": 0.45, "gap": 150 },
    "portal": { "files": ["sfx/portal.ogg"], "vol": 0.45, "gap": 400 },
    "ui": { "files": ["sfx/ui.ogg"], "vol": 0.35, "gap": 50 },
    "open": { "files": ["sfx/open.ogg"], "vol": 0.3, "gap": 80 },
    "close": { "files": ["sfx/close.ogg"], "vol": 0.3, "gap": 80 },
    "equip": { "files": ["sfx/equip.ogg"], "vol": 0.5, "gap": 100 },
    "shop": { "files": ["sfx/shop.ogg"], "vol": 0.45, "gap": 100 },
    "error": { "files": ["sfx/error.ogg"], "vol": 0.5, "gap": 150 },
    "slam": { "files": ["sfx/slam.ogg", "sfx/boom.ogg"], "vol": 0.55, "gap": 200 },
    "roar": { "files": ["sfx/roar.ogg"], "vol": 0.5, "gap": 1500 },
    "gong": { "files": ["sfx/gong.ogg"], "vol": 0.45, "gap": 500 },
    "v_levelup": { "files": ["voice/level_up.ogg"], "vol": 0.7, "gap": 800 },
    "v_powerup": { "files": ["voice/power_up.ogg"], "vol": 0.7, "gap": 800 },
    "v_congrats": { "files": ["voice/congratulations.ogg"], "vol": 0.7, "gap": 800 },
    "v_gameover": { "files": ["voice/game_over.ogg"], "vol": 0.7, "gap": 800 },
    "v_youwin": { "files": ["voice/f_winner.ogg", "voice/you_win.ogg"], "vol": 0.7, "gap": 800 },
    "v_quest": { "files": ["voice/mission_completed.ogg"], "vol": 0.6, "gap": 800 },
    "v_boss": { "files": ["voice/f_prepare_yourself.ogg"], "vol": 0.7, "gap": 8000 },
    "v_fight": { "files": ["voice/f_fight.ogg"], "vol": 0.6, "gap": 800 },
    "v_go": { "files": ["voice/go.ogg"], "vol": 0.6, "gap": 800 }
  },
  "bgm": {
    "town": { "file": "bgm/town.mp3", "vol": 0.35 },
    "field": { "file": "bgm/field.mp3", "vol": 0.28 },
    "forest": { "file": "bgm/forest.mp3", "vol": 0.28 },
    "mine": { "file": "bgm/mine.mp3", "vol": 0.28 },
    "boss": { "file": "bgm/boss.mp3", "vol": 0.32 },
    "canyon": { "file": "bgm/canyon.mp3", "vol": 0.3 },
    "ice": { "file": "bgm/ice.mp3", "vol": 0.3 },
    "liberate": { "file": "bgm/liberate.ogg", "vol": 0.34, "fallback": "boss", "rate": 1.12 }
  },
  "mapBgm": { "title": "town", "village": "town", "field1": "field", "field2": "forest", "field3": "mine", "field4": "canyon", "field5": "forest", "field6": "ice", "field7": "mine", "field8": "canyon", "field9": "ice", "boss_cryo": "boss", "boss_mortea": "boss", "field10": "ice", "field11": "mine", "field12": "canyon", "field13": "ice", "field14": "forest", "field15": "canyon", "boss_titan": "boss", "boss_lumun": "boss", "boss_seraph": "boss" },
  "base": "assets/audio/"
};
