# 계정 로그인(PC · 휴대폰 같은 진행) 켜는 방법 — 운영자용

> 2026-12-11 · DIR-015. 게임 쪽 코드는 완성되어 있고, **Firebase 프로젝트(무료)만 만들면** 켜집니다.
> 소요: 약 10분 · 비용 0원 (Spark 무료 요금제, 카드 등록 없음)

## 왜 Firebase인가
| 방법 | 비용 | 장점 | 단점 |
|---|---|---|---|
| **Firebase (선택)** | 0원 (하루 읽기 5만 · 쓰기 2만) | 구글 로그인 한 번, 서버 관리 없음, GitHub Pages에서 바로 동작 | 구글 계정으로 프로젝트 생성 필요 |
| Supabase | 0원 | SQL, 순위표 확장 쉬움 | 1주 미사용 시 일시정지 |
| 자체 서버 | 월 수천 원~ | 완전 통제 | 1인 · 1시간/일에 부적합 |
| 저장 코드 (지금) | 0원 | 이미 있음 | 매번 복사·붙여넣기 |

## 설정 순서 (상우 님이 하실 일)
1. https://console.firebase.google.com 접속 → **프로젝트 추가** → 이름 `blade-warriors` → (애널리틱스는 꺼도 됨) → 만들기
2. 프로젝트 첫 화면 **웹 앱 추가(</> 아이콘)** → 앱 이름 `blade-warriors` → 등록
   - 화면에 나오는 `firebaseConfig = { apiKey: ..., authDomain: ..., projectId: ..., appId: ... }` 를 **복사해서 Claude에게 붙여 주세요**
   - (이 값은 공개돼도 되는 값입니다. 비밀번호가 아니에요)
3. 왼쪽 메뉴 **Authentication** → 시작하기 → 로그인 방법 → **Google** 사용 설정 → 지원 이메일 선택 → 저장
4. Authentication → **설정 → 승인된 도메인** → 도메인 추가: `racoroco.github.io`
5. 왼쪽 메뉴 **Firestore Database** → 데이터베이스 만들기 → 위치 `asia-northeast3 (서울)` → **프로덕션 모드** → 만들기
6. Firestore → **규칙** 탭 → 아래 내용으로 바꾸고 **게시**

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // 로그인한 사람은 자기 저장(saves/자기ID)만 읽고 쓸 수 있다
    match /saves/{uid} {
      allow read: if request.auth != null && request.auth.uid == uid;
      allow write: if request.auth != null && request.auth.uid == uid
                   && request.resource.data.code.size() < 900000;
    }
  }
}
```

## Claude가 할 일 (설정값을 받은 뒤 5분)
- `src/data/cloud.js` 의 `firebase` 칸에 값 입력 → GitHub에 올림
- 확인: 메뉴(Esc) 또는 캐릭터 선택 화면 아래 **☁ 계정 로그인** → 구글로 로그인 → "클라우드에 처음 저장했습니다"

## 쓰는 법 (플레이어)
1. PC에서 ☁ 계정 로그인 → 구글 로그인 → 캐릭터가 클라우드에 저장됨
2. 휴대폰 앱에서 ☁ 계정 로그인 → 같은 구글 계정 → 캐릭터를 자동으로 받아옴
3. 이후 게임이 저장될 때마다 30초 안에 자동으로 클라우드에도 저장 (앱을 내리면 바로)
4. 두 기기의 저장이 다르면 "클라우드 저장 받기 / 이 기기 저장으로 덮어쓰기" 중에서 고름 (받기 전 기존 저장은 자동 백업)

## 주의
- 파일(index.html 더블클릭)로 연 게임에서는 로그인이 안 됩니다 → 웹 주소(https)로 접속
- 같은 시간에 두 기기에서 동시에 플레이하면 나중에 저장한 쪽이 이깁니다 (한 기기씩 플레이 권장)
- CrazyGames 진출 시에는 포털 자체 계정 저장(store.js의 crazygames)을 함께 씁니다
