/* =========================================================
   SOCHAT - APP.JS (FAYLKA 3-AAD: MASKAXDA & ISKU-XIRKA RASMIGA AH)
   ========================================================= */

// 1. XOGTA FIREBASE EE RASMIGA AH (SOCHAT-A6DE9)
const firebaseConfig = {
    apiKey: "AIzaSyBpb68WNmPOxL5CBrWDlN2XjKMCH5kfFTk",
    authDomain: "sochat-a6de9.firebaseapp.com",
    databaseURL: "https://sochat-a6de9-default-rtdb.firebaseio.com",
    projectId: "sochat-a6de9",
    storageBucket: "sochat-a6de9.firebasestorage.app",
    messagingSenderId: "428701468890",
    appId: "1:428701468890:web:f1cabe3ff22525ec2c3de3",
    measurementId: "G-D5PDYQTKZZ"
};

// Bilow Firebase
if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}
const auth = firebase.auth();
const db = firebase.database();

// 2. XOGTA CLOUDINARY EE RASMIGA AH (qtokfziq)
const cloudinaryConfig = {
    cloudName: "qtokfziq",
    imagePreset: "dhayal_sochat_2026",
    videoPreset: "sochat_videos",
    uploadUrl: function() {
        return `https://api.cloudinary.com/v1_1/${this.cloudName}/auto/upload`;
    }
};

// 3. EMAIL-KA AASAASAHA (FOUNDER ADMIN)
const FOUNDER_EMAIL = "kingdhayal888@gmail.com";

// 4. KALA-WAREEGGA BOGAGGA (NAVIGATION)
function showPage(pageId) {
    document.querySelectorAll('#app-content .page').forEach(page => {
        page.classList.remove('active');
    });

    const targetPage = document.getElementById(pageId);
    if (targetPage) {
        targetPage.classList.add('active');
    }

    document.querySelectorAll('#bottom-menu button').forEach(btn => {
        btn.classList.remove('active');
        if (btn.getAttribute('onclick') && btn.getAttribute('onclick').includes(pageId)) {
            btn.classList.add('active');
        }
    });
}

// 5. GELITAANKA IYO IS-DIIWAANGELINTA RASMIGA AH (LOGIN, SIGN UP, RESET PASSWORD)
document.addEventListener('DOMContentLoaded', () => {
    const emailInput = document.getElementById('auth-email');
    const passInput = document.getElementById('auth-password');
    const btnLogin = document.getElementById('btn-login');
    const btnSignup = document.getElementById('btn-signup');
    const btnLogout = document.getElementById('btn-logout');

    // Gal Akoonkaaga (Login)
    if (btnLogin) {
        btnLogin.addEventListener('click', () => {
            const email = emailInput.value.trim();
            const password = passInput.value.trim();

            if (!email || !password) {
                alert("Fadlan geli Email-kaaga iyo Password-kaaga.");
                return;
            }

            btnLogin.disabled = true;
            btnLogin.textContent = "Sug...";

            auth.signInWithEmailAndPassword(email, password)
                .then(() => {
                    btnLogin.disabled = false;
                    btnLogin.textContent = "Gal (Login)";
                })
                .catch(error => {
                    btnLogin.disabled = false;
                    btnLogin.textContent = "Gal (Login)";
                    alert("Cilad gelitaan: " + error.message);
                });
        });
    }

    // Is-diiwaangeli (Sign Up - 0 Coins Sida App-yada Rasmiga ah)
    if (btnSignup) {
        btnSignup.addEventListener('click', () => {
            const email = emailInput.value.trim();
            const password = passInput.value.trim();

            if (!email || password.length < 6) {
                alert("Fadlan geli Email sax ah iyo Password ugu yaraan 6 xaraf ah.");
                return;
            }

            btnSignup.disabled = true;
            btnSignup.textContent = "Waa la samaynayaa...";

            auth.createUserWithEmailAndPassword(email, password)
                .then((userCredential) => {
                    const user = userCredential.user;
                    const username = email.split('@')[0];

                    // Diiwaangeli xogta isticmaalaha cusub (0 Coins, 0 Followers, 0 Following)
                    return db.ref('users/' + user.uid).set({
                        uid: user.uid,
                        email: email,
                        name: username,
                        username: "@" + username.toLowerCase(),
                        bio: "Ku soo dhawoow SoChat",
                        avatar: "icon-192.png",
                        coins: 0,
                        earnings: 0,
                        followersCount: 0,
                        followingCount: 0,
                        verified: email === FOUNDER_EMAIL,
                        role: email === FOUNDER_EMAIL ? "founder" : "user",
                        status: "online",
                        createdAt: firebase.database.ServerValue.TIMESTAMP
                    });
                })
                .then(() => {
                    btnSignup.disabled = false;
                    btnSignup.textContent = "Is-diiwaangeli (Sign Up)";
                })
                .catch(error => {
                    btnSignup.disabled = false;
                    btnSignup.textContent = "Is-diiwaangeli (Sign Up)";
                    alert("Cilad is-diiwaangelin: " + error.message);
                });
        });
    }

    // Ka bax Akoonka (Logout)
    if (btnLogout) {
        btnLogout.addEventListener('click', () => {
            const user = auth.currentUser;
            if (user) {
                db.ref('users/' + user.uid + '/status').set("offline");
            }
            auth.signOut();
        });
    }
});

