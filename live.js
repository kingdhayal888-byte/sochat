// =========================================================
// SOCHAT - LIVE.JS (TIKTOK UI, WEBRTC, PK BATTLE & COINS)
// =========================================================

let liveStream = null;
let peerConnection = null;
let currentLiveId = null;
let currentRoomHostUid = null;
let liveDurationInterval = null;
let pkTimerInterval = null;
let liveSeconds = 0;
let pkSeconds = 180;
let useFrontCam = true;

const rtcConfig = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' }
  ]
};

// Inject Isolated Styles for Fullscreen TikTok LIVE & PK UI
function injectSoChatLiveStyles() {
  if (document.getElementById('sochat-live-dynamic-styles')) return;
  const style = document.createElement('style');
  style.id = 'sochat-live-dynamic-styles';
  style.textContent = `
    #sochat-fs-live {
      position: fixed;
      inset: 0;
      width: 100vw;
      height: 100vh;
      background: #0B0F19;
      z-index: 9500;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      overflow: hidden;
    }
    .fs-top-bar {
      position: absolute;
      top: env(safe-area-inset-top, 16px);
      padding-top: 10px;
      left: 12px;
      right: 12px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      z-index: 9520;
    }
    .fs-host-pill {
      display: flex;
      align-items: center;
      gap: 8px;
      background: rgba(17, 24, 39, 0.82);
      border: 1px solid rgba(250, 204, 21, 0.45);
      padding: 4px 10px 4px 4px;
      border-radius: 30px;
      backdrop-filter: blur(8px);
    }
    .fs-host-pill img {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      object-fit: cover;
      border: 1.5px solid #FACC15;
    }
    .fs-host-name {
      color: #FACC15;
      font-weight: 700;
      font-size: 13px;
      line-height: 1.2;
    }
    .fs-live-meta {
      color: #E2E8F0;
      font-size: 11px;
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .fs-follow-btn {
      background: #FACC15;
      color: #0B0F19;
      border: none;
      padding: 5px 11px;
      border-radius: 20px;
      font-weight: 700;
      font-size: 12px;
      cursor: pointer;
      margin-left: 4px;
    }
    .fs-follow-btn.following {
      background: rgba(255, 255, 255, 0.15);
      color: #FACC15;
      border: 1px solid #FACC15;
    }
    .fs-top-actions {
      display: flex;
      gap: 8px;
      align-items: center;
    }
    .fs-stat-chip {
      background: rgba(17, 24, 39, 0.82);
      border: 1px solid rgba(250, 204, 21, 0.35);
      color: #fff;
      padding: 6px 10px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 600;
    }
    .fs-pk-btn {
      background: linear-gradient(90deg, #EF4444, #FACC15);
      color: #0B0F19;
      font-weight: 800;
      border: none;
      padding: 6px 12px;
      border-radius: 20px;
      font-size: 12px;
      cursor: pointer;
    }
    .fs-close-btn {
      background: rgba(17, 24, 39, 0.85);
      color: #fff;
      border: 1px solid rgba(255, 255, 255, 0.25);
      width: 34px;
      height: 34px;
      border-radius: 50%;
      font-size: 16px;
      font-weight: bold;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }
    /* PK Battle Score Bar */
    .fs-pk-scorebar {
      position: absolute;
      top: 76px;
      left: 12px;
      right: 12px;
      z-index: 9520;
    }
    .pk-scores {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: rgba(11, 15, 25, 0.85);
      color: #FACC15;
      font-weight: 800;
      font-size: 13px;
      padding: 5px 12px;
      border-radius: 10px 10px 0 0;
      border: 1px solid rgba(250, 204, 21, 0.35);
      border-bottom: none;
    }
    .pk-progress-track {
      width: 100%;
      height: 7px;
      background: #3B82F6;
      border-radius: 0 0 10px 10px;
      overflow: hidden;
    }
    #pk-progress-fill {
      height: 100%;
      background: #EF4444;
      transition: width 0.35s ease;
    }
    /* Video Stage */
    .fs-stage-single {
      width: 100%;
      height: 100%;
      position: relative;
      background: #000;
    }
    .fs-stage-single video {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .fs-stage-pk {
      display: flex;
      width: 100%;
      height: 58%;
      margin-top: 112px;
      border-top: 2px solid #FACC15;
      border-bottom: 2px solid #FACC15;
      background: #000;
    }
    .fs-stage-pk > video, .fs-pk-right-box {
      width: 50%;
      height: 100%;
      object-fit: cover;
      position: relative;
    }
    .fs-pk-right-box {
      background: #111827;
      border-left: 2px solid #FACC15;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .fs-pk-right-box video {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .pk-guest-badge {
      position: absolute;
      bottom: 8px;
      right: 8px;
      background: rgba(11, 15, 25, 0.8);
      color: #FACC15;
      border: 1px solid #FACC15;
      padding: 3px 9px;
      border-radius: 12px;
      font-size: 11px;
      font-weight: 700;
    }
    /* Gift Banner Overlay */
    #fs-gift-banner {
      position: absolute;
      bottom: 275px;
      left: 12px;
      background: linear-gradient(90deg, rgba(250, 204, 21, 0.92), rgba(234, 179, 8, 0.85));
      color: #0B0F19;
      padding: 7px 14px;
      border-radius: 25px;
      font-weight: 800;
      font-size: 13px;
      z-index: 9525;
      display: none;
      box-shadow: 0 4px 15px rgba(250, 204, 21, 0.4);
    }
    /* Right Side Floating Action Buttons */
    .fs-side-actions {
      position: absolute;
      right: 12px;
      bottom: 84px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      z-index: 9520;
    }
    .fs-side-btn {
      width: 44px;
      height: 44px;
      border-radius: 50%;
      background: rgba(17, 24, 39, 0.82);
      border: 1px solid rgba(250, 204, 21, 0.45);
      color: #FACC15;
      font-size: 18px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }
    /* Chat Overlay */
    .fs-chat-box {
      position: absolute;
      bottom: 78px;
      left: 12px;
      width: 76%;
      max-height: 190px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 6px;
      z-index: 9520;
    }
    .fs-msg {
      background: rgba(17, 24, 39, 0.72);
      color: #fff;
      padding: 6px 11px;
      border-radius: 14px;
      font-size: 13px;
      width: fit-content;
      max-width: 100%;
      word-break: break-word;
    }
    .fs-msg strong { color: #FACC15; }
    .fs-msg-gift {
      border: 1px solid #FACC15;
      background: rgba(250, 204, 21, 0.22);
      color: #FEF08A;
    }
    .fs-msg-sys {
      color: #4ADE80;
      font-style: italic;
      font-size: 12px;
    }
    /* Bottom Input & Gift Bar */
    .fs-bottom-bar {
      position: absolute;
      bottom: env(safe-area-inset-bottom, 18px);
      padding-bottom: 8px;
      left: 12px;
      right: 12px;
      display: flex;
      gap: 8px;
      align-items: center;
      z-index: 9520;
    }
    .fs-bottom-bar input {
      flex: 1;
      background: rgba(17, 24, 39, 0.85);
      border: 1px solid rgba(250, 204, 21, 0.45);
      color: #fff;
      padding: 10px 15px;
      border-radius: 25px;
      font-size: 14px;
      outline: none;
    }
    .fs-send-btn {
      width: 42px;
      height: 42px;
      border-radius: 50%;
      background: rgba(17, 24, 39, 0.88);
      color: #FACC15;
      border: 1px solid #FACC15;
      font-size: 16px;
      cursor: pointer;
    }
    .fs-gift-btn {
      width: 44px;
      height: 44px;
      border-radius: 50%;
      background: #FACC15;
      color: #0B0F19;
      border: none;
      font-size: 20px;
      cursor: pointer;
      box-shadow: 0 2px 10px rgba(250, 204, 21, 0.4);
    }
    #fs-unmute-btn {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: #FACC15;
      color: #0B0F19;
      border: none;
      padding: 12px 20px;
      border-radius: 25px;
      font-weight: 800;
      font-size: 14px;
      z-index: 9530;
      display: none;
      cursor: pointer;
    }
  `;
  document.head.appendChild(style);
}

