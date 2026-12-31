// ============================================================================
// SOCHAT - LIVE.JS (WORKING AUDIO + EASY PK + LIVE FEED BAR ON SCREEN)
// ============================================================================

let liveStream = null;
let peerInstance = null;
let peerReady = false;
let activeCalls = {};
let currentRoomHostUid = null;
let currentPkGuestUid = null;
let isCurrentUserHost = false;
let isCurrentUserPKGuest = false;
let isLocalMicMuted = false;
let localCamEnabled = true;
let useFrontCam = true;

let liveDurationInterval = null;
let pkTimerInterval = null;
let liveSeconds = 0;
let pkSeconds = 300;
let hostScore = 0;
let guestScore = 0;
let totalLikesCount = 0;

let activeLivesList = [];
let currentLiveIndex = 0;
let roomRefListener = null;
let chatRefListener = null;
let inviteRefListener = null;
let feedRefListener = null;
let touchStartY = 0;

// ----------------------------------------------------------------------------
// 1. NAQSHADDA (CSS)
// ----------------------------------------------------------------------------
function injectLiveStyles() {
  if (document.getElementById('sochat-live-dynamic-css')) return;
  const style = document.createElement('style');
  style.id = 'sochat-live-dynamic-css';
  style.textContent = `
   #sochat-live-stories-bar {
      position: fixed; top: 54px; left: 0; right: 0; z-index: 9400;
      display: flex; align-items: center; gap: 12px;
      padding: 8px 12px; overflow-x: auto;
      background: #0B0F19;
      border-bottom: 1px solid rgba(250, 204, 21, 0.35);
      font-family: system-ui, -apple-system, sans-serif;
    }
    /* Riix bogga hoos si baarka + LIVE uusan waxba u dul fuulin */
    body {
      padding-top: 94px !important;
    
    }
    #sochat-live-stories-bar::-webkit-scrollbar { display: none; }
    .live-story-item {
      display: flex; flex-direction: column; align-items: center;
      cursor: pointer; flex-shrink: 0; width: 66px;
    }
    .live-story-ring {
      position: relative; width: 54px; height: 54px; border-radius: 50%;
      padding: 2px; background: linear-gradient(45deg, #EF4444, #FACC15);
      display: flex; align-items: center; justify-content: center;
    }
    .live-story-ring.go-live {
      background: linear-gradient(45deg, #22C55E, #16A34A);
    }
    .live-story-ring img {
      width: 100%; height: 100%; border-radius: 50%;
      object-fit: cover; border: 2px solid #0B0F19; background: #1F2937;
    }
    .live-story-badge {
      position: absolute; bottom: -4px; left: 50%; transform: translateX(-50%);
      background: #EF4444; color: #fff; font-size: 9px; font-weight: bold;
      padding: 1px 6px; border-radius: 8px; white-space: nowrap;
      border: 1px solid #0B0F19;
    }
    .live-story-badge.start { background: #16A34A; }
    .live-story-name {
      color: #fff; font-size: 11px; margin-top: 5px;
      max-width: 64px; overflow: hidden; text-overflow: ellipsis;
      white-space: nowrap; text-align: center;
    }
    #sochat-fs-live {
      position: fixed; inset: 0; width: 100vw; height: 100vh;
      background: #0B0F19; z-index: 9999; display: flex;
      flex-direction: column; justify-content: space-between;
      font-family: system-ui, -apple-system, sans-serif; overflow: hidden;
      touch-action: pan-y;
    }
    .fs-top-bar {
      position: absolute; top: 12px; left: 10px; right: 10px;
      display: flex; justify-content: space-between; align-items: center;
      z-index: 10020; gap: 6px;
    }
    .fs-host-pill {
      display: flex; align-items: center; gap: 8px;
      background: rgba(11, 15, 25, 0.85); border: 1.5px solid #FACC15;
      padding: 4px 10px 4px 4px; border-radius: 30px; max-width: 60%;
    }
    .fs-host-pill img {
      width: 34px; height: 34px; border-radius: 50%; object-fit: cover;
      border: 1.5px solid #FACC15; flex-shrink: 0;
    }
    .fs-host-info { overflow: hidden; }
    .fs-host-name {
      color: #FACC15; font-weight: bold; font-size: 13px;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .fs-live-meta { color: #E2E8F0; font-size: 10.5px; white-space: nowrap; }
    .fs-top-actions { display: flex; gap: 5px; align-items: center; flex-shrink: 0; }
    .fs-viewer-pill {
      background: rgba(11, 15, 25, 0.85); color: #fff;
      border: 1px solid rgba(255,255,255,0.25); padding: 5px 9px;
      border-radius: 16px; font-size: 11px; font-weight: bold; cursor: pointer;
    }
    .fs-close-btn {
      background: #EF4444; color: #fff; border: 1.5px solid #fff;
      padding: 5px 10px; border-radius: 18px; font-size: 12px;
      font-weight: bold; cursor: pointer;
    }
    .fs-pk-scorebar {
      position: absolute; top: 60px; left: 10px; right: 10px; z-index: 10020; display: none;
    }
    .pk-scores {
      display: flex; justify-content: space-between; align-items: center;
      background: rgba(11, 15, 25, 0.92); color: #FACC15; font-weight: bold;
      font-size: 12px; padding: 5px 12px; border-radius: 10px 10px 0 0;
      border-top: 1px solid rgba(250,204,21,0.5);
    }
    .pk-progress-track {
      width: 100%; height: 8px; background: #2563EB;
      border-radius: 0 0 10px 10px; overflow: hidden;
    }
    #pk-progress-fill {
      height: 100%; background: linear-gradient(90deg, #EC4899, #EF4444);
      transition: width 0.3s ease; width: 50%;
    }
    .fs-stage-single {
      position: relative; width: 100%; height: 100%; background: #000;
    }
    .fs-stage-single video { width: 100%; height: 100%; object-fit: cover; }
    .fs-stage-pk {
      position: relative; display: flex; width: 100%; height: 56%;
      margin-top: 96px; border-top: 2px solid #FACC15; border-bottom: 2px solid #FACC15;
      background: #000;
    }
    .fs-pk-box {
      width: 50%; height: 100%; position: relative; overflow: hidden; background: #111827;
    }
    .fs-pk-box.right { border-left: 2px solid #FACC15; display: none; }
    .fs-pk-box video { width: 100%; height: 100%; object-fit: cover; }
    .pk-name-tag {
      position: absolute; bottom: 8px; left: 8px; background: rgba(0,0,0,0.78);
      color: #FACC15; padding: 3px 9px; border-radius: 10px; font-size: 11px;
      font-weight: bold; display: none;
    }
    .fs-right-stack {
      position: absolute; right: 10px; bottom: 76px;
      display: flex; flex-direction: column; gap: 9px; z-index: 10020; align-items: center;
    }
    .fs-side-btn {
      width: 44px; height: 44px; border-radius: 50%;
      background: rgba(11, 15, 25, 0.85); border: 1.5px solid #FACC15;
      color: #fff; display: flex; flex-direction: column;
      align-items: center; justify-content: center; font-size: 10px;
      font-weight: bold; cursor: pointer; padding: 0; line-height: 1.15;
    }
    .fs-chat-box {
      position: absolute; bottom: 72px; left: 10px; right: 64px;
      max-height: 185px; overflow-y: auto; display: flex;
      flex-direction: column; gap: 5px; z-index: 10015;
    }
    .fs-msg {
      background: rgba(11, 15, 25, 0.78); color: #fff;
      padding: 5px 10px; border-radius: 12px; font-size: 12.5px;
      width: fit-content; max-width: 100%; word-break: break-word;
    }
    .fs-msg strong { color: #FACC15; }
    .fs-msg-gift { border: 1px solid #FACC15; background: rgba(250, 204, 21, 0.25); color: #FACC15; }
    .fs-bottom-bar {
      position: absolute; bottom: 14px; left: 10px; right: 10px;
      display: flex; gap: 6px; align-items: center; z-index: 10020;
    }
    .fs-bottom-bar input {
      flex: 1; min-width: 0; background: rgba(11, 15, 25, 0.88);
      border: 1px solid #FACC15; color: #fff; padding: 9px 12px;
      border-radius: 22px; font-size: 13px; outline: none;
    }
    .fs-action-btn {
      border: none; padding: 9px 12px; border-radius: 20px;
      font-weight: bold; font-size: 12px; cursor: pointer; flex-shrink: 0;
    }
    .btn-send { background: #FACC15; color: #000; }
    .btn-pk-invite { background: linear-gradient(90deg, #EF4444, #F59E0B); color: #fff; }
    .btn-rose { background: #EC4899; color: #fff; }
    .btn-gift { background: linear-gradient(45deg, #F59E0B, #EF4444); color: #fff; }
    .floating-heart {
      position: absolute; right: 24px; bottom: 120px; font-size: 24px;
      pointer-events: none; z-index: 10040;
      animation: floatUpHeart 1.4s ease-out forwards;
    }
    @keyframes floatUpHeart {
      0% { transform: translateY(0) scale(0.8); opacity: 1; }
      100% { transform: translateY(-180px) scale(1.4); opacity: 0; }
    }
    #sochat-pk-modal, #sochat-pk-incoming, #sochat-pk-winner {
      position: fixed; inset: 0; background: rgba(0,0,0,0.82);
      z-index: 10100; display: flex; align-items: center; justify-content: center; padding: 16px;
    }
    .modal-card {
      background: #111827; width: 100%; max-width: 400px; border-radius: 18px;
      border: 2px solid #FACC15; padding: 18px; color: #fff;
    }
  `;
  document.head.appendChild(style);
}

