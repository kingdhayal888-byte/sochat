// =========================================================
// SOCHAT - LIVE.JS (TIKTOK UI, WEBRTC MULTI-DEVICE, PK & COINS)
// =========================================================

let liveStream = null;
let peerConnections = {};
let viewerPeerConnection = null;
let currentLiveId = null;
let currentRoomHostUid = null;
let liveDurationInterval = null;
let pkTimerInterval = null;
let liveSeconds = 0;
let pkSeconds = 180;
let useFrontCamera = true;

const rtcConfig = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' }
  ]
};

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
        liveStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user" },
          audio: true
        });

        const userData = window.currentUserData || {};
        const hostName = userData.name || user.email.split('@')[0];
        const hostAvatar = userData.avatar || "icon-192.png";
        currentLiveId = user.uid;
        currentRoomHostUid = user.uid;

        // Nadiifi fariimihii iyo WebRTC-gii LIVE-kii hore si aysan dib ugu soo noqon
        await db.ref(`live_chats/${currentLiveId}`).remove();
        await db.ref(`webrtc/${currentLiveId}`).remove();

        await db.ref('lives/' + currentLiveId).set({
          hostUid: user.uid,
          hostName: hostName,
          hostAvatar: hostAvatar,
          title: titleInput.trim() || "SoChat LIVE",
          viewersCount: 1,
          likesCount: 0,
          giftsEarned: 0,
          pkActive: false,
          pkScoreLeft: 0,
          pkScoreRight: 0,
          status: "live",
          startedAt: firebase.database.ServerValue.TIMESTAMP
        });

        db.ref('lives/' + currentLiveId).onDisconnect().remove();
        db.ref('live_chats/' + currentLiveId).onDisconnect().remove();
        db.ref('webrtc/' + currentLiveId).onDisconnect().remove();

        // Fur shaashadda TikTok LIVE Style (oo aan kharribin bogga intiisa kale)
        openSoChatLiveOverlay(true, hostName, hostAvatar);

        const localVid = document.getElementById('sc-live-local-video');
        if (localVid) {
          localVid.srcObject = liveStream;
          localVid.muted = true;
          await localVid.play().catch(() => {});
        }

        // Bilow WebRTC si Laptop, iPhone, iyo Android toos u arkaan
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
// SHAASHADDA TIKTOK LIVE & PK BATTLE (ISKU XIRAN)
// =========================================================
function openSoChatLiveOverlay(isHost, hostName, hostAvatar) {
  let overlay = document.getElementById('sc-live-overlay');
  if (overlay) overlay.remove();

  overlay = document.createElement('div');
  overlay.id = 'sc-live-overlay';
  overlay.innerHTML = `
    <!-- Qaybta Sare: Profile, Likes, Daawadayaasha, PK, iyo Badhanka Ka Bax (X) -->
    <div class="sc-live-header">
      <div class="sc-host-badge">
        <img src="${hostAvatar}" onerror="this.src='icon-192.png'">
        <div class="sc-host-info">
          <div class="sc-host-title">${escapeLiveHTML(hostName)}</div>
          <div class="sc-host-sub">❤️ <span id="sc-live-likes">0</span> • ⏱️ <span id="sc-live-timer">00:00</span></div>
        </div>
      </div>

      <div class="sc-header-right">
        <div class="sc-viewer-pill">👁️ <span id="sc-live-viewers">1</span></div>
        ${isHost ? `<button onclick="togglePKBattle()" id="sc-pk-toggle-btn" class="sc-pk-trigger">⚔️ PK</button>` : ''}
        <button onclick="exitLiveRoom()" class="sc-exit-btn" title="Ka bax LIVE">✕</button>
      </div>
    </div>

    <!-- Baarka Sub-Stats (Coins & Top Gifter) -->
    <div class="sc-sub-pills">
      <span class="sc-pill-gold">💰 <span id="sc-live-coins">0</span> Coins</span>
      ${!isHost ? `<button id="sc-unmute-btn" onclick="unmuteLiveStream()" class="sc-pill-audio">🔊 Codka</button>` : ''}
    </div>

    <!-- Baarka Dhibcaha PK Battle (Marka 2 Qof Dheelayaan) -->
    <div id="sc-pk-scoreboard" style="display:none;">
      <div class="sc-pk-numbers">
        <span class="sc-pk-left-num">🔥 <span id="sc-pk-left-val">0</span></span>
        <span class="sc-pk-clock">⚔️ <span id="sc-pk-timer">03:00</span></span>
        <span class="sc-pk-right-num"><span id="sc-pk-right-val">0</span> ⚡</span>
      </div>
      <div class="sc-pk-bar-bg">
        <div id="sc-pk-bar-fill" style="width:50%;"></div>
      </div>
    </div>

    <!-- Masraxa Muuqaalka (1 Qof vs 2 Qof Split Screen) -->
    <div id="sc-video-stage" class="sc-stage-full">
      <div class="sc-video-pane">
        <video id="sc-live-local-video" autoplay playsinline webkit-playsinline></video>
      </div>
      <div id="sc-pk-guest-pane" class="sc-video-pane sc-pk-divider" style="display:none;">
        <video id="sc-live-guest-video" autoplay playsinline webkit-playsinline></video>
        <div class="sc-pk-tag">⚔️ Ciyaaryahan 2</div>
      </div>
    </div>

    <!-- Fariimaha & Hadiyadaha dul saaran muuqaalka -->
    <div id="sc-live-chat-feed"></div>

    <!-- Badhamada Hoose (Type..., PK/Camera, Likes, Hadiyad) -->
    <div class="sc-live-footer">
      <input type="text" id="sc-live-input" placeholder="Qor fariin..." onkeypress="if(event.key==='Enter') sendLiveChatMessage()">
      <button onclick="sendLiveChatMessage()" class="sc-circle-btn" title="Dir">➤</button>
      ${isHost ? `<button onclick="flipLiveCamera()" class="sc-circle-btn" title="Rog Kaamirada">🔄</button>` : ''}
      <button onclick="sendLiveLike()" class="sc-circle-btn sc-like-btn" title="Jeclow">❤️</button>
      <button onclick="openGiftPrompt()" class="sc-gift-circle" title="Dir Hadiyad">🎁</button>
    </div>
  `;

  document.body.appendChild(overlay);
}

