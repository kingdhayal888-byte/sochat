// ==========================================
// SOCHAT - CAMERA.JS (IPHONE & ANDROID FIXED + 20 FILTERS)
// ==========================================

let mediaStream = null;
let mediaRecorder = null;
let recordedChunks = [];
let isRecording = false;
let currentFacingMode = "user";
let selectedFilterCss = "none";
let pendingFileOrBlob = null;
let pendingIsVideo = false;
let pendingPreviewUrl = null;

const CAMERA_FILTERS = [
  { name: "Caadi", css: "none" },
  { name: "Dahabi", css: "sepia(0.35) saturate(1.4) contrast(1.08) brightness(1.05)" },
  { name: "Qurxin", css: "brightness(1.08) contrast(1.04) saturate(1.15) blur(0.2px)" },
  { name: "Iftiin", css: "brightness(1.18) contrast(1.05)" },
  { name: "Madow & Cad", css: "grayscale(1) contrast(1.15)" },
  { name: "Noir", css: "grayscale(1) contrast(1.45) brightness(0.9)" },
  { name: "Qorrax Dhac", css: "sepia(0.45) hue-rotate(-15deg) saturate(1.5)" },
  { name: "Badda", css: "hue-rotate(15deg) saturate(1.3) brightness(1.03)" },
  { name: "Dabiici", css: "hue-rotate(-10deg) saturate(1.35) contrast(1.05)" },
  { name: "Casuus", css: "sepia(0.25) hue-rotate(-30deg) saturate(1.45)" },
  { name: "Qadiimi", css: "sepia(0.6) contrast(0.95) brightness(0.95)" },
  { name: "Retro 90s", css: "contrast(1.2) saturate(1.3) sepia(0.2)" },
  { name: "Habeen", css: "brightness(0.9) contrast(1.3) hue-rotate(40deg) saturate(1.5)" },
  { name: "Qabow", css: "hue-rotate(25deg) saturate(1.1) brightness(1.05)" },
  { name: "Diirimaad", css: "sepia(0.2) saturate(1.25) brightness(1.04)" },
  { name: "Dhalaal", css: "saturate(1.7) contrast(1.1)" },
  { name: "Jilicsan", css: "brightness(1.08) contrast(0.92) saturate(1.1)" },
  { name: "Riwaayad", css: "contrast(1.4) saturate(0.85) brightness(0.95)" },
  { name: "Dahab Madow", css: "sepia(0.4) contrast(1.3) brightness(0.88)" },
  { name: "Rogis", css: "invert(0.9)" }
];

async function startCamera() {
  const videoEl = document.getElementById('camera-preview');
  if (!videoEl) return;

  stopCamera();

  try {
    mediaStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: currentFacingMode },
      audio: true
    });
    videoEl.srcObject = mediaStream;
    videoEl.setAttribute('playsinline', 'true');
    videoEl.muted = true;
    await videoEl.play();
  } catch (err) {
    console.log("Kamaradda tooska ah lama furi karo, Gallery ayaa la isticmaali karaa:", err);
  }
}

function stopCamera() {
  if (mediaStream) {
    mediaStream.getTracks().forEach(track => track.stop());
    mediaStream = null;
  }
}

// U beddel sawir kasta oo iPhone/Android ah JPEG nadiif ah (wuxuu xalliyaa ciladda HEIC/Mobile Upload)
function convertImageToCleanJpeg(fileOrBlob, filterCss) {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(fileOrBlob);

    img.onload = () => {
      try {
        const maxDim = 1280;
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (filterCss && filterCss !== "none") {
          ctx.filter = filterCss;
        }
        ctx.drawImage(img, 0, 0, w, h);

        canvas.toBlob((blob) => {
          URL.revokeObjectURL(url);
          if (blob) {
            resolve(blob);
          } else {
            resolve(fileOrBlob);
          }
        }, 'image/jpeg', 0.85);
      } catch (e) {
        URL.revokeObjectURL(url);
        resolve(fileOrBlob);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(fileOrBlob);
    };

    img.src = url;
  });
}

