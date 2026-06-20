/**
 * KOREA UNIVERSITY LIBRARY - ADDITIONAL PURCHASE REQUEST PROTOTYPE
 * Application Logic & Routing (Updated with Manual Request & Prefilled Flows)
 */

// 1. MOCK BOOK DATABASE
const mockBooks = {
  '9791162243663': {
    isbn: '9791162243663',
    title: '클린 코드 (Clean Code) : 애자일 소프트웨어 장인 정신',
    author: '로버트 C. 마틴 지음 ; 박재호 옮김',
    publisher: '인사이트',
    pubYear: '2013',
    callNumber: '005.133 마78ㅋ',
    language: '한국어',
    type: '단행본',
    holdings: [
      { library: '중앙도서관', room: '인문사회자료실 (3층)', callNo: '005.133 마78ㅋ c.1', status: '대출가능' },
      { library: '과학도서관', room: '자연과학자료실 (4층)', callNo: '005.133 마78ㅋ c.2', status: '대출중 (반납예정: 2026-06-18)' }
    ]
  },
  '9788966263158': {
    isbn: '9788966263158',
    title: '리팩터링 2판 : 코드 구조를 개선하는 최신 기법',
    author: '마틴 파울러 지음 ; 개벽이 옮김',
    publisher: '한빛미디어',
    pubYear: '2020',
    callNumber: '005.11 파64ㄹ2',
    language: '한국어',
    type: '단행본',
    holdings: [
      { library: '학술정보관', room: '이공계자료실 (2층)', callNo: '005.11 파64ㄹ2 c.1', status: '대출가능' }
    ]
  },
  '9791162543030': {
    isbn: '9791162543030',
    title: '생성형 AI 시대의 미래 비즈니스',
    author: '이태은 지음',
    publisher: '고려대학교출판문화원',
    pubYear: '2026',
    callNumber: '338.476 이82ㅅ',
    language: '한국어',
    type: '단행본',
    holdings: [] // 미소장 도서
  }
};