// ----------------------------------------------------------------------------
// 2. KA SAARIDDA QORAALKA SARE & SOO BANDHIGIDDA DADKA LIVE-KA SHAASHADDA DHEXDEEDA
// ----------------------------------------------------------------------------
function initLiveScreenBarAndCleanNav() {
  injectLiveStyles();

  // Ka saar qoraalka "LIVE (0)" ee geeska sare haddii uu jiro
  const oldTopBtn = document.getElementById('sochat-top-live-btn');
  if (oldTopBtn) oldTopBtn.remove();

  // Nadiifi baarka hoose (ka saar LIVE iyo Soo dhig hoose)
  const cleanBottomNav = () => {
    const candidates = document.querySelectorAll('a, button, div, span, li');
    candidates.forEach((el) => {
      if (el.closest('#sochat-fs-live') || el.closest('#sochat-live-stories-bar')) return;
      const txt = (el.textContent || '').trim();
      const rect = el.getBoundingClientRect();
      if (rect.top > window.innerHeight - 95 && rect.height > 0 && rect.height < 85) {
        if (txt === 'LIVE' || txt === '🔴 LIVE' || txt.includes('Soo dhig') || txt.includes('Post')) {
          const target = el.closest('button, a, [onclick]') || el;
          target.style.display = 'none';
        }
      }
    });
  };
  cleanBottomNav();
  setInterval(cleanBottomNav, 1500);

  // Abuur baarka dadka Live-ka ku jira ee shaashadda dhexdeeda ka muuqda
  if (!document.getElementById('sochat-live-stories-bar')) {
    const bar = document.createElement('div');
    bar.id = 'sochat-live-stories-bar';
    document.body.appendChild(bar);
  }

  renderLiveStoriesBar([]);

  if (window.firebase && firebase.database) {
    if (feedRefListener) firebase.database().ref('live_rooms').off('value', feedRefListener);
    feedRefListener = firebase.database().ref('live_rooms').on('value', (snap) => {
      const rooms = [];
      snap.forEach((child) => {
        const r = child.val();
        if (r && r.isLive) rooms.push(r);
      });
      renderLiveStoriesBar(rooms);
    });
  }
}

async function renderLiveStoriesBar(rooms) {
  const bar = document.getElementById('sochat-live-stories-bar');
  if (!bar) return;

  const user = await getCurrentUserProfile();
  bar.innerHTML = '';

  // 1. Goobada ugu horreysa: "+ Bilow LIVE"
  const startItem = document.createElement('div');
  startItem.className = 'live-story-item';
  startItem.innerHTML = `
    <div class="live-story-ring go-live">
      <img src="${user.hostAvatar || 'https://via.placeholder.com/60'}" alt="Me">
      <span class="live-story-badge start">+ LIVE</span>
    </div>
    <div class="live-story-name" style="color:#4ADE80; font-weight:bold;">Bilow Live</div>
  `;
  startItem.onclick = () => startSoChatHostLive(user);
  bar.appendChild(startItem);

  // 2. Dhammaan dadka Live-ka ku jira (hal taabasho ku daawo)
  rooms.forEach((room) => {
    const item = document.createElement('div');
    item.className = 'live-story-item';
    item.innerHTML = `
      <div class="live-story-ring">
        <img src="${room.hostAvatar || 'https://via.placeholder.com/60'}" alt="${room.hostName}">
        <span class="live-story-badge">🔴 LIVE</span>
      </div>
      <div class="live-story-name">${room.hostName || 'User'}</div>
    `;
    item.onclick = () => {
      joinSoChatLive({
        myUid: user.uid,
        myName: user.hostName,
        hostUid: room.hostUid,
        hostName: room.hostName,
        hostAvatar: room.hostAvatar
      });
    };
    bar.appendChild(item);
  });
}