document.addEventListener('DOMContentLoaded', () => {
  const cameraPage = document.getElementById('page-camera');
  const videoEl = document.getElementById('camera-preview');
  const canvasEl = document.getElementById('camera-canvas');
  const btnCapture = document.getElementById('btn-capture-photo');
  const btnRecord = document.getElementById('btn-record-video');
  const fileInput = document.getElementById('file-upload-input');
  const statusEl = document.getElementById('upload-status');

  if (!cameraPage) return;

  // Ku dar badhanka Rogista Kamaradda & 20-ka Filter & Sanduuqa Eegista (Preview)
  const extraControls = document.createElement('div');
  extraControls.id = 'sochat-camera-extras';
  extraControls.style.cssText = 'margin-top:12px;';

  // 1. Filters Bar
  const filtersBar = document.createElement('div');
  filtersBar.style.cssText = 'display:flex; gap:8px; overflow-x:auto; padding:8px 2px; margin-bottom:10px;';
  CAMERA_FILTERS.forEach((f, idx) => {
    const fBtn = document.createElement('button');
    fBtn.type = 'button';
    fBtn.textContent = f.name;
    fBtn.style.cssText = `white-space:nowrap; padding:6px 12px; font-size:12px; border-radius:20px; border:1px solid ${idx === 0 ? '#d4af37' : '#333'}; background:${idx === 0 ? '#d4af37' : '#1e1e24'}; color:${idx === 0 ? '#000' : '#fff'};`;
    fBtn.onclick = () => {
      selectedFilterCss = f.css;
      if (videoEl) videoEl.style.filter = f.css;
      const prevImg = document.getElementById('sochat-preview-img');
      if (prevImg) prevImg.style.filter = f.css;
      filtersBar.querySelectorAll('button').forEach(b => {
        b.style.background = '#1e1e24';
        b.style.color = '#fff';
        b.style.borderColor = '#333';
      });
      fBtn.style.background = '#d4af37';
      fBtn.style.color = '#000';
      fBtn.style.borderColor = '#d4af37';
    };
    filtersBar.appendChild(fBtn);
  });
  extraControls.appendChild(filtersBar);

  // 2. Flip Camera Button
  const flipBtn = document.createElement('button');
  flipBtn.type = 'button';
  flipBtn.textContent = '🔄 Rog Kamaradda (Hore/Dambe)';
  flipBtn.style.cssText = 'width:100%; background:#1e1e24; color:#f5d061; border:1px solid #333; margin-bottom:10px; font-size:13px;';
  flipBtn.onclick = () => {
    currentFacingMode = currentFacingMode === 'user' ? 'environment' : 'user';
    startCamera();
  };
  extraControls.appendChild(flipBtn);

  // 3. Preview & Caption Box
  const previewBox = document.createElement('div');
  previewBox.id = 'sochat-preview-box';
  previewBox.style.cssText = 'display:none; background:#141418; border:1px solid #d4af37; border-radius:14px; padding:12px; margin-top:10px;';
  previewBox.innerHTML = `
    <div id="sochat-preview-media" style="margin-bottom:10px;"></div>
    <input type="text" id="sochat-media-caption" placeholder="Qor faahfaahin (Caption)..." style="margin-bottom:10px;">
    <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
      <button type="button" id="btn-confirm-upload" style="background:linear-gradient(135deg,#f5d061,#d4af37); color:#000; font-weight:bold;">🚀 Soo dhig Hadda</button>
      <button type="button" id="btn-cancel-upload" style="background:#e63946; color:#fff;">❌ Tirtir</button>
    </div>
  `;
  extraControls.appendChild(previewBox);

  if (statusEl && statusEl.parentNode) {
    statusEl.parentNode.insertBefore(extraControls, statusEl);
  } else {
    cameraPage.appendChild(extraControls);
  }

  function showMediaPreview(fileOrBlob, isVideo) {
    pendingFileOrBlob = fileOrBlob;
    pendingIsVideo = isVideo;
    if (pendingPreviewUrl) URL.revokeObjectURL(pendingPreviewUrl);
    pendingPreviewUrl = URL.createObjectURL(fileOrBlob);

    const mediaContainer = document.getElementById('sochat-preview-media');
    if (isVideo) {
      mediaContainer.innerHTML = `<video src="${pendingPreviewUrl}" controls playsinline style="width:100%; border-radius:10px; max-height:300px; background:#000;"></video>`;
    } else {
      mediaContainer.innerHTML = `<img id="sochat-preview-img" src="${pendingPreviewUrl}" style="width:100%; border-radius:10px; max-height:300px; object-fit:cover; filter:${selectedFilterCss};">`;
    }
    previewBox.style.display = 'block';
  }

  // Qaad Sawir (Capture)
  if (btnCapture) {
    btnCapture.addEventListener('click', () => {
      if (!mediaStream || !videoEl || !videoEl.videoWidth) {
        alert("Fadlan sug inta kamaraddu furmayso ama dooro Gallery.");
        return;
      }
      const c = canvasEl || document.createElement('canvas');
      c.width = videoEl.videoWidth;
      c.height = videoEl.videoHeight;
      const ctx = c.getContext('2d');
      if (selectedFilterCss && selectedFilterCss !== 'none') {
        ctx.filter = selectedFilterCss;
      }
      ctx.drawImage(videoEl, 0, 0, c.width, c.height);

      c.toBlob((blob) => {
        if (blob) showMediaPreview(blob, false);
      }, 'image/jpeg', 0.9);
    });
  }

  // Duub Muuqaal (Record)
  if (btnRecord) {
    btnRecord.addEventListener('click', () => {
      if (!mediaStream) {
        alert("Fadlan oggolow kamaradda marka hore.");
        return;
      }
      if (!isRecording) {
        recordedChunks = [];
        try {
          mediaRecorder = new MediaRecorder(mediaStream);
        } catch (e) {
          alert("Duubista muuqaalka ma taageerayo browser-kan.");
          return;
        }
        mediaRecorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) recordedChunks.push(e.data);
        };
        mediaRecorder.onstop = () => {
          const blob = new Blob(recordedChunks, { type: 'video/mp4' });
          showMediaPreview(blob, true);
        };
        mediaRecorder.start();
        isRecording = true;
        btnRecord.textContent = "⏹ Jooji Duubista";
        btnRecord.style.background = "#e63946";
      } else {
        mediaRecorder.stop();
        isRecording = false;
        btnRecord.textContent = "🎥 Duub Muuqaal";
        btnRecord.style.background = "";
      }
    });
  }

  // Gallery File Selection (iPhone & Android)
  if (fileInput) {
    fileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const isVideo = (file.type && file.type.startsWith('video/')) || /\.(mp4|mov|webm|m4v)$/i.test(file.name);
      showMediaPreview(file, isVideo);
    });
  }

  // Cancel Preview
  document.getElementById('btn-cancel-upload').addEventListener('click', () => {
    pendingFileOrBlob = null;
    previewBox.style.display = 'none';
    if (fileInput) fileInput.value = "";
  });

  // Confirm Upload to Cloudinary + Firebase
  document.getElementById('btn-confirm-upload').addEventListener('click', async () => {
    const user = auth.currentUser;
    if (!user) {
      alert("Fadlan gal akoonkaaga marka hore.");
      return;
    }
    if (!pendingFileOrBlob) return;

    const btnConfirm = document.getElementById('btn-confirm-upload');
    const caption = (document.getElementById('sochat-media-caption').value || "").trim();

    btnConfirm.disabled = true;
    btnConfirm.textContent = "⏳ Waa la dirayaa...";
    if (statusEl) statusEl.innerHTML = `<p style="color:#f5d061; margin-top:10px;">⏳ Waa la soo gelinayaa Cloudinary, fadlan sug...</p>`;

    try {
      let fileToSend = pendingFileOrBlob;
      let fileName = pendingIsVideo ? `sochat_${Date.now()}.mp4` : `sochat_${Date.now()}.jpg`;

      // Haddii uu sawir yahay, u beddel JPEG nadiif ah (wuxuu xalliyaa ciladda iPhone HEIC/Upload)
      if (!pendingIsVideo) {
        fileToSend = await convertImageToCleanJpeg(pendingFileOrBlob, selectedFilterCss);
      }

      const presetName = pendingIsVideo ? "sochat_videos" : "dhayal_sochat_2026";
      const formData = new FormData();
      formData.append("file", fileToSend, fileName);
      formData.append("upload_preset", presetName);

      let res = await fetch("https://api.cloudinary.com/v1_1/qtokfziq/auto/upload", {
        method: "POST",
        body: formData
      });
      let data = await res.json();

      // Haddii sochat_videos uu diido, ku tijaabi dhayal_sochat_2026
      if (!data.secure_url && pendingIsVideo) {
        const fallbackForm = new FormData();
        fallbackForm.append("file", fileToSend, fileName);
        fallbackForm.append("upload_preset", "dhayal_sochat_2026");
        res = await fetch("https://api.cloudinary.com/v1_1/qtokfziq/auto/upload", {
          method: "POST",
          body: fallbackForm
        });
        data = await res.json();
      }

      if (!data.secure_url) {
        throw new Error(data.error ? data.error.message : "Cloudinary ma aqbalin faylka.");
      }

      const userData = window.currentUserData || {};
      const isFounder = (user.email || "").toLowerCase() === "kingdhayal888@gmail.com";
      const newPostRef = db.ref('posts').push();

      await newPostRef.set({
        postId: newPostRef.key,
        uid: user.uid,
        authorName: userData.name || user.email.split('@')[0],
        authorAvatar: userData.avatar || "icon-192.png",
        authorIsFounder: isFounder,
        authorVerified: userData.verified === true,
        text: caption,
        mediaUrl: data.secure_url,
        mediaType: pendingIsVideo ? "video" : "image",
        likesCount: 0,
        commentsCount: 0,
        sharesCount: 0,
        createdAt: firebase.database.ServerValue.TIMESTAMP
      });

      if (statusEl) statusEl.innerHTML = `<p style="color:#4ade80; margin-top:10px;">✅ Si guul leh ayaa loo soo dhigay!</p>`;
      pendingFileOrBlob = null;
      previewBox.style.display = 'none';
      document.getElementById('sochat-media-caption').value = "";
      if (fileInput) fileInput.value = "";
      btnConfirm.disabled = false;
      btnConfirm.textContent = "🚀 Soo dhig Hadda";

      setTimeout(() => {
        if (statusEl) statusEl.innerHTML = "";
        if (typeof showPage === 'function') showPage('page-social');
      }, 1000);

    } catch (err) {
      btnConfirm.disabled = false;
      btnConfirm.textContent = "🚀 Soo dhig Hadda";
      if (statusEl) statusEl.innerHTML = `<p style="color:#ff4d4d; margin-top:10px;">❌ Cilad: ${err.message}</p>`;
    }
  });
});