// Fur codka daawadaha (iPhone/Android)
window.unmuteLiveStream = function() {
  const vid = document.getElementById('sc-live-local-video');
  if (vid) {
    vid.muted = false;
    vid.play().catch(() => {});
  }
  const btn = document.getElementById('sc-unmute-btn');
  if (btn) btn.style.display = 'none';
};

// Dirista Like (❤️)
window.sendLiveLike = function() {
  if (!currentLiveId) return;
  db.ref(`lives/${currentLiveId}/likesCount`).transaction(l => (l || 0) + 1);
  if (document.getElementById('sc-pk-scoreboard').style.display !== 'none') {
    db.ref(`lives/${currentLiveId}/pkScoreLeft`).transaction(s => (s || 0) + 1);
  }
};

// Ka bax LIVE (Martigeliye ama Daawade)
window.exitLiveRoom = async function() {
  const user = auth.currentUser;
  if (user && currentLiveId === user.uid) {
    await stopLiveBroadcast();
  } else {
    if (viewerPeerConnection) {
      viewerPeerConnection.close();
      viewerPeerConnection = null;
    }
    if (currentLiveId) {
      db.ref(`lives/${currentLiveId}/viewersCount`).transaction(v => Math.max(0, (v || 1) - 1));
    }
    currentLiveId = null;
    currentRoomHostUid = null;
    const overlay = document.getElementById('sc-live-overlay');
    if (overlay) overlay.remove();
  }
};

// Bilow ama Jooji PK Battle (2 Qof)
window.togglePKBattle = async function() {
  if (!currentLiveId) return;
  const snap = await db.ref(`lives/${currentLiveId}/pkActive`).once('value');
  const nextState = !snap.val();

  await db.ref(`lives/${currentLiveId}`).update({
    pkActive: nextState,
    pkScoreLeft: 0,
    pkScoreRight: 0
  });

  if (nextState) {
    startPKCountdown();
    db.ref(`live_chats/${currentLiveId}`).push({
      sender: "SoChat PK",
      text: "⚔️ Ciyaarta PK Battle ayaa bilaabatay (3 Daqiiqo)! Taageer qofkaaga!",
      isSystem: true,
      timestamp: firebase.database.ServerValue.TIMESTAMP
    });
  } else if (pkTimerInterval) {
    clearInterval(pkTimerInterval);
    pkTimerInterval = null;
  }
};