async function getCurrentUserProfile() {
  let uid = 'user_' + Math.random().toString(36).substring(2, 9);
  let hostName = 'SoChat User';
  let hostAvatar = '';

  if (window.firebase && firebase.auth && firebase.auth().currentUser) {
    const u = firebase.auth().currentUser;
    uid = u.uid;
    hostName = u.displayName || 'SoChat User';
    hostAvatar = u.photoURL || '';

    if (firebase.database) {
      try {
        const snap = await firebase.database().ref('users/' + uid).once('value');
        if (snap.exists()) {
          const d = snap.val();
          hostName = d.name || d.username || d.fullName || hostName;
          hostAvatar = d.avatar || d.photoURL || d.profilePic || hostAvatar;
        }
      } catch (e) {}
    }
  }
  return { uid, hostName, hostAvatar };
}

// ----------------------------------------------------------------------------
// 3. PEERJS WEBRTC & CODKA LABADA DHINAC + DAAWADAYAASHA
// ----------------------------------------------------------------------------
function loadPeerJSLibrary() {
  return new Promise((resolve) => {
    if (window.Peer) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });
}

function initPeerNode(peerId) {
  return new Promise(async (resolve) => {
    await loadPeerJSLibrary();
    if (!window.Peer) return resolve(null);

    if (peerInstance && !peerInstance.destroyed) {
      if (peerInstance.id === peerId && peerReady) return resolve(peerInstance);
      try { peerInstance.destroy(); } catch (e) {}
    }

    peerReady = false;
    const p = new Peer(peerId, {
      debug: 1,
      config: {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' },
          { urls: 'stun:global.stun.twilio.com:3478' }
        ]
      }
    });

    p.on('open', () => {
      peerInstance = p;
      peerReady = true;
      resolve(p);
    });

    p.on('call', (call) => {
      const meta = call.metadata || {};
      if (liveStream) {
        call.answer(liveStream);
      } else {
        call.answer(createViewerAudioVideoStream());
      }
      activeCalls[call.peer] = call;

      call.on('stream', (remoteStream) => {
        if (meta.role === 'pk_guest') {
          enablePKLayout(meta.name || 'Marti');
          attachMediaStream('fs-remote-video', 'fs-remote-audio', remoteStream, false);
        } else if (!isCurrentUserHost && meta.role === 'host') {
          attachMediaStream('fs-local-video', 'fs-local-audio', remoteStream, false);
        }
      });

      call.on('close', () => {
        delete activeCalls[call.peer];
        if (meta.role === 'pk_guest') {
          disablePKLayout();
        }
      });
    });

    p.on('error', (err) => {
      console.warn('PeerJS Notice:', err.type);
      resolve(p);
    });
  });
}

function createViewerAudioVideoStream() {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, 16, 16);
  const videoTrack = canvas.captureStream(1).getVideoTracks()[0];

  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const audioCtx = new AudioCtx();
    const dest = audioCtx.createMediaStreamDestination();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    gain.gain.value = 0;
    osc.connect(gain);
    gain.connect(dest);
    osc.start();
    const audioTrack = dest.stream.getAudioTracks()[0];
    return new MediaStream([videoTrack, audioTrack]);
  } catch (e) {
    return new MediaStream([videoTrack]);
  }
}

function attachMediaStream(videoId, audioId, stream, isMuted) {
  const vid = document.getElementById(videoId);
  const aud = document.getElementById(audioId);
  if (!stream) return;

  stream.getAudioTracks().forEach((t) => {
    t.enabled = true;
  });

  if (vid) {
    vid.srcObject = stream;
    vid.muted = isMuted;
    vid.volume = isMuted ? 0 : 1.0;
    vid.setAttribute('playsinline', 'true');
    vid.setAttribute('webkit-playsinline', 'true');
    vid.play().catch(() => showTapToUnmuteButton());
  }

  if (aud && !isMuted) {
    aud.srcObject = stream;
    aud.muted = false;
    aud.volume = 1.0;
    aud.play().catch(() => showTapToUnmuteButton());
  }
}

function unlockAllLiveAudio() {
  ['fs-local-video', 'fs-remote-video', 'fs-local-audio', 'fs-remote-audio'].forEach((id) => {
    const el = document.getElementById(id);
    if (el && el.srcObject) {
      const shouldMute = (id.includes('local') && isCurrentUserHost) || (id.includes('remote') && isCurrentUserPKGuest);
      el.muted = shouldMute;
      el.volume = shouldMute ? 0 : 1.0;
      el.play().catch(() => {});
    }
  });
  const banner = document.getElementById('fs-unmute-banner');
  if (banner) banner.remove();
}

function showTapToUnmuteButton() {
  if (document.getElementById('fs-unmute-banner')) return;
  const stage = document.getElementById('fs-video-stage');
  if (!stage) return;

  const btn = document.createElement('button');
  btn.id = 'fs-unmute-banner';
  btn.innerHTML = '🔊 Taabo si aad u furto Codka';
  btn.style.cssText = `
    position:absolute; top:50%; left:50%; transform:translate(-50%,-50%);
    z-index:10050; background:#FACC15; color:#000; border:none;
    padding:12px 20px; border-radius:28px; font-weight:bold; font-size:14px;
    box-shadow:0 6px 20px rgba(0,0,0,0.8); cursor:pointer;
  `;
  btn.onclick = unlockAllLiveAudio;
  stage.appendChild(btn);
}

