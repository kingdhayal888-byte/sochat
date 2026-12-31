// ==========================================
// SOCHAT - SETTINGS & PRIVACY (settings.js)
// Midabka: Madow & Dahabi (Dark & Gold)
// Maamulka Sare (Founder Panel) -> Owner Only!
// ==========================================

const OWNER_EMAIL_STRICT = "kingdhayal888@gmail.com";

function isStrictFounder() {
    try {
        if (typeof auth !== "undefined" && auth.currentUser && auth.currentUser.email) {
            return auth.currentUser.email.trim().toLowerCase() === OWNER_EMAIL_STRICT;
        }
        const savedEmail = localStorage.getItem("sochat_user_email") || "";
        return savedEmail.trim().toLowerCase() === OWNER_EMAIL_STRICT;
    } catch (e) {
        return false;
    }
}

window.openFounderPanelDirectly = function(event) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }

    if (!isStrictFounder()) {
        alert("⛔ Ogolaansho diidan: Qaybtan waxaa loogu talagalay Milkiilaha SoChat oo keliya!");
        return;
    }

    // Qari dhammaan bogagga kale
    document.querySelectorAll('.app-page, .page, [id^="page-"]').forEach(el => {
        el.style.display = 'none';
        el.classList.remove('active');
    });

    // Soo saar bogga Founder-ka
    let founderPage = document.getElementById('page-founder');
    if (!founderPage) {
        founderPage = document.createElement('div');
        founderPage.id = 'page-founder';
        founderPage.className = 'app-page active';
        const mainContainer = document.querySelector('.main-content') || document.body;
        mainContainer.appendChild(founderPage);
    }

    founderPage.style.display = 'block';
    founderPage.classList.add('active');
    founderPage.style.position = 'relative';
    founderPage.style.zIndex = '9999';
    founderPage.style.paddingBottom = '100px';

    if (typeof window.showPage === 'function') {
        try { window.showPage('page-founder'); } catch (e) {}
    }

    if (typeof window.loadFounderDashboard === 'function') {
        window.loadFounderDashboard();
    } else if (typeof window.renderFounderDashboard === 'function') {
        window.renderFounderDashboard();
    } else {
        founderPage.innerHTML = `
            <div style="padding:20px; color:#fff; max-width:800px; margin:0 auto;">
                <div style="display:flex; align-items:center; gap:12px; margin-bottom:20px;">
                    <button onclick="window.renderSettingsPage()" style="background:#1a1a1a; color:#f5d061; border:1px solid #d4af37; padding:8px 14px; border-radius:10px; cursor:pointer; font-weight:bold;">← Dib u noqo</button>
                    <h2 style="color:#f5d061; margin:0;">👑 Maamulka Sare (Founder Panel)</h2>
                </div>
                <p style="color:#ccc;">Fadlan hubi in faylka <b>founder.js</b> uu ku jiro galkaaga oo uu shaqaynayo.</p>
            </div>
        `;
    }
};

