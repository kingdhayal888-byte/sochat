// ==========================================
// SOCHAT - LIVE.JS (TEBINTA TOOSKA AH & HADIYADAHA OO DHAMMAYSTIRAN)
// ==========================================

let liveStream = null;
let currentLiveId = null;
let currentRoomHostUid = null;
let liveDurationInterval = null;
let liveSeconds = 0;

document.addEventListener('DOMContentLoaded', () => {
  const btnStartLive = document.getElementById('btn-start-live');
  const btnStopLive = document.getElementById('btn-stop-live');
  const localVideo = document.getElementById('local-live-video');
  const chatInput = document.getElementById('live-chat-input');
  const btnSendMsg = document.getElementById('btn-send-live-msg');
  const btnSendGift = document.getElementById('btn-send-gift');

  // 1. Bilow Tebinta Tooska ah (Start LIVE)
  if (btnStartLive) {
    btnStartLive.addEventListener('click', async () => {
      const user = auth.currentUser;
      if (!user) return alert("Fadlan gal akoonkaaga si aad LIVE u bilowdo.");

      const titleInput = prompt("Geli cinwaanka LIVE-kaaga (Tusaale: Sheeko & Su'aalo):", "Ku soo dhawaada LIVE-kayga SoChat!");
      if (titleInput === null) return;

      try {
        liveStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        if (localVideo) {
          localVideo.srcObject = liveStream;
          localVideo.muted = true; // Si uusan codkaagu kuugu soo noqon (Echo)
        }

        const userData = window.currentUserData || {};
        const hostName = userData.name || user.email.split('@')[0];
        currentLiveId = user.uid;
        currentRoomHostUid = user.uid;

        await db.ref('lives/' + currentLiveId).set({
          hostUid: user.uid,
          hostName: hostName,
          hostAvatar: userData.avatar || "icon-192.png",
          title: titleInput.trim() || "SoChat LIVE",
          viewersCount: 1,
          giftsEarned: 0,
          status: "live",
          startedAt: firebase.database.ServerValue.TIMESTAMP
        });

        // Marka uu qofku xidho browser-ka si lama filaan ah, ka saar LIVE-ka
        db.ref('lives/' + currentLiveId).onDisconnect().remove();

        // Bilow saacadda LIVE-ka
        startLiveTimer();

        // Farriin soo dhawayn ah ku rid chat-ka
        db.ref(`live_chats/${currentLiveId}`).push({
          sender: "Nidaamka SoChat",
          text: `🔴 ${hostName} ayaa hadda bilaabay LIVE!`,
          isSystem: true,
          timestamp: firebase.database.ServerValue.TIMESTAMP
        });

        btnStartLive.style.display = 'none';
        if (btnStopLive) btnStopLive.style.display = 'inline-block';

        listenLiveChat(currentLiveId);
        listenLiveStats(currentLiveId);
      } catch (err) {
        alert("Kamaradda ama makarafoonka lama furi karo: " + err.message);
      }
    });
  }

  // 2. Jooji Tebinta Tooska ah (Stop LIVE)
  if (btnStopLive) {
    btnStopLive.addEventListener('click', async () => {
      await stopLiveBroadcast();
    });
  }

  // 3. Dir Farriin LIVE Chat ah (Button ama Enter)
  if (btnSendMsg) {
    btnSendMsg.addEventListener('click', sendLiveChatMessage);
  }
  if (chatInput) {
    chatInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') sendLiveChatMessage();
    });
  }

  // 4. Dir Hadiyad (Gifts: 10, 50, ama 100 Coins)
  if (btnSendGift) {
    btnSendGift.addEventListener('click', () => {
      const user = auth.currentUser;
      const userData = window.currentUserData || {};
      if (!user) return alert("Fadlan gal akoonkaaga.");

      const giftChoice = prompt(
        "Dooro Hadiyadda aad dirayso (Qor lambarka):\n" +
        "1. 🌹 Ubax Dahabi ah (10 Coins)\n" +
        "2. 👑 Taajka Boqorka (50 Coins)\n" +
        "3. 🚀 Gantaal SoChat (100 Coins)",
        "1"
      );

      if (!giftChoice) return;

      let cost = 10;
      let giftLabel = "🌹 Ubax Dahabi ah (10 Coins)";

      if (giftChoice.trim() === "2") {
        cost = 50;
        giftLabel = "👑 Taajka Boqorka (50 Coins)";
      } else if (giftChoice.trim() === "3") {
        cost = 100;
        giftLabel = "🚀 Gantaal SoChat (100 Coins)";
      }

      const currentCoins = userData.coins || 0;
     if (currentCoins < cost) {
  const modal = document.getElementById('rechargeModal');
  const msg = document.getElementById('rechargeMsg');
  if (msg) msg.innerText = `Dhibcahaagu (${currentCoins} Coins) kuma filna ${giftLabel}. Soo iibso hadda si aad u dirto!`;
  if (modal) modal.style.display = 'flex';
  return;
}

      // Ka jar qofka diray
      db.ref(`users/${user.uid}/coins`).transaction(c => Math.max(0, (c || 0) - cost));

      const targetRoom = currentLiveId || "general_live";
      const senderName = userData.name || user.email.split('@')[0];

      // U dir qofka LIVE-ka wada (haddii uusan isagu isku dirin)
      if (currentRoomHostUid && currentRoomHostUid !== user.uid) {
        db.ref(`users/${currentRoomHostUid}/coins`).transaction(c => (c || 0) + cost);
        db.ref(`lives/${targetRoom}/giftsEarned`).transaction(g => (g || 0) + cost);

        // U dir ogeysiis
        db.ref(`notifications/${currentRoomHostUid}`).push({
          type: "gift",
          fromName: senderName,
          message: `${senderName} ayaa LIVE-kaaga kuugu soo diray ${giftLabel}!`,
          createdAt: firebase.database.ServerValue.TIMESTAMP,
          read: false
        });
      }

      // Ku muuji shaashadda LIVE Chat-ka
      db.ref(`live_chats/${targetRoom}`).push({
        sender: senderName,
        text: `🎁 Wuxuu diray ${giftLabel}!`,
        isGift: true,
        timestamp: firebase.database.ServerValue.TIMESTAMP
      });
    });
  }

  // Bilow dhegeysiga qolka guud & liiska dadka LIVE ku jira
  listenLiveChat("general_live");
  loadActiveLives();
});