document.addEventListener('DOMContentLoaded', () => {
  injectSoChatLiveStyles();

  const btnStartLive = document.getElementById('btn-start-live');
  const btnStopLive = document.getElementById('btn-stop-live');
  const chatInput = document.getElementById('live-chat-input');
  const btnSendMsg = document.getElementById('btn-send-live-msg');
  const btnSendGift = document.getElementById('btn-send-gift');

  // 1. Bilow Tebinta Tooska ah (Start LIVE)
  if (btnStartLive) {
    btnStartLive.addEventListener('click', async () => {
      const user = auth.currentUser;
      if (!user) return alert("Fadlan gal akoonkaaga si aad LIVE u bilowdo.");

      const titleInput = prompt("Geli cinwaanka LIVE-kaaga:", "Ku soo dhawaada LIVE-kayga SoChat!");
      if (titleInput === null) return;

      try {
        liveStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        const userData = window.currentUserData || {};
        const hostName = userData.name || user.email.split('@')[0];
        const hostAvatar = userData.avatar || "icon-192.png";

        currentLiveId = user.uid;
        currentRoomHostUid = user.uid;

        // Nadiifi fariimihii iyo xogtii LIVE-kii hore
        await db.ref(`live_chats/${currentLiveId}`).remove();
        await db.ref(`webrtc/${currentLiveId}`).remove();

        await db.ref('lives/' + currentLiveId).set({
          hostUid: user.uid,
          hostName: hostName,
          hostAvatar: hostAvatar,
          title: titleInput.trim() || "SoChat LIVE",
          viewersCount: 1,
          giftsEarned: 0,
          likesCount: 0,
          pkActive: false,
          pkScoreLeft: 0,
          pkScoreRight: 0,
          status: "live",
          startedAt: firebase.database.ServerValue.TIMESTAMP
        });

        db.ref('lives/' + currentLiveId).onDisconnect().remove();
        db.ref('live_chats/' + currentLiveId).onDisconnect().remove();
        db.ref('webrtc/' + currentLiveId).onDisconnect().remove();

        // Fur shaashadda buuxda ee TikTok LIVE (Martigeliye = true -> kuma jiro +Follow)
        openFullscreenLiveUI(true, user.uid, hostName, hostAvatar);

        const localVideo = document.getElementById('fs-local-video');
        if (localVideo) {
          localVideo.srcObject = liveStream;
          localVideo.muted = true;
          await localVideo.play().catch(() => {});
        }

        startWebRTCHost(currentLiveId);
        startLiveTimer();

        db.ref(`live_chats/${currentLiveId}`).push({
          sender: "SoChat",
          text: `🔴 ${hostName} ayaa hadda bilaabay LIVE!`,
          isSystem: true,
          timestamp: firebase.database.ServerValue.TIMESTAMP
        });

        listenLiveChat(currentLiveId);
        listenLiveStats(currentLiveId);
      } catch (err) {
        alert("Kamaradda ama makarafoonka lama furi karo: " + err.message);
      }
    });
  }

  if (btnStopLive) btnStopLive.addEventListener('click', stopLiveBroadcast);
  if (btnSendMsg) btnSendMsg.addEventListener('click', sendLiveChatMessage);
  if (chatInput) {
    chatInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') sendLiveChatMessage();
    });
  }
  if (btnSendGift) btnSendGift.addEventListener('click', openGiftPrompt);

  loadActiveLives();
});