function startPKCountdown() {
  pkSeconds = 180;
  if (pkTimerInterval) clearInterval(pkTimerInterval);
  pkTimerInterval = setInterval(() => {
    pkSeconds--;
    if (pkSeconds <= 0) {
      clearInterval(pkTimerInterval);
      pkTimerInterval = null;
      pkSeconds = 0;
    }
    const m = String(Math.floor(pkSeconds / 60)).padStart(2, '0');
    const s = String(pkSeconds % 60).padStart(2, '0');
    const el = document.getElementById('sc-pk-timer');
    if (el) el.innerText = `${m}:${s}`;
  }, 1000);
}

// Rog Kaamirada (Front / Back)
window.flipLiveCamera = async function() {
  if (!liveStream) return;
  useFrontCamera = !useFrontCamera;
  liveStream.getTracks().forEach(t => t.stop());
  liveStream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: useFrontCamera ? "user" : "environment" },
    audio: true
  });
  const vid = document.getElementById('sc-live-local-video');
  if (vid) vid.srcObject = liveStream;

  // Cusboonaysii muuqaalka daawadayaasha
  Object.values(peerConnections).forEach(pc => {
    const videoTrack = liveStream.getVideoTracks()[0];
    const sender = pc.getSenders().find(s => s.track && s.track.kind === 'video');
    if (sender && videoTrack) sender.replaceTrack(videoTrack);
  });
};

// =========================================================
// WEBRTC MULTI-DEVICE (LAPTOP <-> IPHONE <-> ANDROID)
// =========================================================
function startWebRTCHost(roomId) {
  peerConnections = {};
  db.ref(`webrtc/${roomId}/offers`).off();
  db.ref(`webrtc/${roomId}/offers`).on('child_added', async (snap) => {
    const viewerId = snap.key;
    const offer = snap.val();
    if (!offer || !liveStream) return;

    const pc = new RTCPeerConnection(rtcConfig);
    peerConnections[viewerId] = pc;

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
      const cand = cSnap.val();
      if (cand) pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
    });
  });
}

