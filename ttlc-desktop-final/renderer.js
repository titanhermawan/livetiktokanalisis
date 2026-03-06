document.addEventListener('DOMContentLoaded', () => {
  const usernameInput = document.getElementById('username-input');
  const connectBtn = document.getElementById('connect-btn');
  const disconnectBtn = document.getElementById('disconnect-btn');
  const clearBtn = document.getElementById('clear-btn');
  const statusText = document.getElementById('status-text');
  const metricsDisplay = document.getElementById('metrics-display');
  const feedbackContainer = document.getElementById('feedback-container');
  const coachSummary = document.getElementById('coach-summary');

  let isConnected = false;
  let currentUsername = '';
  let commentsQueue = [];
  let coachingTimer = null;
  let totals = {
    chat: 0,
    gift: 0,
    like: 0,
    roomUser: 0
  };

  function resetStats() {
    commentsQueue = [];
    totals = {
      chat: 0,
      gift: 0,
      like: 0,
      roomUser: 0
    };
    renderMetrics();
  }

  function renderMetrics() {
    metricsDisplay.textContent = `Chat ${totals.chat} • Gift ${totals.gift} • Like ${totals.like} • Viewers ${totals.roomUser}`;
    coachSummary.textContent = commentsQueue.length > 0
      ? `${commentsQueue.length} komentar belum direspons.`
      : 'Belum ada komentar yang perlu direspon.';
  }

  function setState(state, message = '') {
    if (state === 'connecting') {
      connectBtn.disabled = true;
      disconnectBtn.disabled = true;
      usernameInput.disabled = true;
      statusText.textContent = 'Menghubungkan ke TikTok LIVE...';
      return;
    }

    if (state === 'connected') {
      isConnected = true;
      connectBtn.disabled = true;
      disconnectBtn.disabled = false;
      usernameInput.disabled = true;
      statusText.textContent = message || `Terhubung ke @${currentUsername}`;
      startCoaching();
      return;
    }

    isConnected = false;
    connectBtn.disabled = false;
    disconnectBtn.disabled = true;
    usernameInput.disabled = false;
    statusText.textContent = message || 'Disconnected';
    stopCoaching();
  }

  function startCoaching() {
    stopCoaching();
    resetStats();
    showFeedback('Coach aktif. Sistem mulai memantau chat, gift, like, dan viewer.', 'safe');
    coachingTimer = setInterval(evaluatePerformance, 5000);
  }

  function stopCoaching() {
    if (coachingTimer) {
      clearInterval(coachingTimer);
      coachingTimer = null;
    }
  }

  function showFeedback(text, level = 'warn') {
    const div = document.createElement('div');
    div.className = `ttlc-stop ttlc-${level}`;
    div.textContent = text;

    feedbackContainer.innerHTML = '';
    feedbackContainer.appendChild(div);
  }

  function handleChat(data) {
    totals.chat += 1;

    commentsQueue.push({
      id: data.msgId || `${Date.now()}-${Math.random()}`,
      nick: data.nickname || 'Viewer',
      text: data.comment || '',
      ts: Date.now()
    });

    if (commentsQueue.length > 30) {
      commentsQueue = commentsQueue.slice(-30);
    }

    renderMetrics();
  }

  function handleGift(data) {
    if (data.giftType === 1 && !data.repeatEnd) return;

    totals.gift += 1;
    renderMetrics();

    const giftName = data.giftName || 'gift';
    const nickname = data.nickname || 'Viewer';

    showFeedback(`${nickname} mengirim ${giftName}. Segera ucapkan terima kasih dan ulang nama giftnya.`, 'safe');
    speak(`Terima kasih ${nickname} untuk ${giftName}`);
  }

  function handleLike(data) {
    totals.like += Number(data.likeCount || data.count || 1);
    renderMetrics();
  }

  function handleRoomUser(data) {
    totals.roomUser = Number(data.viewerCount || data.roomUserCount || data.count || totals.roomUser);
    renderMetrics();
  }

  function evaluatePerformance() {
    if (!isConnected) return;

    const now = Date.now();

    if (commentsQueue.length === 0) {
      showFeedback('Traffic aman. Belum ada chat yang menumpuk.', 'safe');
      return;
    }

    const oldest = commentsQueue[0];
    const waitSeconds = Math.round((now - oldest.ts) / 1000);

    if (waitSeconds >= 30) {
      showFeedback(
        `Critical: ${commentsQueue.length} komentar belum dibalas. Komentar tertua dari ${oldest.nick} sudah menunggu ${waitSeconds} detik.`,
        'critical'
      );
      speak(`Ayo respon komentar dari ${oldest.nick}`);
      commentsQueue.shift();
    } else if (waitSeconds >= 15) {
      showFeedback(
        `Warning: komentar dari ${oldest.nick} sudah menunggu ${waitSeconds} detik. Prioritaskan baca chat sekarang.`,
        'warn'
      );
    } else {
      showFeedback('Respons chat masih aman. Pertahankan ritme interaksi.', 'safe');
    }

    renderMetrics();
  }

  let isSpeaking = false;
  function speak(text) {
    if (!('speechSynthesis' in window)) return;
    if (isSpeaking) return;

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'id-ID';
    utterance.rate = 1.08;
    utterance.pitch = 1;

    utterance.onstart = () => {
      isSpeaking = true;
    };

    utterance.onend = utterance.onerror = () => {
      isSpeaking = false;
    };

    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  }

  connectBtn.addEventListener('click', () => {
    const username = usernameInput.value.trim().replace(/^@/, '');
    if (!username) {
      alert('Masukkan username TikTok terlebih dahulu.');
      return;
    }

    currentUsername = username;
    setState('connecting');
    window.electronAPI.connectTikTok(username);
  });

  disconnectBtn.addEventListener('click', () => {
    window.electronAPI.disconnectTikTok();
  });

  clearBtn.addEventListener('click', () => {
    commentsQueue = [];
    renderMetrics();
    showFeedback('Antrian komentar dibersihkan manual.', 'safe');
  });

  window.electronAPI.onTikTokEvent((event) => {
    switch (event.type) {
      case 'connected':
        setState('connected', `Terhubung ke @${event.username || currentUsername}`);
        break;
      case 'disconnected':
        setState('disconnected', 'Koneksi TikTok LIVE terputus.');
        break;
      case 'error':
        setState('disconnected', 'Gagal terhubung.');
        alert(`Error: ${event.data}`);
        break;
      case 'chat':
        handleChat(event.data);
        break;
      case 'gift':
        handleGift(event.data);
        break;
      case 'like':
        handleLike(event.data);
        break;
      case 'roomUser':
        handleRoomUser(event.data);
        break;
      default:
        break;
    }
  });

  renderMetrics();
  showFeedback('Aplikasi siap. Masukkan username TikTok LIVE lalu klik Connect.', 'safe');
});