// 2. APPLICATION STATE
const app = {
  state: {
    currentView: 'home',
    searchQuery: '',
    selectedBookIsbn: null,
    userLoggedIn: false,
    userName: '임태은',
    loginId: 'student', // 로그인 ID 트래킹용
    sessionTimeRemaining: 1200, // 20분 = 1200초
    sessionInterval: null,
    apiSuccessSim: true,
    forcedHoldingsCount: -1, // -1 이면 기본값 사용, 0 이면 강제 미소장, 1 이면 강제 소장
    postLoginRedirectView: null
  },

  // 3. INITIALIZATION
  init: function() {
    console.log("KU Library Request Prototype Init.");
    
    // 초기 뷰 설정
    this.navigate('home');
    
    // 시뮬레이터 UI 상태 갱신
    this.updateSimulatorUI();
  },

  // 4. ROUTER / NAVIGATION
  navigate: function(viewId) {
    // 모든 뷰 숨기기
    const views = document.querySelectorAll('.spa-view');
    views.forEach(view => view.style.display = 'none');

    // 특정 뷰 보이기
    const targetView = document.getElementById('view-' + viewId);
    if (targetView) {
      targetView.style.display = 'block';
      this.state.currentView = viewId;
      window.scrollTo(0, 0);
    }

    // 헤더 GNB 활성 상태 조정
    const gnbItems = document.querySelectorAll('.gnb li');
    gnbItems.forEach(item => item.classList.remove('active'));
    
    if (viewId === 'home' || viewId === 'results' || viewId === 'detail') {
      document.getElementById('gnb-search').classList.add('active');
    } else if (viewId === 'status') {
      document.getElementById('gnb-status').classList.add('active');
    }

    console.log(`Navigated to view: ${viewId}`);
  },

  // 5. SEARCH LOGIC
  performSearch: function() {
    const input = document.getElementById('search-input');
    const query = input.value.trim();
    this.state.searchQuery = query;

    // 모의 검색 데이터 매칭
    const results = [];
    const lowerQuery = query.toLowerCase();

    for (const isbn in mockBooks) {
      const book = mockBooks[isbn];
      if (!query || 
          book.title.toLowerCase().includes(lowerQuery) || 
          book.author.toLowerCase().includes(lowerQuery) || 
          book.publisher.toLowerCase().includes(lowerQuery) ||
          book.isbn.includes(lowerQuery)) {
        results.push(book);
      }
    }

    // 검색 결과 화면 출력
    this.renderSearchResults(results);

    // 검색 결과 건수에 따라 실패 안내 배너 노출 조절 (신규 피드백 반영)
    const failedBanner = document.getElementById('search-failed-banner');
    if (results.length === 0) {
      failedBanner.style.display = 'flex';
    } else {
      failedBanner.style.display = 'none';
    }

    this.navigate('results');
  },

  renderSearchResults: function(results) {
    const countSpan = document.getElementById('results-count');
    const tbody = document.getElementById('results-tbody');
    
    countSpan.textContent = results.length;
    tbody.innerHTML = '';

    if (results.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" style="text-align: center; padding: 40px; color: var(--text-muted);">
            검색 결과가 존재하지 않습니다.
          </td>
        </tr>
      `;
      return;
    }

    results.forEach((book, idx) => {
      // 소장 도서인지 확인 (시뮬레이터 강제 조건 적용)
      const holdingsCount = this.getHoldingsCount(book);
      const isOwned = holdingsCount > 0;
      
      const statusTag = isOwned 
        ? `<span class="tag tag-available">소장중 (${holdingsCount}권)</span>` 
        : '<span class="tag tag-unavailable">미소장</span>';

      const firstHolding = isOwned ? book.holdings[0] : null;
      const callNo = firstHolding ? firstHolding.callNo : '-';
      const loc = firstHolding ? `${firstHolding.library} ${firstHolding.room}` : '-';
      const availability = firstHolding ? firstHolding.status : '소장 없음';

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td style="text-align: center;">${idx + 1}</td>
        <td style="text-align: center;"><span class="book-type-badge">단행본</span></td>
        <td>
          <div class="table-book-title" onclick="app.selectBook('${book.isbn}')">${book.title}</div>
          <div class="table-book-meta">${book.author} | ${book.publisher} | ${book.pubYear}</div>
          <div style="margin-top: 5px;">${statusTag}</div>
        </td>
        <td>${callNo}</td>
        <td>${loc}</td>
        <td><strong class="${availability === '대출가능' ? 'status-on' : 'status-off'}">${availability}</strong></td>
      `;
      tbody.appendChild(tr);
    });
  },

  // 6. BOOK DETAIL LOGIC
  selectBook: function(isbn) {
    const book = mockBooks[isbn];
    if (!book) return;

    this.state.selectedBookIsbn = isbn;

    // UI 필드 매핑
    document.getElementById('detail-title').textContent = book.title;
    document.getElementById('detail-author-pub').textContent = `${book.author} | ${book.publisher} | ${book.pubYear}`;
    document.getElementById('detail-isbn').textContent = book.isbn;
    document.getElementById('detail-pub-info').textContent = `${book.publisher}, ${book.pubYear}`;
    document.getElementById('detail-call-number').textContent = book.callNumber;

    // 소장 상태 구별
    const holdingsCount = this.getHoldingsCount(book);
    const holdingsTbody = document.getElementById('holdings-tbody');
    const noHoldingsBanner = document.getElementById('no-holdings-banner');

    holdingsTbody.innerHTML = '';

    if (holdingsCount > 0) {
      // 소장 중인 자료인 경우
      noHoldingsBanner.style.display = 'none';
      document.querySelector('.holdings-section').style.display = 'block';

      // 만약 시뮬레이터에 의해 강제 1개로 세팅되었고 실제 데이터는 2개면 1개만 출력
      const displayHoldings = this.state.forcedHoldingsCount === 1 ? [book.holdings[0]] : book.holdings;

      displayHoldings.forEach(hold => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>고려대학교 안암캠퍼스</td>
          <td><strong>${hold.library}</strong> (${hold.room})</td>
          <td><code>${hold.callNo}</code></td>
          <td><span class="${hold.status === '대출가능' ? 'status-on' : 'status-off'}">${hold.status}</span></td>
          <td>
            <button class="btn-primary" onclick="app.handlePurchaseRequestBtn('${book.isbn}')">
              <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" stroke-width="2.5" fill="none">
                <path d="M12 5v14M5 12h14"/>
              </svg>
              추가 구입 신청
            </button>
          </td>
        `;
        holdingsTbody.appendChild(tr);
      });
    } else {
      // 미소장인 자료인 경우
      document.querySelector('.holdings-section').style.display = 'none';
      noHoldingsBanner.style.display = 'flex';
    }

    this.navigate('detail');
  },

  // 도서 소장 수량 가져오기 (시뮬레이터 강제 세팅 대응)
  getHoldingsCount: function(book) {
    if (this.state.selectedBookIsbn === book.isbn && this.state.forcedHoldingsCount !== -1) {
      return this.state.forcedHoldingsCount;
    }
    return book.holdings.length;
  },

  // 7. REQUEST BUTTON ACTION & LOGIN CHECK
  handlePurchaseRequestBtn: function(isbn) {
    if (this.state.userLoggedIn) {
      // 로그인 완료 상태이면 바로 신청 폼으로 이동
      this.goToRequestForm(isbn);
    } else {
      // 비로그인 상태이면 로그인 완료 후 신청 폼으로 직행하도록 세팅
      this.showToast("로그인이 필요한 서비스입니다. 로그인 화면으로 이동합니다.");
      this.state.postLoginRedirectView = 'form';
      this.navigate('login');
    }
  },

  // 8. DIRECT MANUAL REQUEST ACTION & LOGIN CHECK
  handleManualRequestBtn: function() {
    if (this.state.userLoggedIn) {
      this.goToManualRequestForm(null);
    } else {
      this.showToast("도서 신청을 진행하려면 로그인이 필요합니다.");
      this.state.postLoginRedirectView = 'form_manual';
      this.navigate('login');
    }
  },

  handleManualRequestWithDataBtn: function() {
    const book = mockBooks[this.state.selectedBookIsbn];
    if (!book) return;

    if (this.state.userLoggedIn) {
      this.goToManualRequestForm(book);
    } else {
      this.showToast("도서 신청을 진행하려면 로그인이 필요합니다.");
      this.state.postLoginRedirectView = 'form_manual_prefilled';
      this.navigate('login');
    }
  },

  // 9. LOGIN & SESSION TIMER LOGIC
  performLogin: function() {
    const idInput = document.getElementById('login-id');
    const pwInput = document.getElementById('login-pw');

    if (!idInput.value || !pwInput.value) {
      this.showLoginError();
      return;
    }

    // 로그인 정보 주입
    this.state.userLoggedIn = true;
    this.state.loginId = idInput.value.trim().toLowerCase();
    this.state.userName = this.state.loginId === 'student' ? '임태은' : (idInput.value || '홍길동');
    
    // UI 업데이트
    document.getElementById('user-display-name').textContent = this.state.userName;
    document.getElementById('logged-out-utility').style.display = 'none';
    document.getElementById('logged-in-utility').style.display = 'flex';
    
    this.showToast(`${this.state.userName}님, 로그인되었습니다.`);

    // 20분 세션 시작
    this.startSessionTimer();
    this.updateSimulatorUI();

    // 리다이렉트 흐름 제어
    const redirect = this.state.postLoginRedirectView;
    this.state.postLoginRedirectView = null; // 초기화

    if (redirect === 'form') {
      this.goToRequestForm(this.state.selectedBookIsbn);
    } else if (redirect === 'form_manual') {
      this.goToManualRequestForm(null);
    } else if (redirect === 'form_manual_prefilled') {
      const book = mockBooks[this.state.selectedBookIsbn];
      this.goToManualRequestForm(book);
    } else if (redirect === 'status') {
      this.handleStatusNav();
    } else {
      this.navigate('home');
    }

    // 로그인 폼 리셋
    idInput.value = '';
    pwInput.value = '';
    document.getElementById('login-error-alert').style.display = 'none';
  },

  showLoginError: function() {
    const alert = document.getElementById('login-error-alert');
    alert.style.display = 'block';
  },

  logout: function(quiet = false) {
    this.state.userLoggedIn = false;
    this.state.loginId = '';
    clearInterval(this.state.sessionInterval);
    
    document.getElementById('logged-out-utility').style.display = 'flex';
    document.getElementById('logged-in-utility').style.display = 'none';
    
    if (!quiet) {
      this.showToast("로그아웃 되었습니다.");
    }
    
    this.updateSimulatorUI();
    this.navigate('home');
  },

  // 20분 세션 카운트다운 타이머
  startSessionTimer: function() {
    clearInterval(this.state.sessionInterval);
    this.state.sessionTimeRemaining = 1200; // 1200초 = 20분
    this.updateTimerDisplay();

    this.state.sessionInterval = setInterval(() => {
      this.state.sessionTimeRemaining--;
      this.updateTimerDisplay();

      if (this.state.sessionTimeRemaining <= 0) {
        clearInterval(this.state.sessionInterval);
        this.sessionExpired();
      }
    }, 1000);
  },

  // 세션 시간 연장
  extendSession: function() {
    if (!this.state.userLoggedIn) return;
    this.state.sessionTimeRemaining = 1200;
    this.updateTimerDisplay();
    this.showToast("세션 만료 시간이 20분으로 연장되었습니다.");
  },

  updateTimerDisplay: function() {
    const timerSpan = document.getElementById('session-timer');
    if (!timerSpan) return;

    const min = Math.floor(this.state.sessionTimeRemaining / 60);
    const sec = this.state.sessionTimeRemaining % 60;
    
    const formattedMin = min < 10 ? '0' + min : min;
    const formattedSec = sec < 10 ? '0' + sec : sec;

    timerSpan.textContent = `${formattedMin}:${formattedSec}`;
    
    // 타이머 1분 미만 시 붉은색 강조 알림
    if (this.state.sessionTimeRemaining < 60) {
      timerSpan.style.color = 'var(--error-color)';
    } else {
      timerSpan.style.color = 'var(--primary-crimson)';
    }
  },

  sessionExpired: function() {
    // 경고 알림 노출 후 로그아웃
    alert("로그인 세션이 만료되었습니다. 안전을 위해 자동으로 로그아웃됩니다.");
    this.logout(true);
  },

  // 10. PURCHASE REQUEST FORM LOGIC
  goToRequestForm: function(isbn) {
    const book = mockBooks[isbn];
    if (!book) return;

    this.navigate('form');

    // 양식 제목 및 안내 배너 세팅
    document.getElementById('form-main-title').textContent = "자료 추가 구입(배치) 신청서";
    document.getElementById('api-failed-banner').style.display = 'none';
    document.getElementById('manual-mode-banner').style.display = 'none';
    document.getElementById('purchase-form').style.opacity = '0.3';
    document.getElementById('api-loader').style.display = 'flex';

    // 필드 엘리먼트 정의
    const formType = document.getElementById('form-type');
    const formIsbn = document.getElementById('form-isbn');
    const formTitle = document.getElementById('form-title');
    const formAuthor = document.getElementById('form-author');
    const formPublisher = document.getElementById('form-publisher');
    const formPubYear = document.getElementById('form-pub-year');
    const formQty = document.getElementById('form-qty');
    const formRemarks = document.getElementById('form-remarks');

    // 필드 수정 잠금 가능 상태로 기본화
    const fields = [formType, formIsbn, formTitle, formAuthor, formPublisher, formPubYear];
    fields.forEach(f => {
      f.removeAttribute('readonly');
      f.removeAttribute('disabled');
      f.value = '';
    });
    formQty.value = '1';
    formRemarks.value = '';

    // 모의 API 지연 호출 (1.2초)
    setTimeout(() => {
      document.getElementById('api-loader').style.display = 'none';
      document.getElementById('purchase-form').style.opacity = '1';

      if (this.state.apiSuccessSim) {
        // API 연동 성공: 서지 정보 기입 및 수정 잠금
        formType.value = book.type || '국내도서';
        formIsbn.value = book.isbn;
        formTitle.value = book.title;
        formAuthor.value = book.author;
        formPublisher.value = book.publisher;
        formPubYear.value = book.pubYear;

        // 수정 불가능 처리
        fields.forEach(f => {
          f.setAttribute('readonly', 'true');
          f.setAttribute('disabled', 'disabled');
        });
        
        this.showToast("도서 서지 정보를 성공적으로 불러왔습니다.");
      } else {
        // API 연동 실패: 오류 배너 표시 및 수동 입력 활성화
        document.getElementById('api-failed-banner').style.display = 'flex';
        this.showToast("서지 정보를 불러오지 못했습니다. 수동으로 입력해 주세요.");
      }
    }, 1200);
  },

  // 11. MANUAL REQUEST FORM MODE (완전 빈 양식 또는 직접 쓰기 가능 폼)
  goToManualRequestForm: function(book = null) {
    this.navigate('form');

    // 양식 제목 및 안내 배너 세팅
    document.getElementById('form-main-title').textContent = "희망 도서 직접 신청서";
    document.getElementById('api-failed-banner').style.display = 'none';
    document.getElementById('api-loader').style.display = 'none';
    document.getElementById('manual-mode-banner').style.display = 'flex';
    document.getElementById('purchase-form').style.opacity = '1';

    // 필드 엘리먼트 정의
    const formType = document.getElementById('form-type');
    const formIsbn = document.getElementById('form-isbn');
    const formTitle = document.getElementById('form-title');
    const formAuthor = document.getElementById('form-author');
    const formPublisher = document.getElementById('form-publisher');
    const formPubYear = document.getElementById('form-pub-year');
    const formQty = document.getElementById('form-qty');
    const formRemarks = document.getElementById('form-remarks');

    // 모든 필드 활성화 (수정 가능하도록 해제)
    const fields = [formType, formIsbn, formTitle, formAuthor, formPublisher, formPubYear];
    fields.forEach(f => {
      f.removeAttribute('readonly');
      f.removeAttribute('disabled');
      f.value = '';
    });
    formQty.value = '1';
    formRemarks.value = '';

    // 책 데이터가 prefill로 넘어오는 경우 값 채워줌 (단, 수정 가능한 활성 상태 유지)
    if (book) {
      formType.value = book.type || '국내도서';
      formIsbn.value = book.isbn || '';
      formTitle.value = book.title || '';
      formAuthor.value = book.author || '';
      formPublisher.value = book.publisher || '';
      formPubYear.value = book.pubYear || '';
      this.showToast("도서 서지 정보를 양식으로 복사했습니다. (수정 가능)");
    } else {
      this.showToast("직접 입력 신청 모드가 활성화되었습니다.");
    }
  },

  changeQty: function(amount) {
    const qtyInput = document.getElementById('form-qty');
    let currentQty = parseInt(qtyInput.value) || 1;
    currentQty += amount;
    if (currentQty < 1) currentQty = 1;
    if (currentQty > 99) currentQty = 99; // 대량 제한
    qtyInput.value = currentQty;
  },

  submitRequestForm: function() {
    // 강제 disabled 되어 전송 안 되는 입력 항목의 값을 포함하여 validation 체크
    const typeVal = document.getElementById('form-type').value;
    const titleVal = document.getElementById('form-title').value.trim();
    const authorVal = document.getElementById('form-author').value.trim();
    const publisherVal = document.getElementById('form-publisher').value.trim();
    const pubYearVal = document.getElementById('form-pub-year').value.trim();
    const isbnVal = document.getElementById('form-isbn').value.trim();
    const qtyVal = parseInt(document.getElementById('form-qty').value) || 1;
    
    // 희망 도서관 가져오기
    const libRadios = document.getElementsByName('target-lib');
    let targetLib = '중앙도서관';
    for (let radio of libRadios) {
      if (radio.checked) {
        targetLib = radio.value;
        break;
      }
    }

    // 유효성 재검사
    if (!titleVal || !authorVal || !publisherVal || !pubYearVal || !isbnVal) {
      alert("모든 필수 서지 정보를 올바르게 기입해 주시기 바랍니다.");
      return;
    }

    // 숫자 유효성 검사 (ISBN & 연도)
    if (!/^\d+$/.test(isbnVal)) {
      alert("ISBN은 기호(-) 없이 숫자만 입력해 주세요.");
      return;
    }
    if (!/^\d{4}$/.test(pubYearVal)) {
      alert("발행년도는 4자리 숫자로 입력해 주세요 (예: 2020).");
      return;
    }

    // 포맷 시간 기입
    const now = new Date();
    const formattedDate = `${now.getFullYear()}.${this.pad(now.getMonth()+1)}.${this.pad(now.getDate())} ${this.pad(now.getHours())}:${this.pad(now.getMinutes())}`;

    // LOCALSTORAGE 저장
    const userKey = `ku_requests_${this.state.loginId}`;
    let userRequests = JSON.parse(localStorage.getItem(userKey)) || [];
    
    const newRequest = {
      type: typeVal,
      isbn: isbnVal,
      title: titleVal,
      author: authorVal,
      publisher: publisherVal,
      qty: qtyVal,
      library: targetLib,
      date: formattedDate,
      status: '신청접수'
    };

    userRequests.unshift(newRequest); // 최신 신청을 앞에 배치
    localStorage.setItem(userKey, JSON.stringify(userRequests));

    // 신청 완료 페이지 세팅
    document.getElementById('summary-title').textContent = titleVal;
    document.getElementById('summary-author-pub').textContent = `${authorVal} | ${publisherVal}`;
    document.getElementById('summary-qty').textContent = qtyVal;
    document.getElementById('summary-lib').textContent = targetLib;
    document.getElementById('summary-date').textContent = formattedDate;

    // 완료 뷰 이동
    this.navigate('confirm');
    this.showToast("도서 신청서 제출이 완료되었습니다!");
  },

  cancelForm: function() {
    if (confirm("신청서 작성을 취소하고 이전 화면으로 돌아가시겠습니까?")) {
      if (this.state.selectedBookIsbn) {
        this.navigate('detail');
      } else {
        this.navigate('home');
      }
    }
  },

  redirectToLegacyRequest: function() {
    alert("기존 도서관 홈페이지 일반 자료구입신청 페이지로 이동합니다.\n(실제 사이트 연동 시 library.korea.ac.kr/my-library/purchase/request/ 로 전환됩니다.)");
  },

  // 12. REQUEST STATUS LIST VIEW (신청 현황 페이지)
  handleStatusNav: function() {
    if (this.state.userLoggedIn) {
      this.renderRequestStatus();
      this.navigate('status');
    } else {
      this.showToast("신청 현황을 확인하려면 로그인이 필요합니다.");
      this.state.postLoginRedirectView = 'status';
      this.navigate('login');
    }
  },

  renderRequestStatus: function() {
    const userKey = `ku_requests_${this.state.loginId}`;
    let userRequests = JSON.parse(localStorage.getItem(userKey));

    // 첫 진입 시 모의 데이터 시딩 (사용자 경험 제공용)
    if (!userRequests) {
      userRequests = [
        {
          type: '국내도서',
          isbn: '9791156645313',
          title: '쉽게 배우는 알고리즘 (개정판)',
          author: '문병로 지음',
          publisher: '한빛아카데미',
          qty: 1,
          library: '과학도서관',
          date: '2026.05.28 14:15',
          status: '정리중'
        },
        {
          type: '국외도서',
          isbn: '9788964213797',
          title: '컴퓨터 구조 및 설계 [RISC-V 버전]',
          author: 'David A. Patterson 지음 ; 한티미디어 역',
          publisher: '한티미디어',
          qty: 1,
          library: '중앙도서관',
          date: '2026.05.15 09:40',
          status: '비치완료'
        }
      ];
      localStorage.setItem(userKey, JSON.stringify(userRequests));
    }

    document.getElementById('user-status-name').textContent = this.state.userName;
    const tbody = document.getElementById('status-tbody');
    tbody.innerHTML = '';

    if (userRequests.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" style="text-align: center; padding: 50px; color: var(--text-muted);">
            신청·예약된 도서 내역이 없습니다.
          </td>
        </tr>
      `;
      return;
    }

    userRequests.forEach((req, idx) => {
      // 상태 배지 클래스 구분
      let statusClass = 'status-off';
      if (req.status === '비치완료') {
        statusClass = 'status-on';
      } else if (req.status === '정리중' || req.status === '심사중' || req.status === '구입중') {
        statusClass = 'highlight-text'; // 크림슨 색상 강조
      }

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td style="text-align: center; font-weight: 500;">${userRequests.length - idx}</td>
        <td style="text-align: center;"><span class="book-type-badge">${req.type}</span></td>
        <td>
          <div style="font-weight: 700; color: var(--text-dark);">${req.title}</div>
          <div style="font-size: 13px; color: var(--text-muted); margin-top: 3px;">
            ${req.author} | ${req.publisher} | ISBN: ${req.isbn}
          </div>
        </td>
        <td><strong>${req.library}</strong></td>
        <td style="text-align: center; font-weight: 700;">${req.qty}</td>
        <td style="color: var(--text-muted); font-size: 13px;">${req.date}</td>
        <td style="text-align: center;">
          <span class="${statusClass}" style="font-weight: 700;">${req.status}</span>
        </td>
      `;
      tbody.appendChild(tr);
    });
  },

  // 13. SIMULATOR CONTROLS
  toggleSimPanel: function() {
    const panel = document.getElementById('sim-panel');
    panel.classList.toggle('expanded');
  },

  simToggleLogin: function() {
    if (this.state.userLoggedIn) {
      this.logout();
    } else {
      // 모의 로그인 정보 주입
      this.state.userLoggedIn = true;
      this.state.loginId = 'student';
      this.state.userName = '임태은';
      document.getElementById('user-display-name').textContent = this.state.userName;
      document.getElementById('logged-out-utility').style.display = 'none';
      document.getElementById('logged-in-utility').style.display = 'flex';
      this.startSessionTimer();
      this.showToast("시뮬레이터: 임태은 님으로 강제 로그인되었습니다.");
    }
    this.updateSimulatorUI();
  },

  simTriggerTimeout: function() {
    if (!this.state.userLoggedIn) {
      alert("로그인 상태에서만 만료 테스트를 진행할 수 있습니다. 먼저 로그인을 완료해 주세요.");
      return;
    }
    this.state.sessionTimeRemaining = 0;
    this.updateTimerDisplay();
    // 타이머 인터벌 내부에서 처리되지 않고 즉시 동작하도록 가속
    clearInterval(this.state.sessionInterval);
    this.sessionExpired();
  },

  simSetBookOwned: function(isOwned) {
    if (!this.state.selectedBookIsbn) {
      alert("도서 상세 정보를 볼 수 있는 도서 상세 화면에서 소장 제어 기능을 이용해 주세요.");
      return;
    }
    
    this.state.forcedHoldingsCount = isOwned ? 1 : 0;
    this.showToast(`시뮬레이터: 해당 도서의 소장 수를 ${isOwned ? '1권' : '0권(미소장)'}으로 조정했습니다.`);
    
    // 현재 상세화면 새로고침
    this.selectBook(this.state.selectedBookIsbn);
  },

  updateSimulatorUI: function() {
    const statusText = document.getElementById('sim-login-status');
    if (this.state.userLoggedIn) {
      statusText.textContent = `로그인됨 (${this.state.userName} / ID: ${this.state.loginId})`;
      statusText.className = 'status-on';
    } else {
      statusText.textContent = '로그아웃됨';
      statusText.className = 'status-off';
    }

    // API 토글 이벤트 바인딩
    const apiToggle = document.getElementById('sim-api-success');
    apiToggle.checked = this.state.apiSuccessSim;
    apiToggle.onchange = (e) => {
      this.state.apiSuccessSim = e.target.checked;
      this.showToast(`시뮬레이터: 서지정보 API 호출을 ${this.state.apiSuccessSim ? '성공' : '실패'} 상태로 전환했습니다.`);
    };
  },

  // 14. HELPER FUNCTIONS
  showToast: function(msg) {
    // 기존 토스트 제거
    const oldToast = document.querySelector('.toast-msg');
    if (oldToast) oldToast.remove();

    const toast = document.createElement('div');
    toast.className = 'toast-msg';
    toast.innerHTML = `
      <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2.5" fill="none">
        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
        <polyline points="22 4 12 14.01 9 11.01"/>
      </svg>
      <span>${msg}</span>
    `;
    document.body.appendChild(toast);

    setTimeout(() => {
      toast.style.animation = 'toastFadeIn 0.3s ease-out reverse forwards';
      setTimeout(() => toast.remove(), 300);
    }, 3200);
  },

  pad: function(n) {
    return n < 10 ? '0' + n : n;
  }
};

// DOM 로드 완료 후 실행
document.addEventListener('DOMContentLoaded', () => {
  app.init();
});