async function connectWebRTCViewer(roomId) {
  const user = auth.currentUser;
  const viewerId = (user ? user.uid : 'guest') + '_' + Date.now();

  await db.ref(`webrtc/${roomId}/offers/${viewerId}`).remove();
  await db.ref(`webrtc/${roomId}/answers/${viewerId}`).remove();
  await db.ref(`webrtc/${roomId}/hostCandidates/${viewerId}`).remove();
  await db.ref(`webrtc/${roomId}/viewerCandidates/${viewerId}`).remove();

  viewerPeerConnection = new RTCPeerConnection(rtcConfig);

  viewerPeerConnection.ontrack = (event) => {
    const vid = document.getElementById('sc-live-local-video');
    if (vid && event.streams[0]) {
      vid.srcObject = event.streams[0];
      vid.muted = true; // Safari autoplay requirement; user taps 'Codka' to unmute
      vid.play().catch(() => {});
    }
  };

  viewerPeerConnection.onicecandidate = (e) => {
    if (e.candidate) {
      db.ref(`webrtc/${roomId}/viewerCandidates/${viewerId}`).push(e.candidate.toJSON());
    }
  };

  const offer = await viewerPeerConnection.createOffer({
    offerToReceiveVideo: true,
    offerToReceiveAudio: true
  });
  await viewerPeerConnection.setLocalDescription(offer);
  await db.ref(`webrtc/${roomId}/offers/${viewerId}`).set(offer.toJSON());

  db.ref(`webrtc/${roomId}/answers/${viewerId}`).on('value', async (snap) => {
    const ans = snap.val();
    if (ans && viewerPeerConnection && !viewerPeerConnection.currentRemoteDescription) {
      await viewerPeerConnection.setRemoteDescription(new RTCSessionDescription(ans));
    }
  });

  db.ref(`webrtc/${roomId}/hostCandidates/${viewerId}`).on('child_added', (cSnap) => {
    const cand = cSnap.val();
    if (cand && viewerPeerConnection) {
      viewerPeerConnection.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
    }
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
  openSoChatLiveOverlay(false, room.hostName, room.hostAvatar || "icon-192.png");
  connectWebRTCViewer(roomId);
  listenLiveChat(roomId);
  listenLiveStats(roomId);
};

// =========================================================
// FARIIMAHA & HADIYADAHA + IIBSASHADA COINS
// =========================================================
window.sendLiveChatMessage = function() {
  const input = document.getElementById('sc-live-input') || document.getElementById('live-chat-input');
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
    if (modal) {
      modal.style.zIndex = "99999";
      modal.style.display = 'flex';
    }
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

// =========================================================
// DHEGEYSIGA FARIIMAHA & XOGTA LIVE-KA
// =========================================================
function listenLiveChat(roomId) {
  const box = document.getElementById('sc-live-chat-feed');
  if (!box) return;
  box.innerHTML = "";

  db.ref(`live_chats/${roomId}`).off();
  db.ref(`live_chats/${roomId}`).limitToLast(25).on('child_added', (snap) => {
    const msg = snap.val();
    if (!msg) return;

    const div = document.createElement('div');
    if (msg.isGift) div.className = 'sc-chat-item sc-chat-gift';
    else if (msg.isSystem) div.className = 'sc-chat-item sc-chat-sys';
    else div.className = 'sc-chat-item';

    div.innerHTML = `<strong>${escapeLiveHTML(msg.sender)}:</strong> ${escapeLiveHTML(msg.text)}`;
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
  });
}

function listenLiveStats(roomId) {
  db.ref(`lives/${roomId}`).off();
  db.ref(`lives/${roomId}`).on('value', (snap) => {
    const data = snap.val();
    if (!data) {
      const overlay = document.getElementById('sc-live-overlay');
      if (overlay) overlay.remove();
      return;
    }

    const vEl = document.getElementById('sc-live-viewers');
    const cEl = document.getElementById('sc-live-coins');
    const lEl = document.getElementById('sc-live-likes');
    if (vEl) vEl.innerText = data.viewersCount || 1;
    if (cEl) cEl.innerText = data.giftsEarned || 0;
    if (lEl) lEl.innerText = data.likesCount || 0;

    // Cusboonaysii PK Battle UI
    const pkBoard = document.getElementById('sc-pk-scoreboard');
    const stage = document.getElementById('sc-video-stage');
    const guestPane = document.getElementById('sc-pk-guest-pane');
    if (pkBoard && stage && guestPane) {
      if (data.pkActive) {
        pkBoard.style.display = 'block';
        stage.className = 'sc-stage-pk';
        guestPane.style.display = 'block';

        const l = data.pkScoreLeft || 0;
        const r = data.pkScoreRight || 0;
        document.getElementById('sc-pk-left-val').innerText = l;
        document.getElementById('sc-pk-right-val').innerText = r;

        const total = l + r;
        const pct = total === 0 ? 50 : Math.min(90, Math.max(10, (l / total) * 100));
        document.getElementById('sc-pk-bar-fill').style.width = pct + '%';
      } else {
        pkBoard.style.display = 'none';
        stage.className = 'sc-stage-full';
        guestPane.style.display = 'none';
      }
    }
  });
}

function loadActiveLives() {
  const listEl = document.getElementById('active-lives-list');
  if (!listEl) return;

  db.ref('lives').on('value', (snap) => {
    listEl.innerHTML = "<h4 style='color:#f5d061; margin:15px 0 8px;'>🔴 Dadka hadda LIVE ku jira:</h4>";
    if (!snap.exists()) {
      listEl.innerHTML += "<p style='color:#888; font-size:13px;'>Qofna hadda LIVE kuma jiro. Noqo qofka koowaad ee bilaaba!</p>";
      return;
    }

    snap.forEach((child) => {
      const live = child.val();
      if (!live) return;

      const card = document.createElement('div');
      card.className = 'post-card';
      card.style.cssText = "display:flex; justify-content:space-between; align-items:center; padding:12px; border-color:#e63946;";
      card.innerHTML = `
        <div style="display:flex; align-items:center; gap:10px;">
          <img src="${live.hostAvatar || 'icon-192.png'}" onerror="this.src='icon-192.png'" style="width:42px; height:42px; border-radius:50%; border:2px solid #e63946;">
          <div>
            <strong style="color:#fff; font-size:14px;">${escapeLiveHTML(live.hostName)}</strong>
            <div style="font-size:12px; color:#f5d061;">${escapeLiveHTML(live.title || 'SoChat LIVE')}</div>
          </div>
        </div>
        <button onclick="joinLiveRoom('${live.hostUid}')" style="background:#e63946; color:#fff; padding:8px 14px; font-size:12px; border-radius:8px; font-weight:bold;">
          Ku biir LIVE
        </button>
      `;
      listEl.appendChild(card);
    });
  });
}

async function stopLiveBroadcast() {
  if (liveStream) {
    liveStream.getTracks().forEach(t => t.stop());
    liveStream = null;
  }
  Object.values(peerConnections).forEach(pc => pc.close());
  peerConnections = {};

  if (liveDurationInterval) { clearInterval(liveDurationInterval); liveDurationInterval = null; }
  if (pkTimerInterval) { clearInterval(pkTimerInterval); pkTimerInterval = null; }

  if (currentLiveId) {
    await db.ref(`live_chats/${currentLiveId}`).remove();
    await db.ref(`webrtc/${currentLiveId}`).remove();
    await db.ref(`lives/${currentLiveId}`).remove();
    currentLiveId = null;
    currentRoomHostUid = null;
  }

  const overlay = document.getElementById('sc-live-overlay');
  if (overlay) overlay.remove();
}

function startLiveTimer() {
  liveSeconds = 0;
  if (liveDurationInterval) clearInterval(liveDurationInterval);
  liveDurationInterval = setInterval(() => {
    liveSeconds++;
    const m = String(Math.floor(liveSeconds / 60)).padStart(2, '0');
    const s = String(liveSeconds % 60).padStart(2, '0');
    const el = document.getElementById('sc-live-timer');
    if (el) el.innerText = `${m}:${s}`;
  }, 1000);
}

function escapeLiveHTML(str) {
  if (!str) return "";
  return String(str).replace(/[&<>'"]/g, tag => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
  }[tag]));
}

// =========================================================
// NAQSHADDA CSS EE KU DHEX JIRTA LIVE.JS (MA KHARRIBTO BOGGA)
// =========================================================
function injectSoChatLiveStyles() {
  if (document.getElementById('sc-live-dynamic-css')) return;
  const style = document.createElement('style');
  style.id = 'sc-live-dynamic-css';
  style.textContent = `
    #sc-live-overlay {
      position: fixed;
      inset: 0;
      width: 100vw;
      height: 100vh;
      background: #0B0F19;
      z-index: 9500;
      overflow: hidden;
      font-family: sans-serif;
    }
    .sc-live-header {
      position: absolute;
      top: 44px;
      left: 12px;
      right: 12px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      z-index: 9520;
    }
    .sc-host-badge {
      display: flex;
      align-items: center;
      gap: 8px;
      background: rgba(11, 15, 25, 0.78);
      border: 1px solid rgba(250, 204, 21, 0.45);
      padding: 4px 12px 4px 4px;
      border-radius: 30px;
    }
    .sc-host-badge img {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      object-fit: cover;
      border: 1.5px solid #FACC15;
    }
    .sc-host-title { color: #FACC15; font-weight: bold; font-size: 13px; }
    .sc-host-sub { color: #E2E8F0; font-size: 11px; }
    .sc-header-right { display: flex; align-items: center; gap: 6px; }
    .sc-viewer-pill {
      background: rgba(11, 15, 25, 0.78);
      color: #fff;
      padding: 6px 10px;
      border-radius: 20px;
      font-size: 12px;
      border: 1px solid rgba(255,255,255,0.15);
    }
    .sc-pk-trigger {
      background: linear-gradient(90deg, #EF4444, #FACC15);
      color: #000;
      border: none;
      padding: 6px 11px;
      border-radius: 20px;
      font-weight: bold;
      font-size: 12px;
      cursor: pointer;
    }
    .sc-exit-btn {
      background: rgba(11, 15, 25, 0.85);
      color: #fff;
      border: 1px solid rgba(255,255,255,0.25);
      width: 34px;
      height: 34px;
      border-radius: 50%;
      font-size: 16px;
      font-weight: bold;
      cursor: pointer;
    }
    .sc-sub-pills {
      position: absolute;
      top: 94px;
      left: 12px;
      display: flex;
      gap: 8px;
      z-index: 9520;
    }
    .sc-pill-gold {
      background: rgba(11, 15, 25, 0.78);
      border: 1px solid rgba(250, 204, 21, 0.4);
      color: #FACC15;
      padding: 4px 10px;
      border-radius: 16px;
      font-size: 11px;
      font-weight: bold;
    }
    .sc-pill-audio {
      background: #EF4444;
      color: #fff;
      border: none;
      padding: 4px 10px;
      border-radius: 16px;
      font-size: 11px;
      font-weight: bold;
      cursor: pointer;
    }
    #sc-pk-scoreboard {
      position: absolute;
      top: 126px;
      left: 12px;
      right: 12px;
      z-index: 9520;
    }
    .sc-pk-numbers {
      display: flex;
      justify-content: space-between;
      background: rgba(11, 15, 25, 0.85);
      padding: 5px 12px;
      border-radius: 10px 10px 0 0;
      font-size: 13px;
      font-weight: bold;
    }
    .sc-pk-left-num { color: #EF4444; }
    .sc-pk-clock { color: #FACC15; }
    .sc-pk-right-num { color: #38BDF8; }
    .sc-pk-bar-bg {
      width: 100%;
      height: 7px;
      background: #3B82F6;
      border-radius: 0 0 10px 10px;
      overflow: hidden;
    }
    #sc-pk-bar-fill {
      height: 100%;
      background: #EF4444;
      transition: width 0.3s ease;
    }
    .sc-stage-full { width: 100%; height: 100%; }
    .sc-stage-full .sc-video-pane { width: 100%; height: 100%; }
    .sc-stage-full video { width: 100%; height: 100%; object-fit: cover; }
    .sc-stage-pk {
      display: flex;
      width: 100%;
      height: 56%;
      margin-top: 156px;
      border-top: 2px solid #FACC15;
      border-bottom: 2px solid #FACC15;
    }
    .sc-stage-pk .sc-video-pane {
      width: 50%;
      height: 100%;
      position: relative;
    }
    .sc-stage-pk video { width: 100%; height: 100%; object-fit: cover; }
    .sc-pk-divider {
      border-left: 2px solid #FACC15;
      background: #111827;
    }
    .sc-pk-tag {
      position: absolute;
      bottom: 8px;
      right: 8px;
      background: rgba(0,0,0,0.75);
      color: #FACC15;
      padding: 3px 8px;
      border-radius: 10px;
      font-size: 11px;
    }
    #sc-live-chat-feed {
      position: absolute;
      bottom: 78px;
      left: 12px;
      width: 80%;
      max-height: 200px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 6px;
      z-index: 9520;
    }
    .sc-chat-item {
      background: rgba(11, 15, 25, 0.68);
      color: #fff;
      padding: 6px 10px;
      border-radius: 12px;
      font-size: 13px;
      width: fit-content;
      max-width: 100%;
    }
    .sc-chat-item strong { color: #FACC15; }
    .sc-chat-gift {
      border: 1px solid #FACC15;
      background: rgba(250, 204, 21, 0.22);
      color: #FACC15;
    }
    .sc-chat-sys {
      color: #4ADE80;
      font-style: italic;
      font-size: 12px;
    }
    .sc-live-footer {
      position: absolute;
      bottom: 22px;
      left: 12px;
      right: 12px;
      display: flex;
      align-items: center;
      gap: 8px;
      z-index: 9520;
    }
    .sc-live-footer input {
      flex: 1;
      background: rgba(11, 15, 25, 0.85);
      border: 1px solid rgba(250, 204, 21, 0.45);
      color: #fff;
      padding: 10px 14px;
      border-radius: 25px;
      font-size: 14px;
      outline: none;
    }
    .sc-circle-btn, .sc-gift-circle {
      width: 42px;
      height: 42px;
      border-radius: 50%;
      border: none;
      font-size: 17px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }
    .sc-circle-btn {
      background: rgba(11, 15, 25, 0.85);
      color: #FACC15;
      border: 1px solid rgba(250, 204, 21, 0.45);
    }
    .sc-like-btn { color: #EF4444; border-color: rgba(239, 68, 68, 0.5); }
    .sc-gift-circle { background: #FACC15; color: #000; font-weight: bold; }
  `;
  document.head.appendChild(style);
}
