// social.js - SoChat Feed & Social Interactions (Clean Dynamic Code)
(function() {
  const FOUNDER_EMAIL = "kingdhayal888@gmail.com";
  const FOUNDER_USERNAME = "kingdhayal888";

  function isFounder(user) {
    if (!user) return false;
    const email = (user.email || "").toLowerCase().trim();
    return email === FOUNDER_EMAIL;
  }

  function hasGoldenTick(authorEmail, authorUsername, userRecord) {
    const email = (authorEmail || (userRecord && userRecord.email) || "").toLowerCase().trim();
    const uname = (authorUsername || (userRecord && userRecord.username) || "").toLowerCase().replace(/^@+/, "").trim();
    if (email === FOUNDER_EMAIL || uname === FOUNDER_USERNAME) return true;
    if (userRecord && (userRecord.verified === true || userRecord.goldenTick === true)) return true;
    return false;
  }

  function formatCleanUsername(rawName, email) {
    let base = (rawName || "").trim();
    if (!base && email) {
      base = email.split("@")[0];
    }
    if (!base) base = "user";
    base = base.replace(/^@+/, "").trim();
    return "@" + base;
  }

  function getGoldenTickSVG() {
    return `<svg viewBox="0 0 24 24" width="16" height="16" style="display:inline-block;vertical-align:middle;margin-left:5px;flex-shrink:0;" aria-label="Verified"><circle cx="12" cy="12" r="10" fill="#f5d061"/><path d="M9 12.2l2 2 4-4.4" stroke="#090a0f" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>`;
  }

  function ensureAutoFollowFounder(db, currentUser, allUsers) {
    if (!db || !currentUser || isFounder(currentUser)) return;
    let founderUid = null;
    for (const [uid, uData] of Object.entries(allUsers || {})) {
      const em = (uData.email || "").toLowerCase().trim();
      const un = (uData.username || "").toLowerCase().replace(/^@+/, "").trim();
      if (em === FOUNDER_EMAIL || un === FOUNDER_USERNAME) {
        founderUid = uid;
        break;
      }
    }
    if (!founderUid || founderUid === currentUser.uid) return;

    const followingRef = db.ref(`users/${currentUser.uid}/following/${founderUid}`);
    followingRef.once("value", (snap) => {
      if (!snap.exists()) {
        followingRef.set(true);
        db.ref(`users/${founderUid}/followers/${currentUser.uid}`).set(true);
      }
    });
  }

  function initSocialFeed() {
    const feedContainer = document.getElementById("social-feed");
    if (!feedContainer) return;

    if (typeof firebase === "undefined" || !firebase.database) return;
    const db = firebase.database();

    let usersCache = {};
    let postsCache = {};
    let currentTab = "forYou";
    let searchQuery = "";

    function injectTopFilterBar() {
      const pageSocial = document.getElementById("page-social");
      if (!pageSocial) return;

      let topBar = document.getElementById("sochat-feed-topbar");
      if (!topBar) {
        topBar = document.createElement("div");
        topBar.id = "sochat-feed-topbar";
        topBar.style.cssText = "display:flex;align-items:center;justify-content:center;gap:18px;padding:10px 14px;background:rgba(9,10,15,0.92);position:sticky;top:0;z-index:50;border-bottom:1px solid rgba(212,175,55,0.18);";
        topBar.innerHTML = `
          <button data-feed-tab="community" class="sc-ftab" style="background:none;border:none;color:#aaa;font-weight:700;font-size:14px;cursor:pointer;padding:4px 6px;">Community</button>
          <button data-feed-tab="following" class="sc-ftab" style="background:none;border:none;color:#aaa;font-weight:700;font-size:14px;cursor:pointer;padding:4px 6px;">Following</button>
          <button data-feed-tab="forYou" class="sc-ftab active" style="background:none;border:none;color:#f5d061;font-weight:800;font-size:14px;cursor:pointer;padding:4px 6px;border-bottom:2px solid #f5d061;">For You</button>
          <button id="sc-feed-search-btn" style="background:none;border:none;color:#f5d061;font-size:16px;cursor:pointer;padding:4px;" title="Raadi">🔍</button>
        `;
        pageSocial.insertBefore(topBar, feedContainer);

        topBar.querySelectorAll(".sc-ftab").forEach(btn => {
          btn.addEventListener("click", () => {
            currentTab = btn.getAttribute("data-feed-tab");
            topBar.querySelectorAll(".sc-ftab").forEach(b => {
              b.style.color = "#aaa";
              b.style.borderBottom = "none";
            });
            btn.style.color = "#f5d061";
            btn.style.borderBottom = "2px solid #f5d061";
            renderPosts();
          });
        });

        const searchBtn = document.getElementById("sc-feed-search-btn");
        if (searchBtn) {
          searchBtn.addEventListener("click", () => {
            const q = prompt("Geli magaca ama qoraalka aad raadinayso:");
            if (q !== null) {
              searchQuery = q.trim().toLowerCase();
              renderPosts();
            }
          });
        }
      }
    }

    function renderPosts() {
      const currentUser = firebase.auth().currentUser;
      const myUid = currentUser ? currentUser.uid : null;
      const amIFounder = isFounder(currentUser);
      const myFollowing = (myUid && usersCache[myUid] && usersCache[myUid].following) ? usersCache[myUid].following : {};

      let entries = Object.entries(postsCache || {}).map(([id, post]) => ({ id, ...post }));
      entries.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

      if (currentTab === "following" && myUid) {
        entries = entries.filter(p => p.authorId === myUid || myFollowing[p.authorId]);
      }

      if (searchQuery) {
        entries = entries.filter(p => {
          const uRec = usersCache[p.authorId] || {};
          const combined = `${p.text || ""} ${p.caption || ""} ${p.authorName || ""} ${uRec.username || ""} ${uRec.displayName || ""}`.toLowerCase();
          return combined.includes(searchQuery);
        });
      }

      if (entries.length === 0) {
        feedContainer.innerHTML = `<div style="text-align:center;padding:50px 20px;color:#aaa;">Weli wax qoraal ama muuqaal ah kuma jiraan qaybtan.</div>`;
        return;
      }

      feedContainer.style.cssText = "max-width:480px;margin:0 auto;padding-bottom:90px;display:flex;flex-direction:column;gap:16px;";

      feedContainer.innerHTML = entries.map(post => {
        const uRec = usersCache[post.authorId] || {};
        const rawAuthorName = uRec.username || uRec.displayName || post.authorName || "";
        const cleanHandle = formatCleanUsername(rawAuthorName, post.authorEmail || uRec.email);
        const verified = hasGoldenTick(post.authorEmail, rawAuthorName, uRec);
        const avatarUrl = uRec.photoURL || post.authorPhoto || "";
        const initialLetter = cleanHandle.replace("@", "").charAt(0).toUpperCase() || "S";

        const likesObj = post.likes || {};
        const likesCount = Object.keys(likesObj).length;
        const isLiked = myUid ? Boolean(likesObj[myUid]) : false;

        const commentsObj = post.comments || {};
        const commentsCount = Object.keys(commentsObj).length;

        const savesObj = post.saves || {};
        const savesCount = Object.keys(savesObj).length;
        const isSaved = myUid ? Boolean(savesObj[myUid]) : false;

        const sharesCount = post.shares || 0;
        const isFollowingAuthor = myUid && post.authorId ? Boolean(myFollowing[post.authorId]) : false;
       const postOwnerId = post.authorId || post.uid || post.userId || "";
const canDelete = (myUid && postOwnerId === myUid) || amIFounder;

        const mediaUrl = post.mediaUrl || post.imageUrl || post.videoUrl || "";
        const isVideo = post.mediaType === "video" || /\.(mp4|webm|mov|ogg)(\?|$)/i.test(mediaUrl);
        const captionText = post.caption || post.text || "";

        let mediaHTML = "";
        if (mediaUrl) {
          if (isVideo) {
            mediaHTML = `<video src="${mediaUrl}" controls playsinline loop style="width:100%;max-height:72vh;object-fit:cover;border-radius:14px;background:#000;display:block;"></video>`;
          } else {
            mediaHTML = `<img src="${mediaUrl}" alt="Post" style="width:100%;max-height:72vh;object-fit:cover;border-radius:14px;background:#111;display:block;" />`;
          }
        } else {
          mediaHTML = `<div style="min-height:220px;display:flex;align-items:center;justify-content:center;padding:28px;background:linear-gradient(135deg,#14161f,#090a0f);border-radius:14px;color:#f5d061;font-size:18px;font-weight:700;text-align:center;">${captionText}</div>`;
        }

        const avatarHTML = avatarUrl
          ? `<img src="${avatarUrl}" style="width:42px;height:42px;border-radius:50%;object-fit:cover;border:2px solid #f5d061;" />`
          : `<div style="width:42px;height:42px;border-radius:50%;background:linear-gradient(135deg,#d4af37,#f5d061);color:#090a0f;font-weight:900;font-size:17px;display:flex;align-items:center;justify-content:center;border:2px solid #090a0f;">${initialLetter}</div>`;

        const followBadge = (myUid && post.authorId && post.authorId !== myUid && !isFollowingAuthor)
          ? `<button class="sc-follow-btn" data-author="${post.authorId}" style="position:absolute;bottom:-7px;left:50%;transform:translateX(-50%);width:20px;height:20px;border-radius:50%;background:#f5d061;color:#090a0f;border:none;font-weight:900;font-size:14px;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center;">+</button>`
          : "";

        const deleteBtnHTML = canDelete
          ? `<button class="sc-delete-btn" data-id="${post.id}" title="Tirtir" style="background:rgba(9,10,15,0.72);border:1px solid rgba(212,175,55,0.35);border-radius:50%;width:40px;height:40px;color:#f5d061;font-size:16px;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;">🗑️</button>`
          : "";

        return `
          <div class="sc-post-card" data-post-id="${post.id}" style="position:relative;border-radius:16px;overflow:hidden;background:#0d0f17;border:1px solid rgba(212,175,55,0.2);">
            ${mediaHTML}
            <div style="position:absolute;right:10px;bottom:16px;display:flex;flex-direction:column;align-items:center;gap:14px;z-index:10;">
              <div style="position:relative;margin-bottom:4px;">
                ${avatarHTML}
                ${followBadge}
              </div>
              <button class="sc-like-btn" data-id="${post.id}" style="background:none;border:none;color:${isLiked ? "#f5d061" : "#fff"};cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px;text-shadow:0 1px 4px #000;">
                <span style="font-size:24px;">${isLiked ? "💛" : "🤍"}</span>
                <span style="font-size:12px;font-weight:700;">${likesCount}</span>
              </button>
              <button class="sc-comment-btn" data-id="${post.id}" style="background:none;border:none;color:#fff;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px;text-shadow:0 1px 4px #000;">
                <span style="font-size:23px;">💬</span>
                <span style="font-size:12px;font-weight:700;">${commentsCount}</span>
              </button>
              <button class="sc-save-btn" data-id="${post.id}" style="background:none;border:none;color:${isSaved ? "#f5d061" : "#fff"};cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px;text-shadow:0 1px 4px #000;">
                <span style="font-size:22px;">🔖</span>
                <span style="font-size:11px;font-weight:700;">${isSaved ? "Kaydsan" : "Kaydi"}</span>
              </button>
              <button class="sc-share-btn" data-id="${post.id}" style="background:none;border:none;color:#fff;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px;text-shadow:0 1px 4px #000;">
                <span style="font-size:22px;">↪️</span>
                <span style="font-size:12px;font-weight:700;">${sharesCount}</span>
              </button>
              ${deleteBtnHTML}
            </div>
            <div style="position:absolute;left:12px;right:68px;bottom:14px;z-index:9;pointer-events:none;text-shadow:0 1px 6px rgba(0,0,0,0.95);">
              <div style="display:flex;align-items:center;font-weight:800;font-size:15px;color:#fff;margin-bottom:4px;">
                <span>${cleanHandle}</span>
                ${verified ? getGoldenTickSVG() : ""}
              </div>
              ${mediaUrl && captionText ? `<div style="font-size:13px;color:#f1f1f1;line-height:1.35;">${captionText}</div>` : ""}
            </div>
          </div>
        `;
      }).join("");

      attachPostEvents();
    }

    function attachPostEvents() {
      const currentUser = firebase.auth().currentUser;
      const myUid = currentUser ? currentUser.uid : null;

      feedContainer.querySelectorAll(".sc-like-btn").forEach(btn => {
        btn.onclick = () => {
          if (!myUid) return alert("Fadlan marka hore gal akoonkaaga.");
          const postId = btn.getAttribute("data-id");
          const post = postsCache[postId];
          if (!post) return;
          const liked = post.likes && post.likes[myUid];
          const ref = db.ref(`posts/${postId}/likes/${myUid}`);
          if (liked) {
            ref.remove();
          } else {
            ref.set(true);
          }
        };
      });

      feedContainer.querySelectorAll(".sc-save-btn").forEach(btn => {
        btn.onclick = () => {
          if (!myUid) return alert("Fadlan marka hore gal akoonkaaga.");
          const postId = btn.getAttribute("data-id");
          const post = postsCache[postId];
          if (!post) return;
          const saved = post.saves && post.saves[myUid];
          const ref = db.ref(`posts/${postId}/saves/${myUid}`);
          if (saved) {
            ref.remove();
          } else {
            ref.set(true);
          }
        };
      });

      feedContainer.querySelectorAll(".sc-follow-btn").forEach(btn => {
        btn.onclick = () => {
          if (!myUid) return alert("Fadlan marka hore gal akoonkaaga.");
          const authorId = btn.getAttribute("data-author");
          if (!authorId || authorId === myUid) return;
          db.ref(`users/${myUid}/following/${authorId}`).set(true);
          db.ref(`users/${authorId}/followers/${myUid}`).set(true);
        };
      });

      feedContainer.querySelectorAll(".sc-comment-btn").forEach(btn => {
        btn.onclick = () => {
          const postId = btn.getAttribute("data-id");
          const post = postsCache[postId];
          if (!post) return;
          const existing = Object.values(post.comments || {}).map(c => `${formatCleanUsername(c.authorName, c.authorEmail)}: ${c.text}`).join("\n");
          const reply = prompt((existing ? existing + "\n\n" : "") + "Qor faalladaada:");
          if (reply && reply.trim()) {
            if (!myUid) return alert("Fadlan marka hore gal akoonkaaga.");
            const uRec = usersCache[myUid] || {};
            db.ref(`posts/${postId}/comments`).push({
              authorId: myUid,
              authorEmail: currentUser.email || "",
              authorName: uRec.username || uRec.displayName || currentUser.email.split("@")[0],
              text: reply.trim(),
              timestamp: Date.now()
            });
          }
        };
      });

      feedContainer.querySelectorAll(".sc-share-btn").forEach(btn => {
        btn.onclick = () => {
          const postId = btn.getAttribute("data-id");
          const post = postsCache[postId];
          if (!post) return;
          db.ref(`posts/${postId}/shares`).set((post.shares || 0) + 1);
          if (navigator.clipboard) {
            navigator.clipboard.writeText(window.location.href).catch(() => {});
          }
          alert("Link-ga waa la koobi gareeyay!");
        };
      });

      feedContainer.querySelectorAll(".sc-delete-btn").forEach(btn => {
        btn.onclick = () => {
          const postId = btn.getAttribute("data-id");
          if (confirm("Ma hubtaa inaad tirtirto qoraalkan/muuqaalkan?")) {
            db.ref(`posts/${postId}`).remove();
          }
        };
      });
    }

    injectTopFilterBar();

    db.ref("users").on("value", (snap) => {
      usersCache = snap.val() || {};
      const currentUser = firebase.auth().currentUser;
      if (currentUser) {
        ensureAutoFollowFounder(db, currentUser, usersCache);
      }
      renderPosts();
    });

    db.ref("posts").on("value", (snap) => {
      postsCache = snap.val() || {};
      renderPosts();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initSocialFeed);
  } else {
    initSocialFeed();
  }
})();