window.renderSettingsPage = function() {
    const settingsPage = document.getElementById('page-settings');
    if (!settingsPage) return;

    // Hubi qofka ku jira inuu yahay Owner-ka rasmiga ah
    const ownerActive = isStrictFounder();

    // Ka saar badhan kasta oo Founder ah oo hore u jiray si uusan ugu muuqan dadka kale
    document.querySelectorAll('.founder-only-btn, #btn-open-founder, #founder-admin-card').forEach(el => {
        if (!ownerActive) el.remove();
    });

    const founderCardHTML = ownerActive ? `
        <div id="founder-admin-card" onclick="window.openFounderPanelDirectly(event)" style="
            background: linear-gradient(135deg, rgba(212,175,55,0.22), rgba(20,20,20,0.95));
            border: 1.5px solid #f5d061;
            border-radius: 16px;
            padding: 16px 18px;
            margin-bottom: 22px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            cursor: pointer;
            box-shadow: 0 6px 20px rgba(212, 175, 55, 0.25);
            position: relative;
            z-index: 50;
            pointer-events: auto;
            transition: transform 0.15s ease;
        " onmouseover="this.style.transform='scale(1.01)'" onmouseout="this.style.transform='scale(1)'">
            <div style="display:flex; align-items:center; gap:14px;">
                <div style="
                    width: 46px; height: 46px; border-radius: 12px;
                    background: linear-gradient(135deg, #f5d061, #b8860b);
                    display: flex; align-items: center; justify-content: center;
                    font-size: 22px; color: #000; font-weight: bold;
                ">👑</div>
                <div>
                    <div style="color:#f5d061; font-weight:700; font-size:16px; margin-bottom:3px;">
                        Maamulka Sare (Founder Panel)
                    </div>
                    <div style="color:#e0e0e0; font-size:12.5px;">
                        Maamul dadka, Verified Ticks, Coins & App-ka
                    </div>
                </div>
            </div>
            <div style="color:#f5d061; font-size:20px; font-weight:bold;">›</div>
        </div>
    ` : '';

    settingsPage.innerHTML = `
        <div style="max-width: 720px; margin: 0 auto; padding: 18px 16px 110px 16px; color: #fff; font-family: system-ui, -apple-system, sans-serif; position: relative; z-index: 20;">
            
            <!-- Header -->
            <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:22px;">
                <button onclick="if(typeof showPage==='function'){showPage('page-profile');}" style="background:transparent; border:none; color:#f5d061; font-size:22px; cursor:pointer; padding:4px 10px;">‹</button>
                <h2 style="color:#f5d061; font-size:19px; font-weight:700; margin:0;">Settings and privacy</h2>
                <div style="width:32px;"></div>
            </div>

            <!-- KALIYA OWNER-KA AYAA ARKI KARA QAYBTAN -->
            ${founderCardHTML}

            <!-- 1. ACTIVITY -->
            <div style="color:#d4af37; font-size:12px; font-weight:700; letter-spacing:1px; margin:16px 0 8px 6px;">ACTIVITY</div>
            <div style="background:#141414; border:1px solid rgba(212,175,55,0.22); border-radius:16px; overflow:hidden; margin-bottom:18px;">
                ${createSettingItem('🖼️', 'Manage posts', 'Arag ama tirtir qoraalladaada', "if(typeof showPage==='function') showPage('page-profile');")}
                ${createSettingItem('🎯', 'Content preferences', 'Dooro waxa aad rabto inaad aragto', "alert('Content preferences: Waxaa kuu furan dhammaan muuqaallada SoChat.')")}
                ${createSettingItem('📡', 'LIVE', 'Dejinta tebinta tooska ah & hadiyadaha', "if(typeof showPage==='function') showPage('page-live');")}
                ${createSettingItem('🔔', 'Notifications', 'Maamul ogeysiisyada soo dhaca', "if(typeof showPage==='function') showPage('page-activity');")}
                ${createSettingItem('⏳', 'Time and well-being', 'Xisaabi waqtiga aad ku jirto app-ka', "alert('Waqtigaaga maanta ee SoChat: Waa caafimaad qab!')")}
                ${createSettingItem('👨‍👩‍👧', 'Family Pairing', 'Ku xidh akoonka qoyska si ammaan ah', "alert('Family Pairing waa diyaar.')", true)}
            </div>

            <!-- 2. ACCOUNT -->
            <div style="color:#d4af37; font-size:12px; font-weight:700; letter-spacing:1px; margin:16px 0 8px 6px;">ACCOUNT</div>
            <div style="background:#141414; border:1px solid rgba(212,175,55,0.22); border-radius:16px; overflow:hidden; margin-bottom:18px;">
                ${createSettingItem('👤', 'Account', 'Macluumaadka akoonkaaga & email-ka', "if(typeof showPage==='function') showPage('page-profile');")}
                ${createSettingItem('🛡️', 'Security and permissions', 'Beddel password-ka & ilaalinta akoonka', "window.handleResetPasswordFromSettings()")}
                ${createSettingItem('📤', 'Share profile', 'La wadaag link-ga akoonkaaga asxaabta', "window.shareMySoChatProfile()", true)}
            </div>

            <!-- 3. VISIBILITY -->
            <div style="color:#d4af37; font-size:12px; font-weight:700; letter-spacing:1px; margin:16px 0 8px 6px;">VISIBILITY</div>
            <div style="background:#141414; border:1px solid rgba(212,175,55,0.22); border-radius:16px; overflow:hidden; margin-bottom:18px;">
                <div style="display:flex; align-items:center; justify-content:space-between; padding:14px 16px; border-bottom:1px solid rgba(255,255,255,0.06);">
                    <div style="display:flex; align-items:center; gap:12px;">
                        <span style="font-size:18px;">🔒</span>
                        <div>
                            <div style="font-size:14.5px; font-weight:600; color:#fff;">Private account</div>
                            <div style="font-size:12px; color:#999;">Kaliya dadka aad aqbasho ayaa arki kara qoraalladaada</div>
                        </div>
                    </div>
                    <input type="checkbox" id="toggle-private-acc" onchange="window.togglePrivateAccount(this.checked)" style="width:20px; height:20px; accent-color:#f5d061; cursor:pointer;">
                </div>
                ${createSettingItem('⭐', 'Close Friends', 'Dooro saaxiibbadaada gaarka ah', "alert('Liiska Close Friends waa la kaydiyay.')")}
                ${createSettingItem('🚫', 'Blocked accounts', 'Maamul dadka aad xannibtay', "alert('Ma jiro qof aad xannibtay hadda.')", true)}
            </div>

            <!-- 4. INTERACTIONS -->
            <div style="color:#d4af37; font-size:12px; font-weight:700; letter-spacing:1px; margin:16px 0 8px 6px;">INTERACTIONS</div>
            <div style="background:#141414; border:1px solid rgba(212,175,55,0.22); border-radius:16px; overflow:hidden; margin-bottom:18px;">
                ${createSettingItem('💬', 'Comments', 'Maamul cidda faallo ka bixin karta qoraalladaada', "alert('Comments: Qof walba wuu soo qori karaa.')")}
                ${createSettingItem('✉️', 'Direct messages', 'Dejinta farriimaha gaarka ah', "alert('Direct messages: Waa furan yihiin.')")}
                ${createSettingItem('⬇️', 'Downloads', 'Oggolow in muuqaalladaada la soo dejisan karo', "alert('Downloads: Waa shidan yihiin.')")}
                ${createSettingItem('👣', 'Profile views', 'Arag dadka soo booqday Profile-kaaga', "if(typeof showPage==='function') showPage('page-profile');", true)}
            </div>

            <!-- 5. PREFERENCES & CACHE -->
            <div style="color:#d4af37; font-size:12px; font-weight:700; letter-spacing:1px; margin:16px 0 8px 6px;">PREFERENCES & CACHE</div>
            <div style="background:#141414; border:1px solid rgba(212,175,55,0.22); border-radius:16px; overflow:hidden; margin-bottom:18px;">
                ${createSettingItem('🌐', 'Language', 'Af-Soomaali / English', "alert('Luuqadda hadda shaqaynaysa: Af-Soomaali')")}
                ${createSettingItem('🧹', 'Free up space', 'Nadiifi kaydka ku meel gaadhka ah (Cache)', "window.clearSoChatCache()")}
                ${createSettingItem('📶', 'Data Saver', 'Yaree isticmaalka Internet-ka mobilka', "alert('Data Saver waa la hawlgeliyay.')", true)}
            </div>

            <!-- 6. SUPPORT & LOGIN -->
            <div style="color:#d4af37; font-size:12px; font-weight:700; letter-spacing:1px; margin:16px 0 8px 6px;">SUPPORT & LOGIN</div>
            <div style="background:#141414; border:1px solid rgba(212,175,55,0.22); border-radius:16px; overflow:hidden; margin-bottom:24px;">
                ${createSettingItem('❓', 'Help Centre', 'Caawinaad iyo jawaabaha su\'aalaha', "alert('SoChat Support: Waxaan diyaar u nahay caawintaada 24/7.')")}
                ${createSettingItem('📜', 'Terms and policies', 'Shuruucda iyo ilaalinta xogta SoChat', "alert('SoChat Terms & Privacy Policy 2026.')")}
                ${createSettingItem('🔄', 'Switch account', 'U wareeg akoon kale', "window.logoutFromSoChat()", true)}
            </div>

            <!-- LOG OUT BUTTON -->
            <button onclick="window.logoutFromSoChat()" style="
                width: 100%;
                padding: 15px;
                background: linear-gradient(135deg, #2a1212, #1a0a0a);
                border: 1.5px solid #ff4d4d;
                color: #ff6b6b;
                font-size: 15px;
                font-weight: 700;
                border-radius: 14px;
                cursor: pointer;
            ">🚪 Ka bax Akoonka (Log out)</button>

        </div>
    `;
};

