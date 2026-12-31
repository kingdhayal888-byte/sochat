// =========================================================
// SOCHAT - LIVE.JS (TIKTOK UI, WEBRTC STREAM, PK & COINS)
// =========================================================

let liveStream = null;
let peerConnection = null;
let currentLiveId = null;
let currentRoomHostUid = null;
let liveDurationInterval = null;
let liveSeconds = 0;

const rtcConfig = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
};

document.addEventListener('DOMContentLoaded', () => {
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
        currentLiveId = user.uid;
        currentRoomHostUid = user.uid;

        // Nadiifi fariimihii LIVE-kii hore si aysan dib ugu soo noqon
        await db.ref(`live_chats/${currentLiveId}`).remove();
        await db.ref(`webrtc/${currentLiveId}`).remove();

        await db.ref('lives/' + currentLiveId).set({
          hostUid: user.uid,
          hostName: hostName,
          hostAvatar: userData.avatar || "icon-192.png",
          title: titleInput.trim() || "SoChat LIVE",
          viewersCount: 1,
          giftsEarned: 0,
          pkActive: false,
          pkScoreLeft: 0,
          pkScoreRight: 0,
          status: "live",
          startedAt: firebase.database.ServerValue.TIMESTAMP
        });

        db.ref('lives/' + currentLiveId).onDisconnect().remove();
        db.ref('live_chats/' + currentLiveId).onDisconnect().remove();

        // Fur shaashadda buuxda ee TikTok LIVE style
        openFullscreenLiveUI(true, hostName, userData.avatar || "icon-192.png");
        const localVideo = document.getElementById('fs-local-video');
        if (localVideo) {
          localVideo.srcObject = liveStream;
          localVideo.muted = true;
        }

        // Bilow WebRTC si daawadayaashu u arkaan muuqaalka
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
// SHAASHADDA BUUXDA (TIKTOK LIVE + PK BATTLE + BADHANKA X)
// =========================================================
function openFullscreenLiveUI(isHost, hostName, hostAvatar) {
  let fs = document.getElementById('sochat-fs-live');
  if (fs) fs.remove();

  fs = document.createElement('div');
  fs.id = 'sochat-fs-live';
  fs.innerHTML = `
    <div class="fs-top-bar">
      <div class="fs-host-pill">
        <img src="${hostAvatar}" onerror="this.src='icon-192.png'">
        <div>
          <div class="fs-host-name">${escapeLiveHTML(hostName)}</div>
          <div class="fs-live-meta"><span id="fs-timer">00:00</span> • 👁️ <span id="fs-viewers">1</span> • 💰 <span id="fs-coins">0</span></div>
        </div>
      </div>
      <div class="fs-top-actions">
        ${isHost ? `<button id="btn-toggle-pk" onclick="togglePKBattle()" class="fs-pk-btn">⚔️ PK</button>` : ''}
        <button onclick="exitLiveRoom()" class="fs-close-btn" title="Ka bax LIVE">✕</button>
      </div>
    </div>

    <div id="fs-pk-bar" style="display:none;" class="fs-pk-scorebar">
      <div class="pk-scores">
        <span id="pk-left-score">0</span>
        <span>⚔️ PK BATTLE</span>
        <span id="pk-right-score">0</span>
      </div>
      <div class="pk-progress-track">
        <div id="pk-progress-fill" style="width:50%;"></div>
      </div>
    </div>

    <div id="fs-video-stage" class="fs-stage-single">
      <video id="fs-local-video" autoplay playsinline></video>
      <div id="fs-pk-opponent" style="display:none;" class="fs-pk-right-box">
        <video id="fs-remote-video" autoplay playsinline></video>
        <div class="pk-guest-badge">🔥 Marti PK</div>
      </div>
    </div>

    <div id="fs-chat-overlay" class="fs-chat-box"></div>

    <div class="fs-bottom-bar">
      <input type="text" id="fs-chat-input" placeholder="Qor fariin..." onkeypress="if(event.key==='Enter') sendLiveChatMessage()">
      <button onclick="sendLiveChatMessage()" class="fs-action-btn">➤</button>
      ${isHost ? `<button onclick="flipLiveCamera()" class="fs-action-btn" title="Rog Kaamirada">🔄</button>` : ''}
      <button onclick="openGiftPrompt()" class="fs-gift-btn">🎁</button>
    </div>
  `;
  document.body.appendChild(fs);
}

// Ka bax LIVE (Martigeliye ama Daawade)
window.exitLiveRoom = async function() {
  const user = auth.currentUser;
  if (user && currentLiveId === user.uid) {
    await stopLiveBroadcast();
  } else {
    if (peerConnection) { peerConnection.close(); peerConnection = null; }
    if (currentLiveId) {
      db.ref(`lives/${currentLiveId}/viewersCount`).transaction(v => Math.max(0, (v || 1) - 1));
    }
    currentLiveId = null;
    const fs = document.getElementById('sochat-fs-live');
    if (fs) fs.remove();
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
};

// Rog Kaamirada (Front / Back)
let useFrontCam = true;
window.flipLiveCamera = async function() {
  if (!liveStream) return;
  useFrontCam = !useFrontCam;
  liveStream.getTracks().forEach(t => t.stop());
  liveStream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: useFrontCam ? "user" : "environment" },
    audio: true
  });
  const vid = document.getElementById('fs-local-video');
  if (vid) vid.srcObject = liveStream;
};