// ----------------------------------------------------------------------------
// 4. DHISMAHA SHAASHADDA LIVE-KA (UI)
// ----------------------------------------------------------------------------
function renderLiveRoomUI({ hostName, hostAvatar, isHost }) {
  injectLiveStyles();
  const existing = document.getElementById('sochat-fs-live');
  if (existing) existing.remove();

  const container = document.createElement('div');
  container.id = 'sochat-fs-live';
  container.innerHTML = `
    <audio id="fs-local-audio" autoplay playsinline></audio>
    <audio id="fs-remote-audio" autoplay playsinline></audio>

    <div class="fs-top-bar">
      <div class="fs-host-pill">
        <img src="${hostAvatar || 'https://via.placeholder.com/40'}" alt="Host">
        <div class="fs-host-info">
          <div class="fs-host-name">${hostName || 'SoChat Host'}</div>
          <div class="fs-live-meta" id="fs-live-timer">🔴 00:00 • ❤️ <span id="fs-like-count">0</span></div>
        </div>
      </div>
      <div class="fs-top-actions">
        <span class="fs-viewer-pill">👁️ <span id="fs-viewer-count">1</span></span>
        <button class="fs-viewer-pill" onclick="unlockAllLiveAudio()" title="Fur Codka">🔊</button>
        <button class="fs-close-btn" onclick="closeLiveRoom()">✕</button>
      </div>
    </div>

    <div class="fs-pk-scorebar" id="fs-pk-bar">
      <div class="pk-scores">
        <span id="pk-host-score">Host: 0</span>
        <span id="pk-timer-text">⚔️ 05:00</span>
        <span id="pk-guest-score">Marti: 0</span>
      </div>
      <div class="pk-progress-track">
        <div id="pk-progress-fill"></div>
      </div>
    </div>

    <div id="fs-video-stage" class="fs-stage-single" onclick="handleScreenTapHeart(event)">
      <div class="fs-pk-box" id="fs-local-box" style="width:100%;">
        <video id="fs-local-video" autoplay playsinline></video>
        <div class="pk-name-tag" id="fs-local-tag">${hostName || 'Host'}</div>
      </div>
      <div class="fs-pk-box right" id="fs-remote-box">
        <video id="fs-remote-video" autoplay playsinline></video>
        <div class="pk-name-tag" id="fs-remote-tag">Marti</div>
      </div>
    </div>

    <div class="fs-right-stack">
      ${!isHost ? `
        <button class="fs-side-btn" onclick="switchLiveRoom(-1)">⬆️<br>Hore</button>
        <button class="fs-side-btn" onclick="switchLiveRoom(1)">⬇️<br>Xiga</button>
      ` : ''}
      ${(isHost || isCurrentUserPKGuest) ? `
        <button class="fs-side-btn" id="btn-toggle-mic" onclick="toggleLocalMic()">🎤<br>Mic</button>
        <button class="fs-side-btn" id="btn-toggle-cam" onclick="toggleLocalCam()">📷<br>Cam</button>
        <button class="fs-side-btn" onclick="switchCamera()">🔄<br>Flip</button>
      ` : ''}
      <button class="fs-side-btn" onclick="sendLiveTapLike(5)">❤️<br><span id="side-like-num">0</span></button>
    </div>

    <div class="fs-chat-box" id="fs-chat-messages">
      <div class="fs-msg"><strong>SoChat:</strong> Taabo shaashadda si aad u dirto Likes ❤️ iyo dhibco!</div>
    </div>

    <div class="fs-bottom-bar">
      <input type="text" id="fs-chat-input" placeholder="Qor fariin..." onkeypress="if(event.key==='Enter') sendLiveChat()">
      <button class="fs-action-btn btn-send" onclick="sendLiveChat()">Dir</button>
      ${isHost ? `<button class="fs-action-btn btn-pk-invite" id="btn-pk-control" onclick="openLivePKInviteModal()">⚔️ Soo Qabo</button>` : ''}
      <button class="fs-action-btn btn-rose" onclick="sendLiveGift('Ubax 🌹', 5)">🌹</button>
      <button class="fs-action-btn btn-gift" onclick="sendLiveGift('Hadiyad 🎁', 50)">🎁</button>
    </div>
  `;

  if (!isHost) {
    container.addEventListener('touchstart', (e) => {
      touchStartY = e.changedTouches[0].screenY;
    }, { passive: true });

    container.addEventListener('touchend', (e) => {
      const diff = touchStartY - e.changedTouches[0].screenY;
      if (Math.abs(diff) > 70) {
        if (diff > 0) switchLiveRoom(1);
        else switchLiveRoom(-1);
      }
    }, { passive: true });
  }

  document.body.appendChild(container);
  startLiveDurationTimer();
}

// ----------------------------------------------------------------------------
// 5. BILAABIDDA LIVE-KA (HOST) & KU BIIRIDDA (VIEWER)
// ----------------------------------------------------------------------------
async function startSoChatHostLive({ uid, hostName, hostAvatar }) {
  cleanPreviousConnections();
  isCurrentUserHost = true;
  isCurrentUserPKGuest = false;
  currentRoomHostUid = uid;
  currentPkGuestUid = null;
  hostScore = 0;
  guestScore = 0;
  totalLikesCount = 0;

  renderLiveRoomUI({ hostName, hostAvatar, isHost: true });

  try {
    liveStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: useFrontCam ? 'user' : 'environment' },
      audio: { echoCancellation: true, noiseSuppression: true }
    });
  } catch (err) {
    liveStream = createViewerAudioVideoStream();
  }

  attachMediaStream('fs-local-video', 'fs-local-audio', liveStream, true);
  await initPeerNode(uid);

  if (window.firebase && firebase.database) {
    const roomRef = firebase.database().ref('live_rooms/' + uid);
    await roomRef.set({
      hostUid: uid,
      hostName: hostName || 'SoChat User',
      hostAvatar: hostAvatar || '',
      isLive: true,
      pkGuestUid: null,
      pkGuestName: null,
      hostScore: 0,
      guestScore: 0,
      likes: 0,
      startedAt: firebase.database.ServerValue.TIMESTAMP
    });
    roomRef.onDisconnect().remove();
    listenToRoomUpdates(uid);
    listenForIncomingPKInvites(uid, hostName);
  }
}

async function joinSoChatLive({ myUid, myName, hostUid, hostName, hostAvatar }) {
  cleanPreviousConnections();
  isCurrentUserHost = false;
  isCurrentUserPKGuest = false;
  currentRoomHostUid = hostUid;
  currentPkGuestUid = null;

  renderLiveRoomUI({ hostName, hostAvatar, isHost: false });
  await fetchAllActiveLives();

  const viewerId = myUid || ('viewer_' + Math.random().toString(36).substring(2, 9));
  const peer = await initPeerNode(viewerId);
  if (!peer) return;

  if (window.firebase && firebase.database) {
    const viewerRef = firebase.database().ref(`live_rooms/${hostUid}/viewers/${viewerId}`);
    await viewerRef.set({ name: myName || 'Daawade', joinedAt: Date.now() });
    viewerRef.onDisconnect().remove();
  }

  const avStream = createViewerAudioVideoStream();
  const callHost = peer.call(hostUid, avStream, { metadata: { role: 'viewer' } });
  if (callHost) {
    activeCalls[hostUid] = callHost;
    callHost.on('stream', (hostStream) => {
      attachMediaStream('fs-local-video', 'fs-local-audio', hostStream, false);
    });
  }

  listenToRoomUpdates(hostUid);
}