function createSettingItem(icon, title, subtitle, onClickCode, isLast = false) {
    const borderStyle = isLast ? '' : 'border-bottom: 1px solid rgba(255,255,255,0.06);';
    return `
        <div onclick="${onClickCode}" style="
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 14px 16px;
            ${borderStyle}
            cursor: pointer;
            transition: background 0.15s;
        " onmouseover="this.style.background='rgba(212,175,55,0.08)'" onmouseout="this.style.background='transparent'">
            <div style="display:flex; align-items:center; gap:13px;">
                <span style="font-size:18px; width:24px; text-align:center;">${icon}</span>
                <div>
                    <div style="font-size:14.5px; font-weight:600; color:#fff;">${title}</div>
                    <div style="font-size:12px; color:#999; margin-top:2px;">${subtitle}</div>
                </div>
            </div>
            <span style="color:#d4af37; font-size:18px;">›</span>
        </div>
    `;
}

window.togglePrivateAccount = function(isPrivate) {
    if (typeof auth !== 'undefined' && auth.currentUser && typeof db !== 'undefined') {
        db.ref('users/' + auth.currentUser.uid).update({ isPrivate: isPrivate });
        alert(isPrivate ? '🔒 Akoonkaagu hadda waa Private.' : '🌍 Akoonkaagu hadda waa Public.');
    }
};

