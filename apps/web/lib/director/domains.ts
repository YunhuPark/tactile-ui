// AI 없이 글만 보고 앱의 분야를 알아챈다. 분야마다 탭 구성·말투·색·움직임이 달라야 앱이 서로 다르게 보인다.
// 데모용 글이다. 실제 회사·팀·상표 이름은 쓰지 않는다.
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
    motions: ["spring-toggle", "double-tap-like", "scrubbing-chart"],
    tabs: [
      home("오늘 물 줄 화분", 2, "개", "물 주기", "내 식물", ["몬스테라 · 오늘 물 주기", "스투키 · 5일 뒤", "바질 · 햇빛 필요", "새 잎이 났어요"]),
      list("도감", "search", "많이 키우는 식물", ["몬스테라", "고무나무", "다육이", "허브"]),
      list("일지", "list", "성장 일지", ["오늘 · 새 잎 1장", "지난주 · 분갈이", "지난달 · 처음 데려온 날", "사진 모아 보기"]),
      me(["물 주기 알림", "키우는 곳", "백업", "설정"]),
    ],
  },
  {
    name: "자동차", look: "bold", re: /자동차|차계부|주유|정비|세차|주차|car|parking/i, persona: "crisp", color: "#1D4ED8",
    motions: ["scrubbing-chart", "wheel-picker", "floating-pill"],
    tabs: [
      home("이번 달 주유비", 184000, "원", "기록하기", "다가오는 관리", ["엔진오일 교체 · 800km 남음", "자동차 보험 갱신", "타이어 점검", "지난 정비 기록"]),
      list("기록", "list", "최근 기록", ["주유 52,000원", "세차 15,000원", "주차 6,000원", "정비 128,000원"]),
      act("예약", "calendar", "정비 예약", "무엇을 할까요?", ["엔진오일", "타이어", "세차", "점검"]),
      me(["내 차 정보", "알림", "보험 정보", "설정"]),
    ],
  },
  {
    name: "날씨", look: "photo", re: /날씨|미세먼지|기온|강수|weather/i, persona: "fluid", color: "#0284C7",
    motions: ["rubber-band-refresh", "scrubbing-chart", "parallax-card"],
    tabs: [
      home("지금 기온", 4, "°C", "새로 보기", "오늘", ["오후 3시 비 소식", "미세먼지 보통", "자외선 낮음", "내일은 더 추워요"]),
      list("주간", "calendar", "이번 주", ["월 · 맑음 6°", "화 · 흐림 3°", "수 · 비 5°", "목 · 맑음 7°"]),
      list("지역", "explore", "저장한 지역", ["우리 집", "회사", "부모님 댁", "여행지"]),
      me(["알림 시간", "단위", "위치 권한", "설정"]),
    ],
  },
  {
    name: "승부 예측", look: "bold", re: /승부|예측|스포츠|축구|야구|농구|배구|경기 결과|리그|e스포츠|sports|predict/i, persona: "bouncy", color: "#12B76A",
    motions: ["filter-chips", "confetti-burst", "scrubbing-chart"],
    tabs: [
      home("내 적중률", 68, "%", "예측하기", "오늘의 경기", ["블루 FC vs 레드 유나이티드", "그린 시티 vs 화이트 스타즈", "마감 임박 3경기", "어제 경기 결과"]),
      list("경기", "calendar", "이번 주 경기", ["토 19:00 블루 FC vs 레드", "토 16:30 그린 vs 화이트", "일 14:00 오렌지 vs 블랙", "일 19:00 스카이 vs 썬더"]),
      list("순위", "chart", "이번 시즌 예측왕", ["1위 하늘 · 적중률 81%", "2위 바다 · 77%", "3위 나 · 68%", "친구 순위 보기"]),
      me(["내 예측 기록", "응원 팀 고르기", "경기 알림", "설정"]),
    ],
  },
  {
    name: "게임", look: "bold", re: /게임|퀘스트|레벨업|길드|game|quest/i, persona: "bouncy", color: "#7C3AED",
    motions: ["confetti-burst", "floating-pill", "double-tap-like"],
    tabs: [
      home("오늘 얻은 보상", 1250, "코인", "퀘스트 시작", "오늘의 퀘스트", ["3판 이기기", "친구와 한 판", "새 캐릭터 체험", "출석 보상 받기"]),
      list("랭킹", "chart", "이번 주 랭킹", ["1위 번개손", "2위 밤하늘", "3위 나", "길드 랭킹"]),
      list("상점", "shopping", "오늘의 상품", ["새 스킨", "보석 묶음", "주간 패스", "한정 아이템"]),
      me(["내 캐릭터", "친구", "알림", "설정"]),
    ],
  },
  {
    name: "운동", look: "bold", re: /운동|헬스|러닝|달리기|요가|필라테스|홈트|스쿼트|fitness|workout|running/i, persona: "fluid", color: "#FF5A36",
    motions: ["scrubbing-chart", "haptic-slider", "confetti-burst"],
    tabs: [
      home("이번 주 운동", 186, "분", "운동 시작", "오늘의 루틴", ["하체 30분", "가벼운 러닝 3km", "스트레칭 10분", "어제 기록 보기"]),
      list("루틴", "list", "내 루틴", ["아침 요가", "하체 집중", "상체 집중", "주말 러닝"]),
      list("기록", "chart", "최근 기록", ["오늘 · 하체 32분", "어제 · 러닝 4.2km", "그제 · 요가 20분", "이번 달 요약"]),
      me(["목표 정하기", "몸무게 기록", "운동 알림", "설정"]),
    ],
  },
  {
    name: "식단", look: "photo", re: /식단|다이어트|칼로리|영양|단백질|diet|meal/i, persona: "fluid", color: "#2BB673",
    motions: ["haptic-slider", "scrubbing-chart", "snap-carousel"],
    tabs: [
      home("오늘 먹은 칼로리", 1240, "kcal", "식사 기록", "오늘 먹은 것", ["아침 · 그릭 요거트", "점심 · 닭가슴살 샐러드", "간식 · 바나나", "저녁 기록하기"]),
      list("레시피", "explore", "오늘의 추천", ["두부 덮밥", "연어 포케", "현미 김밥", "단호박 수프"]),
      list("통계", "chart", "이번 주", ["평균 1,480kcal", "단백질 목표 달성 4일", "물 마시기", "지난주와 비교"]),
      me(["목표 칼로리", "알레르기 정보", "식사 알림", "설정"]),
    ],
  },
  {
    name: "반려동물", look: "photo", re: /반려|강아지|고양이|댕댕|냥이|펫|산책|애견|pet|puppy|dog|cat/i, persona: "fluid", color: "#F59E0B",
    motions: ["double-tap-like", "snap-carousel", "wheel-picker"],
    tabs: [
      home("이번 주 산책", 12, "km", "산책 시작", "오늘 할 일", ["저녁 산책 30분", "사료 주기", "심장사상충 약", "목욕한 지 9일"]),
      list("앨범", "favorite", "우리 아이 사진", ["오늘 공원에서", "새 장난감", "낮잠 자는 모습", "첫 산책 날"]),
      act("병원", "calendar", "예약하기", "진료 고르기", ["예방접종", "건강검진", "미용", "상담"]),
      me(["우리 아이 정보", "산책 기록", "알림", "설정"]),
    ],
  },
  {
    name: "여행", look: "photo", re: /여행|숙소|항공|투어|호텔|캠핑|trip|travel|hotel/i, persona: "fluid", color: "#0EA5E9",
    motions: ["parallax-card", "snap-carousel", "wheel-picker"],
    tabs: [
      home("다음 여행까지", 12, "일", "일정 짜기", "추천 여행지", ["바다가 보이는 섬", "단풍 드는 산길", "작은 항구 마을", "온천 마을 1박"]),
      list("일정", "calendar", "내 여행 일정", ["1일차 · 도착, 시장 구경", "2일차 · 섬 한 바퀴", "3일차 · 카페, 돌아오기", "준비물 목록"]),
      list("저장", "favorite", "가고 싶은 곳", ["노을 전망대", "바닷가 숙소", "골목 식당", "산책 코스"]),
      me(["예약 내역", "함께 가는 사람", "알림", "설정"]),
    ],
  },
  {
    name: "독서", re: /독서|읽은 책|책 기록|북클럽|서평|reading|book/i, persona: "fluid", color: "#8B5E3C",
    motions: ["reorder-list", "scrubbing-chart", "expandable-tile"],
    tabs: [
      home("올해 읽은 책", 14, "권", "읽기 기록", "읽고 있는 책", ["바다의 시간 · 64%", "작은 습관의 힘 · 30%", "밤의 도서관 · 다 읽음", "다음에 읽을 책"]),
      list("서재", "list", "내 서재", ["읽고 있는 책", "다 읽은 책", "읽고 싶은 책", "밑줄 모음"]),
      list("모임", "chat", "북클럽", ["이번 달 함께 읽기", "새 감상글", "모임 일정", "추천 도서"]),
      me(["독서 목표", "읽기 알림", "기록 내보내기", "설정"]),
    ],
  },
  {
    name: "음악", look: "photo", re: /음악|노래|플레이리스트|팟캐스트|music|podcast|playlist/i, persona: "fluid", color: "#E11D48",
    motions: ["snap-carousel", "double-tap-like", "skeleton-shimmer"],
    tabs: [
      list("홈", "home", "오늘의 추천", ["출근길에 듣는 노래", "비 오는 날", "집중할 때", "새로 나온 앨범"], ""),
      list("둘러보기", "explore", "분위기별", ["잔잔한", "신나는", "새벽 감성", "운동할 때"]),
      list("보관함", "play", "내 재생 목록", ["좋아요 한 곡", "최근 들은 곡", "자기 전에", "드라이브"]),
      me(["듣기 기록", "음질 설정", "알림", "설정"]),
    ],
  },
  {
    name: "영상", look: "photo", re: /영상|드라마|영화|동영상|ott|video|movie/i, persona: "fluid", color: "#F43F5E",
    motions: ["parallax-card", "snap-carousel", "skeleton-shimmer"],
    tabs: [
      list("홈", "home", "지금 많이 보는", ["새벽의 추적자", "우리 동네 요리왕", "바다 건너 일주일", "이어 보기"], ""),
      list("찾기", "search", "장르", ["드라마", "예능", "다큐", "애니메이션"]),
      list("보관함", "play", "저장한 영상", ["나중에 볼 영상", "이어 보기", "다 본 영상", "받은 영상"]),
      me(["시청 기록", "자막 설정", "알림", "설정"]),
    ],
  },
  {
    name: "뉴스", look: "bold", re: /뉴스|기사|매거진|소식지|news|magazine/i, persona: "fluid", color: "#1F2937",
    motions: ["skeleton-shimmer", "filter-chips", "sticky-tab-sync"],
    tabs: [
      list("오늘", "home", "주요 소식", ["오늘 아침 꼭 볼 소식", "날씨와 교통", "경제 한눈에", "주말에 읽을 글"], ""),
      list("분야", "list", "분야별", ["경제", "사회", "기술", "문화"]),
      list("저장", "favorite", "나중에 읽기", ["저장한 기사", "읽던 기사", "구독한 기자", "뉴스레터"]),
      me(["관심 분야", "글자 크기", "알림", "설정"]),
    ],
  },
  {
    name: "중고거래", look: "photo", re: /중고|사고파|나눔|직거래|되팔|secondhand/i, persona: "bouncy", color: "#FF7A1A",
    motions: ["double-tap-like", "pinch-zoom", "swipe-action-row"],
    tabs: [
      home("이번 달 거래", 3, "건", "판매하기", "내 근처 새 물건", ["자전거 팝니다", "유아 의자 나눔", "캠핑 의자 2개", "전자레인지"], "우리 동네"),
      list("거래", "shopping", "새로 올라온 물건", ["원목 책상", "운동화 260", "보드게임 묶음", "무료 나눔"]),
      list("채팅", "chat", "최근 대화", ["책상 거래 · 방금", "자전거 문의 · 10분 전", "나눔 받기 · 어제", "거래 후기 남기기"]),
      me(["판매 내역", "구매 내역", "관심 목록", "설정"]),
    ],
  },
  {
    name: "데이팅", look: "photo", re: /소개팅|데이팅|매칭|연애|이상형|dating|match/i, persona: "bouncy", color: "#F04452",
    motions: ["swipe-card-deck", "confetti-burst", "double-tap-like"],
    tabs: [
      list("추천", "favorite", "오늘의 추천", ["하늘 · 28 · 산책 좋아함", "도윤 · 30 · 요리", "서연 · 27 · 전시", "새 추천 받기"]),
      list("매칭", "chat", "서로 좋아요", ["지민 · 방금 매칭", "하은 · 메시지 1", "준호 · 어제", "보낸 좋아요"]),
      me(["내 프로필", "이상형 설정", "알림", "설정"]),
    ],
  },
  {
    name: "쇼핑", look: "photo", re: /쇼핑|상품|장바구니|커머스|옷|패션|코디|shop|fashion|store/i, persona: "bouncy", color: "#FF3D6E",
    motions: ["filter-chips", "pinch-zoom", "container-transform"],
    tabs: [
      home("장바구니", 2, "개", "주문하기", "오늘의 특가", ["겨울 니트 30%", "새로 들어온 운동화", "많이 찾는 가방", "다시 사기 추천"]),
      list("카테고리", "list", "둘러보기", ["상의", "하의", "신발", "가방"]),
      list("찜", "favorite", "찜한 상품", ["가격 내려간 상품", "최근 찜", "품절 임박", "오래된 찜"]),
      me(["주문 내역", "배송지 관리", "쿠폰", "설정"]),
    ],
  },
  {
    name: "주문", re: /배달|맛집|식당|카페|커피|메뉴|음식|반찬|도시락|food|cafe|coffee/i, persona: "bouncy", color: "#00A661",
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
    motions: ["scrubbing-chart", "swipe-action-row", "undo-snackbar"],
    tabs: [
      home("이번 달 지출", 842000, "원", "내역 추가", "최근 지출", ["장보기 54,000원", "관리비 182,000원", "외식 38,000원", "통신비 65,000원"]),
      list("내역", "wallet", "이번 달", ["식비", "교통", "생활", "여가"]),
      list("통계", "chart", "분석", ["지난달보다 12% 적게", "가장 많이 쓴 날", "식비 비중", "예산 남은 금액"]),
      me(["예산 정하기", "카드 연결", "알림", "설정"]),
    ],
  },
  {
    name: "투자", look: "bold", re: /주식|투자|코인|증권|펀드|배당|invest|stock/i, persona: "crisp", color: "#F04452",
    motions: ["scrubbing-chart", "rubber-band-refresh", "tactile-keypad"],
    tabs: [
      home("내 투자 금액", 5230000, "원", "사기", "관심 종목", ["가상전자 +1.2%", "미래에너지 -0.8%", "하늘바이오 +3.4%", "배당 모음"]),
      list("발견", "explore", "오늘 많이 본", ["거래 많은 종목", "급등 종목", "새로 상장", "테마 모음"]),
      list("내역", "list", "거래 내역", ["가상전자 3주 구매", "배당금 입금", "미래에너지 판매", "입금"]),
      me(["계좌 관리", "보안 설정", "알림", "설정"]),
    ],
  },
  {
    name: "송금", re: /송금|이체|은행|계좌|잔액|지갑|bank|wallet|transfer/i, persona: "crisp", color: "#3182F6",
    motions: ["tactile-keypad", "scrubbing-chart", "floating-pill"],
    tabs: [
      home("내 잔액", 1284500, "원", "송금하기", "최근 내역", ["카페 결제 6,500원", "월급 입금", "친구에게 송금", "장보기 42,800원"]),
      list("내역", "wallet", "이번 달", ["월급 입금", "카페 결제", "교통비", "적금 이체"]),
      me(["계좌 관리", "보안 설정", "알림", "고객센터"], "전체", "전체"),
    ],
  },
  {
    name: "할 일", re: /할 ?일|투두|todo|업무|협업|프로젝트|생산성|체크리스트|task/i, persona: "crisp", color: "#2563EB",
    motions: ["reorder-list", "swipe-action-row", "undo-snackbar"],
    tabs: [
      home("오늘 남은 일", 5, "개", "할 일 추가", "오늘", ["기획서 마무리", "3시 회의 준비", "답장 보내기", "운동 30분"]),
      list("프로젝트", "list", "진행 중", ["새 앱 출시", "디자인 정리", "분기 보고서", "개인 공부"]),
      list("캘린더", "calendar", "이번 주", ["월 · 팀 회의", "수 · 마감", "목 · 리뷰", "금 · 회고"]),
      me(["완료한 일", "알림 시간", "함께 쓰는 사람", "설정"]),
    ],
  },
  {
    name: "공부", look: "bold", re: /공부|학습|강의|단어|퀴즈|시험|수능|자격증|영어|study|learn|quiz/i, persona: "fluid", color: "#4F46E5",
    motions: ["confetti-burst", "scrubbing-chart", "coach-mark"],
    tabs: [
      home("연속 학습", 7, "일째", "학습 시작", "오늘 할 일", ["단어 20개", "듣기 10분", "어제 틀린 문제", "주간 퀴즈"]),
      list("강의", "play", "듣는 중", ["기초 문법 12강", "회화 실전 4강", "시험 대비 모의고사", "새 강의"]),
      list("오답", "list", "다시 볼 문제", ["어제 틀린 5문제", "자주 틀리는 유형", "북마크한 문제", "복습 완료"]),
      me(["목표 시험", "학습 알림", "기록", "설정"]),
    ],
  },
  {
    name: "일기", re: /일기|다이어리|습관|루틴|명상|감정|마음|journal|habit|diary/i, persona: "fluid", color: "#A78BFA",
    motions: ["scrubbing-chart", "confetti-burst", "spring-toggle"],
    tabs: [
      home("연속 기록", 12, "일째", "오늘 쓰기", "최근 기록", ["오늘 · 맑음, 조금 설렘", "어제 · 산책이 좋았다", "그제 · 바빴던 하루", "지난달 돌아보기"]),
      list("기분", "chart", "이번 주 기분", ["좋음 4일", "보통 2일", "지침 1일", "기분 달력"]),
      me(["잠금 설정", "알림 시간", "백업", "설정"]),
    ],
  },
  {
    name: "육아", re: /육아|아기|이유식|수유|기저귀|어린이집|baby|parenting/i, persona: "fluid", color: "#F472B6",
    motions: ["wheel-picker", "scrubbing-chart", "spring-toggle"],
    tabs: [
      home("오늘 수유", 6, "회", "기록하기", "오늘", ["07:10 수유 120ml", "09:30 낮잠 1시간", "11:00 이유식", "기저귀 4번"]),
      list("성장", "chart", "성장 기록", ["키 68cm", "몸무게 7.8kg", "첫 뒤집기", "예방접종 일정"]),
      list("앨범", "favorite", "추억", ["오늘의 사진", "100일 기념", "처음 웃은 날", "가족 앨범"]),
      me(["아이 정보", "함께 기록하는 가족", "알림", "설정"]),
    ],
  },
  {
    name: "집 구하기", look: "photo", re: /부동산|매물|전세|월세|원룸|아파트|이사|real estate/i, persona: "crisp", color: "#0F766E",
    motions: ["filter-chips", "pinch-zoom", "sticky-tab-sync"],
    tabs: [
      home("관심 매물", 6, "개", "매물 찾기", "새로 나온 매물", ["역 5분 원룸 · 월세", "남향 투룸 · 전세", "신축 오피스텔", "반려동물 가능"]),
      list("지도", "explore", "내 주변", ["가까운 매물", "학교 근처", "공원 근처", "새로 나온 매물"]),
      list("찜", "favorite", "찜한 매물", ["최근 찜", "가격 내린 매물", "방문 예약", "비교하기"]),
      me(["원하는 조건", "방문 일정", "알림", "설정"]),
    ],
  },
  {
    name: "건강", re: /건강|수면|혈압|혈당|복약|약 먹|걸음|병원 기록|health|sleep/i, persona: "fluid", color: "#14B8A6",
    motions: ["scrubbing-chart", "spring-toggle", "haptic-slider"],
    tabs: [
      home("오늘 걸음", 6420, "보", "기록하기", "오늘의 건강", ["수면 7시간 10분", "물 5잔", "아침 약 먹기", "저녁 혈압 재기"]),
      list("기록", "chart", "이번 주", ["평균 수면 6.8시간", "걸음 목표 4일 달성", "혈압 기록", "체중 변화"]),
      me(["복약 알림", "건강 목표", "기록 내보내기", "설정"]),
    ],
  },
  {
    name: "공연", look: "photo", re: /공연|전시|콘서트|티켓|뮤지컬|페스티벌|ticket|concert/i, persona: "fluid", color: "#DB2777",
    motions: ["parallax-card", "wheel-picker", "confetti-burst"],
    tabs: [
      home("이번 달 관람", 2, "편", "예매하기", "곧 열리는 공연", ["겨울밤 재즈 콘서트", "빛의 정원 전시", "창작 뮤지컬 새벽", "주말 페스티벌"]),
      list("공연", "play", "장르별", ["콘서트", "뮤지컬", "전시", "연극"]),
      list("티켓", "list", "내 티켓", ["12월 20일 재즈 콘서트", "1월 4일 전시", "지난 관람", "취소 내역"]),
      me(["관심 공연", "좌석 알림", "결제 수단", "설정"]),
    ],
  },
  {
    broad: true, name: "모임", re: /커뮤니티|모임|동호회|동네|이웃|게시판|클럽|community|club/i, persona: "bouncy", color: "#FF8A00",
    motions: ["double-tap-like", "filter-chips", "rubber-band-refresh"],
    tabs: [
      home("이번 주 모임", 2, "개", "글쓰기", "새 소식", ["토요일 아침 등산 모임", "보드게임 번개", "새 이웃 인사", "인기 글"], "우리 동네"),
      list("모임", "explore", "추천 모임", ["주말 러닝", "독서 모임", "사진 산책", "요리 클래스"]),
      list("채팅", "chat", "최근 대화", ["등산 모임 · 방금", "보드게임 · 10분 전", "이웃 지민 · 어제", "공지"]),
      me(["내 모임", "내 글", "알림", "설정"]),
    ],
  },
  {
    broad: true, name: "예약", re: /예약|미용|헤어|네일|진료|병원|클래스|레슨|상담|salon|booking|reservation/i, persona: "crisp", color: "#6D5DFC",
    motions: ["wheel-picker", "morphing-action-button", "floating-pill"],
    tabs: [
      home("다가오는 예약", 1, "건", "예약하기", "다가오는 예약", ["12월 20일 오후 3시", "지난 예약 다시 하기", "단골 매장", "이번 달 혜택"]),
      act("예약", "calendar", "예약하기", "무엇을 할까요?", ["커트", "펌", "염색", "두피 관리"]),
      list("매장", "explore", "가까운 매장", ["역 앞 본점", "공원 옆 2호점", "새로 연 매장", "후기 많은 매장"]),
      me(["예약 내역", "쿠폰", "알림", "설정"]),
    ],
  },
  {
    broad: true, name: "채팅", re: /채팅|메신저|메시지|단톡|chat|messenger/i, persona: "bouncy", color: "#3B82F6",
    motions: ["swipe-action-row", "context-menu", "undo-snackbar"],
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