// Dirista Farriinta LIVE-ka
function sendLiveChatMessage() {
  const chatInput = document.getElementById('live-chat-input');
  const text = chatInput ? chatInput.value.trim() : "";
  const user = auth.currentUser;

  if (!text) return;
  if (!user) return alert("Fadlan gal akoonkaaga si aad farriin u dirto.");

  const targetRoom = currentLiveId || "general_live";
  const userData = window.currentUserData || {};

  db.ref(`live_chats/${targetRoom}`).push({
    sender: userData.name || user.email.split('@')[0],
    text: text,
    timestamp: firebase.database.ServerValue.TIMESTAMP
  });

  chatInput.value = "";
}

// Joojinta LIVE-ka iyo nadiifinta kamaradda
async function stopLiveBroadcast() {
  if (liveStream) {
    liveStream.getTracks().forEach(track => track.stop());
    liveStream = null;
  }
  const localVideo = document.getElementById('local-live-video');
  if (localVideo) localVideo.srcObject = null;

  if (liveDurationInterval) {
    clearInterval(liveDurationInterval);
    liveDurationInterval = null;
  }

  if (currentLiveId) {
    await db.ref('lives/' + currentLiveId).remove();
    currentLiveId = null;
    currentRoomHostUid = null;
  }

  const btnStartLive = document.getElementById('btn-start-live');
  const btnStopLive = document.getElementById('btn-stop-live');
  if (btnStopLive) btnStopLive.style.display = 'none';
  if (btnStartLive) btnStartLive.style.display = 'inline-block';

  const statsBanner = document.getElementById('live-stats-banner');
  if (statsBanner) statsBanner.remove();

  listenLiveChat("general_live");
}

// Saacadda muddada uu LIVE-ku socdo
function startLiveTimer() {
  liveSeconds = 0;
  let banner = document.getElementById('live-stats-banner');
  const container = document.getElementById('live-video-container');

  if (!banner && container) {
    banner = document.createElement('div');
    banner.id = 'live-stats-banner';
    banner.style.cssText = "display:flex; justify-content:space-between; align-items:center; background:rgba(230,57,70,0.2); border:1px solid #e63946; padding:6px 12px; border-radius:8px; margin-bottom:8px; font-size:12px; color:#fff;";
    container.prepend(banner);
  }

  if (liveDurationInterval) clearInterval(liveDurationInterval);
  liveDurationInterval = setInterval(() => {
    liveSeconds++;
    const mins = String(Math.floor(liveSeconds / 60)).padStart(2, '0');
    const secs = String(liveSeconds % 60).padStart(2, '0');
    const timerSpan = document.getElementById('live-timer-text');
    if (timerSpan) timerSpan.textContent = `🔴 LIVE ${mins}:${secs}`;
  }, 1000);
}