window.shareMySoChatProfile = function() {
    const url = window.location.origin;
    if (navigator.clipboard) {
        navigator.clipboard.writeText(url);
        alert('✅ Link-ga Profile-kaaga waa la koobi gareeyay: ' + url);
    }
};

window.clearSoChatCache = function() {
    if ('caches' in window) {
        caches.keys().then(names => names.forEach(name => caches.delete(name)));
    }
    alert('✅ Kaydkii ku meel gaadhka ahaa (Cache) waa la nadiifiyay!');
};

window.handleResetPasswordFromSettings = function() {
    if (typeof auth !== 'undefined' && auth.currentUser && auth.currentUser.email) {
        auth.sendPasswordResetEmail(auth.currentUser.email)
            .then(() => alert('✅ Link-ga beddelidda Password-ka waxaa loo diray: ' + auth.currentUser.email))
            .catch(err => alert('Cilad: ' + err.message));
    }
};

window.logoutFromSoChat = function() {
    localStorage.removeItem("sochat_user_email");
    if (typeof auth !== 'undefined') {
        auth.signOut().then(() => location.reload());
    } else {
        location.reload();
    }
};

// La soco marka bogga Settings la furo
document.addEventListener('DOMContentLoaded', () => {
    window.renderSettingsPage();
    if (typeof auth !== 'undefined') {
        auth.onAuthStateChanged((user) => {
            if (user && user.email) {
                localStorage.setItem("sochat_user_email", user.email);
            } else {
                localStorage.removeItem("sochat_user_email");
            }
            window.renderSettingsPage();
        });
    }
});

// Observer si mar kasta oo page-settings la furo uu u cusboonaysiiyo
const settingsObserver = new MutationObserver(() => {
    const sp = document.getElementById('page-settings');
    if (sp && sp.style.display !== 'none' && !sp.querySelector('h2')) {
        window.renderSettingsPage();
    }
});
if (document.body) {
    settingsObserver.observe(document.body, { childList: true, subtree: true, attributes: true });
}