// ----------------------------------------------------------------------------
// 6. SOO QABASHADA PK (SOO QABO + AQBAL / DIID)
// ----------------------------------------------------------------------------
async function openLivePKInviteModal() {
  if (currentPkGuestUid) {
    stopPKBattle();
    return;
  }
  if (!window.firebase || !firebase.database) return;

  const snap = await firebase.database().ref('live_rooms').once('value');
  const existing = document.getElementById('sochat-pk-modal');
  if (existing) existing.remove();

  let listHtml = '';
  snap.forEach((child) => {
    const r = child.val();
    if (r && r.isLive && r.hostUid !== currentRoomHostUid) {
      listHtml += `
        <div style="display:flex; justify-content:space-between; align-items:center; padding:10px 0; border-bottom:1px solid rgba(255,255,255,0.1);">
          <div style="display:flex; align-items:center; gap:10px;">
            <img src="${r.hostAvatar || 'https://via.placeholder.com/40'}" style="width:38px; height:38px; border-radius:50%; object-fit:cover; border:1px solid #FACC15;">
            <div>
              <strong style="color:#FACC15;">${r.hostName}</strong>
              <div style="font-size:11px; color:#4ADE80;">🔴 Live ku jira hadda</div>
            </div>
          </div>
          <button class="fs-action-btn btn-pk-invite" onclick="sendPKInviteToHost('${r.hostUid}', '${r.hostName}')">⚔️ Soo Qabo</button>
        </div>
      `;
    }
  });

  if (!listHtml) {
    listHtml = '<p style="color:#9CA3AF; text-align:center; padding:18px 0;">Hadda ma jiro qof kale oo Live ku jira.</p>';
  }

  const modal = document.createElement('div');
  modal.id = 'sochat-pk-modal';
  modal.innerHTML = `
    <div class="modal-card">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
        <h3 style="margin:0; color:#FACC15; font-size:16px;">⚔️ Dadka Live-ka ku jira</h3>
        <button onclick="document.getElementById('sochat-pk-modal').remove()" style="background:none; border:none; color:#fff; font-size:18px; cursor:pointer;">✕</button>
      </div>
      ${listHtml}
    </div>
  `;
  document.body.appendChild(modal);
}

async function sendPKInviteToHost(targetHostUid, targetHostName) {
  const modal = document.getElementById('sochat-pk-modal');
  if (modal) modal.remove();

  if (!window.firebase || !firebase.database) return;
  const user = await getCurrentUserProfile();

  await firebase.database().ref(`pk_invites/${targetHostUid}`).set({
    fromUid: currentRoomHostUid,
    fromName: user.hostName,
    status: 'pending',
    sentAt: Date.now()
  });

  appendChatMessage('Nidaamka', `Codsi PK ayaa loo diray ${targetHostName}...`, false);
}

function listenForIncomingPKInvites(myHostUid, myHostName) {
  if (!window.firebase || !firebase.database) return;
  const invRef = firebase.database().ref(`pk_invites/${myHostUid}`);
  if (inviteRefListener) invRef.off('value', inviteRefListener);

  inviteRefListener = invRef.on('value', (snap) => {
    if (!snap.exists()) return;
    const inv = snap.val();

    if (inv.status === 'pending') {
      showIncomingPKInvitePopup(inv, myHostUid, myHostName);
    } else if (inv.status === 'accepted' && inv.guestUid) {
      connectToPKPartner(inv.guestUid, inv.guestName);
      invRef.remove();
    } else if (inv.status === 'declined') {
      appendChatMessage('Nidaamka', 'Codsigaagii PK waa la diiday.', false);
      invRef.remove();
    }
  });
}

function showIncomingPKInvitePopup(inv, myHostUid, myHostName) {
  if (document.getElementById('sochat-pk-incoming')) return;
  const popup = document.createElement('div');
  popup.id = 'sochat-pk-incoming';
  popup.innerHTML = `
    <div class="modal-card" style="text-align:center;">
      <div style="font-size:28px; margin-bottom:6px;">⚔️</div>
      <h3 style="margin:0 0 6px; color:#FACC15;">Codsi PK Match!</h3>
      <p style="font-size:13.5px; color:#E5E7EB; margin-bottom:16px;">
        <strong>${inv.fromName}</strong> ayaa kugu casuumay ciyaar PK ah.
      </p>
      <div style="display:flex; gap:10px; justify-content:center;">
        <button id="btn-accept-pk" class="fs-action-btn" style="background:#22C55E; color:#fff; flex:1;">✅ Aqbal</button>
        <button id="btn-decline-pk" class="fs-action-btn" style="background:#EF4444; color:#fff; flex:1;">❌ Diid</button>
      </div>
    </div>
  `;
  document.body.appendChild(popup);

  document.getElementById('btn-accept-pk').onclick = async () => {
    popup.remove();
    await firebase.database().ref(`pk_invites/${inv.fromUid}`).set({
      status: 'accepted',
      guestUid: myHostUid,
      guestName: myHostName
    });
    await firebase.database().ref(`pk_invites/${myHostUid}`).remove();
    connectToPKPartner(inv.fromUid, inv.fromName);
  };

  document.getElementById('btn-decline-pk').onclick = async () => {
    popup.remove();
    await firebase.database().ref(`pk_invites/${inv.fromUid}`).set({ status: 'declined' });
    await firebase.database().ref(`pk_invites/${myHostUid}`).remove();
  };
}

async function connectToPKPartner(partnerUid, partnerName) {
  currentPkGuestUid = partnerUid;
  enablePKLayout(partnerName);
  startPKTimer();

  const pkBtn = document.getElementById('btn-pk-control');
  if (pkBtn) pkBtn.textContent = '🛑 Jooji PK';

  if (peerInstance && liveStream) {
    const call = peerInstance.call(partnerUid, liveStream, {
      metadata: { role: 'pk_guest', name: partnerName }
    });
    if (call) {
      activeCalls[partnerUid] = call;
      call.on('stream', (partnerStream) => {
        attachMediaStream('fs-remote-video', 'fs-remote-audio', partnerStream, false);
      });
    }
  }

  if (window.firebase && firebase.database && currentRoomHostUid) {
    await firebase.database().ref(`live_rooms/${currentRoomHostUid}`).update({
      pkGuestUid: partnerUid,
      pkGuestName: partnerName,
      hostScore: 0,
      guestScore: 0
    });
  }
}

