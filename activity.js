// ==========================================
// SOCHAT - ACTIVITY.JS (OGEYSIISYADA & DHAQDHAQAAQA OO DHAMMAYSTIRAN)
// ==========================================

document.addEventListener('DOMContentLoaded', () => {
  auth.onAuthStateChanged(user => {
    if (user) {
      loadUserNotifications(user.uid);
    }
  });
});

// Soo akhrinta ogeysiisyada isticmaalaha (Real-Time)
function loadUserNotifications(uid) {
  const activityList = document.getElementById('activity-list');
  if (!activityList) return;

  db.ref(`notifications/${uid}`).limitToLast(50).on('value', snapshot => {
    activityList.innerHTML = "";

    // Badhanka sare ee nadiifinta ogeysiisyada
    const headerBar = document.createElement('div');
    headerBar.style.cssText = "display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;";
    headerBar.innerHTML = `
      <span style="font-size:13px; color:#aaa;">Dhaqdhaqaaqa ugu dambeeyay</span>
      <button onclick="clearAllNotifications('${uid}')" style="background:#1e1e24; color:#ff4d4d; border:1px solid #333; padding:5px 10px; font-size:12px; border-radius:6px;">
        🗑️ Nadiifi dhammaan
      </button>
    `;
    activityList.appendChild(headerBar);

    const items = [];
    let unreadCount = 0;

    snapshot.forEach(child => {
      const val = child.val();
      if (val) {
        val.key = child.key;
        items.unshift(val);
        if (!val.read) unreadCount++;
      }
    });

    // Cusboonaysii calaamadda ogeysiiska ee badhanka hoose (haddii ay jiraan kuwo aan la akhrin)
    updateNotificationBadge(unreadCount);

    if (items.length === 0) {
      const emptyCard = document.createElement('div');
      emptyCard.className = 'post-card';
      emptyCard.style.textAlign = 'center';
      emptyCard.innerHTML = `
        <p style="color:#f5d061; font-size:15px;">🔔 Weli ogeysiis cusub ma jiro</p>
        <p style="color:#888; font-size:13px; margin-top:6px;">Marka qof Like saaro, faallo ka bixiyo qoraalkaaga, ama hadiyad kuu soo diro, halkan ayaad ka arki doontaa.</p>
      `;
      activityList.appendChild(emptyCard);
      return;
    }

    items.forEach(notif => {
      const card = document.createElement('div');
      card.className = 'post-card';
      card.style.cssText = `
        padding: 12px;
        margin-bottom: 10px;
        border-left: 3px solid ${notif.read ? '#333' : '#d4af37'};
        background: ${notif.read ? '#141418' : '#1b1a14'};
        cursor: pointer;
      `;

      // Calaamadda nooca ogeysiiska
      let icon = "🔔";
      if (notif.type === "like") icon = "❤️";
      else if (notif.type === "comment") icon = "💬";
      else if (notif.type === "gift" || notif.type === "coins") icon = "🎁";
      else if (notif.type === "follow") icon = "👤";

      const timeStr = formatActivityTime(notif.createdAt);

      card.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px;">
          <div style="display:flex; gap:10px; align-items:flex-start;">
            <span style="font-size:20px;">${icon}</span>
            <div>
              <p style="color:#fff; font-size:14px; line-height:1.4;">${notif.message}</p>
              <span style="font-size:11px; color:#888;">${timeStr}</span>
            </div>
          </div>
          ${!notif.read ? `<span style="background:#d4af37; color:#000; font-size:10px; font-weight:bold; padding:2px 6px; border-radius:10px;">Cusub</span>` : ''}
        </div>
      `;

      // Markuu gujiyo u calaamadee inuu akhriyay kuna celi qoraalka
      card.addEventListener('click', () => {
        db.ref(`notifications/${uid}/${notif.key}/read`).set(true);
        if (notif.postId) {
          showPage('page-social');
          setTimeout(() => {
            const targetPost = document.getElementById(`post-${notif.postId}`);
            if (targetPost) {
              targetPost.scrollIntoView({ behavior: 'smooth', block: 'center' });
              targetPost.style.borderColor = '#d4af37';
            }
          }, 300);
        }
      });

      activityList.appendChild(card);
    });
  });
}

// Muujinta tirada ogeysiisyada cusub ee badhanka hoose
function updateNotificationBadge(count) {
  const btns = document.querySelectorAll('#bottom-menu button');
  btns.forEach(btn => {
    const onClickAttr = btn.getAttribute('onclick');
    if (onClickAttr && onClickAttr.includes('page-activity')) {
      if (count > 0) {
        btn.innerHTML = `🔔<br>Ogeysiis <span style="background:#e63946; color:#fff; border-radius:50%; padding:1px 5px; font-size:10px;">${count}</span>`;
      } else {
        btn.innerHTML = `🔔<br>Ogeysiis`;
      }
    }
  });
}

// Nadiifinta dhammaan ogeysiisyada
function clearAllNotifications(uid) {
  if (!confirm("Ma hubtaa inaad tirtirto dhammaan ogeysiisyada?")) return;
  db.ref(`notifications/${uid}`).remove();
}

// Xisaabinta waqtiga ogeysiiska
function formatActivityTime(timestamp) {
  if (!timestamp) return "Hadda";
  const seconds = Math.floor((Date.now() - timestamp) / 1000);
  if (seconds < 60) return "Hadda";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} daqiiqo kahor`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} saac kahor`;
  const days = Math.floor(hours / 24);
  return `${days} maalmood kahor`;
}