// =========================================================
// SHAASHADDA BUUXDA EE TIKTOK LIVE (XOGTA DHABTA AH EE QOFKA)
// =========================================================
function openFullscreenLiveUI(isHost, hostUid, hostName, hostAvatar) {
  injectSoChatLiveStyles();
  let fs = document.getElementById('sochat-fs-live');
  if (fs) fs.remove();

  fs = document.createElement('div');
  fs.id = 'sochat-fs-live';
  fs.innerHTML = `
    <!-- Qaybta Sare: Xogta dhabta ah ee martigeliyaha, +Follow (daawadaha keliya), Daawadayaasha & Badhanka X -->
    <div class="fs-top-bar">
      <div class="fs-host-pill">
        <img src="${hostAvatar}" onerror="this.src='icon-192.png'">
        <div>
          <div class="fs-host-name">${escapeLiveHTML(hostName)}</div>
          <div class="fs-live-meta">
            <span id="fs-timer">00:00</span> • 💰 <span id="fs-coins">0</span>
          </div>
        </div>
        ${!isHost ? `<button id="fs-follow-btn" onclick="toggleFollowLiveHost('${hostUid}')" class="fs-follow-btn">+ Follow</button>` : ''}
      </div>

      <div class="fs-top-actions">
        <div class="fs-stat-chip">👁️ <span id="fs-viewers">1</span></div>
        ${isHost ? `<button id="btn-toggle-pk" onclick="togglePKBattle()" class="fs-pk-btn">⚔️ PK</button>` : ''}
        <button onclick="exitLiveRoom()" class="fs-close-btn" title="Ka bax LIVE">✕</button>
      </div>
    </div>

    <!-- Baarka Dhibcaha PK Battle -->
    <div id="fs-pk-bar" style="display:none;" class="fs-pk-scorebar">
      <div class="pk-scores">
        <span>🔥 <span id="pk-left-score">0</span></span>
        <span id="pk-countdown">⚔️ 03:00</span>
        <span><span id="pk-right-score">0</span> ⚡</span>
      </div>
      <div class="pk-progress-track">
        <div id="pk-progress-fill" style="width:50%;"></div>
      </div>
    </div>

    <!-- Shaashadda Muuqaalka (1 Qof ama 2 Qof Split Screen) -->
    <div id="fs-video-stage" class="fs-stage-single">
      <video id="fs-local-video" autoplay playsinline></video>
      <button id="fs-unmute-btn" onclick="unmuteLiveStream()">🔊 Taabo si aad u furto Codka</button>
      <div id="fs-pk-opponent" style="display:none;" class="fs-pk-right-box">
        <video id="fs-remote-video" autoplay playsinline></video>
        <div class="pk-guest-badge">⚔️ PK Guest</div>
      </div>
    </div>

    <!-- Banner-ka Hadiyadaha -->
    <div id="fs-gift-banner"></div>

    <!-- Badhamada Dhinaca Midig (Likes, Rog Kaamirada, PK) -->
    <div class="fs-side-actions">
      <button onclick="sendLiveLike()" class="fs-side-btn" title="Jeclow">❤️<span id="fs-likes-count" style="font-size:10px; margin-left:2px;">0</span></button>
      ${isHost ? `<button onclick="flipLiveCamera()" class="fs-side-btn" title="Rog Kaamirada">🔄</button>` : ''}
      ${isHost ? `<button onclick="togglePKBattle()" class="fs-side-btn" title="Ciyaarta 2 Qof (PK)">👥</button>` : ''}
    </div>

    <!-- Fariimaha dul saaran muuqaalka -->
    <div id="fs-chat-overlay" class="fs-chat-box"></div>

    <!-- Sanduuqa Qoraalka & Badhanka Hadiyadda -->
    <div class="fs-bottom-bar">
      <input type="text" id="fs-chat-input" placeholder="Qor fariin..." onkeypress="if(event.key==='Enter') sendLiveChatMessage()">
      <button onclick="sendLiveChatMessage()" class="fs-send-btn">➤</button>
      <button onclick="openGiftPrompt()" class="fs-gift-btn" title="Dir Hadiyad">🎁</button>
    </div>
  `;
  document.body.appendChild(fs);

  if (!isHost) {
    checkFollowStatus(hostUid);
  }
}

