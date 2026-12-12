// =============================================================
// monsters.js — 몬스터 도감 원본 (대시보드 '도감' 탭이 이 파일을 자동으로 읽는다)
// lv hp atk def exp: 기본 능력치 · steel: 떨어뜨리는 스틸 [최소, 최대]
// drops: { item: 아이템ID } 또는 { group: 직업무기 그룹 } + chance(0~1) + n(개수, 생략 시 1)
// aggressive: true면 플레이어를 보자마자 쫓아옴 (false면 맞아야 쫓아옴)
// shape: 도형 모양 (slime snail mush vine wolf treant bat golem skel mole · 심연: crystal spider worm ooze eye wisp vknight titan seed) — v0.5에서 스프라이트로 교체
// fly: 공중 몬스터 · boss: 보스 (pattern: slam=점프 충격파 / charge=돌진)
// respawn: 개별 리젠 시간(초). 생략 시 balance.respawnSec
// defRate: 방어율(0~1). 방어율 무시로 깎인다. 생략 시 0 (character-stats-spec 1-4)
// ※ 실험 빌드: DEC-01(초록 슬라임 HP 40), DEC-02(킹 슬라임 EXP 100) 권장값 임시 적용
// =============================================================
BW.data.monsters = {
  "slime_green": {
    "name": "초록 슬라임", "shape": "slime", "lv": 1, "hp": 40, "atk": 4, "def": 0, "exp": 6, "steel": [1, 3],
    "color": "#6be36b", "w": 44, "h": 32, "speed": 50, "aggressive": false,
    "drops": [ { "item": "jelly", "chance": 0.5 }, { "item": "pot_hp_s", "chance": 0.2 } ],
    "desc": "들판 어디에나 있는 말랑한 슬라임. 먼저 공격하지 않는다."
  },
  "slime_big": {
    "name": "큰 슬라임", "shape": "slime", "lv": 3, "hp": 70, "atk": 8, "def": 2, "exp": 15, "steel": [3, 8],
    "color": "#33b863", "w": 62, "h": 46, "speed": 45, "aggressive": false,
    "drops": [ { "item": "jelly", "chance": 0.6, "n": 2 }, { "group": "wpn3", "chance": 0.15 }, { "item": "hat1", "chance": 0.08 }, { "item": "pot_hp_s", "chance": 0.2 } ],
    "desc": "슬라임이 뭉쳐서 커졌다. 초보자 무기를 품고 있을 때가 있다."
  },
  "snail_stone": {
    "name": "돌껍질 달팽이", "shape": "snail", "lv": 4, "hp": 120, "atk": 10, "def": 4, "exp": 20, "steel": [4, 10],
    "color": "#b49a7a", "w": 50, "h": 36, "speed": 30, "aggressive": false,
    "drops": [ { "item": "shell", "chance": 0.6 }, { "item": "gloves3", "chance": 0.08 }, { "item": "pot_mp_s", "chance": 0.15 } ],
    "desc": "느리지만 껍질이 단단하다."
  },
  "king_slime": {
    "name": "킹 슬라임", "shape": "slime", "lv": 5, "hp": 600, "atk": 14, "def": 4, "defRate": 0.2, "exp": 100, "steel": [80, 120],
    "color": "#22d07a", "w": 130, "h": 100, "speed": 60, "aggressive": true, "boss": true, "pattern": "slam", "respawn": 60,
    "drops": [ { "group": "wpn3", "chance": 1 }, { "item": "hat1", "chance": 0.5 }, { "item": "ring5", "chance": 0.3 }, { "item": "crown_piece", "chance": 1 }, { "item": "pot_hp_s", "chance": 1, "n": 3 } ],
    "desc": "튜토리얼 보스. 높이 뛰어올라 땅을 내리친다 — 착지 순간 공중에 있으면 피할 수 있다."
  },
  "moss_mush": {
    "name": "이끼 버섯", "shape": "mush", "lv": 6, "hp": 180, "atk": 16, "def": 5, "exp": 18, "steel": [6, 14],
    "color": "#7aa95c", "w": 48, "h": 52, "speed": 55, "aggressive": false,
    "drops": [ { "item": "spore", "chance": 0.55 }, { "item": "pot_hp_s", "chance": 0.2 }, { "item": "hat5", "chance": 0.05 }, { "item": "bottom5", "chance": 0.05 } ],
    "desc": "이끼 숲의 터줏대감."
  },
  "thorn_vine": {
    "name": "가시 덩굴", "shape": "vine", "lv": 7, "hp": 230, "atk": 19, "def": 6, "exp": 24, "steel": [8, 16],
    "color": "#4f8f3a", "w": 46, "h": 70, "speed": 35, "aggressive": false,
    "drops": [ { "item": "thorn", "chance": 0.55 }, { "item": "pot_mp_s", "chance": 0.2 }, { "group": "wpn7", "chance": 0.06 }, { "item": "top5", "chance": 0.05 } ],
    "desc": "느릿느릿 기어 다니는 덩굴. 닿으면 따끔하다."
  },
  "forest_wolf": {
    "name": "숲 늑대", "shape": "wolf", "lv": 9, "hp": 320, "atk": 24, "def": 8, "exp": 32, "steel": [10, 22],
    "color": "#8d8fa8", "w": 70, "h": 44, "speed": 115, "aggressive": true,
    "drops": [ { "item": "fang", "chance": 0.5 }, { "group": "wpn7", "chance": 0.08 }, { "item": "shoes5", "chance": 0.06 }, { "item": "gloves7", "chance": 0.05 }, { "item": "necklace5", "chance": 0.03 } ],
    "desc": "보자마자 달려드는 빠른 사냥꾼."
  },
  "elder_treant": {
    "name": "고목 정령", "shape": "treant", "lv": 10, "hp": 2500, "atk": 32, "def": 10, "defRate": 0.3, "exp": 300, "steel": [200, 320],
    "color": "#8a6a3a", "w": 120, "h": 150, "speed": 40, "aggressive": true, "boss": true, "pattern": "slam", "respawn": 90,
    "drops": [ { "item": "wood_heart", "chance": 1 }, { "item": "necklace10", "chance": 0.35 }, { "group": "wpn10", "chance": 0.5 }, { "item": "pot_hp_m", "chance": 1, "n": 3 } ],
    "desc": "이끼 숲 깊은 곳의 수호자. 1차 전직 직전의 관문."
  },
  "mine_bat": {
    "name": "광산 박쥐", "shape": "bat", "lv": 11, "hp": 420, "atk": 34, "def": 12, "exp": 55, "steel": [14, 28],
    "color": "#7d63a8", "w": 46, "h": 30, "speed": 95, "aggressive": true, "fly": true,
    "drops": [ { "item": "bat_wing", "chance": 0.5 }, { "item": "pot_hp_m", "chance": 0.15 }, { "item": "hat10", "chance": 0.04 }, { "item": "shoes10", "chance": 0.03 } ],
    "desc": "어둠 속에서 날아드는 박쥐. 점프 공격이 유리하다."
  },
  "rust_golem": {
    "name": "녹슨 골렘", "shape": "golem", "lv": 13, "hp": 750, "atk": 42, "def": 18, "exp": 85, "steel": [20, 40],
    "color": "#a0643c", "w": 80, "h": 90, "speed": 35, "aggressive": false,
    "drops": [ { "item": "gear", "chance": 0.5 }, { "item": "gloves12", "chance": 0.05 }, { "item": "top10", "chance": 0.04 }, { "group": "wpn13", "chance": 0.04 } ],
    "desc": "버려진 광산을 지키는 고철 거인. 방어력이 높다."
  },
  "miner_skel": {
    "name": "광부 해골", "shape": "skel", "lv": 14, "hp": 640, "atk": 48, "def": 15, "exp": 80, "steel": [18, 36],
    "color": "#d8d2c0", "w": 44, "h": 66, "speed": 75, "aggressive": true,
    "drops": [ { "item": "bone", "chance": 0.5 }, { "item": "bottom10", "chance": 0.05 }, { "item": "pot_mp_m", "chance": 0.15 }, { "group": "wpn13", "chance": 0.05 } ],
    "desc": "곡괭이를 든 채 떠도는 해골."
  },
  "mole_king": {
    "name": "철갑 두더지왕", "shape": "mole", "lv": 15, "hp": 7000, "atk": 60, "def": 20, "defRate": 0.35, "exp": 900, "steel": [500, 800],
    "color": "#7a5636", "w": 150, "h": 110, "speed": 70, "aggressive": true, "boss": true, "pattern": "charge", "respawn": 120,
    "drops": [ { "item": "mole_claw", "chance": 1 }, { "item": "ring15", "chance": 0.4 }, { "group": "wpn13", "chance": 0.6 }, { "item": "pot_hp_m", "chance": 1, "n": 5 } ],
    "desc": "실험 빌드 최종 보스. 몸을 웅크렸다가 맹렬히 돌진한다 — 점프로 넘어라."
  },
// ---------- 2026-12-08 추가: Lv 15~60 (협곡 · 늪 · 얼음 동굴 · 성채 · 용암 · 하늘 신전) ----------
  "canyon_snail": {
    "name": "붉은 바위 달팽이", "shape": "snail", "lv": 16, "hp": 940, "atk": 55, "def": 18, "defRate": 0.0, "exp": 63, "steel": [19, 38], "color": "#c0704a", "w": 56, "h": 40, "speed": 30, "aggressive": false, "drops": [ { "item": "red_shell", "chance": 0.5}, { "item": "pot_hp_m", "chance": 0.15}, { "item": "hat20", "chance": 0.04}, { "group": "wpn20", "chance": 0.04} ], "desc": "황혼 협곡의 몬스터 (Lv 16)."
  },
  "canyon_wolf": {
    "name": "협곡 코요테", "shape": "wolf", "lv": 18, "hp": 800, "atk": 68, "def": 20, "defRate": 0.01, "exp": 66, "steel": [22, 43], "color": "#c89a6a", "w": 72, "h": 46, "speed": 125, "aggressive": true, "drops": [ { "item": "coyote_tail", "chance": 0.5}, { "item": "pot_mp_m", "chance": 0.15}, { "item": "top20", "chance": 0.04}, { "group": "wpn20", "chance": 0.04} ], "desc": "황혼 협곡의 몬스터 (Lv 18)."
  },
  "rock_golem": {
    "name": "사암 골렘", "shape": "golem", "lv": 20, "hp": 1350, "atk": 68, "def": 22, "defRate": 0.01, "exp": 94, "steel": [24, 48], "color": "#b88a5a", "w": 84, "h": 94, "speed": 35, "aggressive": false, "drops": [ { "item": "sandstone", "chance": 0.5}, { "item": "pot_hp_m", "chance": 0.15}, { "item": "bottom20", "chance": 0.04}, { "group": "wpn20", "chance": 0.04}, { "item": "shoes20", "chance": 0.04} ], "desc": "황혼 협곡의 몬스터 (Lv 20)."
  },
  "canyon_guardian": {
    "name": "협곡의 수호 골렘", "shape": "golem", "lv": 22, "hp": 8960, "atk": 112, "def": 31, "defRate": 0.35, "exp": 1248, "steel": [330, 550], "color": "#8a5a3a", "w": 150, "h": 160, "speed": 60, "aggressive": true, "boss": true, "pattern": "charge", "respawn": 150, "drops": [ { "item": "guardian_core", "chance": 1}, { "group": "wpn20", "chance": 0.6}, { "item": "necklace25", "chance": 0.3}, { "item": "ring25", "chance": 0.3}, { "item": "pot_hp_m", "chance": 1, "n": 5} ], "desc": "황혼 협곡의 보스. 몸을 웅크렸다가 돌진한다 — 점프로 넘어라."
  },
  "poison_slime": {
    "name": "독 슬라임", "shape": "slime", "lv": 23, "hp": 1000, "atk": 78, "def": 25, "defRate": 0.02, "exp": 88, "steel": [28, 55], "color": "#8ad84a", "w": 50, "h": 36, "speed": 55, "aggressive": false, "drops": [ { "item": "poison_jelly", "chance": 0.5}, { "item": "pot_hp_m", "chance": 0.15}, { "item": "top20", "chance": 0.04}, { "group": "wpn20", "chance": 0.04} ], "desc": "안개 늪의 몬스터 (Lv 23)."
  },
  "bog_vine": {
    "name": "늪 덩굴", "shape": "vine", "lv": 25, "hp": 1300, "atk": 84, "def": 28, "defRate": 0.02, "exp": 97, "steel": [30, 60], "color": "#3a7a5a", "w": 50, "h": 78, "speed": 35, "aggressive": false, "drops": [ { "item": "bog_stem", "chance": 0.5}, { "item": "pot_mp_m", "chance": 0.15}, { "item": "bottom20", "chance": 0.04}, { "group": "wpn20", "chance": 0.04} ], "desc": "안개 늪의 몬스터 (Lv 25)."
  },
  "fog_mush": {
    "name": "안개 버섯", "shape": "mush", "lv": 27, "hp": 1420, "atk": 91, "def": 30, "defRate": 0.03, "exp": 105, "steel": [32, 65], "color": "#9a8ac8", "w": 52, "h": 58, "speed": 60, "aggressive": true, "drops": [ { "item": "fog_spore", "chance": 0.5}, { "item": "pot_hp_m", "chance": 0.15}, { "item": "gloves20", "chance": 0.04}, { "group": "wpn20", "chance": 0.04}, { "item": "hat20", "chance": 0.04} ], "desc": "안개 늪의 몬스터 (Lv 27)."
  },
  "bog_queen": {
    "name": "늪의 여왕 슬라임", "shape": "slime", "lv": 30, "hp": 12960, "atk": 152, "def": 42, "defRate": 0.38, "exp": 1416, "steel": [450, 750], "color": "#5ac87a", "w": 150, "h": 110, "speed": 60, "aggressive": true, "boss": true, "pattern": "slam", "respawn": 150, "drops": [ { "item": "queen_crown", "chance": 1}, { "group": "wpn30", "chance": 0.6}, { "item": "necklace25", "chance": 0.3}, { "item": "ring25", "chance": 0.3}, { "item": "pot_hp_l", "chance": 1, "n": 5} ], "desc": "안개 늪의 보스. 높이 뛰어 땅을 내리친다 — 착지 순간 공중에 있으면 피한다."
  },
  "frost_bat": {
    "name": "서리 박쥐", "shape": "bat", "lv": 31, "hp": 1260, "atk": 104, "def": 34, "defRate": 0.04, "exp": 110, "steel": [37, 74], "color": "#8ac8ff", "w": 48, "h": 32, "speed": 100, "aggressive": true, "fly": true, "drops": [ { "item": "frost_wing", "chance": 0.5}, { "item": "pot_hp_l", "chance": 0.15}, { "item": "bottom30", "chance": 0.04}, { "group": "wpn30", "chance": 0.04} ], "desc": "얼음 동굴의 몬스터 (Lv 31)."
  },
  "ice_golem": {
    "name": "얼음 골렘", "shape": "golem", "lv": 34, "hp": 2550, "atk": 114, "def": 37, "defRate": 0.04, "exp": 168, "steel": [41, 82], "color": "#9ad8f0", "w": 84, "h": 96, "speed": 35, "aggressive": false, "drops": [ { "item": "ice_crystal", "chance": 0.5}, { "item": "pot_mp_l", "chance": 0.15}, { "item": "gloves30", "chance": 0.04}, { "group": "wpn30", "chance": 0.04} ], "desc": "얼음 동굴의 몬스터 (Lv 34)."
  },
  "snow_wolf": {
    "name": "설원 늑대", "shape": "wolf", "lv": 36, "hp": 1830, "atk": 133, "def": 40, "defRate": 0.05, "exp": 142, "steel": [43, 86], "color": "#e0f0ff", "w": 74, "h": 48, "speed": 130, "aggressive": true, "drops": [ { "item": "snow_fur", "chance": 0.5}, { "item": "pot_hp_l", "chance": 0.15}, { "item": "shoes30", "chance": 0.04}, { "group": "wpn30", "chance": 0.04}, { "item": "top30", "chance": 0.04} ], "desc": "얼음 동굴의 몬스터 (Lv 36)."
  },
  "glacier_treant": {
    "name": "빙하 거목", "shape": "treant", "lv": 38, "hp": 17440, "atk": 190, "def": 53, "defRate": 0.41, "exp": 1800, "steel": [570, 950], "color": "#7ab8e0", "w": 130, "h": 165, "speed": 40, "aggressive": true, "boss": true, "pattern": "slam", "respawn": 150, "drops": [ { "item": "glacier_heart", "chance": 1}, { "group": "wpn40", "chance": 0.6}, { "item": "necklace40", "chance": 0.3}, { "item": "ring40", "chance": 0.3}, { "item": "pot_hp_l", "chance": 1, "n": 5} ], "desc": "얼음 동굴의 보스. 높이 뛰어 땅을 내리친다 — 착지 순간 공중에 있으면 피한다."
  },
  "bone_knight": {
    "name": "해골 기사", "shape": "skel", "lv": 39, "hp": 2250, "atk": 131, "def": 43, "defRate": 0.05, "exp": 154, "steel": [47, 94], "color": "#c8c0e0", "w": 48, "h": 72, "speed": 80, "aggressive": true, "drops": [ { "item": "knight_crest", "chance": 0.5}, { "item": "pot_hp_l", "chance": 0.15}, { "item": "gloves40", "chance": 0.04}, { "group": "wpn40", "chance": 0.04} ], "desc": "망자의 성채의 몬스터 (Lv 39)."
  },
  "cursed_armor": {
    "name": "저주받은 갑옷", "shape": "golem", "lv": 42, "hp": 3350, "atk": 141, "def": 46, "defRate": 0.06, "exp": 208, "steel": [50, 101], "color": "#6a5a8a", "w": 78, "h": 92, "speed": 45, "aggressive": true, "drops": [ { "item": "cursed_shard", "chance": 0.5}, { "item": "pot_mp_l", "chance": 0.15}, { "item": "shoes40", "chance": 0.04}, { "group": "wpn40", "chance": 0.04} ], "desc": "망자의 성채의 몬스터 (Lv 42)."
  },
  "wraith_bat": {
    "name": "망령 박쥐", "shape": "bat", "lv": 44, "hp": 1980, "atk": 147, "def": 48, "defRate": 0.06, "exp": 157, "steel": [53, 106], "color": "#8a6ac8", "w": 50, "h": 34, "speed": 110, "aggressive": true, "fly": true, "drops": [ { "item": "wraith_wing", "chance": 0.5}, { "item": "pot_hp_l", "chance": 0.15}, { "item": "hat40", "chance": 0.04}, { "group": "wpn40", "chance": 0.04}, { "item": "bottom40", "chance": 0.04} ], "desc": "망자의 성채의 몬스터 (Lv 44)."
  },
  "skeleton_general": {
    "name": "해골 장군", "shape": "skel", "lv": 46, "hp": 22400, "atk": 231, "def": 64, "defRate": 0.44, "exp": 2184, "steel": [690, 1150], "color": "#e8e0ff", "w": 100, "h": 150, "speed": 80, "aggressive": true, "boss": true, "pattern": "charge", "respawn": 150, "drops": [ { "item": "general_helm", "chance": 1}, { "group": "wpn50", "chance": 0.6}, { "item": "necklace40", "chance": 0.3}, { "item": "ring40", "chance": 0.3}, { "item": "pot_hp_xl", "chance": 1, "n": 5} ], "desc": "망자의 성채의 보스. 몸을 웅크렸다가 맹렬히 돌진한다 — 점프로 넘어라."
  },
  "lava_slime": {
    "name": "용암 슬라임", "shape": "slime", "lv": 47, "hp": 2450, "atk": 157, "def": 52, "defRate": 0.07, "exp": 185, "steel": [56, 113], "color": "#ff6a2a", "w": 52, "h": 38, "speed": 60, "aggressive": true, "drops": [ { "item": "lava_jelly", "chance": 0.5}, { "item": "pot_hp_xl", "chance": 0.15}, { "item": "shoes50", "chance": 0.04}, { "group": "wpn50", "chance": 0.04} ], "desc": "용암 지대의 몬스터 (Lv 47)."
  },
  "flame_wolf": {
    "name": "화염 늑대", "shape": "wolf", "lv": 49, "hp": 2740, "atk": 180, "def": 54, "defRate": 0.08, "exp": 193, "steel": [59, 118], "color": "#ff9a4a", "w": 76, "h": 48, "speed": 135, "aggressive": true, "drops": [ { "item": "flame_fang", "chance": 0.5}, { "item": "pot_mp_xl", "chance": 0.15}, { "item": "hat50", "chance": 0.04}, { "group": "wpn50", "chance": 0.04} ], "desc": "용암 지대의 몬스터 (Lv 49)."
  },
  "magma_golem": {
    "name": "마그마 골렘", "shape": "golem", "lv": 51, "hp": 4340, "atk": 170, "def": 56, "defRate": 0.08, "exp": 250, "steel": [61, 122], "color": "#c8401a", "w": 88, "h": 100, "speed": 40, "aggressive": false, "drops": [ { "item": "magma_core", "chance": 0.5}, { "item": "pot_hp_xl", "chance": 0.15}, { "item": "top50", "chance": 0.04}, { "group": "wpn50", "chance": 0.04}, { "item": "gloves50", "chance": 0.04} ], "desc": "용암 지대의 몬스터 (Lv 51)."
  },
  "volcano_mole": {
    "name": "화산 두더지 황제", "shape": "mole", "lv": 53, "hp": 27120, "atk": 266, "def": 74, "defRate": 0.47, "exp": 2496, "steel": [795, 1325], "color": "#a83a1a", "w": 160, "h": 118, "speed": 75, "aggressive": true, "boss": true, "pattern": "charge", "respawn": 150, "drops": [ { "item": "emperor_claw", "chance": 1}, { "group": "wpn60", "chance": 0.6}, { "item": "necklace55", "chance": 0.3}, { "item": "ring55", "chance": 0.3}, { "item": "pot_hp_xl", "chance": 1, "n": 5} ], "desc": "용암 지대의 보스. 몸을 웅크렸다가 돌진한다 — 점프로 넘어라."
  },
  "sky_vine": {
    "name": "천공 넝쿨", "shape": "vine", "lv": 54, "hp": 3480, "atk": 180, "def": 59, "defRate": 0.09, "exp": 211, "steel": [65, 130], "color": "#ffe08a", "w": 50, "h": 80, "speed": 40, "aggressive": false, "drops": [ { "item": "sky_petal", "chance": 0.5}, { "item": "pot_hp_xl", "chance": 0.15}, { "item": "hat60", "chance": 0.04}, { "group": "wpn60", "chance": 0.04} ], "desc": "하늘 신전의 몬스터 (Lv 54)."
  },
  "storm_bat": {
    "name": "폭풍 박쥐", "shape": "bat", "lv": 56, "hp": 2740, "atk": 187, "def": 62, "defRate": 0.09, "exp": 197, "steel": [67, 134], "color": "#f4f8ff", "w": 52, "h": 34, "speed": 120, "aggressive": true, "fly": true, "drops": [ { "item": "storm_feather", "chance": 0.5}, { "item": "pot_mp_xl", "chance": 0.15}, { "item": "top60", "chance": 0.04}, { "group": "wpn60", "chance": 0.04} ], "desc": "하늘 신전의 몬스터 (Lv 56)."
  },
  "temple_knight": {
    "name": "신전 수호 기사", "shape": "skel", "lv": 58, "hp": 3840, "atk": 193, "def": 64, "defRate": 0.1, "exp": 226, "steel": [70, 139], "color": "#ffe8a0", "w": 50, "h": 76, "speed": 85, "aggressive": true, "drops": [ { "item": "temple_banner", "chance": 0.5}, { "item": "pot_hp_xl", "chance": 0.15}, { "item": "bottom60", "chance": 0.04}, { "group": "wpn60", "chance": 0.04}, { "item": "shoes60", "chance": 0.04} ], "desc": "하늘 신전의 몬스터 (Lv 58)."
  },
  "temple_colossus": {
    "name": "신전의 거신", "shape": "golem", "lv": 60, "hp": 32160, "atk": 300, "def": 84, "defRate": 0.5, "exp": 3492, "steel": [900, 1500], "color": "#f0d070", "w": 170, "h": 180, "speed": 45, "aggressive": true, "boss": true, "pattern": "slam", "respawn": 150, "drops": [ { "item": "colossus_heart", "chance": 1}, { "group": "wpn60", "chance": 0.6}, { "item": "necklace55", "chance": 0.3}, { "item": "ring55", "chance": 0.3}, { "item": "pot_hp_xl", "chance": 1, "n": 5} ], "desc": "하늘 신전의 보스. 높이 뛰어 땅을 내리친다 — 착지 순간 공중에 있으면 피한다."
  },
  "cryovan": {
    "name": "서리용 크리오반", "shape": "dragon", "lv": 32, "hp": 52000, "atk": 150, "def": 40, "defRate": 0.4, "exp": 6000, "steel": [3000, 4500], "color": "#7af7ff", "w": 230, "h": 170, "speed": 55, "aggressive": true, "boss": true, "raid": "cryovan", "pattern": "raid", "respawn": 99999, "drops": [], "desc": "보스 원정 전용 (서리용의 둥지). 능력치는 난이도별로 data/bosses.js 값이 덮어쓴다"
  },
  "mortea": {
    "name": "역병의 마녀 모르테아", "shape": "witch", "lv": 46, "hp": 110000, "atk": 200, "def": 62, "defRate": 0.45, "exp": 12000, "steel": [6000, 9000], "color": "#9cff6b", "w": 120, "h": 190, "speed": 60, "aggressive": true, "boss": true, "raid": "mortea", "pattern": "raid", "fly": false, "respawn": 99999, "drops": [], "desc": "보스 원정 전용 (역병의 탑). 능력치는 난이도별로 data/bosses.js 값이 덮어쓴다"
  },
  "plague_ghoul": {
    "name": "역병 구울", "shape": "skel", "lv": 45, "hp": 6000, "atk": 160, "def": 50, "defRate": 0.1, "exp": 0, "steel": [0, 0], "color": "#9cff6b", "w": 60, "h": 80, "speed": 95, "aggressive": true, "minion": true, "respawn": 99999, "drops": [], "desc": "모르테아가 불러내는 하수인. 맞으면 '썩은 물약' 디버프. HP는 보스 난이도에 비례"
  },
// ---- 2026-12-12 (DIR-017) 심연 세계 Lv 60~100 · 새 모양 crystal spider worm ooze eye wisp vknight titan seed ----
// special: 스페셜 몬스터 기믹 (scenes/world_t3.js) — shield(주변 몬스터 보호막) / split(죽으면 분열) / blink(순간이동 + 시선 레이저)
// seeker: 플레이어를 끝까지 따라와 닿으면 터지는 알갱이 (체력이 있어 부술 수 있음)
  "crystal_sentry": {"name": "수정 파수꾼", "shape": "crystal", "lv": 62, "hp": 4600, "atk": 205, "def": 68, "defRate": 0.11, "exp": 232, "steel": [74, 148], "color": "#6ff0ff", "w": 48, "h": 64, "speed": 70, "aggressive": true, "fly": true, "drops": [{"item": "abyss_crystal", "chance": 0.5}, {"item": "pot_mp_xl", "chance": 0.15}, {"item": "hat70", "chance": 0.012}, {"group": "wpn70", "chance": 0.006}], "desc": "지하 동굴 천장에서 떨어져 나온 수정. 빛을 쏘며 떠다닌다."},
  "rift_spider": {"name": "균열 거미", "shape": "spider", "lv": 64, "hp": 5100, "atk": 214, "def": 70, "defRate": 0.12, "exp": 244, "steel": [77, 154], "color": "#8a5aff", "w": 72, "h": 44, "speed": 120, "aggressive": true, "drops": [{"item": "spider_silk", "chance": 0.5}, {"item": "pot_hp_xl", "chance": 0.15}, {"item": "gloves70", "chance": 0.012}], "desc": "땅 틈새에서 기어 나오는 거미. 무리 지어 사냥한다."},
  "burrow_worm": {"name": "지하 굴착 벌레", "shape": "worm", "lv": 67, "hp": 6600, "atk": 222, "def": 73, "defRate": 0.12, "exp": 262, "steel": [80, 160], "color": "#d89a5a", "w": 96, "h": 46, "speed": 55, "aggressive": false, "drops": [{"item": "worm_shell", "chance": 0.5}, {"item": "pot_hp_xl", "chance": 0.15}, {"item": "top70", "chance": 0.012}], "desc": "암반을 갉아 먹으며 굴을 파는 거대한 벌레."},
  "crystal_guardian": {"name": "수정 수호자", "shape": "crystal", "lv": 68, "hp": 26000, "atk": 240, "def": 80, "defRate": 0.3, "exp": 1300, "steel": [400, 700], "color": "#ffffff", "w": 78, "h": 104, "speed": 40, "aggressive": false, "respawn": 60, "special": {"type": "shield", "range": 420, "reduce": 0.7}, "drops": [{"item": "crystal_core", "chance": 0.6}, {"group": "wpn70", "chance": 0.05}, {"item": "bottom70", "chance": 0.04}], "desc": "스페셜 몬스터 · 주변 몬스터에게 수정 보호막(받는 피해 −70%)을 씌운다. 먼저 쓰러뜨려라!"},
  "void_ooze": {"name": "분열 점액", "shape": "ooze", "lv": 74, "hp": 9800, "atk": 262, "def": 80, "defRate": 0.14, "exp": 640, "steel": [90, 180], "color": "#b45aff", "w": 70, "h": 56, "speed": 55, "aggressive": true, "special": {"type": "split", "into": "void_ooze_s", "n": 3}, "drops": [{"item": "ooze_gel", "chance": 0.5}, {"item": "pot_hp_xl", "chance": 0.15}, {"item": "shoes70", "chance": 0.012}], "desc": "스페셜 몬스터 · 쓰러지면 작은 점액 3마리로 갈라진다."},
  "void_ooze_s": {"name": "작은 분열 점액", "shape": "ooze", "lv": 74, "hp": 2600, "atk": 200, "def": 70, "defRate": 0.1, "exp": 120, "steel": [20, 40], "color": "#d28aff", "w": 36, "h": 30, "speed": 95, "aggressive": true, "minion": true, "respawn": 99999, "drops": [{"item": "ooze_gel", "chance": 0.2}], "desc": "분열 점액에서 떨어져 나온 조각."},
  "void_eye": {"name": "공허의 눈", "shape": "eye", "lv": 78, "hp": 11000, "atk": 280, "def": 86, "defRate": 0.15, "exp": 420, "steel": [96, 192], "color": "#ff4d8a", "w": 62, "h": 62, "speed": 60, "aggressive": true, "fly": true, "special": {"type": "blink", "cd": 6, "beam": true}, "drops": [{"item": "void_eye", "chance": 0.5}, {"item": "pot_mp_xl", "chance": 0.15}, {"item": "hat85", "chance": 0.008}], "desc": "스페셜 몬스터 · 순간이동한 뒤 붉은 시선(레이저)을 쏜다. 표식이 보이면 피하라."},
  "abyss_worm": {"name": "심연 웜", "shape": "worm", "lv": 81, "hp": 13500, "atk": 296, "def": 90, "defRate": 0.16, "exp": 440, "steel": [100, 200], "color": "#5affc8", "w": 120, "h": 52, "speed": 60, "aggressive": true, "drops": [{"item": "worm_shell", "chance": 0.5, "n": 2}, {"item": "pot_hp_xl", "chance": 0.15}, {"item": "top85", "chance": 0.008}], "desc": "빛을 먹고 자란 심연의 웜. 몸이 은은하게 빛난다."},
  "void_wisp": {"name": "공허 위습", "shape": "wisp", "lv": 86, "hp": 15800, "atk": 318, "def": 96, "defRate": 0.17, "exp": 480, "steel": [106, 212], "color": "#7a8aff", "w": 46, "h": 60, "speed": 110, "aggressive": true, "fly": true, "drops": [{"item": "wisp_flame", "chance": 0.5}, {"item": "pot_mp_xl", "chance": 0.15}, {"item": "gloves85", "chance": 0.008}], "desc": "공허의 불씨가 혼을 얻어 떠도는 정령."},
  "void_knight": {"name": "공허 기사", "shape": "vknight", "lv": 90, "hp": 21000, "atk": 340, "def": 104, "defRate": 0.19, "exp": 540, "steel": [112, 224], "color": "#3a2a6a", "w": 58, "h": 86, "speed": 85, "aggressive": true, "drops": [{"item": "void_steel", "chance": 0.5}, {"item": "pot_hp_xl", "chance": 0.15}, {"item": "bottom85", "chance": 0.008}, {"group": "wpn85", "chance": 0.004}], "desc": "공허의 왕좌를 지키는 기사. 갑옷 안은 비어 있다."},
  "void_seer": {"name": "공허의 감시자", "shape": "eye", "lv": 94, "hp": 27000, "atk": 362, "def": 110, "defRate": 0.2, "exp": 1500, "steel": [300, 600], "color": "#ffd24d", "w": 90, "h": 90, "speed": 50, "aggressive": true, "fly": true, "respawn": 60, "special": {"type": "blink", "cd": 4.5, "beam": true, "shieldAllies": false}, "drops": [{"item": "void_eye", "chance": 0.8, "n": 2}, {"item": "shoes85", "chance": 0.04}, {"group": "wpn85", "chance": 0.03}], "desc": "스페셜 몬스터 · 더 빠르게 순간이동하며 굵은 시선을 쏜다."},
  "void_commander": {"name": "공허 기사단장", "shape": "vknight", "lv": 98, "hp": 180000, "atk": 520, "def": 124, "defRate": 0.55, "exp": 14000, "steel": [3000, 5000], "color": "#6a3aff", "w": 150, "h": 200, "speed": 80, "aggressive": true, "boss": true, "pattern": "charge", "respawn": 180, "drops": [{"item": "void_crown", "chance": 1}, {"group": "wpn85", "chance": 0.12}, {"item": "hat85", "chance": 0.1}, {"item": "top85", "chance": 0.1}, {"item": "pet_ticket", "chance": 0.3}], "desc": "공허의 왕좌를 지키는 기사단장. 심연 세계의 마지막 필드 보스."},
  "abyss_titan": {"name": "심연의 거신 바르노스", "shape": "titan", "lv": 65, "hp": 1060000, "atk": 420, "def": 100, "defRate": 0.66, "exp": 60000, "steel": [30000, 45000], "color": "#4d3a8a", "w": 600, "h": 400, "speed": 24, "aggressive": true, "boss": true, "raid": "abyss_titan", "pattern": "raid", "respawn": 99999, "drops": [], "desc": "시련의 보스 · 맵의 3분의 1을 덮는 심연의 거신. 첫 처치가 2차 전직의 조건."},
  "demon_envoy": {"name": "마계의 대사관 루문", "shape": "envoy", "lv": 85, "hp": 9000000, "atk": 600, "def": 120, "defRate": 0.7, "exp": 800000, "steel": [120000, 180000], "color": "#ff3a5a", "w": 150, "h": 230, "speed": 150, "aggressive": true, "boss": true, "raid": "demon_envoy", "pattern": "raid", "ai": "envoy", "respawn": 99999, "drops": [], "desc": "Lv 80 전용 보스 · 마계에서 온 대사. 순간이동 · 돌진 · 비상 강하 · 마탄 · 지옥불을 쓰는 사람 같은 보스."},
  "demon_imp": {"name": "마계 사도", "shape": "imp", "lv": 85, "hp": 40000, "atk": 380, "def": 90, "defRate": 0.2, "exp": 0, "steel": [0, 0], "color": "#ff5a7a", "w": 54, "h": 60, "speed": 160, "aggressive": true, "fly": true, "minion": true, "hitDebuff": "weaken", "respawn": 99999, "drops": [], "desc": "루문이 불러내는 작은 마족. 맞으면 마기 침식. HP는 보스 난이도에 비례"},
  "star_sprite": {"name": "별무리 정령", "shape": "wisp", "lv": 102, "hp": 34000, "atk": 420, "def": 120, "defRate": 0.2, "exp": 900, "steel": [180, 360], "color": "#9ad8ff", "w": 46, "h": 60, "speed": 120, "aggressive": true, "fly": true, "drops": [{"item": "star_dust", "chance": 0.5}, {"item": "pot_mp_xl", "chance": 0.15}, {"item": "gloves110", "chance": 0.008}], "desc": "떨어진 별빛이 모여 생긴 작은 정령."},
  "nebula_golem": {"name": "성운 골렘", "shape": "golem", "lv": 106, "hp": 40000, "atk": 440, "def": 126, "defRate": 0.22, "exp": 1000, "steel": [200, 400], "color": "#6a7aff", "w": 70, "h": 80, "speed": 60, "aggressive": false, "drops": [{"item": "nebula_core", "chance": 0.45}, {"item": "pot_hp_xl", "chance": 0.15}, {"item": "bottom110", "chance": 0.008}, {"group": "wpn110", "chance": 0.003}], "desc": "성운 먼지가 굳어 생긴 거인. 느리지만 단단하다."},
  "comet_hound": {"name": "혜성 사냥개", "shape": "wolf", "lv": 110, "hp": 44000, "atk": 470, "def": 130, "defRate": 0.22, "exp": 1100, "steel": [220, 440], "color": "#ffb04d", "w": 72, "h": 48, "speed": 150, "aggressive": true, "drops": [{"item": "star_dust", "chance": 0.5}, {"item": "shoes110", "chance": 0.008}, {"item": "hat110", "chance": 0.006}], "desc": "꼬리에 혜성의 불꽃을 단 사냥개. 무리 지어 달려든다."},
  "star_warden": {"name": "별의 수호병", "shape": "crystal", "lv": 108, "hp": 120000, "atk": 460, "def": 130, "defRate": 0.32, "exp": 4500, "steel": [700, 1200], "color": "#e0f4ff", "w": 78, "h": 104, "speed": 40, "aggressive": false, "respawn": 60, "special": {"type": "shield", "range": 440, "reduce": 0.7}, "drops": [{"item": "nebula_core", "chance": 0.8, "n": 2}, {"group": "wpn110", "chance": 0.05}, {"item": "top110", "chance": 0.04}], "desc": "스페셜 몬스터 · 주변 몬스터에게 별빛 보호막(받는 피해 −70%)을 씌운다. 먼저 쓰러뜨려라!"},
  "astral_drake": {"name": "별무리 수호룡", "shape": "dragon", "lv": 114, "hp": 900000, "atk": 640, "def": 150, "defRate": 0.58, "exp": 60000, "steel": [8000, 12000], "color": "#7ad8ff", "w": 170, "h": 130, "speed": 70, "aggressive": true, "boss": true, "pattern": "slam", "respawn": 180, "drops": [{"item": "drake_scale", "chance": 1}, {"group": "wpn110", "chance": 0.12}, {"item": "hat110", "chance": 0.1}, {"item": "top110", "chance": 0.1}, {"item": "pet_ticket", "chance": 0.3}], "desc": "별무리 부유섬을 지키는 수호룡. 성운 회랑의 첫 필드 보스."},
  "astral_knight": {"name": "성좌 기사", "shape": "vknight", "lv": 118, "hp": 60000, "atk": 540, "def": 140, "defRate": 0.24, "exp": 1450, "steel": [260, 520], "color": "#b8c8ff", "w": 58, "h": 86, "speed": 90, "aggressive": true, "drops": [{"item": "astral_shard", "chance": 0.5}, {"item": "pot_hp_xl", "chance": 0.15}, {"item": "bottom130", "chance": 0.006}, {"group": "wpn130", "chance": 0.003}], "desc": "부서진 별자리를 지키는 빛의 기사."},
  "astral_ray": {"name": "성광 가오리", "shape": "eye", "lv": 122, "hp": 66000, "atk": 570, "def": 144, "defRate": 0.24, "exp": 1550, "steel": [280, 560], "color": "#ff7ad8", "w": 64, "h": 64, "speed": 100, "aggressive": true, "fly": true, "drops": [{"item": "astral_shard", "chance": 0.5}, {"item": "pot_mp_xl", "chance": 0.15}, {"item": "gloves130", "chance": 0.006}], "desc": "별빛 바다를 헤엄치는 가오리. 공중에서 덮친다."},
  "meteor_beetle": {"name": "운석 딱정벌레", "shape": "spider", "lv": 126, "hp": 72000, "atk": 600, "def": 148, "defRate": 0.25, "exp": 1700, "steel": [300, 600], "color": "#ff8a3a", "w": 84, "h": 52, "speed": 90, "aggressive": true, "drops": [{"item": "astral_shard", "chance": 0.5}, {"item": "shoes130", "chance": 0.006}], "desc": "운석 껍질을 등에 진 딱정벌레."},
  "rift_seer": {"name": "성좌의 감시자", "shape": "eye", "lv": 124, "hp": 160000, "atk": 600, "def": 150, "defRate": 0.3, "exp": 6000, "steel": [900, 1500], "color": "#fff07a", "w": 92, "h": 92, "speed": 50, "aggressive": true, "fly": true, "respawn": 60, "special": {"type": "blink", "cd": 4.0, "beam": true, "shieldAllies": false}, "drops": [{"item": "astral_shard", "chance": 0.8, "n": 2}, {"item": "hat130", "chance": 0.04}, {"group": "wpn130", "chance": 0.03}], "desc": "스페셜 몬스터 · 순간이동하며 굵은 별빛 시선을 쏜다."},
  "constellation_lord": {"name": "성좌 기사단장", "shape": "vknight", "lv": 129, "hp": 1500000, "atk": 760, "def": 160, "defRate": 0.6, "exp": 90000, "steel": [12000, 18000], "color": "#9ab0ff", "w": 150, "h": 200, "speed": 85, "aggressive": true, "boss": true, "pattern": "charge", "respawn": 180, "drops": [{"item": "lord_crest", "chance": 1}, {"group": "wpn130", "chance": 0.12}, {"item": "hat130", "chance": 0.1}, {"item": "top130", "chance": 0.1}, {"item": "pet_ticket", "chance": 0.3}], "desc": "부서진 성좌의 길 끝을 지키는 기사단장."},
  "nova_wraith": {"name": "신성 망령", "shape": "wisp", "lv": 134, "hp": 92000, "atk": 680, "def": 156, "defRate": 0.26, "exp": 2200, "steel": [340, 680], "color": "#fff07a", "w": 50, "h": 66, "speed": 120, "aggressive": true, "fly": true, "drops": [{"item": "nova_ember", "chance": 0.5}, {"item": "pot_mp_xl", "chance": 0.18}, {"item": "gloves130", "chance": 0.008}], "desc": "터진 별의 잔불이 혼을 얻었다."},
  "gravity_ooze": {"name": "중력 점액", "shape": "ooze", "lv": 138, "hp": 100000, "atk": 700, "def": 160, "defRate": 0.26, "exp": 2400, "steel": [360, 720], "color": "#8a5aff", "w": 70, "h": 56, "speed": 55, "aggressive": true, "drops": [{"item": "nova_ember", "chance": 0.5}, {"item": "pot_hp_xl", "chance": 0.18}, {"item": "bottom130", "chance": 0.008}], "desc": "주변 빛까지 빨아들이는 무거운 점액."},
  "star_colossus": {"name": "성운 거상", "shape": "golem", "lv": 142, "hp": 115000, "atk": 740, "def": 166, "defRate": 0.27, "exp": 2700, "steel": [380, 760], "color": "#4a6aff", "w": 92, "h": 104, "speed": 55, "aggressive": true, "drops": [{"item": "nova_ember", "chance": 0.5}, {"item": "top130", "chance": 0.006}, {"group": "wpn130", "chance": 0.004}], "desc": "성운의 핵을 지키는 거상."},
  "nebula_sovereign": {"name": "성운의 군주 아스트라", "shape": "crystal", "lv": 148, "hp": 2600000, "atk": 900, "def": 175, "defRate": 0.62, "exp": 150000, "steel": [20000, 30000], "color": "#c8a0ff", "w": 150, "h": 200, "speed": 60, "aggressive": true, "boss": true, "pattern": "slam", "respawn": 180, "drops": [{"item": "sovereign_core", "chance": 1}, {"group": "wpn130", "chance": 0.15}, {"item": "hat130", "chance": 0.12}, {"item": "top130", "chance": 0.12}, {"item": "pet_ticket", "chance": 0.35}], "desc": "성운의 핵에 앉은 군주. 성운 회랑의 마지막 필드 보스."},
  "nebula_seraph": {"name": "성운의 집행자 세라핀", "shape": "seraph", "lv": 105, "hp": 4000000, "atk": 700, "def": 150, "defRate": 0.7, "exp": 1200000, "steel": [100000, 150000], "color": "#9ad8ff", "w": 170, "h": 240, "speed": 160, "aggressive": true, "boss": true, "raid": true, "ai": "envoy", "drops": [], "desc": "3차 전직의 시련 · 여섯 날개의 집행자. 분신 · 중력 · 유성우를 부린다."},
  "star_shard": {"name": "별 파편", "shape": "seed", "lv": 105, "hp": 20000, "atk": 600, "def": 120, "defRate": 0.2, "exp": 0, "steel": [0, 0], "color": "#bfefff", "w": 40, "h": 40, "speed": 150, "aggressive": true, "minion": true, "fly": true, "hitDebuff": "dim", "drops": [], "desc": "세라핀이 흩뿌린 별 조각 — 닿으면 시야가 흐려진다."},
  "abyss_seed": {"name": "심연의 알갱이", "shape": "seed", "lv": 65, "hp": 9000, "atk": 300, "def": 60, "defRate": 0.1, "exp": 0, "steel": [0, 0], "color": "#ff5ad2", "w": 34, "h": 34, "speed": 150, "aggressive": true, "fly": true, "minion": true, "seeker": true, "respawn": 99999, "drops": [], "desc": "거신이 뿜어내는 알갱이. 끝까지 따라와 터진다 — 체력이 있어 부술 수 있다."}
};