// =========================================================
// WEBRTC STREAMING (SI DAAWADUHU U ARKO MUUQAALKA)
// =========================================================
async function startWebRTCHost(roomId) {
  db.ref(`webrtc/${roomId}/offers`).on('child_added', async (snap) => {
    const viewerId = snap.key;
    const offer = snap.val();
    if (!offer || !liveStream) return;

    const pc = new RTCPeerConnection(rtcConfig);
    liveStream.getTracks().forEach(track => pc.addTrack(track, liveStream));

    pc.onicecandidate = (e) => {
      if (e.candidate) db.ref(`webrtc/${roomId}/hostCandidates/${viewerId}`).push(e.candidate.toJSON());
    };

    await pc.setRemoteDescription(new RTCSessionDescription(offer));
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    await db.ref(`webrtc/${roomId}/answers/${viewerId}`).set(answer.toJSON());

    db.ref(`webrtc/${roomId}/viewerCandidates/${viewerId}`).on('child_added', (cSnap) => {
      pc.addIceCandidate(new RTCIceCandidate(cSnap.val()));
    });
  });
}

async function connectWebRTCViewer(roomId) {
  const user = auth.currentUser;
  const viewerId = user ? user.uid : 'guest_' + Date.now();
  peerConnection = new RTCPeerConnection(rtcConfig);

  peerConnection.ontrack = (event) => {
    const vid = document.getElementById('fs-local-video');
    if (vid && event.streams[0]) {
      vid.srcObject = event.streams[0];
      vid.muted = false;
    }
  };

  peerConnection.onicecandidate = (e) => {
    if (e.candidate) db.ref(`webrtc/${roomId}/viewerCandidates/${viewerId}`).push(e.candidate.toJSON());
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
    peerConnection.addIceCandidate(new RTCIceCandidate(cSnap.val()));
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
  openFullscreenLiveUI(false, room.hostName, room.hostAvatar || "icon-192.png");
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

  const choice = prompt("Dooro Hadiyadda (Qor lambarka):\n1. 🌹 Ubax Dahabi ah (10 Coins)\n2. 👑 Taajka Boqorka (50 Coins)\n3. 🚀 Gantaalka SoChat (100 Coins)");
  if (!choice) return;

  let cost = 10, label = "🌹 Ubax Dahabi ah (10 Coins)";
  if (choice === "2") { cost = 50; label = "👑 Taajka Boqorka (50 Coins)"; }
  else if (choice === "3") { cost = 100; label = "🚀 Gantaalka SoChat (100 Coins)"; }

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
    if (window.currentUserData) window.currentUserData.coins = (window.currentUserData.coins || 0) + tiradaCoins;
    const modal = document.getElementById('rechargeModal');
    if (modal) modal.style.display = 'none';
    alert(`✅ Waad ku guulaysatay! ${tiradaCoins} Coins ayaa laguugu daray akoonkaaga.`);
  });
};

function listenLiveChat(roomId) {
  const box = document.getElementById('fs-chat-overlay');
  if (!box) return;
  box.innerHTML = "";
  db.ref(`live_chats/${roomId}`).off();
  db.ref(`live_chats/${roomId}`).limitToLast(25).on('child_added', (snap) => {
    const msg = snap.val();
    if (!msg) return;
    const div = document.createElement('div');
    div.className = msg.isGift ? 'fs-msg fs-msg-gift' : 'fs-msg';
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
      const fs = document.getElementById('sochat-fs-live');
      if (fs) fs.remove();
      return;
    }
    const vEl = document.getElementById('fs-viewers');
    const cEl = document.getElementById('fs-coins');
    if (vEl) vEl.innerText = data.viewersCount || 1;
    if (cEl) cEl.innerText = data.giftsEarned || 0;

    const pkBar = document.getElementById('fs-pk-bar');
    const stage = document.getElementById('fs-video-stage');
    const rightBox = document.getElementById('fs-pk-opponent');
    if (pkBar && stage && rightBox) {
      if (data.pkActive) {
        pkBar.style.display = 'block';
        stage.className = 'fs-stage-pk';
        rightBox.style.display = 'block';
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
      }
    }
  });
}

function loadActiveLives() {
  const list = document.getElementById('active-lives-list');
  if (!list) return;
  db.ref('lives').on('value', (snap) => {
    list.innerHTML = "";
    const lives = snap.val();
    if (!lives) {
      list.innerHTML = "Hadda cidna LIVE kuma jirto.";
      return;
    }
    Object.keys(lives).forEach(id => {
      const r = lives[id];
      list.innerHTML += `
        <div class="live-room-card" style="display:flex; justify-content:space-between; align-items:center; background:#111827; border:1px solid #FACC15; padding:12px; border-radius:12px; margin-bottom:10px;">
          <div>
            <strong style="color:#FACC15;">🔴 ${escapeLiveHTML(r.hostName)}</strong>
            <div style="color:#E2E8F0; font-size:13px;">${escapeLiveHTML(r.title)}</div>
          </div>
          <button onclick="joinLiveRoom('${id}')" style="background:#EF4444; color:#fff; border:none; padding:8px 14px; border-radius:8px; font-weight:bold;">Ku biir LIVE</button>
        </div>`;
    });
  });
}

async function stopLiveBroadcast() {
  if (liveStream) { liveStream.getTracks().forEach(t => t.stop()); liveStream = null; }
  if (liveDurationInterval) { clearInterval(liveDurationInterval); liveDurationInterval = null; }
  if (currentLiveId) {
    await db.ref(`live_chats/${currentLiveId}`).remove();
    await db.ref(`webrtc/${currentLiveId}`).remove();
    await db.ref(`lives/${currentLiveId}`).remove();
    currentLiveId = null;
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
  return String(str).replace(/[&<>'"]/g, tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag]));
}
