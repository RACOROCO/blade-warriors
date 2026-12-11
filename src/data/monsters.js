// =============================================================
// monsters.js — 몬스터 도감 원본 (대시보드 '도감' 탭이 이 파일을 자동으로 읽는다)
// lv hp atk def exp: 기본 능력치 · steel: 떨어뜨리는 스틸 [최소, 최대]
// drops: { item: 아이템ID } 또는 { group: 직업무기 그룹 } + chance(0~1) + n(개수, 생략 시 1)
// aggressive: true면 플레이어를 보자마자 쫓아옴 (false면 맞아야 쫓아옴)
// shape: 도형 모양 (slime snail mush vine wolf treant bat golem skel mole) — v0.5에서 스프라이트로 교체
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
  }
};