// =========================================================
// FOLLOW, LIKES, KA BIXITAAN & PK BATTLE
// =========================================================
window.toggleFollowLiveHost = async function(hostUid) {
  const user = auth.currentUser;
  if (!user) return alert("Fadlan gal akoonkaaga marka hore.");
  if (user.uid === hostUid) return;

  const btn = document.getElementById('fs-follow-btn');
  const ref = db.ref(`following/${user.uid}/${hostUid}`);
  const snap = await ref.once('value');

  if (snap.exists()) {
    await ref.remove();
    await db.ref(`followers/${hostUid}/${user.uid}`).remove();
    if (btn) { btn.innerText = "+ Follow"; btn.classList.remove('following'); }
  } else {
    await ref.set(true);
    await db.ref(`followers/${hostUid}/${user.uid}`).set(true);
    if (btn) { btn.innerText = "✓ Following"; btn.classList.add('following'); }
  }
};

async function checkFollowStatus(hostUid) {
  const user = auth.currentUser;
  if (!user || !hostUid) return;
  const snap = await db.ref(`following/${user.uid}/${hostUid}`).once('value');
  const btn = document.getElementById('fs-follow-btn');
  if (snap.exists() && btn) {
    btn.innerText = "✓ Following";
    btn.classList.add('following');
  }
}

