// AI 없이 글만 보고 앱의 분야를 알아챈다. 분야마다 탭 구성·말투·색·움직임이 달라야 앱이 서로 다르게 보인다.
// 데모용 글이다. 실제 회사·팀·상표 이름은 쓰지 않는다.
// 분야별 기법(motions)은 그 분야 대표 앱들에서 흔히 보이는 인터랙션을 Tactile 기법으로 옮긴 것이다.
import type { IconName, Look, Persona, ShellMotion } from "@/lib/generated/scaffold";

type Tab = Record<string, unknown>;
/** broad: 여러 앱에 두루 나오는 말(동네·예약·채팅). 더 구체적인 분야가 없을 때만 고른다. */
/** look: 화면 모양. 없으면 흰 카드 */
export type Domain = { name: string; re: RegExp; persona: Persona; color: string; look?: Look; motions: ShellMotion[]; tabs: Tab[]; broad?: boolean };

/** 홈: 큰 숫자 하나, 주요 버튼, 아래 목록 */
const home = (metricLabel: string, metricValue: number, metricSuffix: string, ctaLabel: string, sectionLabel: string, items: string[], subtitle = ""): Tab => ({
  label: "홈", icon: "home", kind: "dashboard", title: "", subtitle, metricLabel, metricValue, metricSuffix, ctaLabel, sectionLabel, items,
});
const list = (label: string, icon: IconName, sectionLabel: string, items: string[], title = label): Tab => ({ label, icon, kind: "feed", title, sectionLabel, items });
const act = (label: string, icon: IconName, ctaLabel: string, sectionLabel: string, items: string[], title = label): Tab => ({ label, icon, kind: "action", title, ctaLabel, sectionLabel, items });
const me = (items: string[], label = "나", title = "내 정보"): Tab => ({ label, icon: "person", kind: "profile", title, items });

