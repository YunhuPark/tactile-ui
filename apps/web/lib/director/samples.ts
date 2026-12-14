// 디렉터 입력 예시. 실제 서비스가 아닌 데모용 가상 앱이다.

export const SAMPLE_IDEA = `동네 이웃끼리 안 쓰는 물건을 사고파는 중고거래 앱.
- 내 동네 기준으로 새로 올라온 물건 피드
- 판매자와 1:1 채팅으로 거래 약속
- 관심 목록과 판매 내역 관리
브랜드 컬러는 따뜻한 주황색 #FF7A1A`;

export const SAMPLE_PRD = `# [PRD] 슬로우리드 — 하루 20분 독서 습관 앱

## 문제
바쁜 직장인은 책을 사 두고도 끝까지 읽지 못한다.

## 핵심 기능
- 오늘의 추천 글: 10분 안에 읽을 수 있는 에세이와 아티클 큐레이션
- 독서 기록: 이번 주 읽은 시간과 연속 기록(스트릭)
- 보관함: 밑줄과 메모 모아보기
- 잔잔한 알림으로 매일 같은 시간에 읽기 습관 만들기`;

export const SAMPLE_STITCH_HTML = `<!DOCTYPE html>
<html lang="ko"><head><title>트립노트</title>
<script>tailwind.config = { theme: { extend: { colors: { primary: "#0EA5A4" } } } }</script>
</head>
<body class="bg-white">
  <header><h1>트립노트</h1><p>나만의 여행 기록</p></header>
  <main>
    <section><h2>다가오는 여행</h2>
      <div class="card" style="background:#0EA5A4;color:white"><h3>제주 3박 4일</h3><p>D-12</p></div>
    </section>
    <section><h2>추천 여행지</h2>
      <ul><li><h3>교토 단풍 여행</h3></li><li><h3>부산 해운대 산책</h3></li><li><h3>강릉 커피 거리</h3></li></ul>
    </section>
    <button style="background:#0EA5A4">일정 만들기</button>
  </main>
  <nav class="fixed bottom-0">
    <a href="#"><span class="material-symbols-outlined">home</span>홈</a>
    <a href="#"><span class="material-symbols-outlined">explore</span>탐색</a>
    <a href="#"><span class="material-symbols-outlined">calendar_month</span>일정</a>
    <a href="#"><span class="material-symbols-outlined">person</span>마이</a>
  </nav>
</body></html>`;
