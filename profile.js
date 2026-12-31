// SoChat - Profile Page (TikTok Style + Golden Tick + kingdhayal888 Username Lock)
(function() {
  const FOUNDER_EMAIL = 'kingdhayal888@gmail.com';
  const RESERVED_USERNAME = 'kingdhayal888';

  function isOwner(user) {
    if (!user) return false;
    return (user.email || '').toLowerCase() === FOUNDER_EMAIL;
  }

  function hasGoldenTick(userData, email) {
    if (email && email.toLowerCase() === FOUNDER_EMAIL) return true;
    if (userData && userData.email && userData.email.toLowerCase() === FOUNDER_EMAIL) return true;
    if (userData && (userData.verified === true || userData.goldenTick === true)) return true;
    return false;
  }

  const goldenTickSVG = `<svg viewBox="0 0 24 24" style="width:18px;height:18px;vertical-align:middle;margin-left:5px;fill:#f5d061;display:inline-block;" title="Verified"><path d="M12 2L14.8 4.2L18.3 3.9L19.6 7.2L22.6 9.1L21.8 12.5L23.5 15.6L20.8 17.8L20.4 21.3L16.9 21.8L14.5 24.4L11.3 22.9L7.9 24.1L5.8 21.3L2.3 20.5L2.3 16.9L0 14.3L1.9 11.3L1.4 7.8L4.6 6.2L6.2 3L9.7 3.6L12 2ZM10.3 16.7L17.3 9.7L15.9 8.3L10.3 13.9L7.7 11.3L6.3 12.7L10.3 16.7Z"/></svg>`;

  let activeProfileTab = 'posts';

  function renderProfilePage() {
    const pageProfile = document.getElementById('page-profile');
    if (!pageProfile || typeof firebase === 'undefined') return;
    const user = firebase.auth().currentUser;
    if (!user) return;

    const db = firebase.database();
    db.ref('users/' + user.uid).on('value', async (snap) => {
      const data = snap.val() || {};
      const ownerAccount = isOwner(user);

      // Enforce kingdhayal888 exclusivity
      let displayName = data.username || data.name || (user.email ? user.email.split('@')[0] : 'Isticmaale');
      if (ownerAccount) {
        displayName = RESERVED_USERNAME;
        if (data.username !== RESERVED_USERNAME || data.verified !== true) {
          db.ref('users/' + user.uid).update({
            username: RESERVED_USERNAME,
            name: RESERVED_USERNAME,
            email: FOUNDER_EMAIL,
            verified: true,
            goldenTick: true
          });
        }
      } else if (displayName.toLowerCase() === RESERVED_USERNAME) {
        displayName = 'user_' + user.uid.slice(0, 5);
        db.ref('users/' + user.uid).update({ username: displayName, name: displayName });
      }

      const tick = hasGoldenTick(data, user.email) ? goldenTickSVG : '';
      const bio = data.bio || 'Ku soo dhawoow SoChat';
      const photo = data.photoURL || '';
      const initial = (displayName[0] || 'S').toUpperCase();

      const [followingSnap, followersSnap, postsSnap] = await Promise.all([
        db.ref('following/' + user.uid).once('value'),
        db.ref('followers/' + user.uid).once('value'),
        db.ref('posts').once('value')
      ]);

      const followingCount = followingSnap.exists() ? Object.keys(followingSnap.val()).length : 0;
      const followersCount = followersSnap.exists() ? Object.keys(followersSnap.val()).length : 0;

      let totalLikes = 0;
      const myPosts = [];
      const likedPosts = [];
      postsSnap.forEach((c) => {
        const p = { id: c.key, ...c.val() };
        const likes = p.likes || {};
        if (p.uid === user.uid) {
          myPosts.unshift(p);
          totalLikes += Object.keys(likes).length;
        }
        if (likes[user.uid]) likedPosts.unshift(p);
      });

      const avatarHTML = photo
        ? `<img src="${photo}" style="width:92px;height:92px;border-radius:50%;object-fit:cover;border:3px solid #f5d061;" />`
        : `<div style="width:92px;height:92px;border-radius:50%;background:#1a1d26;border:3px solid #f5d061;color:#f5d061;font-size:36px;font-weight:800;display:flex;align-items:center;justify-content:center;">${initial}</div>`;

      pageProfile.innerHTML = `
        <div style="max-width:520px;margin:0 auto;padding:14px 16px 90px 16px;color:#fff;background:#090a0f;min-height:100vh;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:18px;">
            <button onclick="window.scEditProfileModal()" style="background:#151821;border:1px solid rgba(212,175,55,0.3);color:#f5d061;width:36px;height:36px;border-radius:50%;cursor:pointer;">✏️</button>
            <div style="font-weight:800;font-size:16px;">${displayName}${tick}</div>
            <button onclick="if(window.showPage)showPage('page-settings')" style="background:#151821;border:1px solid rgba(212,175,55,0.3);color:#f5d061;width:36px;height:36px;border-radius:50%;cursor:pointer;font-size:18px;">☰</button>
          </div>

          <div style="display:flex;flex-direction:column;align-items:center;text-align:center;">
            <div style="position:relative;margin-bottom:10px;">
              ${avatarHTML}
              <label style="position:absolute;bottom:0;right:0;width:28px;height:28px;border-radius:50%;background:#f5d061;color:#090a0f;font-weight:900;display:flex;align-items:center;justify-content:center;cursor:pointer;font-size:18px;">
                +
                <input type="file" accept="image/*" style="display:none;" onchange="window.scUploadAvatar(this)" />
              </label>
            </div>
            <div style="font-size:19px;font-weight:800;">${displayName}${tick}</div>
            <div style="font-size:13px;color:#9ca3af;margin-bottom:14px;">@${displayName}</div>

            <div style="display:flex;justify-content:center;gap:28px;margin-bottom:16px;">
              <div><div style="font-weight:800;font-size:17px;">${followingCount}</div><div style="font-size:12px;color:#9ca3af;">Following</div></div>
              <div style="border-left:1px solid #262936;border-right:1px solid #262936;padding:0 24px;"><div style="font-weight:800;font-size:17px;">${followersCount}</div><div style="font-size:12px;color:#9ca3af;">Followers</div></div>
              <div><div style="font-weight:800;font-size:17px;">${totalLikes}</div><div style="font-size:12px;color:#9ca3af;">Likes</div></div>
            </div>

            <div style="display:flex;gap:10px;margin-bottom:14px;">
              <button onclick="window.scEditProfileModal()" style="padding:9px 18px;border-radius:8px;background:#151821;border:1px solid #f5d061;color:#fff;font-weight:700;cursor:pointer;">Edit Profile</button>
              <button onclick="window.scEditBioModal()" style="padding:9px 18px;border-radius:8px;background:#151821;border:1px solid rgba(212,175,55,0.4);color:#f5d061;font-weight:700;cursor:pointer;">✏️ Edit bio</button>
            </div>
            <div style="font-size:14px;color:#d1d5db;margin-bottom:18px;">${bio}</div>
          </div>

          <div style="display:flex;justify-content:space-around;border-top:1px solid #1f2330;border-bottom:1px solid #1f2330;padding:10px 0;margin-bottom:10px;">
            <button onclick="window.scSwitchProfileTab('posts')" style="background:none;border:none;color:${activeProfileTab==='posts'?'#f5d061':'#9ca3af'};font-size:18px;cursor:pointer;">▦</button>
            <button onclick="window.scSwitchProfileTab('private')" style="background:none;border:none;color:${activeProfileTab==='private'?'#f5d061':'#9ca3af'};font-size:18px;cursor:pointer;">🔒</button>
            <button onclick="window.scSwitchProfileTab('bookmarks')" style="background:none;border:none;color:${activeProfileTab==='bookmarks'?'#f5d061':'#9ca3af'};font-size:18px;cursor:pointer;">🔖</button>
            <button onclick="window.scSwitchProfileTab('liked')" style="background:none;border:none;color:${activeProfileTab==='liked'?'#f5d061':'#9ca3af'};font-size:18px;cursor:pointer;">💛</button>
          </div>

          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px;">
            ${(activeProfileTab === 'liked' ? likedPosts : myPosts).map(p => {
              const media = p.imageUrl || p.mediaUrl || p.videoUrl;
              if (media) {
                return `<div style="aspect-ratio:3/4;background:#151821;overflow:hidden;border-radius:4px;"><img src="${media}" style="width:100%;height:100%;object-fit:cover;" /></div>`;
              }
              return `<div style="aspect-ratio:3/4;background:#151821;padding:8px;font-size:11px;color:#e5e7eb;display:flex;align-items:center;justify-content:center;text-align:center;border-radius:4px;">${(p.text || '').slice(0, 60)}</div>`;
            }).join('') || `<div style="grid-column:1/-1;text-align:center;padding:30px;color:#9ca3af;">Weli waxba kuma jiraan qaybtan.</div>`}
          </div>
        </div>
      `;
    });
  }

  window.scSwitchProfileTab = function(tab) {
    activeProfileTab = tab;
    renderProfilePage();
  };

  window.scEditProfileModal = function() {
    const user = firebase.auth().currentUser;
    if (!user) return;
    const newName = prompt('Geli magaca cusub (Username):');
    if (!newName || !newName.trim()) return;
    const clean = newName.trim();

    if (clean.toLowerCase() === RESERVED_USERNAME && !isOwner(user)) {
      alert('Magaca kingdhayal888 waa mid u gaar ah aasaasaha, qof kale ma qaadan karo!');
      return;
    }

    firebase.database().ref('users/' + user.uid).update({
      username: isOwner(user) ? RESERVED_USERNAME : clean,
      name: isOwner(user) ? RESERVED_USERNAME : clean
    });
  };

  window.scEditBioModal = function() {
    const user = firebase.auth().currentUser;
    if (!user) return;
    const newBio = prompt('Qor faahfaahintaada (Bio):');
    if (newBio === null) return;
    firebase.database().ref('users/' + user.uid).update({ bio: newBio.trim() });
  };

  window.scUploadAvatar = async function(input) {
    const file = input.files && input.files[0];
    const user = firebase.auth().currentUser;
    if (!file || !user) return;
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', 'sochat_unsigned');
    try {
      const res = await fetch('https://api.cloudinary.com/v1_1/dox5v7s4c/image/upload', { method: 'POST', body: formData });
      const data = await res.json();
      if (data.secure_url) {
        await firebase.database().ref('users/' + user.uid).update({ photoURL: data.secure_url });
      }
    } catch (e) {
      alert('Cilad sawirka ah: ' + e.message);
    }
  };

  const observer = new MutationObserver(() => {
    const p = document.getElementById('page-profile');
    if (p && p.classList.contains('active')) renderProfilePage();
  });

  document.addEventListener('DOMContentLoaded', () => {
    const p = document.getElementById('page-profile');
    if (p) observer.observe(p, { attributes: true, attributeFilter: ['class'] });
    renderProfilePage();
  });
})();