// Tirada daawadayaasha iyo hadiyadaha LIVE-ka
function listenLiveStats(roomId) {
  db.ref(`lives/${roomId}`).on('value', snap => {
    const data = snap.val();
    const banner = document.getElementById('live-stats-banner');
    if (data && banner) {
      banner.innerHTML = `
        <span id="live-timer-text" style="font-weight:bold; color:#ff4d4d;">🔴 LIVE 00:00</span>
        <span>👁️ ${data.viewersCount || 1} Daawade • 💰 ${data.giftsEarned || 0} Coins</span>
      `;
    }
  });
}

// Dhegeysiga Farriimaha LIVE-ka (Real-Time Chat)
function listenLiveChat(roomId) {
  const msgBox = document.getElementById('live-messages');
  if (!msgBox) return;

  db.ref(`live_chats/${roomId}`).off();
  db.ref(`live_chats/${roomId}`).limitToLast(30).on('value', snap => {
    msgBox.innerHTML = "";
    snap.forEach(child => {
      const m = child.val();
      if (!m) return;

      const p = document.createElement('div');
      if (m.isGift) {
        p.style.cssText = "background:rgba(212,175,55,0.2); border:1px solid #d4af37; padding:6px 10px; border-radius:8px; margin:4px 0; font-size:13px; color:#f5d061; font-weight:bold;";
        p.textContent = `${m.sender}: ${m.text}`;
      } else if (m.isSystem) {
        p.style.cssText = "padding:4px 0; font-size:12px; color:#4ade80; font-style:italic;";
        p.textContent = m.text;
      } else {
        p.style.cssText = "padding:4px 0; font-size:13px; color:#fff;";
        p.innerHTML = `<strong style="color:#f5d061;">${escapeLiveHTML(m.sender)}:</strong> ${escapeLiveHTML(m.text)}`;
      }
      msgBox.appendChild(p);
    });
    msgBox.scrollTop = msgBox.scrollHeight;
  });
}

// Soo bandhigista liiska dadka hadda LIVE ku jira
function loadActiveLives() {
  const listEl = document.getElementById('active-lives-list');
  if (!listEl) return;

  db.ref('lives').on('value', snap => {
    listEl.innerHTML = "<h4 style='color:#f5d061; margin:15px 0 8px;'>🔴 Dadka hadda LIVE ku jira:</h4>";
    if (!snap.exists()) {
      listEl.innerHTML += "<p style='color:#888; font-size:13px;'>Qofna hadda LIVE kuma jiro. Noqo qofka koowaad ee bilaaba!</p>";
      return;
    }

    snap.forEach(child => {
      const live = child.val();
      if (!live) return;

      const card = document.createElement('div');
      card.className = 'post-card';
      card.style.cssText = "display:flex; justify-content:space-between; align-items:center; padding:12px; border-color:#e63946;";
      card.innerHTML = `
        <div style="display:flex; align-items:center; gap:10px;">
          <img src="${live.hostAvatar || 'icon-192.png'}" onerror="this.src='icon-192.png'" style="width:42px; height:42px; border-radius:50%; border:2px solid #e63946; object-fit:cover;">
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

// Ku biirista qol LIVE ah oo socda
function joinLiveRoom(hostUid) {
  currentLiveId = hostUid;
  currentRoomHostUid = hostUid;
  db.ref(`lives/${hostUid}/viewersCount`).transaction(v => (v || 0) + 1);
  listenLiveChat(hostUid);
  alert("🔴 Waxaad ku biirtay qolka LIVE-ka! Hadda waad diri kartaa farriimo iyo hadiyado.");
}

function escapeLiveHTML(str) {
  if (!str) return "";
  return str.replace(/[&<>"']/g, match => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[match]));
}// Shaqada lagu soo iibsanayo Coins-ka marka uu qofku LIVE ku jiro
window.sooIibsoCoins = function(tiradaCoins) {
  const user = auth.currentUser;
  if (!user) return alert("Fadlan gal akoonkaaga marka hore.");

  db.ref(`users/${user.uid}/coins`).transaction(c => (c || 0) + tiradaCoins).then(() => {
    if (window.currentUserData) {
      window.currentUserData.coins = (window.currentUserData.coins || 0) + tiradaCoins;
    }
    const modal = document.getElementById('rechargeModal');
    if (modal) modal.style.display = 'none';
    alert(`✅ Waad ku guulaysatay! ${tiradaCoins} Coins ayaa laguugu daray akoonkaaga. Hadda waad diri kartaa hadiyadda!`);
  });
};