async function stopPKBattle() {
  if (currentPkGuestUid && activeCalls[currentPkGuestUid]) {
    try { activeCalls[currentPkGuestUid].close(); } catch (e) {}
    delete activeCalls[currentPkGuestUid];
  }
  currentPkGuestUid = null;
  disablePKLayout();

  const pkBtn = document.getElementById('btn-pk-control');
  if (pkBtn) pkBtn.textContent = '⚔️ Soo Qabo';

  if (window.firebase && firebase.database && currentRoomHostUid) {
    await firebase.database().ref(`live_rooms/${currentRoomHostUid}`).update({
      pkGuestUid: null,
      pkGuestName: null
    });
  }
}

// ----------------------------------------------------------------------------
// 7. DHAGEYSIGA FIREBASE RTDB (VIEWERS, LIKES, PK SCORES, DUAL AUDIO, CHAT)
// ----------------------------------------------------------------------------
function listenToRoomUpdates(hostUid) {
  if (!window.firebase || !firebase.database) return;
  const db = firebase.database();

  if (roomRefListener) db.ref(`live_rooms/${hostUid}`).off('value', roomRefListener);
  roomRefListener = db.ref(`live_rooms/${hostUid}`).on('value', (snap) => {
    if (!snap.exists()) {
      if (!isCurrentUserHost) {
        appendChatMessage('Nidaamka', 'Live-ku wuu dhammaaday.', false);
        setTimeout(() => switchLiveRoom(1), 1500);
      }
      return;
    }

    const data = snap.val();
    hostScore = data.hostScore || 0;
    guestScore = data.guestScore || 0;
    totalLikesCount = data.likes || 0;

    const likeEl = document.getElementById('fs-like-count');
    const sideLikeEl = document.getElementById('side-like-num');
    if (likeEl) likeEl.textContent = totalLikesCount;
    if (sideLikeEl) sideLikeEl.textContent = totalLikesCount;

    const vCount = data.viewers ? Object.keys(data.viewers).length : 0;
    const vEl = document.getElementById('fs-viewer-count');
    if (vEl) vEl.textContent = isCurrentUserHost ? vCount + 1 : Math.max(1, vCount);

    updatePKScores(data.hostName, data.pkGuestName);

    if (data.pkGuestUid) {
      enablePKLayout(data.pkGuestName || 'Marti');
      if (!isCurrentUserHost && currentPkGuestUid !== data.pkGuestUid && peerInstance) {
        currentPkGuestUid = data.pkGuestUid;
        const avStream = createViewerAudioVideoStream();
        const guestCall = peerInstance.call(data.pkGuestUid, avStream, { metadata: { role: 'viewer' } });
        if (guestCall) {
          activeCalls[data.pkGuestUid] = guestCall;
          guestCall.on('stream', (guestStream) => {
            attachMediaStream('fs-remote-video', 'fs-remote-audio', guestStream, false);
          });
        }
      }
    } else if (!isCurrentUserHost) {
      currentPkGuestUid = null;
      disablePKLayout();
    }
  });

  if (chatRefListener) db.ref(`live_rooms/${hostUid}/messages`).off('child_added', chatRefListener);
  const box = document.getElementById('fs-chat-messages');
  if (box) box.innerHTML = '';

  chatRefListener = db.ref(`live_rooms/${hostUid}/messages`).limitToLast(30).on('child_added', (snap) => {
    const m = snap.val();
    if (m) appendChatMessage(m.sender, m.text, m.isGift);
  });
}

// ----------------------------------------------------------------------------
// 8. GARAACIDDA SHAASHADDA (LIKES + TOP PK POINTS) & HADIYADAHA
// ----------------------------------------------------------------------------
function handleScreenTapHeart() {
  unlockAllLiveAudio();
  spawnFloatingHeart();
  sendLiveTapLike(1);
}

function spawnFloatingHeart() {
  const stage = document.getElementById('sochat-fs-live');
  if (!stage) return;
  const heart = document.createElement('div');
  heart.className = 'floating-heart';
  heart.textContent = ['❤️', '💛', '💖', '🔥'][Math.floor(Math.random() * 4)];
  stage.appendChild(heart);
  setTimeout(() => heart.remove(), 1400);
}

async function sendLiveTapLike(points = 1) {
  spawnFloatingHeart();
  if (window.firebase && firebase.database && currentRoomHostUid) {
    const roomRef = firebase.database().ref(`live_rooms/${currentRoomHostUid}`);
    roomRef.transaction((room) => {
      if (room) {
        room.likes = (room.likes || 0) + 1;
        if (room.pkGuestUid) {
          room.hostScore = (room.hostScore || 0) + points;
        }
      }
      return room;
    });
  } else {
    totalLikesCount++;
    const likeEl = document.getElementById('fs-like-count');
    const sideLikeEl = document.getElementById('side-like-num');
    if (likeEl) likeEl.textContent = totalLikesCount;
    if (sideLikeEl) sideLikeEl.textContent = totalLikesCount;
    if (currentPkGuestUid) {
      hostScore += points;
      updatePKScores();
    }
  }
}

async function sendLiveGift(giftName, points) {
  spawnFloatingHeart();
  const user = await getCurrentUserProfile();

  if (window.firebase && firebase.database && currentRoomHostUid) {
    const db = firebase.database();
    const roomRef = db.ref(`live_rooms/${currentRoomHostUid}`);
    roomRef.transaction((room) => {
      if (room) {
        room.hostScore = (room.hostScore || 0) + points;
      }
      return room;
    });
    await db.ref(`live_rooms/${currentRoomHostUid}/messages`).push({
      sender: user.hostName,
      text: `waxuu diray ${giftName} (+${points} dhibcood)`,
      isGift: true,
      createdAt: Date.now()
    });
  } else {
    hostScore += points;
    updatePKScores();
    appendChatMessage('Adiga', `waxaad dirtay ${giftName} (+${points} dhibcood)`, true);
  }
}