/** 글에 먼저 나온 분야가 이긴다. 넓은 말(예약·채팅)은 구체적인 분야가 없을 때만. */
export const DOMAINS: Domain[] = [
  {
    name: "식물", look: "photo", re: /식물|화분|가드닝|텃밭|다육|plant|garden/i, persona: "fluid", color: "#3F9D5B",
    motions: ["container-transform", "spring-toggle", "double-tap-like"],
    tabs: [
      home("오늘 물 줄 화분", 2, "개", "물 주기", "내 식물", ["몬스테라 · 오늘 물 주기", "스투키 · 5일 뒤", "바질 · 햇빛 필요", "새 잎이 났어요"]),
      list("도감", "search", "많이 키우는 식물", ["몬스테라", "고무나무", "다육이", "허브"]),
      list("일지", "list", "성장 일지", ["오늘 · 새 잎 1장", "지난주 · 분갈이", "지난달 · 처음 데려온 날", "사진 모아 보기"]),
      me(["물 주기 알림", "키우는 곳", "백업", "설정"]),
    ],
  },
  {
    name: "자동차", look: "bold", re: /자동차|차계부|주유|정비|세차|주차|전기차|충전소|\bcars?\b|\bparking\b/i, persona: "crisp", color: "#1D4ED8",
    motions: ["container-transform", "expandable-tile", "scrubbing-chart"],
    tabs: [
      home("이번 달 주유비", 184000, "원", "기록하기", "다가오는 관리", ["엔진오일 교체 · 800km 남음", "자동차 보험 갱신", "타이어 점검", "지난 정비 기록"]),
      list("기록", "list", "최근 기록", ["주유 52,000원", "세차 15,000원", "주차 6,000원", "정비 128,000원"]),
      act("예약", "calendar", "정비 예약", "무엇을 할까요?", ["엔진오일", "타이어", "세차", "점검"]),
      me(["내 차 정보", "알림", "보험 정보", "설정"]),
    ],
  },
  {
    name: "날씨", look: "photo", re: /날씨|미세먼지|기온|강수|weather/i, persona: "fluid", color: "#0284C7",
    motions: ["scrubbing-chart", "parallax-card", "rubber-band-refresh"],
    tabs: [
      home("지금 기온", 4, "°C", "새로 보기", "오늘", ["오후 3시 비 소식", "미세먼지 보통", "자외선 낮음", "내일은 더 추워요"]),
      list("주간", "calendar", "이번 주", ["월 · 맑음 6°", "화 · 흐림 3°", "수 · 비 5°", "목 · 맑음 7°"]),
      list("지역", "explore", "저장한 지역", ["우리 집", "회사", "부모님 댁", "여행지"]),
      me(["알림 시간", "단위", "위치 권한", "설정"]),
    ],
  },
  {
    name: "승부 예측", look: "bold", re: /승부|예측|스포츠|축구|야구|농구|배구|경기 결과|리그|e스포츠|sports|predict/i, persona: "bouncy", color: "#12B76A",
    motions: ["filter-chips", "rubber-band-refresh", "confetti-burst"],
    tabs: [
      home("내 적중률", 68, "%", "예측하기", "오늘의 경기", ["블루 FC vs 레드 유나이티드", "그린 시티 vs 화이트 스타즈", "마감 임박 3경기", "어제 경기 결과"]),
      list("경기", "calendar", "이번 주 경기", ["토 19:00 블루 FC vs 레드", "토 16:30 그린 vs 화이트", "일 14:00 오렌지 vs 블랙", "일 19:00 스카이 vs 썬더"]),
      list("순위", "chart", "이번 시즌 예측왕", ["1위 하늘 · 적중률 81%", "2위 바다 · 77%", "3위 나 · 68%", "친구 순위 보기"]),
      me(["내 예측 기록", "응원 팀 고르기", "경기 알림", "설정"]),
    ],
  },
  {
    name: "게임", look: "bold", re: /게임|퀘스트|레벨업|길드|\bgames?\b|\bquest/i, persona: "bouncy", color: "#7C3AED",
    motions: ["confetti-burst", "morphing-action-button", "fan-card-stack"],
    tabs: [
      home("오늘 얻은 보상", 1250, "코인", "퀘스트 시작", "오늘의 퀘스트", ["3판 이기기", "친구와 한 판", "새 캐릭터 체험", "출석 보상 받기"]),
      list("랭킹", "chart", "이번 주 랭킹", ["1위 번개손", "2위 밤하늘", "3위 나", "길드 랭킹"]),
      list("상점", "shopping", "오늘의 상품", ["새 스킨", "보석 묶음", "주간 패스", "한정 아이템"]),
      me(["내 캐릭터", "친구", "알림", "설정"]),
    ],
  },
  {
    name: "운동", look: "bold", re: /운동|헬스|러닝|달리기|요가|필라테스|홈트|스쿼트|fitness|workout|running/i, persona: "fluid", color: "#FF5A36",
    motions: ["swipe-action-row", "haptic-slider", "confetti-burst"],
    tabs: [
      home("이번 주 운동", 186, "분", "운동 시작", "오늘의 루틴", ["하체 30분", "가벼운 러닝 3km", "스트레칭 10분", "어제 기록 보기"]),
      list("루틴", "list", "내 루틴", ["아침 요가", "하체 집중", "상체 집중", "주말 러닝"]),
      list("기록", "chart", "최근 기록", ["오늘 · 하체 32분", "어제 · 러닝 4.2km", "그제 · 요가 20분", "이번 달 요약"]),
      me(["목표 정하기", "몸무게 기록", "운동 알림", "설정"]),
    ],
  },
  {
    name: "식단", look: "photo", re: /식단|다이어트|칼로리|영양(?!제)|단백질|\bdiet\b|\bmeals?\b/i, persona: "fluid", color: "#2BB673",
    motions: ["scrubbing-chart", "confetti-burst", "haptic-slider"],
    tabs: [
      home("오늘 먹은 칼로리", 1240, "kcal", "식사 기록", "오늘 먹은 것", ["아침 · 그릭 요거트", "점심 · 닭가슴살 샐러드", "간식 · 바나나", "저녁 기록하기"]),
      list("레시피", "explore", "오늘의 추천", ["두부 덮밥", "연어 포케", "현미 김밥", "단호박 수프"]),
      list("통계", "chart", "이번 주", ["평균 1,480kcal", "단백질 목표 달성 4일", "물 마시기", "지난주와 비교"]),
      me(["목표 칼로리", "알레르기 정보", "식사 알림", "설정"]),
    ],
  },
  {
    name: "반려동물", look: "photo", re: /반려|강아지|고양이|댕댕|냥이|펫|산책|애견|\bpets?\b|puppy|\bdogs?\b|\bcats?\b/i, persona: "fluid", color: "#F59E0B",
    motions: ["snap-carousel", "double-tap-like", "wheel-picker"],
    tabs: [
      home("이번 주 산책", 12, "km", "산책 시작", "오늘 할 일", ["저녁 산책 30분", "사료 주기", "심장사상충 약", "목욕한 지 9일"]),
      list("앨범", "favorite", "우리 아이 사진", ["오늘 공원에서", "새 장난감", "낮잠 자는 모습", "첫 산책 날"]),
      act("병원", "calendar", "예약하기", "진료 고르기", ["예방접종", "건강검진", "미용", "상담"]),
      me(["우리 아이 정보", "산책 기록", "알림", "설정"]),
    ],
  },
  {
    name: "여행", look: "photo", re: /여행|숙소|항공|투어|호텔|\btrip\b|travel|hotel/i, persona: "fluid", color: "#0EA5E9",
    motions: ["filter-chips", "snap-carousel", "parallax-card", "container-transform"],
    tabs: [
      home("다음 여행까지", 12, "일", "일정 짜기", "추천 여행지", ["바다가 보이는 섬", "단풍 드는 산길", "작은 항구 마을", "온천 마을 1박"]),
      list("일정", "calendar", "내 여행 일정", ["1일차 · 도착, 시장 구경", "2일차 · 섬 한 바퀴", "3일차 · 카페, 돌아오기", "준비물 목록"]),
      list("저장", "favorite", "가고 싶은 곳", ["노을 전망대", "바닷가 숙소", "골목 식당", "산책 코스"]),
      me(["예약 내역", "함께 가는 사람", "알림", "설정"]),
    ],
  },
  {
    name: "독서", re: /독서|읽은 책|책 기록|북클럽|서평|reading|book/i, persona: "fluid", color: "#8B5E3C",
    motions: ["snap-carousel", "context-menu", "reorder-list"],
    tabs: [
      home("올해 읽은 책", 14, "권", "읽기 기록", "읽고 있는 책", ["바다의 시간 · 64%", "작은 습관의 힘 · 30%", "밤의 도서관 · 다 읽음", "다음에 읽을 책"]),
      list("서재", "list", "내 서재", ["읽고 있는 책", "다 읽은 책", "읽고 싶은 책", "밑줄 모음"]),
      list("모임", "chat", "북클럽", ["이번 달 함께 읽기", "새 감상글", "모임 일정", "추천 도서"]),
      me(["독서 목표", "읽기 알림", "기록 내보내기", "설정"]),
    ],
  },
  {
    name: "음악", look: "photo", re: /음악|노래|플레이리스트|팟캐스트|music|podcast|playlist/i, persona: "fluid", color: "#E11D48",
    motions: ["snap-carousel", "reorder-list", "double-tap-like"],
    tabs: [
      list("홈", "home", "오늘의 추천", ["출근길에 듣는 노래", "비 오는 날", "집중할 때", "새로 나온 앨범"], ""),
      list("둘러보기", "explore", "분위기별", ["잔잔한", "신나는", "새벽 감성", "운동할 때"]),
      list("보관함", "play", "내 재생 목록", ["좋아요 한 곡", "최근 들은 곡", "자기 전에", "드라이브"]),
      me(["듣기 기록", "음질 설정", "알림", "설정"]),
    ],
  },
  {
    name: "영상", look: "photo", re: /영상|드라마|영화|동영상|ott|video|movie/i, persona: "fluid", color: "#F43F5E",
    motions: ["skeleton-shimmer", "snap-carousel", "context-menu"],
    tabs: [
      list("홈", "home", "지금 많이 보는", ["새벽의 추적자", "우리 동네 요리왕", "바다 건너 일주일", "이어 보기"], ""),
      list("찾기", "search", "장르", ["드라마", "예능", "다큐", "애니메이션"]),
      list("보관함", "play", "저장한 영상", ["나중에 볼 영상", "이어 보기", "다 본 영상", "받은 영상"]),
      me(["시청 기록", "자막 설정", "알림", "설정"]),
    ],
  },
  {
    name: "뉴스", look: "bold", re: /뉴스|매거진|소식지|news|magazine/i, persona: "fluid", color: "#1F2937",
    motions: ["snap-carousel", "context-menu", "skeleton-shimmer"],
    tabs: [
      list("오늘", "home", "주요 소식", ["오늘 아침 꼭 볼 소식", "날씨와 교통", "경제 한눈에", "주말에 읽을 글"], ""),
      list("분야", "list", "분야별", ["경제", "사회", "기술", "문화"]),
      list("저장", "favorite", "나중에 읽기", ["저장한 기사", "읽던 기사", "구독한 기자", "뉴스레터"]),
      me(["관심 분야", "글자 크기", "알림", "설정"]),
    ],
  },
  {
    name: "중고거래", look: "photo", re: /중고|사고파|나눔|직거래|되팔|secondhand/i, persona: "bouncy", color: "#FF7A1A",
    motions: ["container-transform", "rubber-band-refresh", "double-tap-like"],
    tabs: [
      home("이번 달 거래", 3, "건", "판매하기", "내 근처 새 물건", ["자전거 팝니다", "유아 의자 나눔", "캠핑 의자 2개", "전자레인지"], "우리 동네"),
      list("거래", "shopping", "새로 올라온 물건", ["원목 책상", "운동화 260", "보드게임 묶음", "무료 나눔"]),
      list("채팅", "chat", "최근 대화", ["책상 거래 · 방금", "자전거 문의 · 10분 전", "나눔 받기 · 어제", "거래 후기 남기기"]),
      me(["판매 내역", "구매 내역", "관심 목록", "설정"]),
    ],
  },
  {
    name: "데이팅", look: "photo", re: /소개팅|데이팅|매칭|연애|이상형|dating|\bmatch/i, persona: "bouncy", color: "#F04452",
    motions: ["swipe-card-deck", "double-tap-like", "stacked-card-modal"],
    tabs: [
      list("추천", "favorite", "오늘의 추천", ["하늘 · 28 · 산책 좋아함", "도윤 · 30 · 요리", "서연 · 27 · 전시", "새 추천 받기"]),
      list("매칭", "chat", "서로 좋아요", ["지민 · 방금 매칭", "하은 · 메시지 1", "준호 · 어제", "보낸 좋아요"]),
      me(["내 프로필", "이상형 설정", "알림", "설정"]),
    ],
  },
  {
    name: "쇼핑", look: "photo", re: /쇼핑|상품|장바구니|커머스|\bshop|\bstore\b/i, persona: "bouncy", color: "#FF3D6E",
    motions: ["filter-chips", "pinch-zoom", "floating-pill"],
    tabs: [
      home("장바구니", 2, "개", "주문하기", "오늘의 특가", ["겨울 니트 30%", "새로 들어온 운동화", "많이 찾는 가방", "다시 사기 추천"]),
      list("카테고리", "list", "둘러보기", ["상의", "하의", "신발", "가방"]),
      list("찜", "favorite", "찜한 상품", ["가격 내려간 상품", "최근 찜", "품절 임박", "오래된 찜"]),
      me(["주문 내역", "배송지 관리", "쿠폰", "설정"]),
    ],
  },
  {
    name: "주문", re: /배달|식당|카페|커피|메뉴|음식|반찬|도시락|\bfood\b|\bcafe\b|coffee/i, persona: "bouncy", color: "#00A661",
    motions: ["haptic-slider", "floating-pill", "confetti-burst"],
    tabs: [
      home("이번 달 주문", 4, "번", "주문하기", "오늘의 추천", ["오늘의 추천 메뉴", "자주 시킨 메뉴", "새로 나온 메뉴", "지난 주문 다시 하기"]),
      list("메뉴", "shopping", "많이 찾는 메뉴", ["대표 메뉴", "세트 메뉴", "사이드", "음료"]),
      list("주문", "list", "주문 내역", ["주문 접수 · 조리 중", "어제 · 배달 완료", "지난주 · 포장", "영수증 보기"]),
      me(["쿠폰", "주소 관리", "알림", "설정"]),
    ],
  },
  {
    name: "가계부", re: /가계부|지출|예산|소비|용돈|budget|expense/i, persona: "crisp", color: "#0FA968",
    motions: ["skeleton-shimmer", "scrubbing-chart", "swipe-action-row", "undo-snackbar"],
    tabs: [
      home("이번 달 지출", 842000, "원", "내역 추가", "최근 지출", ["장보기 54,000원", "관리비 182,000원", "외식 38,000원", "통신비 65,000원"]),
      list("내역", "wallet", "이번 달", ["식비", "교통", "생활", "여가"]),
      list("통계", "chart", "분석", ["지난달보다 12% 적게", "가장 많이 쓴 날", "식비 비중", "예산 남은 금액"]),
      me(["예산 정하기", "카드 연결", "알림", "설정"]),
    ],
  },
  {
    name: "투자", look: "bold", re: /주식|투자|코인|증권|펀드|배당|invest|stock/i, persona: "crisp", color: "#F04452",
    motions: ["scrubbing-chart", "sticky-tab-sync", "morphing-action-button"],
    tabs: [
      home("내 투자 금액", 5230000, "원", "사기", "관심 종목", ["가상전자 +1.2%", "미래에너지 -0.8%", "하늘바이오 +3.4%", "배당 모음"]),
      list("발견", "explore", "오늘 많이 본", ["거래 많은 종목", "급등 종목", "새로 상장", "테마 모음"]),
      list("내역", "list", "거래 내역", ["가상전자 3주 구매", "배당금 입금", "미래에너지 판매", "입금"]),
      me(["계좌 관리", "보안 설정", "알림", "설정"]),
    ],
  },
  {
    name: "송금", re: /송금|이체|은행|계좌|잔액|지갑|bank|wallet|transfer/i, persona: "crisp", color: "#3182F6",
    motions: ["tactile-keypad", "morphing-action-button", "skeleton-shimmer"],
    tabs: [
      home("내 잔액", 1284500, "원", "송금하기", "최근 내역", ["카페 결제 6,500원", "월급 입금", "친구에게 송금", "장보기 42,800원"]),
      list("내역", "wallet", "이번 달", ["월급 입금", "카페 결제", "교통비", "적금 이체"]),
      me(["계좌 관리", "보안 설정", "알림", "고객센터"], "전체", "전체"),
    ],
  },
  {
    name: "할 일", re: /할 ?일|투두|todo|업무|협업|프로젝트|생산성|체크리스트|\btasks?\b/i, persona: "crisp", color: "#2563EB",
    motions: ["swipe-action-row", "undo-snackbar", "magnetic-fab", "reorder-list"],
    tabs: [
      home("오늘 남은 일", 5, "개", "할 일 추가", "오늘", ["기획서 마무리", "3시 회의 준비", "답장 보내기", "운동 30분"]),
      list("프로젝트", "list", "진행 중", ["새 앱 출시", "디자인 정리", "분기 보고서", "개인 공부"]),
      list("캘린더", "calendar", "이번 주", ["월 · 팀 회의", "수 · 마감", "목 · 리뷰", "금 · 회고"]),
      me(["완료한 일", "알림 시간", "함께 쓰는 사람", "설정"]),
    ],
  },
  {
    name: "공부", look: "bold", re: /공부|학습|강의|단어|퀴즈|시험|수능|자격증|영어|study|learn|quiz/i, persona: "fluid", color: "#4F46E5",
    motions: ["confetti-burst", "shake-field", "scrubbing-chart"],
    tabs: [
      home("연속 학습", 7, "일째", "학습 시작", "오늘 할 일", ["단어 20개", "듣기 10분", "어제 틀린 문제", "주간 퀴즈"]),
      list("강의", "play", "듣는 중", ["기초 문법 12강", "회화 실전 4강", "시험 대비 모의고사", "새 강의"]),
      list("오답", "list", "다시 볼 문제", ["어제 틀린 5문제", "자주 틀리는 유형", "북마크한 문제", "복습 완료"]),
      me(["목표 시험", "학습 알림", "기록", "설정"]),
    ],
  },
  {
    name: "일기", re: /일기|다이어리|습관|루틴|감정|마음|journal|habit|diary/i, persona: "fluid", color: "#A78BFA",
    motions: ["fan-card-stack", "scrubbing-chart", "undo-snackbar"],
    tabs: [
      home("연속 기록", 12, "일째", "오늘 쓰기", "최근 기록", ["오늘 · 맑음, 조금 설렘", "어제 · 산책이 좋았다", "그제 · 바빴던 하루", "지난달 돌아보기"]),
      list("기분", "chart", "이번 주 기분", ["좋음 4일", "보통 2일", "지침 1일", "기분 달력"]),
      me(["잠금 설정", "알림 시간", "백업", "설정"]),
    ],
  },
  {
    name: "육아", re: /육아|아기|이유식|수유|기저귀|어린이집|baby|parenting/i, persona: "fluid", color: "#F472B6",
    motions: ["spring-toggle", "snap-carousel", "scrubbing-chart"],
    tabs: [
      home("오늘 수유", 6, "회", "기록하기", "오늘", ["07:10 수유 120ml", "09:30 낮잠 1시간", "11:00 이유식", "기저귀 4번"]),
      list("성장", "chart", "성장 기록", ["키 68cm", "몸무게 7.8kg", "첫 뒤집기", "예방접종 일정"]),
      list("앨범", "favorite", "추억", ["오늘의 사진", "100일 기념", "처음 웃은 날", "가족 앨범"]),
      me(["아이 정보", "함께 기록하는 가족", "알림", "설정"]),
    ],
  },
  {
    name: "집 구하기", look: "photo", re: /부동산|매물|전세|월세|원룸 구|방 구하|집 구하|자취방|아파트|이사|real estate/i, persona: "crisp", color: "#0F766E",
    motions: ["filter-chips", "pinch-zoom", "snap-carousel"],
    tabs: [
      home("관심 매물", 6, "개", "매물 찾기", "새로 나온 매물", ["역 5분 원룸 · 월세", "남향 투룸 · 전세", "신축 오피스텔", "반려동물 가능"]),
      list("지도", "explore", "내 주변", ["가까운 매물", "학교 근처", "공원 근처", "새로 나온 매물"]),
      list("찜", "favorite", "찜한 매물", ["최근 찜", "가격 내린 매물", "방문 예약", "비교하기"]),
      me(["원하는 조건", "방문 일정", "알림", "설정"]),
    ],
  },
  {
    name: "건강", re: /건강|혈압|혈당|걸음|병원 기록|\bhealth/i, persona: "fluid", color: "#14B8A6",
    motions: ["scrubbing-chart", "skeleton-shimmer", "spring-toggle"],
    tabs: [
      home("오늘 걸음", 6420, "보", "기록하기", "오늘의 건강", ["수면 7시간 10분", "물 5잔", "아침 약 먹기", "저녁 혈압 재기"]),
      list("기록", "chart", "이번 주", ["평균 수면 6.8시간", "걸음 목표 4일 달성", "혈압 기록", "체중 변화"]),
      me(["복약 알림", "건강 목표", "기록 내보내기", "설정"]),
    ],
  },
  {
    name: "공연", look: "photo", re: /공연|전시|콘서트|티켓|뮤지컬|페스티벌|ticket|concert/i, persona: "fluid", color: "#DB2777",
    motions: ["pinch-zoom", "filter-chips", "floating-pill"],
    tabs: [
      home("이번 달 관람", 2, "편", "예매하기", "곧 열리는 공연", ["겨울밤 재즈 콘서트", "빛의 정원 전시", "창작 뮤지컬 새벽", "주말 페스티벌"]),
      list("공연", "play", "장르별", ["콘서트", "뮤지컬", "전시", "연극"]),
      list("티켓", "list", "내 티켓", ["12월 20일 재즈 콘서트", "1월 4일 전시", "지난 관람", "취소 내역"]),
      me(["관심 공연", "좌석 알림", "결제 수단", "설정"]),
    ],
  },
  {
    name: "요리", look: "photo", re: /레시피|요리|집밥|자취 요리|냉장고 파먹기|밀키트|\brecipes?\b|\bcook/i, persona: "fluid", color: "#E8590C",
    motions: ["snap-carousel", "wheel-picker", "sticky-tab-sync"],
    tabs: [
      home("이번 주 만든 요리", 4, "개", "레시피 찾기", "오늘 뭐 먹지", ["김치볶음밥 · 15분", "된장찌개 · 20분", "계란말이 · 10분", "냉장고 재료로 만들기"]),
      list("레시피", "search", "인기 레시피", ["간장 계란밥", "토마토 파스타", "닭가슴살 샐러드", "떡볶이"]),
      list("저장", "favorite", "저장한 레시피", ["주말 브런치", "도시락 반찬", "손님 초대 상차림"]),
      me(["냉장고 재료", "장보기 목록", "알림", "설정"]),
    ],
  },
  {
    name: "맛집", look: "photo", re: /맛집|별점|미식|노포|핫플|\brestaurants?\b/i, persona: "bouncy", color: "#F03E3E",
    motions: ["wheel-picker", "floating-pill", "filter-chips"],
    tabs: [
      home("가 본 맛집", 37, "곳", "후기 쓰기", "요즘 뜨는 곳", ["골목 국숫집 · 4.8", "바다 앞 횟집 · 4.6", "새로 연 빵집 · 4.7", "오래된 중국집 · 4.5"]),
      list("지도", "explore", "내 주변", ["걸어서 5분 · 칼국수", "걸어서 8분 · 돈가스", "걸어서 12분 · 카페"]),
      list("저장", "favorite", "가고 싶은 곳", ["주말 브런치 카페", "기념일 식당", "혼밥하기 좋은 곳"]),
      me(["내 후기", "가 본 곳", "알림", "설정"]),
    ],
  },
  {
    name: "장보기", re: /장보기|마트|식료품|편의점|새벽 배송|\bgrocer/i, persona: "crisp", color: "#2F9E44",
    motions: ["floating-pill", "haptic-slider", "swipe-action-row"],
    tabs: [
      home("장바구니", 8, "개", "주문하기", "자주 사는 것", ["우유 1L", "계란 10구", "두부", "바나나"]),
      list("상품", "shopping", "오늘의 특가", ["사과 1.5kg", "닭가슴살 1kg", "생수 2L 6개", "양파 3kg"]),
      list("주문", "list", "주문 내역", ["오늘 · 배송 중", "지난주 · 받음", "지난달 · 받음"]),
      me(["배송지", "결제 수단", "알림", "설정"]),
    ],
  },
  {
    name: "패션", look: "photo", re: /패션|코디|옷장|스타일링|오오티디|ootd|\boutfits?\b|\bfashion\b/i, persona: "bouncy", color: "#C2255C",
    motions: ["pinch-zoom", "sticky-tab-sync", "double-tap-like"],
    tabs: [
      home("내 옷장", 64, "벌", "코디하기", "오늘의 코디", ["니트 + 슬랙스", "셔츠 + 청바지", "코트 + 머플러", "운동화 코디"]),
      list("둘러보기", "explore", "요즘 인기", ["겨울 아우터", "출근룩", "데이트룩", "캐주얼"]),
      list("저장", "favorite", "저장한 코디", ["주말 나들이", "면접 복장", "여행 코디"]),
      me(["내 사이즈", "옷장 정리", "알림", "설정"]),
    ],
  },
  {
    name: "뷰티", look: "photo", re: /뷰티|화장품|메이크업|스킨케어|피부|향수|\bbeauty\b|\bmakeup\b|skincare/i, persona: "fluid", color: "#D6336C",
    motions: ["filter-chips", "spring-toggle", "pinch-zoom"],
    tabs: [
      home("오늘 피부 점수", 82, "점", "기록하기", "내 루틴", ["아침 · 토너 → 크림", "저녁 · 클렌징 → 세럼", "주 2회 · 팩", "선크림 잊지 않기"]),
      list("제품", "shopping", "많이 찾는 제품", ["수분 크림", "선크림", "클렌징 오일", "립밤"]),
      list("후기", "chat", "새 후기", ["건성 피부 크림 후기", "여름 선크림 비교", "향수 추천"]),
      me(["피부 타입", "쓰는 제품", "알림", "설정"]),
    ],
  },
  {
    name: "인테리어", look: "photo", re: /인테리어|가구|집 꾸미기|홈스타일링|방 꾸미기|\binterior\b|\bfurniture\b/i, persona: "fluid", color: "#A9733A",
    motions: ["pinch-zoom", "double-tap-like", "parallax-card"],
    tabs: [
      home("저장한 집 사진", 128, "장", "사진 올리기", "오늘의 집", ["원룸 수납 아이디어", "따뜻한 거실 조명", "작은 베란다 정원", "책상 꾸미기"]),
      list("둘러보기", "explore", "공간별", ["거실", "침실", "주방", "작업실"]),
      list("가구", "shopping", "인기 가구", ["원목 책상", "패브릭 소파", "수납 선반", "스탠드 조명"]),
      me(["내 집 사진", "저장", "알림", "설정"]),
    ],
  },
  {
    name: "집안일", re: /청소|세탁|빨래|수리|집안일|가사 도우미|방역|\bcleaning\b|\blaundry\b/i, persona: "crisp", color: "#1C7ED6",
    motions: ["wheel-picker", "filter-chips", "floating-pill"],
    tabs: [
      home("다가오는 방문", 1, "건", "예약하기", "자주 찾는 서비스", ["집 청소 · 3시간", "에어컨 청소", "이불 빨래", "수전 수리"]),
      act("예약", "calendar", "예약하기", "어떤 서비스인가요?", ["청소", "세탁", "수리", "정리 수납"]),
      list("내역", "list", "지난 서비스", ["11월 · 집 청소", "10월 · 에어컨 청소", "9월 · 수전 수리"]),
      me(["주소", "결제 수단", "알림", "설정"]),
    ],
  },
  {
    name: "웹툰", look: "photo", re: /웹툰|만화|웹소설|연재|\bcomics?\b|webtoon/i, persona: "fluid", color: "#40C057",
    motions: ["scrollytelling-bento", "skeleton-shimmer", "snap-carousel"],
    tabs: [
      list("홈", "home", "오늘 올라온 작품", ["하늘 정원 · 52화", "바다의 기사 · 108화", "작은 마법사 · 17화", "도시 탐정 · 64화"], ""),
      list("요일", "calendar", "요일별 연재", ["월요일", "화요일", "수요일", "목요일"]),
      list("보관함", "favorite", "보던 작품", ["하늘 정원 · 51화까지", "도시 탐정 · 63화까지"]),
      me(["알림", "다운로드", "쿠키", "설정"]),
    ],
  },
  {
    name: "사진", look: "photo", re: /카메라|사진 편집|보정|앨범|사진첩|포토|필름 카메라|\bphotos?\b|\bcamera\b/i, persona: "fluid", color: "#495057",
    motions: ["pinch-zoom", "context-menu", "snap-carousel"],
    tabs: [
      home("이번 달 사진", 342, "장", "사진 찍기", "최근 앨범", ["주말 바다", "가족 저녁", "고양이", "출근길 하늘"]),
      list("앨범", "list", "내 앨범", ["여행", "음식", "사람", "풍경"]),
      list("추억", "favorite", "1년 전 오늘", ["작년 겨울 눈", "생일 파티", "첫 캠핑"]),
      me(["백업", "공유 앨범", "저장 공간", "설정"]),
    ],
  },
  {
    name: "지도", re: /지도|길찾기|내비|위치 공유|\bmaps?\b|\bnavigation\b/i, persona: "crisp", color: "#0B7285",
    motions: ["container-transform", "floating-pill", "expandable-tile"],
    tabs: [
      home("오늘 이동", 12, "km", "길찾기", "자주 가는 곳", ["집", "회사", "헬스장", "단골 카페"]),
      list("주변", "explore", "내 주변", ["주유소", "약국", "편의점", "주차장"]),
      list("저장", "favorite", "저장한 곳", ["가 보고 싶은 곳", "주말 산책 길", "맛있는 빵집"]),
      me(["위치 기록", "음성 안내", "알림", "설정"]),
    ],
  },
  {
    name: "대중교통", look: "bold", re: /버스|지하철|대중교통|환승|도착 정보|\btransit\b|\bsubway\b|\bbus\b/i, persona: "crisp", color: "#3B5BDB",
    motions: ["gooey-segmented", "rubber-band-refresh", "floating-pill"],
    tabs: [
      home("다음 버스", 3, "분", "길찾기", "즐겨 찾는 정류장", ["시청 앞 · 3분 · 7분", "역 1번 출구 · 5분", "학교 정문 · 12분", "집 앞 · 곧 도착"]),
      list("노선", "list", "자주 타는 노선", ["간선 101", "지선 7012", "2호선 강변 방면", "광역 9401"]),
      list("알림", "notifications", "하차 알림", ["시청역에서 알려 주기", "막차 알림"]),
      me(["교통카드", "알림", "자주 가는 곳", "설정"]),
    ],
  },
  {
    name: "이동", look: "bold", re: /택시|카풀|킥보드|공유 자전거|대리운전|탈것|\btaxi\b|\bride\b/i, persona: "bouncy", color: "#F59F00",
    motions: ["haptic-slider", "floating-pill", "morphing-action-button"],
    tabs: [
      home("이번 달 이동", 14, "번", "호출하기", "자주 가는 곳", ["집 → 회사", "회사 → 헬스장", "역 → 집", "공항"]),
      act("호출", "explore", "호출하기", "어떻게 갈까요?", ["일반", "큰 차", "조용히 가기", "반려동물 동승"]),
      list("기록", "list", "이동 기록", ["어제 · 8,400원", "지난주 · 12,100원", "지난주 · 6,800원"]),
      me(["결제 수단", "쿠폰", "알림", "설정"]),
    ],
  },
  {
    name: "아웃도어", look: "photo", re: /캠핑|등산|낚시|트레킹|라이딩|자전거|백패킹|\bcamping\b|\bhiking\b|\bfishing\b/i, persona: "fluid", color: "#5C940D",
    motions: ["scrubbing-chart", "parallax-card", "snap-carousel"],
    tabs: [
      home("올해 오른 산", 9, "곳", "기록 시작", "다가오는 계획", ["토요일 · 북한산 둘레길", "다음 달 · 계곡 캠핑", "봄 · 섬 트레킹", "장비 점검"]),
      list("코스", "explore", "추천 코스", ["초보 3km 숲길", "능선 7km", "해안 둘레길", "야경 명소"]),
      list("기록", "chart", "지난 기록", ["11월 · 8.2km", "10월 · 12.5km", "9월 · 5.1km"]),
      me(["장비 목록", "안전 알림", "백업", "설정"]),
    ],
  },
  {
    name: "골프", look: "bold", re: /골프|라운딩|스크린 골프|\bgolf\b/i, persona: "crisp", color: "#2B8A3E",
    motions: ["wheel-picker", "haptic-slider", "scrubbing-chart"],
    tabs: [
      home("평균 타수", 92, "타", "스코어 적기", "최근 라운딩", ["11월 · 89타", "10월 · 94타", "9월 · 91타", "연습장 기록"]),
      act("예약", "calendar", "예약하기", "시간대", ["오전", "오후", "야간"]),
      list("기록", "chart", "홀별 기록", ["드라이버 평균 210m", "퍼팅 평균 1.9번", "파 세이브 42%"]),
      me(["핸디캡", "동반자", "알림", "설정"]),
    ],
  },
  {
    name: "명상·수면", look: "photo", re: /명상|수면|숙면|잠들|호흡|마음 챙김|백색 소음|\bmeditat|\bsleep\b|mindful/i, persona: "fluid", color: "#5F3DC4",
    motions: ["wheel-picker", "spring-toggle", "scrubbing-chart"],
    tabs: [
      home("어젯밤 잠", 7, "시간", "시작하기", "오늘의 명상", ["호흡 5분", "잠들기 전 10분", "아침 깨우기", "빗소리"]),
      list("소리", "play", "잠드는 소리", ["빗소리", "파도", "모닥불", "숲속 새소리"]),
      list("기록", "chart", "수면 기록", ["월 · 6시간 40분", "화 · 7시간 10분", "수 · 5시간 50분"]),
      me(["잠들 시간 알림", "알람", "기록 백업", "설정"]),
    ],
  },
  {
    name: "운세", look: "photo", re: /운세|타로|사주|별자리|점성술|해몽|꿈.{0,3}해석|궁합|horoscope|tarot/i, persona: "fluid", color: "#7048E8",
    motions: ["fan-card-stack", "onboarding-intro", "confetti-burst"],
    tabs: [
      home("오늘의 운", 87, "점", "카드 뽑기", "오늘의 한 줄", ["작은 행운이 찾아와요", "연락 오는 사람이 있어요", "지출은 조금 아껴요", "저녁엔 쉬어요"]),
      act("타로", "favorite", "카드 뽑기", "무엇이 궁금한가요?", ["오늘", "연애", "일", "돈"]),
      list("기록", "list", "지난 결과", ["어제 · 맑음", "그제 · 조금 흐림", "지난주 · 좋음"]),
      me(["내 생일", "알림", "기록", "설정"]),
    ],
  },
  {
    name: "약 챙기기", re: /복약|약 먹|약 알림|영양제|비타민|처방|\bpills?\b|medication/i, persona: "crisp", color: "#0CA678",
    motions: ["spring-toggle", "undo-snackbar", "wheel-picker"],
    tabs: [
      home("오늘 남은 약", 2, "번", "먹었어요", "오늘", ["아침 · 비타민", "점심 · 유산균", "저녁 · 혈압약", "자기 전 · 마그네슘"]),
      list("약통", "list", "먹는 약", ["비타민 D", "유산균", "혈압약", "오메가3"]),
      list("기록", "calendar", "이번 주", ["월 · 모두 먹음", "화 · 1번 놓침", "수 · 모두 먹음"]),
      me(["알림 시간", "가족과 공유", "백업", "설정"]),
    ],
  },
  {
    name: "취업", re: /취업|채용|구인|구직|이력서|면접|알바|아르바이트|\bjobs?\b|\bresume\b|\bhiring\b/i, persona: "crisp", color: "#1971C2",
    motions: ["filter-chips", "morphing-action-button", "swipe-action-row"],
    tabs: [
      home("지원한 곳", 6, "곳", "공고 찾기", "마감 임박", ["디자이너 · D-2", "주말 카페 알바 · D-1", "사무 보조 · D-5", "물류 단기 · 오늘"]),
      list("공고", "search", "추천 공고", ["신입 개발자", "카페 바리스타", "편의점 야간", "학원 보조 강사"]),
      list("지원", "list", "지원 현황", ["서류 합격 1", "면접 예정 1", "결과 대기 4"]),
      me(["이력서", "자기소개서", "알림", "설정"]),
    ],
  },
  {
    name: "팬덤", look: "bold", re: /아이돌|팬덤|팬클럽|덕질|굿즈|최애|응원봉|\bfandom\b|\bidols?\b/i, persona: "bouncy", color: "#E64980",
    motions: ["gooey-segmented", "double-tap-like", "snap-carousel"],
    tabs: [
      home("응원한 날", 312, "일", "응원하기", "오늘의 소식", ["새 앨범 사진 공개", "라디오 출연 오늘 밤", "팬 사인회 신청 마감", "생일 카페 지도"]),
      list("일정", "calendar", "이번 주", ["화 · 음악 방송", "목 · 라디오", "토 · 콘서트"]),
      list("굿즈", "shopping", "새 굿즈", ["응원봉 2세대", "포토 카드 세트", "시즌 그리팅"]),
      me(["내 최애", "알림", "모은 카드", "설정"]),
    ],
  },
  {
    name: "학교·학원", re: /학교|학원|알림장|가정통신문|출결|숙제|학부모|\bschool\b|\bacademy\b/i, persona: "crisp", color: "#1098AD",
    motions: ["expandable-tile", "spring-toggle", "coach-mark"],
    tabs: [
      home("이번 주 숙제", 3, "개", "확인하기", "새 알림장", ["금요일 체험 학습 안내", "수학 익힘책 24쪽", "준비물 · 색연필", "상담 주간 신청"]),
      list("알림장", "notifications", "지난 알림", ["급식 메뉴", "방과 후 수업", "학원 시간 변경"]),
      list("일정", "calendar", "학사 일정", ["12월 22일 · 방학식", "1월 2일 · 개학", "1월 10일 · 상담"]),
      me(["자녀 정보", "알림", "선생님께 연락", "설정"]),
    ],
  },
  {
    name: "일정", re: /일정|캘린더|스케줄|달력|약속 잡|\bcalendar\b|\bschedul/i, persona: "crisp", color: "#4263EB",
    motions: ["reorder-list", "gooey-segmented", "wheel-picker"],
    tabs: [
      home("오늘 일정", 4, "개", "일정 추가", "오늘", ["10:00 회의", "12:30 점심 약속", "15:00 치과", "19:00 운동"]),
      list("이번 주", "calendar", "다가오는 일정", ["화 · 팀 저녁", "목 · 친구 생일", "토 · 이사 돕기"]),
      list("할 일", "list", "일정에 묶인 할 일", ["발표 자료", "선물 사기", "박스 구하기"]),
      me(["캘린더 연결", "알림", "공휴일", "설정"]),
    ],
  },
  {
    name: "근태", re: /출퇴근|근태|연차|휴가 신청|사내|급여 명세|\battendance\b/i, persona: "crisp", color: "#364FC7",
    motions: ["morphing-action-button", "tactile-keypad", "expandable-tile"],
    tabs: [
      home("이번 주 근무", 32, "시간", "출근하기", "오늘", ["09:02 출근", "점심 12:00–13:00", "남은 연차 8일", "급여일 D-5"]),
      act("신청", "calendar", "신청하기", "무엇을 신청할까요?", ["연차", "반차", "외근", "재택"]),
      list("공지", "notifications", "사내 공지", ["연말 행사 안내", "보안 교육", "건강 검진"]),
      me(["내 정보", "급여 명세", "알림", "설정"]),
    ],
  },
  {
    name: "보험", re: /보험|보장|보험금|청구|\binsurance\b/i, persona: "crisp", color: "#1864AB",
    motions: ["onboarding-intro", "expandable-tile", "morphing-action-button", "skeleton-shimmer"],
    tabs: [
      home("가입한 보험", 3, "개", "보험금 청구", "내 보험", ["실손 보험 · 매달 1일", "자동차 보험 · 3월 갱신", "여행자 보험 · 끝남"]),
      act("청구", "wallet", "청구하기", "어떤 일이 있었나요?", ["병원 진료", "약 처방", "사고", "기타"]),
      list("내역", "list", "청구 내역", ["11월 · 23,000원 받음", "9월 · 58,000원 받음"]),
      me(["보장 분석", "서류 보관", "알림", "설정"]),
    ],
  },
  {
    name: "포인트", look: "bold", re: /포인트|적립|쿠폰|멤버십|스탬프|리워드|\bcoupons?\b|\brewards?\b|membership/i, persona: "bouncy", color: "#F76707",
    motions: ["confetti-burst", "morphing-action-button", "scrubbing-chart"],
    tabs: [
      home("내 포인트", 12450, "P", "적립하기", "받을 수 있는 혜택", ["출석 체크 10P", "친구 초대 500P", "후기 쓰기 100P", "생일 쿠폰"]),
      list("쿠폰", "wallet", "쓸 수 있는 쿠폰", ["음료 1잔", "3,000원 할인", "무료 배송"]),
      list("내역", "list", "적립 내역", ["오늘 +10P", "어제 +100P", "지난주 −2,000P"]),
      me(["멤버십 카드", "알림", "등급", "설정"]),
    ],
  },
  {
    name: "기부", look: "photo", re: /기부|후원|봉사|자원봉사|모금|\bdonat|volunteer|charity/i, persona: "fluid", color: "#E03131",
    motions: ["haptic-slider", "confetti-burst", "parallax-card"],
    tabs: [
      home("올해 나눈 마음", 120000, "원", "후원하기", "함께하는 이야기", ["유기 동물 보호소", "어린이 도서관 짓기", "숲 가꾸기", "동네 무료 급식"]),
      list("봉사", "calendar", "봉사 모집", ["토 · 공원 정리", "일 · 무료 급식", "다음 주 · 도서 정리"]),
      list("소식", "notifications", "후원 소식", ["보호소 새 지붕 완성", "도서관 책 300권 도착"]),
      me(["정기 후원", "기부 영수증", "알림", "설정"]),
    ],
  },
  {
    name: "AI 비서", re: /챗봇|ai 비서|비서|어시스턴트|\bassistant\b|\bchatbot\b|\bgpt\b|\bllm\b/i, persona: "fluid", color: "#5C7CFA",
    motions: ["skeleton-shimmer", "context-menu", "coach-mark"],
    tabs: [
      home("이번 주 대화", 26, "번", "물어보기", "자주 쓰는 부탁", ["메일 다듬기", "오늘 일정 정리", "여행 계획 짜기", "번역하기"]),
      list("대화", "chat", "최근 대화", ["발표 자료 목차", "저녁 메뉴 추천", "영어 메일 답장"]),
      list("모음", "favorite", "저장한 답변", ["보고서 틀", "자기소개 문장"]),
      me(["말투", "기억하는 것", "알림", "설정"]),
    ],
  },
  {
    name: "번역", re: /번역|통역|외국어 대화|\btranslat/i, persona: "crisp", color: "#228BE6",
    motions: ["container-transform", "context-menu", "skeleton-shimmer"],
    tabs: [
      home("이번 주 번역", 48, "번", "번역하기", "최근 번역", ["화장실이 어디예요?", "이거 얼마예요?", "예약했어요", "천천히 말해 주세요"]),
      list("회화", "chat", "상황별 문장", ["공항", "식당", "호텔", "길 묻기"]),
      list("저장", "favorite", "저장한 문장", ["알레르기가 있어요", "카드로 낼게요"]),
      me(["언어 설정", "음성", "오프라인 사전", "설정"]),
    ],
  },
  {
    name: "선물", look: "photo", re: /선물|꽃 배달|꽃다발|기프티콘|기념일|\bgifts?\b|\bflowers?\b/i, persona: "bouncy", color: "#F06595",
    motions: ["fan-card-stack", "morphing-action-button", "confetti-burst"],
    tabs: [
      home("다가오는 기념일", 3, "개", "선물 고르기", "곧 다가와요", ["엄마 생신 · D-6", "결혼기념일 · D-20", "친구 집들이 · D-3"]),
      act("고르기", "favorite", "보내기", "누구에게 보낼까요?", ["가족", "친구", "연인", "동료"]),
      list("받은 선물", "list", "받은 선물", ["커피 쿠폰", "케이크", "꽃다발"]),
      me(["주소록", "기념일", "알림", "설정"]),
    ],
  },
  {
    name: "악기", look: "photo", re: /악기|피아노|드럼|우쿨렐레|바이올린|작곡|기타 연습|\binstruments?\b|\bpiano\b/i, persona: "fluid", color: "#862E9C",
    motions: ["scrubbing-chart", "haptic-slider", "confetti-burst"],
    tabs: [
      home("이번 주 연습", 210, "분", "연습 시작", "오늘 연습", ["스케일 10분", "새 곡 마디 1–8", "메트로놈 80", "녹음해 보기"]),
      list("곡", "play", "연습 중인 곡", ["작은 별", "캐논 변주", "봄의 왈츠"]),
      list("기록", "chart", "연습 기록", ["월 · 30분", "화 · 45분", "수 · 쉼"]),
      me(["악기", "메트로놈", "알림", "설정"]),
    ],
  },
  {
    name: "그림·글쓰기", look: "photo", re: /그림|드로잉|일러스트|글쓰기|작문|필사|\bdrawing\b|\bwriting\b/i, persona: "fluid", color: "#CC5DE8",
    motions: ["pinch-zoom", "undo-snackbar", "reorder-list"],
    tabs: [
      home("이번 달 작품", 12, "개", "새로 만들기", "오늘의 주제", ["창밖 풍경", "좋아하는 음식", "어린 시절 기억", "한 문장 일기"]),
      list("작품", "list", "내 작품", ["겨울 숲 스케치", "고양이 낙서", "짧은 시 3편"]),
      list("둘러보기", "explore", "다른 사람 작품", ["수채 풍경", "인물 크로키", "에세이 한 편"]),
      me(["도구", "공개 범위", "알림", "설정"]),
    ],
  },
  {
    name: "돌봄", re: /어르신|부모님 안부|돌봄|간병|요양|시니어|\bseniors?\b|caregiv/i, persona: "fluid", color: "#0C8599",
    motions: ["expandable-tile", "floating-pill", "spring-toggle"],
    tabs: [
      home("이번 주 안부", 5, "번", "안부 묻기", "오늘", ["아침 약 드심", "산책 20분", "점심 식사 완료", "저녁 전화 약속"]),
      list("기록", "list", "돌봄 기록", ["월 · 병원 다녀옴", "화 · 산책", "수 · 가족 방문"]),
      list("가족", "chat", "가족 대화", ["엄마 · 오늘 컨디션 좋아요", "동생 · 토요일 방문"]),
      me(["보호자 연결", "긴급 연락", "알림", "설정"]),
    ],
  },
  {
    name: "설문·투표", re: /설문|투표|여론|\bsurveys?\b|\bpolls?\b|\bvote\b/i, persona: "bouncy", color: "#4C6EF5",
    motions: ["fan-card-stack", "scrubbing-chart", "confetti-burst"],
    tabs: [
      home("참여한 투표", 18, "번", "투표하기", "진행 중", ["점심 메뉴 정하기", "다음 모임 장소", "동아리 이름", "여행지 고르기"]),
      act("투표", "chart", "투표하기", "어디로 갈까요?", ["바다", "산", "도시", "집"]),
      list("결과", "chart", "끝난 투표", ["점심 · 국수 승", "장소 · 공원 승"]),
      me(["내가 만든 투표", "알림", "공개 범위", "설정"]),
    ],
  },
  {
    broad: true, name: "모임", re: /커뮤니티|모임|동호회|동네|이웃|게시판|클럽|community|club/i, persona: "bouncy", color: "#FF8A00",
    motions: ["filter-chips", "snap-carousel", "confetti-burst"],
    tabs: [
      home("이번 주 모임", 2, "개", "글쓰기", "새 소식", ["토요일 아침 등산 모임", "보드게임 번개", "새 이웃 인사", "인기 글"], "우리 동네"),
      list("모임", "explore", "추천 모임", ["주말 러닝", "독서 모임", "사진 산책", "요리 클래스"]),
      list("채팅", "chat", "최근 대화", ["등산 모임 · 방금", "보드게임 · 10분 전", "이웃 지민 · 어제", "공지"]),
      me(["내 모임", "내 글", "알림", "설정"]),
    ],
  },
  {
    broad: true, name: "예약", re: /예약|미용|헤어|네일|진료|병원|클래스|레슨|상담|salon|booking|reservation/i, persona: "crisp", color: "#6D5DFC",
    motions: ["filter-chips", "wheel-picker", "morphing-action-button"],
    tabs: [
      home("다가오는 예약", 1, "건", "예약하기", "다가오는 예약", ["12월 20일 오후 3시", "지난 예약 다시 하기", "단골 매장", "이번 달 혜택"]),
      act("예약", "calendar", "예약하기", "무엇을 할까요?", ["커트", "펌", "염색", "두피 관리"]),
      list("매장", "explore", "가까운 매장", ["역 앞 본점", "공원 옆 2호점", "새로 연 매장", "후기 많은 매장"]),
      me(["예약 내역", "쿠폰", "알림", "설정"]),
    ],
  },
  {
    broad: true, name: "채팅", re: /채팅|메신저|메시지|단톡|chat|messenger/i, persona: "bouncy", color: "#3B82F6",
    motions: ["swipe-action-row", "context-menu", "double-tap-like"],
    tabs: [
      list("채팅", "chat", "최근 대화", ["지민 · 내일 몇 시야?", "가족 · 사진 3장", "회사 동기 · ㅋㅋㅋ", "서연 · 고마워!"]),
      list("친구", "person", "친구", ["즐겨찾기", "생일인 친구", "새 친구", "모든 친구"]),
      me(["프로필 꾸미기", "알림", "개인정보", "설정"]),
    ],
  },
];

/** 글에 가장 먼저 나온 분야. 없으면 undefined. */
export function findDomain(corpus: string): Domain | undefined {
  const first = (broad: boolean) => {
    let best: { d: Domain; at: number } | undefined;
    for (const d of DOMAINS) {
      if (!!d.broad !== broad) continue;
      const at = corpus.search(d.re);
      if (at >= 0 && (!best || at < best.at)) best = { d, at };
    }
    return best?.d;
  };
  return first(false) ?? first(true);
}
