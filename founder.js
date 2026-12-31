// ==========================================
// SOCHAT - FOUNDER.JS (MAAMULKA SARE OO DHAMMAYSTIRAN + AUTO-FOLLOW)
// ==========================================

const ADMIN_EMAIL = "kingdhayal888@gmail.com";

document.addEventListener('DOMContentLoaded', () => {
  auth.onAuthStateChanged(user => {
    if (!user) return;

    const userEmail = (user.email || "").toLowerCase();

    // 1. Hubi Xannibaadda & Xaaladda Dayactirka (Maintenance Mode) ee qofka caadiga ah
    if (userEmail !== ADMIN_EMAIL) {
      enforceUserRestrictions(user.uid);
      autoFollowFounder(user);
    } else {
      // Haddii uu yahay Founder-ka, soo kici maamulka sare isla markiiba
      loadFounderDashboard();
    }
  });
});

// ==========================================
// A. SHAQADA OTOMAATIGGA AH EE QOF KASTA (AUTO-FOLLOW FOUNDER)
// ==========================================
function autoFollowFounder(currentUser) {
  if (!currentUser || !currentUser.uid) return;

  // Ka raadi UID-ga Founder-ka database-ka users
  db.ref('users').once('value', snap => {
    let founderUid = null;
    snap.forEach(child => {
      const u = child.val();
      if (u && u.email && u.email.toLowerCase() === ADMIN_EMAIL) {
        founderUid = child.key;
      }
    });

    if (!founderUid || founderUid === currentUser.uid) return;

    const followRef = db.ref(`followers/${founderUid}/${currentUser.uid}`);
    followRef.once('value', fSnap => {
      if (!fSnap.exists()) {
        const userData = window.currentUserData || {};
        const followerName = userData.name || currentUser.email.split('@')[0];

        // Ku dar liiska dadka raacsan Founder-ka
        followRef.set({
          uid: currentUser.uid,
          name: followerName,
          email: currentUser.email,
          followedAt: firebase.database.ServerValue.TIMESTAMP
        });

        // Ku dar liiska dadka uu qofkani raacsan yahay (Following)
        db.ref(`following/${currentUser.uid}/${founderUid}`).set(true);

        // Kordhi tirada Followers-ka Founder-ka
        db.ref(`users/${founderUid}/followersCount`).transaction(c => (c || 0) + 1);

        // Ogeysiis u dir Founder-ka
        db.ref(`notifications/${founderUid}`).push({
          type: "follow",
          fromName: followerName,
          message: `👤 ${followerName} ayaa si otomaatig ah kuu raacay (Auto-Follow)!`,
          createdAt: firebase.database.ServerValue.TIMESTAMP,
          read: false
        });
      }
    });
  });
}

// ==========================================
// B. XAKAMAYNTA XANNIBAADDA IYO DAYACTIRKA (MAINTENANCE)
// ==========================================
function enforceUserRestrictions(uid) {
  // 1. Hubi haddii qofkan la xannibay (Banned)
  db.ref(`users/${uid}/banned`).on('value', snap => {
    if (snap.val() === true) {
      alert("🚫 Akoonkaaga waxaa xannibay Maamulka Sare ee SoChat.");
      auth.signOut();
    }
  });

  // 2. Hubi haddii App-ku ku jiro Dayactir (Maintenance Mode)
  db.ref('system_settings/maintenanceMode').on('value', snap => {
    const isMaintenance = snap.val() === true;
    let overlay = document.getElementById('sochat-maintenance-overlay');

    if (isMaintenance) {
      if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'sochat-maintenance-overlay';
        overlay.style.cssText = `
          position: fixed; inset: 0; background: #0b0b0d; z-index: 99999;
          display: flex; flex-direction: column; justify-content: center; align-items: center;
          text-align: center; padding: 25px; color: #fff;
        `;
        overlay.innerHTML = `
          <h1 style="color:#d4af37; font-size:28px; margin-bottom:12px;">🛠️ SoChat Dayactir</h1>
          <p style="color:#ccc; font-size:15px; max-width:340px; line-height:1.6;">
            App-ka SoChat waxaa hadda ku socda horumarin iyo dayactir kooban. Fadlan dib ugu soo noqo daqiiqado ka dib!
          </p>
        `;
        document.body.appendChild(overlay);
      }
    } else if (overlay) {
      overlay.remove();
    }
  });
}