async function sendLiveChat() {
  const input = document.getElementById('fs-chat-input');
  if (!input || !input.value.trim()) return;
  const text = input.value.trim();
  input.value = '';

  const user = await getCurrentUserProfile();
  if (window.firebase && firebase.database && currentRoomHostUid) {
    await firebase.database().ref(`live_rooms/${currentRoomHostUid}/messages`).push({
      sender: user.hostName,
      text: text,
      isGift: false,
      createdAt: Date.now()
    });
  } else {
    appendChatMessage('Adiga', text, false);
  }
}

function appendChatMessage(sender, text, isGift) {
  const box = document.getElementById('fs-chat-messages');
  if (!box) return;
  const div = document.createElement('div');
  div.className = isGift ? 'fs-msg fs-msg-gift' : 'fs-msg';
  div.innerHTML = `<strong>${sender}:</strong> ${text}`;
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
}

// ----------------------------------------------------------------------------
// 9. SHAASHADDA PK, SAACADDA & GUULEYSTAHA
// ----------------------------------------------------------------------------
function enablePKLayout(guestName) {
  const stage = document.getElementById('fs-video-stage');
  const localBox = document.getElementById('fs-local-box');
  const remoteBox = document.getElementById('fs-remote-box');
  const pkBar = document.getElementById('fs-pk-bar');

  if (!stage) return;
  stage.className = 'fs-stage-pk';
  localBox.style.width = '50%';
  remoteBox.style.display = 'block';
  pkBar.style.display = 'block';
  document.getElementById('fs-local-tag').style.display = 'block';
  document.getElementById('fs-remote-tag').style.display = 'block';
  if (guestName) document.getElementById('fs-remote-tag').textContent = guestName;
}

function disablePKLayout() {
  const stage = document.getElementById('fs-video-stage');
  const localBox = document.getElementById('fs-local-box');
  const remoteBox = document.getElementById('fs-remote-box');
  const pkBar = document.getElementById('fs-pk-bar');

  if (!stage) return;
  stage.className = 'fs-stage-single';
  localBox.style.width = '100%';
  remoteBox.style.display = 'none';
  pkBar.style.display = 'none';
  document.getElementById('fs-local-tag').style.display = 'none';
  document.getElementById('fs-remote-tag').style.display = 'none';
  clearInterval(pkTimerInterval);
}

function updatePKScores(hName = 'Host', gName = 'Marti') {
  const hEl = document.getElementById('pk-host-score');
  const gEl = document.getElementById('pk-guest-score');
  const fill = document.getElementById('pk-progress-fill');
  if (hEl) hEl.textContent = `${hName}: ${hostScore}`;
  if (gEl) gEl.textContent = `${gName}: ${guestScore}`;
  const total = hostScore + guestScore;
  if (fill) fill.style.width = total === 0 ? '50%' : `${(hostScore / total) * 100}%`;
}

function startPKTimer() {
  clearInterval(pkTimerInterval);
  pkSeconds = 300;
  pkTimerInterval = setInterval(() => {
    pkSeconds--;
    const m = String(Math.floor(pkSeconds / 60)).padStart(2, '0');
    const s = String(pkSeconds % 60).padStart(2, '0');
    const el = document.getElementById('pk-timer-text');
    if (el) el.textContent = `⚔️ ${m}:${s}`;
    if (pkSeconds <= 0) {
      clearInterval(pkTimerInterval);
      announcePKWinner();
    }
  }, 1000);
}

function announcePKWinner() {
  if (document.getElementById('sochat-pk-winner')) return;
  const winnerText = hostScore > guestScore
    ? `🏆 Host ayaa ku guuleystay (${hostScore} vs ${guestScore})!`
    : guestScore > hostScore
      ? `🏆 Martida ayaa ku guuleysatay (${guestScore} vs ${hostScore})!`
      : `🤝 Ciyaartu waxay ku dhammaatay Barbare (${hostScore} - ${guestScore})!`;

  const banner = document.createElement('div');
  banner.id = 'sochat-pk-winner';
  banner.innerHTML = `
    <div class="modal-card" style="text-align:center;">
      <div style="font-size:36px; margin-bottom:8px;">🏆</div>
      <h3 style="margin:0 0 8px; color:#FACC15;">Natiijada Ciyaarta PK</h3>
      <p style="font-size:15px; color:#fff; margin-bottom:16px;">${winnerText}</p>
      <button onclick="document.getElementById('sochat-pk-winner').remove()" class="fs-action-btn btn-send" style="width:100%;">Ok</button>
    </div>
  `;
  document.body.appendChild(banner);
}

// ----------------------------------------------------------------------------
// 10. KALA WAREEGIDDA LIVE-YADA, MIC, CAM & XIRIDDA QOLKA
// ----------------------------------------------------------------------------
async function fetchAllActiveLives() {
  if (!window.firebase || !firebase.database) return;
  const snap = await firebase.database().ref('live_rooms').once('value');
  activeLivesList = [];
  snap.forEach((child) => {
    const r = child.val();
    if (r && r.isLive) activeLivesList.push(r);
  });
  currentLiveIndex = activeLivesList.findIndex((r) => r.hostUid === currentRoomHostUid);
  if (currentLiveIndex === -1) currentLiveIndex = 0;
}

async function switchLiveRoom(direction) {
  if (isCurrentUserHost) return;
  await fetchAllActiveLives();
  if (activeLivesList.length <= 1) {
    appendChatMessage('Nidaamka', 'Ma jiro Live kale oo hadda furan.', false);
    return;
  }

  currentLiveIndex = (currentLiveIndex + direction + activeLivesList.length) % activeLivesList.length;
  const nextRoom = activeLivesList[currentLiveIndex];
  if (nextRoom && nextRoom.hostUid !== currentRoomHostUid) {
    const user = await getCurrentUserProfile();
    joinSoChatLive({
      myUid: user.uid,
      myName: user.hostName,
      hostUid: nextRoom.hostUid,
      hostName: nextRoom.hostName,
      hostAvatar: nextRoom.hostAvatar
    });
  }
}

function toggleLocalMic() {
  if (!liveStream) return;
  isLocalMicMuted = !isLocalMicMuted;
  liveStream.getAudioTracks().forEach((t) => (t.enabled = !isLocalMicMuted));
  const btn = document.getElementById('btn-toggle-mic');
  if (btn) btn.innerHTML = isLocalMicMuted ? '🔇<br>Muted' : '🎤<br>Mic';
}