window.sendLiveLike = function() {
  if (!currentLiveId) return;
  db.ref(`lives/${currentLiveId}/likesCount`).transaction(l => (l || 0) + 1);
};

window.exitLiveRoom = async function() {
  const user = auth.currentUser;
  if (user && currentLiveId === user.uid) {
    await stopLiveBroadcast();
  } else {
    if (peerConnection) {
      peerConnection.close();
      peerConnection = null;
    }
    if (currentLiveId) {
      db.ref(`lives/${currentLiveId}/viewersCount`).transaction(v => Math.max(0, (v || 1) - 1));
    }
    currentLiveId = null;
    currentRoomHostUid = null;
    const fs = document.getElementById('sochat-fs-live');
    if (fs) fs.remove();
  }
};

window.togglePKBattle = async function() {
  if (!currentLiveId) return;
  const snap = await db.ref(`lives/${currentLiveId}/pkActive`).once('value');
  const nextState = !snap.val();
  await db.ref(`lives/${currentLiveId}`).update({
    pkActive: nextState,
    pkScoreLeft: 0,
    pkScoreRight: 0
  });
};

function startPKCountdown() {
  if (pkTimerInterval) clearInterval(pkTimerInterval);
  pkSeconds = 180;
  pkTimerInterval = setInterval(() => {
    if (pkSeconds <= 0) {
      clearInterval(pkTimerInterval);
      return;
    }
    pkSeconds--;
    const m = String(Math.floor(pkSeconds / 60)).padStart(2, '0');
    const s = String(pkSeconds % 60).padStart(2, '0');
    const el = document.getElementById('pk-countdown');
    if (el) el.innerText = `⚔️ ${m}:${s}`;
  }, 1000);
}

window.flipLiveCamera = async function() {
  if (!liveStream) return;
  useFrontCam = !useFrontCam;
  liveStream.getTracks().forEach(t => t.stop());
  liveStream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: useFrontCam ? "user" : "environment" },
    audio: true
  });
  const vid = document.getElementById('fs-local-video');
  if (vid) {
    vid.srcObject = liveStream;
    await vid.play().catch(() => {});
  }
};

window.unmuteLiveStream = function() {
  const vid = document.getElementById('fs-local-video');
  const btn = document.getElementById('fs-unmute-btn');
  if (vid) {
    vid.muted = false;
    vid.play().catch(() => {});
  }
  if (btn) btn.style.display = 'none';
};

// =========================================================
// WEBRTC STREAMING (LAPTOP <-> IPHONE <-> ANDROID)
// =========================================================
async function startWebRTCHost(roomId) {
  db.ref(`webrtc/${roomId}/offers`).off();
  db.ref(`webrtc/${roomId}/offers`).on('child_added', async (snap) => {
    const viewerId = snap.key;
    const offer = snap.val();
    if (!offer || !liveStream) return;

    const pc = new RTCPeerConnection(rtcConfig);
    liveStream.getTracks().forEach(track => pc.addTrack(track, liveStream));

    pc.onicecandidate = (e) => {
      if (e.candidate) {
        db.ref(`webrtc/${roomId}/hostCandidates/${viewerId}`).push(e.candidate.toJSON());
      }
    };

    await pc.setRemoteDescription(new RTCSessionDescription(offer));
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    await db.ref(`webrtc/${roomId}/answers/${viewerId}`).set(answer.toJSON());

    db.ref(`webrtc/${roomId}/viewerCandidates/${viewerId}`).on('child_added', (cSnap) => {
      if (cSnap.val()) pc.addIceCandidate(new RTCIceCandidate(cSnap.val())).catch(() => {});
    });
  });
}

