// =============================================================
// quests.js — 튜토리얼 ~ 1차 전직 ~ 광산 보스(Q19) → 2차 전직 · Lv 100(Q20~Q27, DIR-017)
// type 종류:
//   reach(x까지 이동) platform(발판 위) talk(NPC 대화) map(맵 이동)
//   kill(몬스터 처치) skillkill(스킬로 처치) pickup(줍기) stat(스탯 분배)
//   learn(스킬 배우기) equip(장비 장착) buff(버프 사용) potion(포션 사용)
//   buy(상점 구매) level(레벨 달성) advance(전직)
// hint: 이 퀘스트 동안 '커맨드 키 알리미'에서 반짝이는 키
// reward: exp, steel, items([{id,n}] 또는 [{group}])
// =============================================================
BW.data.quests = [
  { "id": "Q01", "title": "첫 걸음", "type": "reach", "desc": "← → 키로 걸어서 깃발까지 가 보세요", "hint": ["left", "right"], "reward": { "exp": 2 } },
  { "id": "Q02", "title": "점프 연습", "type": "platform", "desc": "↑ 키로 점프해서 발판 위에 올라가세요", "hint": ["jump"], "reward": { "exp": 2 } },
  { "id": "Q03", "title": "교관에게 인사", "type": "talk", "npc": "tutor", "desc": "교관 렌 앞에서 ↑ 키로 대화하세요", "hint": ["jump"], "reward": { "items": [ { "id": "pot_hp_s", "n": 3 } ] } },
  { "id": "Q04", "title": "사냥터로", "type": "map", "map": "field1", "desc": "오른쪽 끝 포털 위에서 ↑ 키 → 새싹 들판", "hint": ["right", "jump"], "reward": {} },
  { "id": "Q05", "title": "첫 사냥", "type": "kill", "mob": "slime_green", "n": 3, "desc": "Z 로 초록 슬라임 3마리 처치", "hint": ["attack"], "reward": { "exp": 6, "steel": 30 } },
  { "id": "Q06", "title": "전리품 챙기기", "type": "pickup", "n": 2, "desc": "떨어진 아이템 위에서 X 로 2개 줍기", "hint": ["pickup"], "reward": { "steel": 20 } },
  { "id": "Q07", "title": "강해지는 법", "type": "stat", "desc": "S 스탯창을 열고 포인트를 분배하세요 (자동 분배 추천)", "hint": ["stat"], "reward": { "steel": 20 } },
  { "id": "Q08", "title": "첫 스킬", "type": "learn", "slot": "skill1", "desc": "K 스킬창을 열고 스킬 1(A)에 포인트를 넣으세요", "hint": ["skill"], "reward": { "items": [ { "id": "pot_mp_s", "n": 3 } ] } },
  { "id": "Q09", "title": "스킬 사냥", "type": "skillkill", "n": 5, "desc": "A 스킬로 몬스터 5마리 처치", "hint": ["skill1"], "reward": { "exp": 15, "steel": 40 } },
  { "id": "Q10", "title": "큰 녀석들", "type": "kill", "mob": "slime_big", "n": 3, "desc": "들판 가운데의 큰 슬라임 3마리 처치", "hint": ["attack", "skill1"], "reward": { "steel": 50, "items": [ { "id": "hat1", "n": 1 } ] } },
  { "id": "Q11", "title": "장비 착용", "type": "equip", "desc": "I 가방을 열고 장비를 눌러 장착하세요", "hint": ["inven"], "reward": { "steel": 30 } },
  { "id": "Q12", "title": "버프의 힘", "type": "buff", "desc": "Lv 3이 되면 K에서 스킬 2를 배우고 W 로 사용", "hint": ["skill", "skill2"], "reward": { "exp": 10 } },
  { "id": "Q13", "title": "위기 대처", "type": "potion", "desc": "숫자 1 키로 HP 포션을 한 번 사용해 보세요", "hint": ["hpPotion"], "reward": { "items": [ { "id": "pot_hp_s", "n": 5 } ] } },
  { "id": "Q14", "title": "들판의 왕", "type": "kill", "mob": "king_slime", "n": 1, "desc": "들판 동쪽 끝의 킹 슬라임 처치!", "hint": ["attack", "skill1", "jump"], "reward": { "exp": 30, "steel": 300 } },
  { "id": "Q15", "title": "첫 거래", "type": "buy", "desc": "마을 상인 모모 앞에서 ↑ → 상점에서 아무거나 구매 (잡템 판매 추천)", "hint": ["jump"], "reward": { "items": [ { "id": "scroll_home", "n": 2 } ] } },
  { "id": "Q16", "title": "숲의 시련", "type": "level", "n": 10, "desc": "이끼 숲(Lv 5+)에서 사냥해 Lv 10 달성 · 고목 정령은 선택", "hint": [], "reward": { "steel": 200 } },
  { "id": "Q17", "title": "1차 전직", "type": "advance", "desc": "마을 전직관 카엘 앞에서 ↑ → 1차 전직", "hint": ["jump"], "reward": { "steel": 500, "items": [ { "group": "wpn10" } ] } },
  { "id": "Q18", "title": "새로운 기술", "type": "learn", "slot": "skill3", "desc": "K 스킬창에서 1차 스킬(D)과 패시브를 배우세요", "hint": ["skill", "skill3"], "reward": { "items": [ { "id": "pot_hp_m", "n": 5 } ] } },
  { "id": "Q19", "title": "광산의 지배자", "type": "kill", "mob": "mole_king", "n": 1, "desc": "녹슨 광산(Lv 10+) 끝의 철갑 두더지왕 처치 → 보상으로 첫 펫!", "hint": ["skill3", "jump"], "reward": { "steel": 2000, "exp": 200 } },
  // ---- 2026-12-12 (DIR-017) 2차 전직 · Lv 100 (DIR-018: 3차 → 2차 명칭 정정) ----
  // trial: 시련 보스 첫 처치(st.flags.trial2) · arrive: 시작될 때 '전용 퀘스트 도착' · letter: 도착할 때 서신(dialogs.letter) · doneBanner: 끝냈을 때 안내 · byJob: 직업별 내용(덮어쓰기)
  // DIR-019: 시련을 깼는데 메인 퀘스트가 앞(예: Q19)에 멈춰 있으면 전용 퀘스트까지 건너뛰고, 건너뛴 퀘스트 보상은 지급
  // advance tier: 그 단계 전직 · learnTier: 그 단계 스킬 하나 이상 배우기
  {"id": "Q20", "title": "강자의 자격", "type": "level", "n": 60, "desc": "하늘 신전에서 사냥해 Lv 60 달성 — 2차 전직의 첫 관문", "hint": [], "reward": {"steel": 5000, "items": [{"id": "pot_hp_xl", "n": 10}]}},
  {"id": "Q21", "title": "심연의 시련", "type": "trial", "flag": "trial2", "desc": "마을 원정대장 바르크 → 보스 원정 → '심연의 거신 바르노스' [시련] 첫 처치", "hint": ["jump"], "reward": {"steel": 20000, "items": [{"id": "pet_ticket", "n": 2}]}},
  {"id": "Q22", "title": "전용 퀘스트", "type": "kill", "arrive": true, "letter": "adv2", "doneBanner": {"title": "✅ 마지막 시험 통과!", "sub": "마을 전직관 카엘에게 돌아가 2차 전직", "lines": ["월드 지도(M) 또는 마을귀환서로 마을로"]}, "desc": "직업마다 다른 마지막 시험", "hint": [], "reward": {"steel": 15000}, "byJob": {"warrior": {"title": "군주의 증명", "type": "kill", "mob": "crystal_guardian", "n": 3, "desc": "[검사 전용] 수정 지하 동굴의 스페셜 몬스터 '수정 수호자' 3마리 처치 — 보호막을 정면으로 깨부숴라"}, "mage": {"title": "별의 연구", "type": "skillkill", "n": 60, "desc": "[법사 전용] 스킬로 몬스터 60마리 처치 — 별의 힘을 모아라"}, "archer": {"title": "하늘의 사냥꾼", "type": "kill", "mob": "crystal_sentry", "n": 40, "desc": "[궁수 전용] 날아다니는 '수정 파수꾼' 40마리 처치 — 공중의 적을 꿰뚫어라"}, "pirate": {"title": "폭풍의 항로", "type": "kill", "mob": "rift_spider", "n": 40, "desc": "[해적 전용] 땅 틈새의 '균열 거미' 40마리 처치 — 무리를 한 번에 쓸어라"}, "thief": {"title": "그림자 계약", "type": "kill", "mob": "burrow_worm", "n": 30, "desc": "[도적 전용] 지하 깊은 곳의 '지하 굴착 벌레' 30마리 처치 — 어둠 속에서 사냥하라"}}},
  {"id": "Q23", "title": "2차 전직", "type": "advance", "tier": 2, "desc": "마을 전직관 카엘 앞에서 ↑ → 2차 전직", "hint": ["jump"], "reward": {"steel": 30000, "items": [{"group": "wpn70"}]}},
  {"id": "Q24", "title": "위아래를 가르는 힘", "type": "learnTier", "tier": 2, "desc": "K 스킬창에서 2차 스킬을 배우고 원하는 키 칸에 놓으세요 (내 위·아래 층까지 공격)", "hint": ["skill"], "reward": {"items": [{"id": "pot_mp_xl", "n": 10}]}},
  {"id": "Q25", "title": "균열 너머로", "type": "map", "map": "field11", "desc": "수정 지하 동굴의 지하 깊은 곳 포털 → '균열의 심연'", "hint": [], "reward": {"steel": 20000}},
  {"id": "Q26", "title": "공허의 왕좌", "type": "kill", "mob": "void_commander", "n": 1, "desc": "공허의 왕좌(Lv 85+) 끝의 '공허 기사단장' 처치", "hint": [], "reward": {"steel": 80000, "items": [{"id": "pet_ticket", "n": 3}]}},
  {"id": "Q27", "title": "심연의 정점", "type": "level", "n": 100, "desc": "Lv 100 달성 — 전직관 카엘이 3차 전직의 부름을 보낸다", "hint": [], "reward": {"steel": 200000, "items": [{"id": "pet_ticket", "n": 5}]}},
  {"id": "Q28", "title": "성운의 시련", "type": "trial", "flag": "trial100", "arrive": true, "letter": "adv3call", "desc": "마을 원정대장 바르크 → 보스 원정 → '성운의 집행자 세라핀' [시련] 첫 처치 (Lv 100+)", "hint": [], "reward": {"steel": 60000, "items": [{"id": "pet_ticket", "n": 3}]}},
  {"id": "Q29", "title": "3차 전용 시험", "type": "kill", "arrive": true, "letter": "adv3", "doneBanner": {"title": "✅ 3차 시험 통과!", "sub": "마을 전직관 카엘에게 돌아가 3차 전직", "lines": ["월드 지도(M) 바로가기 또는 마을귀환서로 마을로"]}, "desc": "직업마다 다른 3차 시험", "hint": [], "reward": {"steel": 40000}, "byJob": {"warrior": {"title": "성검의 증명", "type": "kill", "mob": "star_warden", "n": 5, "desc": "[검사 전용] 별무리 부유섬의 스페셜 몬스터 '별의 수호병' 5마리 처치 — 별빛 보호막을 정면으로 베어라"}, "mage": {"title": "성운의 연구", "type": "skillkill", "n": 150, "desc": "[법사 전용] 스킬로 몬스터 150마리 처치 — 성운의 흐름을 몸으로 익혀라"}, "archer": {"title": "별을 쏘는 자", "type": "kill", "mob": "star_sprite", "n": 120, "desc": "[궁수 전용] 하늘을 떠도는 '별무리 정령' 120마리 처치"}, "pirate": {"title": "혜성 사냥", "type": "kill", "mob": "comet_hound", "n": 100, "desc": "[해적 전용] 무리 지어 달려드는 '혜성 사냥개' 100마리 처치"}, "thief": {"title": "그림자 속의 거인", "type": "kill", "mob": "nebula_golem", "n": 100, "desc": "[도적 전용] '성운 골렘' 100마리 처치 — 거인의 그림자에 숨어 급소를 노려라"}}},
  {"id": "Q30", "title": "3차 전직", "type": "advance", "tier": 3, "desc": "마을 전직관 카엘 앞에서 ↑ → 3차 전직", "hint": ["jump"], "reward": {"steel": 80000, "items": [{"group": "wpn110"}]}},
  {"id": "Q31", "title": "하이퍼의 각성", "type": "learnTier", "tier": 3, "desc": "K 스킬창에서 3차 스킬(키다운 · 설치 · 버프 · 하이퍼)을 배우고 F · G · R 칸에 놓으세요", "hint": ["skill"], "reward": {"items": [{"id": "pot_mp_xl", "n": 20}]}},
  {"id": "Q32", "title": "부서진 성좌로", "type": "map", "map": "field14", "desc": "별무리 부유섬 꼭대기 포털 → '부서진 성좌의 길' (Lv 115+)", "hint": [], "reward": {"steel": 60000}},
  {"id": "Q33", "title": "성운의 군주", "type": "kill", "mob": "nebula_sovereign", "n": 1, "desc": "성운의 핵(Lv 130+) 끝의 '성운의 군주 아스트라' 처치", "hint": [], "reward": {"steel": 300000, "items": [{"id": "pet_ticket", "n": 5}]}},
  {"id": "Q34", "title": "별의 끝에서", "type": "level", "n": 150, "desc": "만렙 Lv 150 달성 — 4차 전직은 다음 업데이트에서 열린다", "hint": [], "reward": {"steel": 500000, "items": [{"id": "pet_ticket", "n": 8}]}}
];