// 6. LA SOCODKA XAALADDA ISTICMAALAHA IYO XOGTA TOOSKA AH (REAL-TIME SYNC)
auth.onAuthStateChanged((user) => {
    const authScreen = document.getElementById('auth-screen');
    const appContent = document.getElementById('app-content');
    const bottomMenu = document.getElementById('bottom-menu');
    const founderBtn = document.getElementById('btn-founder-panel');

    if (user) {
        if (authScreen) authScreen.style.display = 'none';
        if (appContent) appContent.style.display = 'block';
        if (bottomMenu) bottomMenu.style.display = 'flex';

        // Calaamadee in qofku online yahay
        const userRef = db.ref('users/' + user.uid);
        userRef.child('status').set("online");
        userRef.child('status').onDisconnect().set("offline");

        // Haddii uu yahay Aasaasaha (Founder), u muuji badhanka maamulka sare
        if (user.email === FOUNDER_EMAIL && founderBtn) {
            founderBtn.style.display = 'block';
        }

        // Soo aqri xogta isticmaalaha oo ku muuji Profile & Wallet
        userRef.on('value', (snapshot) => {
            const data = snapshot.val();
            if (data) {
                window.currentUserData = data; // Keydi xogta si faylasha kale u isticmaalaan

                const nameEl = document.getElementById('profile-name');
                const bioEl = document.getElementById('profile-bio');
                const avatarEl = document.getElementById('profile-avatar');
                const walletEl = document.getElementById('wallet-balance');

                if (nameEl) nameEl.textContent = data.name || user.email.split('@')[0];
                if (bioEl) bioEl.textContent = data.bio || "";
                if (avatarEl && data.avatar) avatarEl.src = data.avatar;
                if (walletEl) walletEl.textContent = data.coins || 0;
            }
        });

        showPage('page-social');
    } else {
        window.currentUserData = null;
        if (authScreen) authScreen.style.display = 'flex';
        if (appContent) appContent.style.display = 'none';
        if (bottomMenu) bottomMenu.style.display = 'none';
    }
});

// 7. SHAQADA GUUD EE SAWIR/MUUQAAL U DIRIDDA CLOUDINARY
async function uploadToCloudinary(file, isVideo = false) {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", isVideo ? cloudinaryConfig.videoPreset : cloudinaryConfig.imagePreset);

    const response = await fetch(cloudinaryConfig.uploadUrl(), {
        method: "POST",
        body: formData
    });

    if (!response.ok) {
        throw new Error("Waa lagu guuldareystay in la diro faylka.");
    }

    const data = await response.json();
    return data.secure_url;
}

// 8. DIIWAANGELINTA SERVICE WORKER (PWA)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js')
            .then(() => console.log('SoChat Service Worker waa diyaar'))
            .catch(err => console.error('Cilad SW:', err));
    });
}