async function connectWebRTCViewer(roomId) {
  const user = auth.currentUser;
  const viewerId = user ? user.uid : 'guest_' + Date.now();

  await db.ref(`webrtc/${roomId}/offers/${viewerId}`).remove();
  await db.ref(`webrtc/${roomId}/answers/${viewerId}`).remove();
  await db.ref(`webrtc/${roomId}/viewerCandidates/${viewerId}`).remove();
  await db.ref(`webrtc/${roomId}/hostCandidates/${viewerId}`).remove();

  peerConnection = new RTCPeerConnection(rtcConfig);

  peerConnection.ontrack = (event) => {
    const vid = document.getElementById('fs-local-video');
    const unmuteBtn = document.getElementById('fs-unmute-btn');
    if (vid && event.streams[0]) {
      vid.srcObject = event.streams[0];
      vid.muted = false;
      vid.play().catch(() => {
        // Safari iPhone wuxuu u baahan karaa mute bilowga si muuqaalku u furmo
        vid.muted = true;
        vid.play().catch(() => {});
        if (unmuteBtn) unmuteBtn.style.display = 'block';
      });
    }
  };

  peerConnection.onicecandidate = (e) => {
    if (e.candidate) {
      db.ref(`webrtc/${roomId}/viewerCandidates/${viewerId}`).push(e.candidate.toJSON());
    }
  };

  const offer = await peerConnection.createOffer({ offerToReceiveVideo: true, offerToReceiveAudio: true });
  await peerConnection.setLocalDescription(offer);
  await db.ref(`webrtc/${roomId}/offers/${viewerId}`).set(offer.toJSON());

  db.ref(`webrtc/${roomId}/answers/${viewerId}`).on('value', async (snap) => {
    const ans = snap.val();
    if (ans && !peerConnection.currentRemoteDescription) {
      await peerConnection.setRemoteDescription(new RTCSessionDescription(ans));
    }
  });

  db.ref(`webrtc/${roomId}/hostCandidates/${viewerId}`).on('child_added', (cSnap) => {
    if (cSnap.val()) peerConnection.addIceCandidate(new RTCIceCandidate(cSnap.val())).catch(() => {});
  });
}

// =========================================================
// KU BIIRISTA DAAWADAYAASHA (KU BIIR LIVE)
// =========================================================
window.joinLiveRoom = async function(roomId) {
  const snap = await db.ref(`lives/${roomId}`).once('value');
  const room = snap.val();
  if (!room) return alert("LIVE-kani wuu dhammaaday.");

  currentLiveId = roomId;
  currentRoomHostUid = room.hostUid;

  db.ref(`lives/${roomId}/viewersCount`).transaction(v => (v || 0) + 1);
  openFullscreenLiveUI(false, room.hostUid, room.hostName, room.hostAvatar || "icon-192.png");
  connectWebRTCViewer(roomId);
  listenLiveChat(roomId);
  listenLiveStats(roomId);
};

// =========================================================
// FARIIMAHA & HADIYADAHA + IIBSASHADA COINS
// =========================================================
window.sendLiveChatMessage = function() {
  const input = document.getElementById('fs-chat-input') || document.getElementById('live-chat-input');
  const text = input ? input.value.trim() : "";
  const user = auth.currentUser;
  if (!text || !currentLiveId) return;
  if (!user) return alert("Fadlan gal akoonkaaga si aad fariin u dirto.");

  const userData = window.currentUserData || {};
  db.ref(`live_chats/${currentLiveId}`).push({
    sender: userData.name || user.email.split('@')[0],
    text: text,
    timestamp: firebase.database.ServerValue.TIMESTAMP
  });
  input.value = "";
};