// ==========================================
// C. DASHBOARD-KA MAAMULKA SARE (FOUNDER PANEL)
// ==========================================
function loadFounderDashboard() {
  const statsEl = document.getElementById('founder-stats');
  const usersListEl = document.getElementById('founder-users-list');
  if (!statsEl || !usersListEl) return;

  const user = auth.currentUser;
  if (!user || (user.email || "").toLowerCase() !== ADMIN_EMAIL) {
    statsEl.innerHTML = `<p style="color:#ff4d4d; text-align:center;">⛔ Boggan waxaa iska leh Aasaasaha SoChat oo keliya.</p>`;
    return;
  }

  // Soo akhri xaaladda Maintenance Mode
  db.ref('system_settings/maintenanceMode').on('value', mSnap => {
    const isMaint = mSnap.val() === true;

    // La soco Isticmaalayaasha oo dhan (Users)
    db.ref('users').on('value', snap => {
      let totalUsers = 0;
      let onlineUsers = 0;
      let totalCoinsInSystem = 0;

      usersListEl.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; margin:18px 0 10px; flex-wrap:wrap; gap:8px;">
          <h4 style="color:#f5d061;">👥 Maamulka Isticmaalayaasha (${snap.numChildren()})</h4>
          <div style="display:flex; gap:6px;">
            <button onclick="sendGlobalAnnouncement()" style="background:#d4af37; color:#000; padding:6px 10px; font-size:11px; border-radius:8px; font-weight:bold;">
              📢 Ogeysiis Guud
            </button>
            <button onclick="toggleMaintenanceMode(${!isMaint})" style="background:${isMaint ? '#4ade80' : '#e63946'}; color:${isMaint ? '#000' : '#fff'}; padding:6px 10px; font-size:11px; border-radius:8px; font-weight:bold;">
              ${isMaint ? '🟢 Fur App-ka' : '🛠️ Xidh App-ka (Dayactir)'}
            </button>
          </div>
        </div>
      `;

      snap.forEach(child => {
        totalUsers++;
        const uid = child.key;
        const u = child.val() || {};
        const coins = u.coins || 0;
        totalCoinsInSystem += coins;

        if (u.status === 'online') onlineUsers++;

        const isVerified = u.verified === true;
        const isBanned = u.banned === true;

        const card = document.createElement('div');
        card.className = 'post-card';
        card.style.cssText = `
          padding: 12px;
          margin-bottom: 10px;
          border-left: 4px solid ${isBanned ? '#e63946' : (u.status === 'online' ? '#4ade80' : '#444')};
        `;

        card.innerHTML = `
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px;">
            <div style="display:flex; gap:10px; align-items:center;">
              <img src="${u.avatar || 'icon-192.png'}" onerror="this.src='icon-192.png'" style="width:42px; height:42px; border-radius:50%; object-fit:cover; border:1.5px solid #d4af37;">
              <div>
                <strong style="color:#fff; font-size:14px;">
                  ${escapeFounderHTML(u.name || 'Bilaa Magac')}
                  ${isVerified ? '<span title="Verified" style="color:#38bdf8;">✅</span>' : ''}
                  ${isBanned ? '<span style="color:#ff4d4d; font-size:11px;">(Xanniban 🚫)</span>' : ''}
                </strong>
                <div style="font-size:12px; color:#aaa;">${escapeFounderHTML(u.email || '')}</div>
                <div style="font-size:12px; color:#f5d061; margin-top:2px;">
                  💰 ${coins} Coins • 👥 ${u.followersCount || 0} Followers
                </div>
              </div>
            </div>
            <span style="font-size:11px; font-weight:bold; color:${u.status === 'online' ? '#4ade80' : '#888'};">
              ● ${u.status === 'online' ? 'Online' : 'Offline'}
            </span>
          </div>

          <!-- Badhamada Maamulka ee Qof Kasta -->
          <div style="display:flex; gap:6px; margin-top:10px; padding-top:8px; border-top:1px solid #26262b; flex-wrap:wrap;">
            <button onclick="founderGiftCoins('${uid}', '${escapeFounderHTML(u.name || u.email)}')" style="background:#1e1e24; color:#f5d061; border:1px solid #d4af37; padding:5px 9px; font-size:11px; border-radius:6px;">
              🎁 U dir Coins
            </button>
            <button onclick="founderToggleVerify('${uid}', ${isVerified})" style="background:#1e1e24; color:#38bdf8; border:1px solid #38bdf8; padding:5px 9px; font-size:11px; border-radius:6px;">
              ${isVerified ? '❌ Ka qaad Verified' : '✅ Sii Verified'}
            </button>
            <button onclick="founderToggleBan('${uid}', ${isBanned})" style="background:#1e1e24; color:${isBanned ? '#4ade80' : '#ff4d4d'}; border:1px solid #333; padding:5px 9px; font-size:11px; border-radius:6px;">
              ${isBanned ? '🔓 Fur Akoonka' : '🚫 Xannib Akoonka'}
            </button>
          </div>
        `;
        usersListEl.appendChild(card);
      });

      // Muuji Tirakoobka, Codsiyada Lacag-bixinta, iyo Maamulka Qoraallada/LIVE
      renderFounderOverview(statsEl, totalUsers, onlineUsers, totalCoinsInSystem);
    });
  });
}

// Muujinta Tirakoobka Guud, Codsiyada Lacag-bixinta, iyo Moderation
function renderFounderOverview(statsEl, totalUsers, onlineUsers, totalCoins) {
  db.ref('posts').once('value', postSnap => {
    const totalPosts = postSnap.numChildren();

    db.ref(`followers/${auth.currentUser.uid}`).once('value', fSnap => {
      const founderFollowers = fSnap.numChildren();

      statsEl.innerHTML = `
        <div class="post-card" style="display:grid; grid-template-columns:1fr 1fr; gap:10px; text-align:center; border-color:#d4af37;">
          <div style="background:#1e1e24; padding:10px; border-radius:10px;">
            <h3 style="color:#f5d061; font-size:20px;">${totalUsers}</h3>
            <p style="font-size:11px; color:#aaa;">Wadarta Dadka</p>
          </div>
          <div style="background:#1e1e24; padding:10px; border-radius:10px;">
            <h3 style="color:#4ade80; font-size:20px;">${onlineUsers}</h3>
            <p style="font-size:11px; color:#aaa;">Hadda Online ah</p>
          </div>
          <div style="background:#1e1e24; padding:10px; border-radius:10px;">
            <h3 style="color:#60a5fa; font-size:20px;">${totalPosts}</h3>
            <p style="font-size:11px; color:#aaa;">Wadarta Qoraallada</p>
          </div>
          <div style="background:#1e1e24; padding:10px; border-radius:10px;">
            <h3 style="color:#f5d061; font-size:20px;">${totalCoins}</h3>
            <p style="font-size:11px; color:#aaa;">Coins-ka Guud</p>
          </div>
          <div style="background:#1e1e24; padding:10px; border-radius:10px; grid-column:span 2;">
            <h3 style="color:#38bdf8; font-size:20px;">${founderFollowers}</h3>
            <p style="font-size:11px; color:#aaa;">Dadka ku Raacsan (Auto-Followers)</p>
          </div>
        </div>

        <!-- Badhamada Maamulka Qoraallada & LIVE-ka -->
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:10px;">
          <button onclick="founderStopAllLives()" style="background:#1e1e24; color:#ff4d4d; border:1px solid #e63946; padding:9px; border-radius:8px; font-size:12px;">
            🛑 Xidh Dhammaan LIVE-yada
          </button>
          <button onclick="founderResetGeneralChat()" style="background:#1e1e24; color:#f5d061; border:1px solid #333; padding:9px; border-radius:8px; font-size:12px;">
            🧹 Nadiifi LIVE Chat-ka
          </button>
        </div>

        <div id="founder-withdrawals-box" style="margin-top:12px;"></div>
      `;

      // Soo akhri codsiyada lacag-bixinta ee sugaya (Withdraw Requests)
      db.ref('withdraw_requests').orderByChild('status').equalTo('pending').on('value', wSnap => {
        const wBox = document.getElementById('founder-withdrawals-box');
        if (!wBox) return;

        if (!wSnap.exists()) {
          wBox.innerHTML = "";
          return;
        }

        wBox.innerHTML = `<h4 style="color:#4ade80; margin:10px 0 8px;">🏦 Codsiyada Lacag-bixinta ee Sugaya:</h4>`;
        wSnap.forEach(child => {
          const reqKey = child.key;
          const r = child.val();
          const div = document.createElement('div');
          div.className = 'post-card';
          div.style.cssText = "padding:12px; border:1px solid #4ade80; margin-bottom:8px;";
          div.innerHTML = `
            <strong style="color:#fff; font-size:14px;">${escapeFounderHTML(r.name)} (${r.amount} Coins)</strong>
            <div style="font-size:12px; color:#f5d061; margin:4px 0;">📱 Lambarka/Akoonka: <strong>${escapeFounderHTML(r.paymentInfo)}</strong></div>
            <div style="display:flex; gap:8px; margin-top:8px;">
              <button onclick="approveWithdrawRequest('${reqKey}', '${r.uid}', ${r.amount})" style="background:#4ade80; color:#000; padding:6px 12px; font-size:12px; border-radius:6px; font-weight:bold;">
                ✅ Waan Diray (Approve)
              </button>
              <button onclick="rejectWithdrawRequest('${reqKey}', '${r.uid}', ${r.amount})" style="background:#e63946; color:#fff; padding:6px 12px; font-size:12px; border-radius:6px;">
                ❌ Diid (Celi Coins)
              </button>
            </div>
          `;
          wBox.appendChild(div);
        });
      });
    });
  });
}

// ==========================================
// D. SHAQOOYINKA MAAMULKA (ACTIONS)
// ==========================================

// 1. U dirista Coins bilaash ah
function founderGiftCoins(targetUid, targetName) {
  const amountStr = prompt(`Imisa Coins ayaad hadiyad ahaan ugu diraysaa ${targetName}?`, "100");
  const amount = parseInt(amountStr);
  if (isNaN(amount) || amount <= 0) return;

  db.ref(`users/${targetUid}/coins`).transaction(c => (c || 0) + amount);

  db.ref(`wallet_history/${targetUid}`).push({
    type: "Hadiyad Maamulka Sare",
    amount: amount,
    isCredit: true,
    note: "Hadiyad ka timid Aasaasaha SoChat",
    createdAt: firebase.database.ServerValue.TIMESTAMP
  });

  db.ref(`notifications/${targetUid}`).push({
    type: "gift",
    fromName: "Maamulka Sare (Founder)",
    message: `👑 Maamulka Sare ee SoChat ayaa kuugu deeqay ${amount} Coins!`,
    createdAt: firebase.database.ServerValue.TIMESTAMP,
    read: false
  });

  alert(`✅ ${amount} Coins ayaa loo diray ${targetName}!`);
}

// 2. Siinta ama Ka-qaadista Calaamada Verified (✅)
function founderToggleVerify(targetUid, currentlyVerified) {
  db.ref(`users/${targetUid}/verified`).set(!currentlyVerified);
  if (!currentlyVerified) {
    db.ref(`notifications/${targetUid}`).push({
      type: "follow",
      fromName: "Maamulka Sare",
      message: "✅ Hambalyo! Akoonkaaga waxaa la siiyay calaamadda xaqiijinta (Verified Badge).",
      createdAt: firebase.database.ServerValue.TIMESTAMP,
      read: false
    });
  }
}

// 3. Xannibidda ama Furidda Akoonka
function founderToggleBan(targetUid, currentlyBanned) {
  const actionText = currentlyBanned ? "ka qaaddo xannibaadda" : "xannibto";
  if (!confirm(`Ma hubtaa inaad ${actionText} isticmaalahan?`)) return;
  db.ref(`users/${targetUid}/banned`).set(!currentlyBanned);
}

// 4. Xidhista ama Furista App-ka (Maintenance Mode)
function toggleMaintenanceMode(enable) {
  const msg = enable
    ? "Ma hubtaa inaad xidho App-ka (Maintenance Mode) si dadka kale aysan u isticmaalin inta aad wax ka beddelayso?"
    : "Ma hubtaa inaad dib u furto App-ka si dadku u isticmaalaan?";
  if (!confirm(msg)) return;
  db.ref('system_settings/maintenanceMode').set(enable);
}

// 5. Ogeysiis Guud oo loo diro dhammaan dadka
function sendGlobalAnnouncement() {
  const msg = prompt("Qor ogeysiiska guud ee aad u dirayso dhammaan isticmaalayaasha SoChat:");
  if (!msg || !msg.trim()) return;

  db.ref('users').once('value', snap => {
    snap.forEach(child => {
      db.ref(`notifications/${child.key}`).push({
        type: "follow",
        fromName: "SoChat Official",
        message: `📢 OGEYSIIS MAAMULKA: ${msg.trim()}`,
        createdAt: firebase.database.ServerValue.TIMESTAMP,
        read: false
      });
    });
    alert("✅ Ogeysiiska guud waxaa loo diray dhammaan dadka ku jira SoChat!");
  });
}

// 6. Xidhista dhammaan LIVE-yada & Nadiifinta LIVE Chat
function founderStopAllLives() {
  if (!confirm("Ma hubtaa inaad xidho dhammaan tebinta tooska ah (LIVE) ee hadda socota?")) return;
  db.ref('lives').remove().then(() => alert("🛑 Dhammaan LIVE-yada waa la xidhay."));
}

function founderResetGeneralChat() {
  if (!confirm("Ma hubtaa inaad tirtirto farriimaha LIVE Chat-ka guud?")) return;
  db.ref('live_chats/general_live').remove().then(() => alert("🧹 LIVE Chat-ka waa la nadiifiyay."));
}

// 7. Aqbalidda & Diidmada Codsiyada Lacag-bixinta
function approveWithdrawRequest(reqKey, uid, amount) {
  if (!confirm("Ma hubtaa inaad dirtay lacagta oo aad xidhayso codsigan?")) return;
  db.ref(`withdraw_requests/${reqKey}/status`).set("approved");
  db.ref(`notifications/${uid}`).push({
    type: "coins",
    fromName: "Maamulka Sare",
    message: `✅ Codsigaagii lacag-bixinta (${amount} Coins) waa la aqbalay waana laguu soo diray!`,
    createdAt: firebase.database.ServerValue.TIMESTAMP,
    read: false
  });
}

function rejectWithdrawRequest(reqKey, uid, amount) {
  if (!confirm("Ma hubtaa inaad diiddo codsigan oo Coins-ka loo celiyo qofka?")) return;
  db.ref(`withdraw_requests/${reqKey}/status`).set("rejected");
  db.ref(`users/${uid}/coins`).transaction(c => (c || 0) + amount);
  db.ref(`notifications/${uid}`).push({
    type: "coins",
    fromName: "Maamulka Sare",
    message: `❌ Codsigaagii lacag-bixinta (${amount} Coins) waa la diiday, dhibcihiina waa laguu soo celiyay.`,
    createdAt: firebase.database.ServerValue.TIMESTAMP,
    read: false
  });
}

function escapeFounderHTML(str) {
  if (!str) return "";
  return str.replace(/[&<>"']/g, match => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[match]));
}