function toggleLocalCam() {
  if (!liveStream) return;
  localCamEnabled = !localCamEnabled;
  liveStream.getVideoTracks().forEach((t) => (t.enabled = localCamEnabled));
  const btn = document.getElementById('btn-toggle-cam');
  if (btn) btn.innerHTML = localCamEnabled ? '📷<br>Cam' : '🚫<br>Off';
}

async function switchCamera() {
  if (!liveStream) return;
  useFrontCam = !useFrontCam;
  try {
    const newStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: useFrontCam ? 'user' : 'environment' },
      audio: true
    });
    const newTrack = newStream.getVideoTracks()[0];
    const oldTrack = liveStream.getVideoTracks()[0];
    if (oldTrack) {
      liveStream.removeTrack(oldTrack);
      oldTrack.stop();
    }
    liveStream.addTrack(newTrack);

    Object.values(activeCalls).forEach((call) => {
      const sender = call.peerConnection?.getSenders().find((s) => s.track?.kind === 'video');
      if (sender) sender.replaceTrack(newTrack);
    });
  } catch (e) {}
}

function startLiveDurationTimer() {
  clearInterval(liveDurationInterval);
  liveSeconds = 0;
  liveDurationInterval = setInterval(() => {
    liveSeconds++;
    const m = String(Math.floor(liveSeconds / 60)).padStart(2, '0');
    const s = String(liveSeconds % 60).padStart(2, '0');
    const el = document.getElementById('fs-live-timer');
    if (el) {
      el.innerHTML = `🔴 ${m}:${s} • ❤️ <span id="fs-like-count">${totalLikesCount}</span>`;
    }
  }, 1000);
}

function cleanPreviousConnections() {
  Object.values(activeCalls).forEach((c) => { try { c.close(); } catch (e) {} });
  activeCalls = {};
  if (window.firebase && firebase.database && currentRoomHostUid) {
    const db = firebase.database();
    if (roomRefListener) db.ref(`live_rooms/${currentRoomHostUid}`).off('value', roomRefListener);
    if (chatRefListener) db.ref(`live_rooms/${currentRoomHostUid}/messages`).off('child_added', chatRefListener);
    if (!isCurrentUserHost && peerInstance) {
      db.ref(`live_rooms/${currentRoomHostUid}/viewers/${peerInstance.id}`).remove().catch(() => {});
    }
  }
  roomRefListener = null;
  chatRefListener = null;
}

async function closeLiveRoom() {
  clearInterval(liveDurationInterval);
  clearInterval(pkTimerInterval);
  cleanPreviousConnections();

  if (isCurrentUserHost && window.firebase && firebase.database && currentRoomHostUid) {
    try {
      await firebase.database().ref(`live_rooms/${currentRoomHostUid}`).remove();
    } catch (e) {}
  }

  if (liveStream) {
    liveStream.getTracks().forEach((t) => t.stop());
    liveStream = null;
  }
  if (peerInstance) {
    try { peerInstance.destroy(); } catch (e) {}
    peerInstance = null;
  }

  const el = document.getElementById('sochat-fs-live');
  if (el) el.remove();
}

// Qari sanduuqa "Sawir / Muuqaal" iyo "Soo dhig (Post)" ee dusha sare
setInterval(() => {
  document.querySelectorAll('div, section, form').forEach(el => {
    const txt = (el.innerText || '').trim();
    if (
      txt.includes('Sawir / Muuqaal') &&
      txt.includes('Soo dhig (Post)') &&
      !txt.includes('Community') &&
      el.offsetHeight < 280
    ) {
      el.style.display = 'none';
    }
  });
}, 800);
// ----------------------------------------------------------------------------
// 11. KICINTA TOOSKA AH MARKA BOGGU FURMO
// ----------------------------------------------------------------------------
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initLiveScreenBarAndCleanNav);
} else {
  initLiveScreenBarAndCleanNav();// Isku xir hal saf: LIVE | Community | Following | For You
setInterval(() => {
  // 1. Qari baarkii weynaa ee goobooyinka lahaa si hal saf loogu mideeyo
  const oldBar = document.getElementById('sochat-live-stories-bar');
  if (oldBar) oldBar.style.display = 'none';
  document.body.style.paddingTop = '56px';

  // 2. Hel safka ay ku jiraan Community, Following, For You
  const allEls = Array.from(document.querySelectorAll('button, a, div, span'));
  const commBtn = allEls.find(el => (el.innerText || '').trim() === 'Community' && el.children.length === 0);

  if (commBtn && commBtn.parentElement && !document.getElementById('sochat-inline-live-tab')) {
    const tabRow = commBtn.parentElement;
    tabRow.style.display = 'flex';
    tabRow.style.alignItems = 'center';
    tabRow.style.justifyContent = 'center';
    tabRow.style.gap = '14px';

    // Abuur badhanka LIVE oo la mid ah qaabka Community / Following / For You
    const liveTab = document.createElement(commBtn.tagName.toLowerCase() === 'button' ? 'button' : 'span');
    liveTab.id = 'sochat-inline-live-tab';
    liveTab.innerHTML = '🔴 LIVE';
    liveTab.style.cssText = 'color:#EF4444; font-weight:bold; font-size:14px; cursor:pointer; display:inline-flex; align-items:center; gap:4px; background:rgba(239,68,68,0.12); border:1px solid #EF4444; padding:4px 10px; border-radius:16px;';
    liveTab.onclick = () => {
      if (typeof startSoChatLive === 'function') startSoChatLive();
    };

    // Geli LIVE ka hor Community (LIVE | Community | Following | For You)
    tabRow.insertBefore(liveTab, commBtn);
  }
}// 1. Qari sanduuqa "Maxaa cusub maanta?" / "Sawir / Muuqaal" / "Soo dhig (Post)"
  document.querySelectorAll('div, section, form').forEach(el => {
    const txt = (el.innerText || '').trim();
    if (
      txt.includes('Sawir / Muuqaal') &&
      txt.includes('Soo dhig (Post)') &&
      !txt.includes('Community') &&
      el.offsetHeight < 280
    ) {
      el.style.display = 'none';
    }
  });

  // 2. Qari badhanka LIVE ee baarka hoose
  document.querySelectorAll('nav button, nav a, footer button, footer a, .bottom-nav button, .bottom-nav a, [class*="bottom"] div, [class*="nav"] button').forEach(btn => {
    if (btn.id === 'sochat-inline-live-tab') return;
    const t = (btn.innerText || '').trim();
    if (t === 'LIVE' || t === '🔴 LIVE') {
      btn.style.display = 'none';
    }
  });
}, 800);