window.openGiftPrompt = function() {
  const user = auth.currentUser;
  const userData = window.currentUserData || {};
  if (!user) return alert("Fadlan gal akoonkaaga.");

  const choice = prompt(
    "Dooro Hadiyadda (Qor lambarka):
" +
    "1. 🌹 Ubax Dahabi ah (10 Coins)
" +
    "2. 👑 Taajka Boqorka (50 Coins)
" +
    "3. 🚀 Gantaalka SoChat (100 Coins)"
  );
  if (!choice) return;

  let cost = 0, label = "";
  if (choice === "1") { cost = 10; label = "🌹 Ubax Dahabi ah (10 Coins)"; }
  else if (choice === "2") { cost = 50; label = "👑 Taajka Boqorka (50 Coins)"; }
  else if (choice === "3") { cost = 100; label = "🚀 Gantaalka SoChat (100 Coins)"; }
  else return alert("Doorasho aan sax ahayn. Fadlan qor 1, 2, ama 3.");

  const currentCoins = userData.coins || 0;
  if (currentCoins < cost) {
    const modal = document.getElementById('rechargeModal');
    const msg = document.getElementById('rechargeMsg');
    if (msg) msg.innerText = `Dhibcahaagu (${currentCoins} Coins) kuma filna ${label}. Soo iibso hadda si aad u dirto!`;
    if (modal) modal.style.display = 'flex';
    return;
  }

  db.ref(`users/${user.uid}/coins`).transaction(c => (c || 0) - cost);
  if (window.currentUserData) window.currentUserData.coins = currentCoins - cost;

  if (currentLiveId) {
    db.ref(`lives/${currentLiveId}/giftsEarned`).transaction(g => (g || 0) + cost);
    db.ref(`lives/${currentLiveId}/pkScoreLeft`).transaction(s => (s || 0) + cost);

    if (currentRoomHostUid && currentRoomHostUid !== user.uid) {
      db.ref(`users/${currentRoomHostUid}/coins`).transaction(c => (c || 0) + cost);
    }

    const senderName = userData.name || user.email.split('@')[0];
    db.ref(`live_chats/${currentLiveId}`).push({
      sender: senderName,
      text: `🎁 Wuxuu diray ${label}!`,
      isGift: true,
      timestamp: firebase.database.ServerValue.TIMESTAMP
    });
  }
};

window.sooIibsoCoins = function(tiradaCoins) {
  const user = auth.currentUser;
  if (!user) return alert("Fadlan gal akoonkaaga marka hore.");
  db.ref(`users/${user.uid}/coins`).transaction(c => (c || 0) + tiradaCoins).then(() => {
    if (window.currentUserData) {
      window.currentUserData.coins = (window.currentUserData.coins || 0) + tiradaCoins;
    }
    const modal = document.getElementById('rechargeModal');
    if (modal) modal.style.display = 'none';
    alert(`✅ Waad ku guulaysatay! ${tiradaCoins} Coins ayaa laguugu daray akoonkaaga.`);
  });
};

function showGiftBanner(text) {
  const banner = document.getElementById('fs-gift-banner');
  if (!banner) return;
  banner.innerText = text;
  banner.style.display = 'block';
  setTimeout(() => {
    banner.style.display = 'none';
  }, 3500);
}

function listenLiveChat(roomId) {
  const box = document.getElementById('fs-chat-overlay');
  if (!box) return;
  box.innerHTML = "";
  db.ref(`live_chats/${roomId}`).off();
  db.ref(`live_chats/${roomId}`).limitToLast(25).on('child_added', (snap) => {
    const msg = snap.val();
    if (!msg) return;
    const div = document.createElement('div');
    if (msg.isGift) {
      div.className = 'fs-msg fs-msg-gift';
      showGiftBanner(`${msg.sender} ${msg.text}`);
    } else if (msg.isSystem) {
      div.className = 'fs-msg fs-msg-sys';
    } else {
      div.className = 'fs-msg';
    }
    div.innerHTML = `<strong>${escapeLiveHTML(msg.sender)}:</strong> ${escapeLiveHTML(msg.text)}`;
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
  });
}

