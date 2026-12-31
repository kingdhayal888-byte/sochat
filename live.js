/* ============================================================================
 * SOCHAT LIVE STREAMING, PK BATTLES, AUDIO/VIDEO CALLS & CLEAN UI (live.js)
 * Domain: kingdhayal.com
 * ============================================================================ */

(function () {
  'use strict';

  // --------------------------------------------------------------------------
  // 1. GLOBAL STATE & CONFIGURATION
  // --------------------------------------------------------------------------
  window.sochatLiveState = window.sochatLiveState || {
    peer: null,
    myPeerId: null,
    localStream: null,
    remoteStream: null,
    currentCall: null,
    dataConn: null,
    isHost: false,
    isLive: false,
    isMuted: false,
    isCamOff: false,
    isPKActive: false,
    pkPartnerId: null,
    pkScores: { host: 0, guest: 0 },
    roomId: null,
    viewers: 0,
    messages: []
  };

  const state = window.sochatLiveState;

  // --------------------------------------------------------------------------
  // 2. INJECT STYLES FOR LIVE ROOM, PK SPLIT SCREEN & FLOATING UI
  // --------------------------------------------------------------------------
  function injectLiveStyles() {
    if (document.getElementById('sochat-live-styles')) return;
    const style = document.createElement('style');
    style.id = 'sochat-live-styles';
    style.textContent = `
      #sochat-live-overlay {
        position: fixed;
        inset: 0;
        background: #090d16;
        z-index: 99999;
        display: none;
        flex-direction: column;
        color: #ffffff;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        overflow: hidden;
      }
      #sochat-live-overlay.active {
        display: flex;
      }
      .sochat-live-header {
        position: absolute;
        top: 14px;
        left: 14px;
        right: 14px;
        z-index: 10;
        display: flex;
        align-items: center;
        justify-content: space-between;
        pointer-events: auto;
      }
      .sochat-host-pill {
        display: flex;
        align-items: center;
        gap: 8px;
        background: rgba(0, 0, 0, 0.55);
        backdrop-filter: blur(8px);
        padding: 5px 12px 5px 6px;
        border-radius: 999px;
        border: 1px solid rgba(255,255,255,0.12);
      }
      .sochat-live-badge {
        background: #EF4444;
        color: #fff;
        font-size: 11px;
        font-weight: 800;
        padding: 3px 8px;
        border-radius: 999px;
        letter-spacing: 0.5px;
      }
      .sochat-video-stage {
        flex: 1;
        display: flex;
        width: 100%;
        height: 100%;
        background: #000;
        position: relative;
      }
      .sochat-video-stage.pk-mode {
        flex-direction: row;
        align-items: center;
      }
      .sochat-video-box {
        flex: 1;
        height: 100%;
        position: relative;
        overflow: hidden;
        background: #111827;
      }
      .sochat-video-stage.pk-mode .sochat-video-box {
        height: 62%;
        border-top: 2px solid #f59e0b;
        border-bottom: 2px solid #f59e0b;
      }
      .sochat-video-stage.pk-mode .sochat-video-box:first-child {
        border-right: 1px solid #f59e0b;
      }
      .sochat-video-box video {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      #sochat-local-video {
        transform: scaleX(-1);
      }
      .sochat-pk-bar-wrap {
        position: absolute;
        top: 64px;
        left: 14px;
        right: 14px;
        z-index: 12;
        display: none;
        flex-direction: column;
        gap: 4px;
      }
      .sochat-pk-bar-wrap.active {
        display: flex;
      }
      .sochat-pk-bar {
        height: 18px;
        border-radius: 999px;
        overflow: hidden;
        display: flex;
        background: #1f2937;
        border: 1px solid rgba(255,255,255,0.2);
      }
      .sochat-pk-left {
        background: linear-gradient(90deg, #ec4899, #ef4444);
        width: 50%;
        transition: width 0.35s ease;
        display: flex;
        align-items: center;
        padding-left: 8px;
        font-size: 11px;
        font-weight: 700;
      }
      .sochat-pk-right {
        background: linear-gradient(90deg, #3b82f6, #06b6d4);
        width: 50%;
        transition: width 0.35s ease;
        display: flex;
        align-items: center;
        justify-content: flex-end;
        padding-right: 8px;
        font-size: 11px;
        font-weight: 700;
      }
      .sochat-live-chat-area {
        position: absolute;
        bottom: 76px;
        left: 14px;
        right: 80px;
        max-height: 210px;
        overflow-y: auto;
        z-index: 12;
        display: flex;
        flex-direction: column;
        gap: 6px;
        mask-image: linear-gradient(to bottom, transparent, black 18%);
      }
      .sochat-chat-msg {
        background: rgba(0, 0, 0, 0.48);
        backdrop-filter: blur(4px);
        padding: 6px 10px;
        border-radius: 12px;
        font-size: 13px;
        line-height: 1.35;
        width: fit-content;
        max-width: 100%;
      }
      .sochat-live-controls {
        position: absolute;
        bottom: 16px;
        left: 14px;
        right: 14px;
        z-index: 15;
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .sochat-chat-input {
        flex: 1;
        background: rgba(255, 255, 255, 0.14);
        border: 1px solid rgba(255, 255, 255, 0.2);
        border-radius: 999px;
        padding: 10px 14px;
        color: #fff;
        font-size: 14px;
        outline: none;
      }
      .sochat-chat-input::placeholder {
        color: rgba(255, 255, 255, 0.65);
      }
      .sochat-ctrl-btn {
        width: 42px;
        height: 42px;
        border-radius: 50%;
        border: none;
        background: rgba(255, 255, 255, 0.16);
        color: #fff;
        font-size: 16px;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .sochat-ctrl-btn.active-danger {
        background: #EF4444;
      }
      .sochat-ctrl-btn.pk-btn {
        background: linear-gradient(135deg, #f59e0b, #ef4444);
        font-weight: 800;
        font-size: 12px;
      }
      #sochat-inline-live-tab {
        color: #EF4444 !important;
        font-weight: 800 !important;
        font-size: 13px !important;
        cursor: pointer !important;
        display: inline-flex !important;
        align-items: center !important;
        gap: 4px !important;
        background: rgba(239, 68, 68, 0.14) !important;
        border: 1px solid #EF4444 !important;
        padding: 4px 10px !important;
        border-radius: 16px !important;
        flex-shrink: 0 !important;
        line-height: 1.2 !important;
      }
      #sochat-inline-live-tab:hover {
        background: rgba(239, 68, 68, 0.25) !important;
      }
    `;
    document.head.appendChild(style);
  }

  // --------------------------------------------------------------------------
  // 3. BUILD LIVE STREAMING & PK OVERLAY DOM
  // --------------------------------------------------------------------------
  function buildLiveOverlay() {
    if (document.getElementById('sochat-live-overlay')) return;
    const overlay = document.createElement('div');
    overlay.id = 'sochat-live-overlay';
    overlay.innerHTML = `
      <div class="sochat-live-header">
        <div class="sochat-host-pill">
          <span class="sochat-live-badge">🔴 LIVE</span>
          <span id="sochat-live-host-name" style="font-weight:700;font-size:13px;">SoChat Live</span>
          <span id="sochat-live-peer-id" style="font-size:11px;opacity:0.75;"></span>
        </div>
        <div style="display:flex;align-items:center;gap:8px;">
          <span id="sochat-viewer-count" style="background:rgba(0,0,0,0.5);padding:5px 10px;border-radius:999px;font-size:12px;">👁 1</span>
          <button id="sochat-exit-live-btn" type="button" style="background:#EF4444;color:#fff;border:none;border-radius:999px;padding:6px 12px;font-weight:700;font-size:12px;cursor:pointer;">Xir Live</button>
        </div>
      </div>

      <div id="sochat-pk-bar-wrap" class="sochat-pk-bar-wrap">
        <div class="sochat-pk-bar">
          <div id="sochat-pk-left" class="sochat-pk-left">0</div>
          <div id="sochat-pk-right" class="sochat-pk-right">0</div>
        </div>
      </div>

      <div id="sochat-video-stage" class="sochat-video-stage">
        <div class="sochat-video-box" id="sochat-local-box">
          <video id="sochat-local-video" autoplay playsinline muted></video>
        </div>
        <div class="sochat-video-box" id="sochat-remote-box" style="display:none;">
          <video id="sochat-remote-video" autoplay playsinline></video>
        </div>
      </div>

      <div id="sochat-live-chat-area" class="sochat-live-chat-area"></div>

      <div class="sochat-live-controls">
        <input id="sochat-live-chat-input" class="sochat-chat-input" type="text" placeholder="Qor fariin..." />
        <button id="sochat-send-chat-btn" class="sochat-ctrl-btn" type="button" title="Dir">➤</button>
        <button id="sochat-mute-btn" class="sochat-ctrl-btn" type="button" title="Codka Xir/Fur">🎤</button>
        <button id="sochat-cam-btn" class="sochat-ctrl-btn" type="button" title="Kamaradda">📷</button>
        <button id="sochat-pk-invite-btn" class="sochat-ctrl-btn pk-btn" type="button" title="PK Battle">PK</button>
        <button id="sochat-gift-btn" class="sochat-ctrl-btn" type="button" title="Dir Hadiyad">🎁</button>
      </div>
    `;
    document.body.appendChild(overlay);

    document.getElementById('sochat-exit-live-btn').onclick = exitSoChatLive;
    document.getElementById('sochat-mute-btn').onclick = toggleLiveMute;
    document.getElementById('sochat-cam-btn').onclick = toggleLiveCamera;
    document.getElementById('sochat-pk-invite-btn').onclick = promptPKInvite;
    document.getElementById('sochat-gift-btn').onclick = sendLiveGift;
    document.getElementById('sochat-send-chat-btn').onclick = sendLiveChatMessage;
    document.getElementById('sochat-live-chat-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') sendLiveChatMessage();
    });
  }

  // --------------------------------------------------------------------------
  // 4. PEERJS INITIALIZATION & CALL / PK HANDLERS
  // --------------------------------------------------------------------------
  function initPeerConnection() {
    if (state.peer && !state.peer.destroyed) return;
    if (typeof Peer === 'undefined') {
      appendLiveMessage('Nidaamka', 'PeerJS lama helin, fadlan bogga dib u cusboonaysii.');
      return;
    }

    const randomId = 'sochat-' + Math.random().toString(36).substring(2, 8);
    state.peer = new Peer(randomId, {
      debug: 1,
      config: {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' }
        ]
      }
    });

    state.peer.on('open', (id) => {
      state.myPeerId = id;
      const idEl = document.getElementById('sochat-live-peer-id');
      if (idEl) idEl.textContent = '• ID: ' + id;
      appendLiveMessage('SoChat', 'ID-gaaga PK/Martida waa: ' + id);
    });

    state.peer.on('call', (incomingCall) => {
      const accept = confirm('Qof ayaa ku soo wacaya si uu PK / Marti ugu soo galo Live-ka. Ma aqbalaysaa?');
      if (!accept) {
        incomingCall.close();
        return;
      }
      incomingCall.answer(state.localStream);
      attachRemoteCall(incomingCall);
    });

    state.peer.on('connection', (conn) => {
      setupDataConnection(conn);
    });
  }

  function attachRemoteCall(call) {
    state.currentCall = call;
    call.on('stream', (remoteStream) => {
      state.remoteStream = remoteStream;
      const remoteBox = document.getElementById('sochat-remote-box');
      const remoteVideo = document.getElementById('sochat-remote-video');
      const stage = document.getElementById('sochat-video-stage');
      const pkWrap = document.getElementById('sochat-pk-bar-wrap');

      if (remoteBox && remoteVideo) {
        remoteBox.style.display = 'block';
        remoteVideo.srcObject = remoteStream;
        remoteVideo.muted = false;
        remoteVideo.play().catch(() => {});
      }
      if (stage) stage.classList.add('pk-mode');
      if (pkWrap) pkWrap.classList.add('active');
      state.isPKActive = true;
      appendLiveMessage('PK Battle', 'Martidu way ku soo biirtay shaashadda!');
    });

    call.on('close', () => {
      endPKMode();
    });
  }

  function setupDataConnection(conn) {
    state.dataConn = conn;
    conn.on('data', (payload) => {
      if (!payload || typeof payload !== 'object') return;
      if (payload.type === 'chat') {
        appendLiveMessage(payload.sender || 'Marti', payload.text);
      } else if (payload.type === 'gift') {
        state.pkScores.guest += payload.points || 10;
        updatePKBar();
        appendLiveMessage('🎁 Hadiyad', (payload.sender || 'Taageere') + ' wuxuu diray hadiyad!');
      } else if (payload.type === 'end_pk') {
        endPKMode();
      }
    });
  }

  function endPKMode() {
    state.isPKActive = false;
    state.pkScores = { host: 0, guest: 0 };
    const remoteBox = document.getElementById('sochat-remote-box');
    const remoteVideo = document.getElementById('sochat-remote-video');
    const stage = document.getElementById('sochat-video-stage');
    const pkWrap = document.getElementById('sochat-pk-bar-wrap');

    if (remoteVideo) remoteVideo.srcObject = null;
    if (remoteBox) remoteBox.style.display = 'none';
    if (stage) stage.classList.remove('pk-mode');
    if (pkWrap) pkWrap.classList.remove('active');
  }

  // --------------------------------------------------------------------------
  // 5. START, EXIT, MUTE, CAMERA, PK & CHAT ACTIONS
  // --------------------------------------------------------------------------
  window.startSoChatLive = async function () {
    injectLiveStyles();
    buildLiveOverlay();

    const overlay = document.getElementById('sochat-live-overlay');
    overlay.classList.add('active');
    state.isLive = true;
    state.isHost = true;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });
      state.localStream = stream;
      const localVideo = document.getElementById('sochat-local-video');
      if (localVideo) {
        localVideo.srcObject = stream;
        localVideo.muted = true;
        await localVideo.play();
      }
      initPeerConnection();
      appendLiveMessage('SoChat', 'Waad ku jirtaa tebinta tooska ah (LIVE)!');
    } catch (err) {
      appendLiveMessage('Cilad', 'Kamaradda ama makarafoonka lama furi karin: ' + err.message);
    }
  };

  window.exitSoChatLive = function () {
    if (state.currentCall) {
      try { state.currentCall.close(); } catch (e) {}
      state.currentCall = null;
    }
    if (state.dataConn) {
      try {
        state.dataConn.send({ type: 'end_pk' });
        state.dataConn.close();
      } catch (e) {}
      state.dataConn = null;
    }
    if (state.localStream) {
      state.localStream.getTracks().forEach(track => track.stop());
      state.localStream = null;
    }
    endPKMode();
    state.isLive = false;
    state.isMuted = false;
    state.isCamOff = false;

    const overlay = document.getElementById('sochat-live-overlay');
    if (overlay) overlay.classList.remove('active');
  };

  function toggleLiveMute() {
    if (!state.localStream) return;
    state.isMuted = !state.isMuted;
    state.localStream.getAudioTracks().forEach(track => {
      track.enabled = !state.isMuted;
    });
    const btn = document.getElementById('sochat-mute-btn');
    if (btn) {
      btn.textContent = state.isMuted ? '🔇' : '🎤';
      btn.classList.toggle('active-danger', state.isMuted);
    }
  }

  function toggleLiveCamera() {
    if (!state.localStream) return;
    state.isCamOff = !state.isCamOff;
    state.localStream.getVideoTracks().forEach(track => {
      track.enabled = !state.isCamOff;
    });
    const btn = document.getElementById('sochat-cam-btn');
    if (btn) {
      btn.textContent = state.isCamOff ? '🚫' : '📷';
      btn.classList.toggle('active-danger', state.isCamOff);
    }
  }

  function promptPKInvite() {
    if (!state.peer || !state.localStream) {
      alert('Sug inta ID-gaagu ka soo baxayo...');
      return;
    }
    const targetId = prompt('Geli ID-ga qofka aad PK la gelayso (tusaale: sochat-xxxxxx):');
    if (!targetId || !targetId.trim()) return;

    const cleanId = targetId.trim();
    const call = state.peer.call(cleanId, state.localStream);
    if (call) attachRemoteCall(call);

    const conn = state.peer.connect(cleanId);
    if (conn) setupDataConnection(conn);
  }

  function sendLiveGift() {
    state.pkScores.host += 10;
    updatePKBar();
    appendLiveMessage('🎁 Hadiyad', 'Waxaad dirtay Ubax (+10 dhibcood)!');
    if (state.dataConn && state.dataConn.open) {
      state.dataConn.send({ type: 'gift', sender: 'Host', points: 10 });
    }
  }

  function updatePKBar() {
    const total = state.pkScores.host + state.pkScores.guest;
    const leftPct = total === 0 ? 50 : Math.min(90, Math.max(10, Math.round((state.pkScores.host / total) * 100)));
    const rightPct = 100 - leftPct;

    const leftEl = document.getElementById('sochat-pk-left');
    const rightEl = document.getElementById('sochat-pk-right');
    if (leftEl) {
      leftEl.style.width = leftPct + '%';
      leftEl.textContent = state.pkScores.host;
    }
    if (rightEl) {
      rightEl.style.width = rightPct + '%';
      rightEl.textContent = state.pkScores.guest;
    }
  }

  function sendLiveChatMessage() {
    const input = document.getElementById('sochat-live-chat-input');
    if (!input) return;
    const text = input.value.trim();
    if (!text) return;
    input.value = '';
    appendLiveMessage('Adiga', text);
    if (state.dataConn && state.dataConn.open) {
      state.dataConn.send({ type: 'chat', sender: 'Host', text: text });
    }
  }

  function appendLiveMessage(sender, text) {
    const area = document.getElementById('sochat-live-chat-area');
    if (!area) return;
    const msg = document.createElement('div');
    msg.className = 'sochat-chat-msg';
    msg.innerHTML = `<strong style="color:#facc15;">${escapeHtml(sender)}:</strong> <span>${escapeHtml(text)}</span>`;
    area.appendChild(msg);
    area.scrollTop = area.scrollHeight;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  // --------------------------------------------------------------------------
  // 6. CLEAN HOME SCREEN UI:
  //    - Hide big stories bar & "Maxaa cusub maanta?" box
  //    - Place 🔴 LIVE inline before Community | Following | For You
  //    - Hide bottom nav LIVE button
  // --------------------------------------------------------------------------
  function applyCleanSoChatUI() {
    injectLiveStyles();

    const oldBar = document.getElementById('sochat-live-stories-bar');
    if (oldBar) oldBar.style.display = 'none';
    document.body.style.paddingTop = '56px';

    // 1. Qari sanduuqa "Maxaa cusub maanta?" / "Sawir / Muuqaal" / "Soo dhig (Post)"
    const postArea = Array.from(document.querySelectorAll('textarea, input')).find(
      el => (el.placeholder || '').includes('Maxaa cusub maanta')
    );
    if (postArea) {
      let box = postArea.parentElement;
      while (box && box !== document.body) {
        const txt = box.textContent || '';
        if (txt.includes('Soo dhig (Post)') && !txt.includes('Community') && !txt.includes('For You')) {
          box.style.display = 'none';
          break;
        }
        box = box.parentElement;
      }
    }

    // 2. Geli 🔴 LIVE ka hor Community (🔴 LIVE | Community | Following | For You)
    const commBtn = Array.from(document.querySelectorAll('button, a, div, span')).find(el => {
      const t = (el.textContent || '').trim();
      return t === 'Community' && el.children.length <= 1 && el.offsetWidth > 0 && el.offsetWidth < 180;
    });

    if (commBtn && commBtn.parentElement && !document.getElementById('sochat-inline-live-tab')) {
      const tabRow = commBtn.parentElement;
      tabRow.style.display = 'flex';
      tabRow.style.alignItems = 'center';
      tabRow.style.gap = '14px';

      const liveTab = document.createElement('button');
      liveTab.id = 'sochat-inline-live-tab';
      liveTab.type = 'button';
      liveTab.innerHTML = '🔴 LIVE';
      liveTab.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (typeof window.startSoChatLive === 'function') {
          window.startSoChatLive();
        }
      };

      tabRow.insertBefore(liveTab, commBtn);
    }

    // 3. Qari badhanka LIVE ee baarka hoose
    document.querySelectorAll('nav button, nav a, footer button, footer a, .bottom-nav button, .bottom-nav a, [class*="bottom"] div, [class*="nav"] button').forEach(btn => {
      if (btn.id === 'sochat-inline-live-tab') return;
      const t = (btn.textContent || '').trim();
      if (t === 'LIVE' || t === '🔴 LIVE') {
        btn.style.display = 'none';
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyCleanSoChatUI);
  } else {
    applyCleanSoChatUI();
  }

  setInterval(applyCleanSoChatUI, 400);
})();