let lastPkState = false;
function listenLiveStats(roomId) {
  db.ref(`lives/${roomId}`).off();
  db.ref(`lives/${roomId}`).on('value', (snap) => {
    const data = snap.val();
    if (!data) {
      const fs = document.getElementById('sochat-fs-live');
      if (fs) fs.remove();
      return;
    }
    const vEl = document.getElementById('fs-viewers');
    const cEl = document.getElementById('fs-coins');
    const lEl = document.getElementById('fs-likes-count');
    if (vEl) vEl.innerText = data.viewersCount || 1;
    if (cEl) cEl.innerText = data.giftsEarned || 0;
    if (lEl) lEl.innerText = data.likesCount || 0;

    const pkBar = document.getElementById('fs-pk-bar');
    const stage = document.getElementById('fs-video-stage');
    const rightBox = document.getElementById('fs-pk-opponent');
    if (pkBar && stage && rightBox) {
      if (data.pkActive) {
        pkBar.style.display = 'block';
        stage.className = 'fs-stage-pk';
        rightBox.style.display = 'flex';
        if (!lastPkState) startPKCountdown();
        lastPkState = true;

        const l = data.pkScoreLeft || 0;
        const r = data.pkScoreRight || 0;
        document.getElementById('pk-left-score').innerText = l;
        document.getElementById('pk-right-score').innerText = r;
        const total = l + r;
        const pct = total === 0 ? 50 : Math.min(90, Math.max(10, (l / total) * 100));
        document.getElementById('pk-progress-fill').style.width = pct + '%';
      } else {
        pkBar.style.display = 'none';
        stage.className = 'fs-stage-single';
        rightBox.style.display = 'none';
        lastPkState = false;
        if (pkTimerInterval) clearInterval(pkTimerInterval);
      }
    }
  });
}

function loadActiveLives() {
  const list = document.getElementById('active-lives-list');
  if (!list) return;
  db.ref('lives').on('value', (snap) => {
    list.innerHTML = "<h4 style='color:#FACC15; margin:15px 0 8px;'>🔴 Dadka hadda LIVE ku jira:</h4>";
    if (!snap.exists()) {
      list.innerHTML += "<p style='color:#9CA3AF; font-size:13px;'>Qofna hadda LIVE kuma jiro. Noqo qofka koowaad ee bilaaba!</p>";
      return;
    }
    snap.forEach(child => {
      const r = child.val();
      if (!r) return;
      list.innerHTML += `
        <div class="live-room-card" style="display:flex; justify-content:space-between; align-items:center; background:#111827; border:1px solid #FACC15; padding:12px; border-radius:12px; margin-bottom:10px;">
          <div style="display:flex; align-items:center; gap:10px;">
            <img src="${r.hostAvatar || 'icon-192.png'}" onerror="this.src='icon-192.png'" style="width:42px; height:42px; border-radius:50%; border:2px solid #FACC15; object-fit:cover;">
            <div>
              <strong style="color:#FACC15; font-size:14px;">🔴 ${escapeLiveHTML(r.hostName)}</strong>
              <div style="color:#E2E8F0; font-size:12px;">${escapeLiveHTML(r.title || 'SoChat LIVE')}</div>
            </div>
          </div>
          <button onclick="joinLiveRoom('${r.hostUid}')" style="background:#EF4444; color:#fff; border:none; padding:8px 14px; border-radius:8px; font-weight:bold; cursor:pointer;">
            Ku biir LIVE
          </button>
        </div>`;
    });
  });
}

async function stopLiveBroadcast() {
  if (liveStream) {
    liveStream.getTracks().forEach(t => t.stop());
    liveStream = null;
  }
  if (liveDurationInterval) {
    clearInterval(liveDurationInterval);
    liveDurationInterval = null;
  }
  if (pkTimerInterval) {
    clearInterval(pkTimerInterval);
    pkTimerInterval = null;
  }
  if (currentLiveId) {
    await db.ref(`live_chats/${currentLiveId}`).remove();
    await db.ref(`webrtc/${currentLiveId}`).remove();
    await db.ref(`lives/${currentLiveId}`).remove();
    currentLiveId = null;
    currentRoomHostUid = null;
  }
  const fs = document.getElementById('sochat-fs-live');
  if (fs) fs.remove();
}

function startLiveTimer() {
  liveSeconds = 0;
  if (liveDurationInterval) clearInterval(liveDurationInterval);
  liveDurationInterval = setInterval(() => {
    liveSeconds++;
    const m = String(Math.floor(liveSeconds / 60)).padStart(2, '0');
    const s = String(liveSeconds % 60).padStart(2, '0');
    const tEl = document.getElementById('fs-timer');
    if (tEl) tEl.innerText = `${m}:${s}`;
  }, 1000);
}

function escapeLiveHTML(str) {
  if (!str) return "";
  return String(str).replace(/[&<>'"]/g, tag => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;'
  }[tag]));
}
