// =========================================================================
// SOCHAT - PROFESSIONAL WALLET & COINS SYSTEM (wallet.js)
// Dark & Gold VIP Theme | Live Balance | Top-Up | P2P Transfer | Withdraw | History
// =========================================================================

(function() {
    const FOUNDER_EMAIL = 'kingdhayal888@gmail.com';
    const COIN_TO_USD_RATE = 0.01; // 100 Coins = $1.00 USD

    const GOLD_STYLES = `
        <style id="sochat-pro-wallet-css">
            #page-wallet {
                background: #0a0a0a !important;
                color: #ffffff !important;
                min-height: 100vh;
                padding: 16px 16px 100px 16px !important;
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
                max-width: 680px;
                margin: 0 auto;
            }
            .wallet-pro-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-bottom: 18px;
                padding-bottom: 10px;
                border-bottom: 1px solid rgba(212, 175, 55, 0.2);
            }
            .wallet-pro-title {
                font-size: 20px;
                font-weight: 800;
                color: #f5d061;
                display: flex;
                align-items: center;
                gap: 8px;
            }
            .wallet-vip-card {
                background: linear-gradient(135deg, #1c180d 0%, #2d2410 50%, #141414 100%);
                border: 1.5px solid #d4af37;
                border-radius: 20px;
                padding: 22px;
                position: relative;
                overflow: hidden;
                box-shadow: 0 10px 30px rgba(212, 175, 55, 0.18);
                margin-bottom: 20px;
            }
            .wallet-vip-card::after {
                content: "👑";
                position: absolute;
                right: -10px;
                bottom: -15px;
                font-size: 95px;
                opacity: 0.08;
                pointer-events: none;
            }
            .wallet-balance-label {
                font-size: 13px;
                color: #d4af37;
                text-transform: uppercase;
                letter-spacing: 1px;
                font-weight: 600;
            }
            .wallet-balance-amount {
                font-size: 38px;
                font-weight: 900;
                color: #ffffff;
                margin: 6px 0;
                display: flex;
                align-items: center;
                gap: 10px;
            }
            .wallet-balance-amount span.coin-badge {
                font-size: 15px;
                background: linear-gradient(135deg, #d4af37, #f5d061);
                color: #000;
                padding: 3px 10px;
                border-radius: 20px;
                font-weight: 800;
            }
            .wallet-usd-equiv {
                font-size: 14px;
                color: #bbbbbb;
                margin-bottom: 14px;
            }
            .wallet-card-footer {
                display: flex;
                justify-content: space-between;
                align-items: center;
                font-size: 12px;
                color: #999;
                border-top: 1px solid rgba(212, 175, 55, 0.2);
                padding-top: 10px;
            }
            .wallet-quick-actions {
                display: grid;
                grid-template-columns: repeat(3, 1fr);
                gap: 10px;
                margin-bottom: 22px;
            }
            .wallet-action-btn {
                background: #161616;
                border: 1px solid rgba(212, 175, 55, 0.35);
                border-radius: 14px;
                padding: 14px 8px;
                color: #fff;
                text-align: center;
                cursor: pointer;
                transition: all 0.2s ease;
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 6px;
                font-size: 13px;
                font-weight: 700;
            }
            .wallet-action-btn:hover, .wallet-action-btn.active {
                background: linear-gradient(135deg, #d4af37, #f5d061);
                color: #000000;
                border-color: #f5d061;
                transform: translateY(-2px);
            }
            .wallet-action-icon {
                font-size: 22px;
            }
            .wallet-panel {
                background: #141414;
                border: 1px solid rgba(212, 175, 55, 0.25);
                border-radius: 16px;
                padding: 18px;
                margin-bottom: 20px;
            }
            .wallet-panel-title {
                font-size: 15px;
                font-weight: 800;
                color: #f5d061;
                margin-bottom: 14px;
                display: flex;
                align-items: center;
                gap: 8px;
            }
            .coin-packages-grid {
                display: grid;
                grid-template-columns: repeat(2, 1fr);
                gap: 10px;
                margin-bottom: 14px;
            }
            .coin-pkg-card {
                background: #1d1d1d;
                border: 1.5px solid rgba(212, 175, 55, 0.3);
                border-radius: 12px;
                padding: 12px;
                text-align: center;
                cursor: pointer;
                transition: 0.2s;
            }
            .coin-pkg-card:hover, .coin-pkg-card.selected {
                border-color: #f5d061;
                background: rgba(212, 175, 55, 0.15);
            }
            .coin-pkg-coins {
                font-size: 17px;
                font-weight: 800;
                color: #f5d061;
            }
            .coin-pkg-price {
                font-size: 12px;
                color: #ccc;
                margin-top: 4px;
            }
            .wallet-input {
                width: 100%;
                background: #1d1d1d;
                border: 1px solid rgba(212, 175, 55, 0.35);
                border-radius: 10px;
                padding: 12px;
                color: #fff;
                font-size: 14px;
                margin-bottom: 10px;
                box-sizing: border-box;
                outline: none;
            }
            .wallet-input:focus {
                border-color: #f5d061;
            }
            .wallet-gold-submit {
                width: 100%;
                background: linear-gradient(135deg, #d4af37, #f5d061);
                color: #000000;
                font-weight: 800;
                font-size: 15px;
                padding: 13px;
                border: none;
                border-radius: 12px;
                cursor: pointer;
                transition: 0.2s;
            }
            .wallet-gold-submit:hover {
                opacity: 0.92;
            }
            .tx-item {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding: 12px 0;
                border-bottom: 1px solid rgba(255, 255, 255, 0.08);
            }
            .tx-item:last-child {
                border-bottom: none;
            }
            .tx-left {
                display: flex;
                align-items: center;
                gap: 10px;
            }
            .tx-icon {
                width: 38px;
                height: 38px;
                border-radius: 50%;
                background: rgba(212, 175, 55, 0.15);
                border: 1px solid rgba(212, 175, 55, 0.35);
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 16px;
            }
            .tx-title {
                font-size: 14px;
                font-weight: 700;
                color: #fff;
            }
            .tx-date {
                font-size: 11px;
                color: #888;
                margin-top: 2px;
            }
            .tx-amount-plus {
                color: #f5d061;
                font-weight: 800;
                font-size: 14px;
            }
            .tx-amount-minus {
                color: #cccccc;
                font-weight: 800;
                font-size: 14px;
            }
        </style>
    `;

    let currentBalance = 0;
    let activeTab = 'topup';
    let selectedPackageCoins = 500;

    function getCurrentUser() {
        return (typeof firebase !== 'undefined' && firebase.auth) ? firebase.auth().currentUser : null;
    }

    function getDb() {
        return (typeof firebase !== 'undefined' && firebase.database) ? firebase.database() : null;
    }

    function formatNumber(num) {
        return Number(num || 0).toLocaleString('en-US');
    }

    function formatTime(ts) {
        if (!ts) return 'Hadda';
        const d = new Date(ts);
        return d.toLocaleDateString('en-GB') + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }

    function injectStyles() {
        if (!document.getElementById('sochat-pro-wallet-css')) {
            document.head.insertAdjacentHTML('beforeend', GOLD_STYLES);
        }
    }

    function renderWalletUI() {
        const container = document.getElementById('page-wallet');
        if (!container) return;
        injectStyles();

        const user = getCurrentUser();
        const displayName = user ? (user.displayName || user.email.split('@')[0]) : 'Isticmaale SoChat';
        const usdValue = (currentBalance * COIN_TO_USD_RATE).toFixed(2);

        container.innerHTML = `
            <div class="wallet-pro-header">
                <div class="wallet-pro-title">💳 Jeebka SoChat (VIP Wallet)</div>
                <button onclick="if(typeof showPage==='function'){showPage('page-social');}" style="background:#1c1c1c;color:#f5d061;border:1px solid #d4af37;padding:6px 12px;border-radius:10px;cursor:pointer;font-weight:700;">✕ Xidh</button>
            </div>

            <div class="wallet-vip-card">
                <div class="wallet-balance-label">Hadhaagaaga Rasmiga ah</div>
                <div class="wallet-balance-amount">
                    <span id="pro-wallet-coins">${formatNumber(currentBalance)}</span>
                    <span class="coin-badge">🪙 COINS</span>
                </div>
                <div class="wallet-usd-equiv">Qiimaha Lacag ahaan: <strong style="color:#f5d061;">$${usdValue} USD</strong> (100 Coins = $1.00)</div>
                <div class="wallet-card-footer">
                    <span>Milkiilaha: <strong style="color:#fff;">${displayName}</strong></span>
                    <span style="color:#f5d061;">● Ammaan & Toos ah</span>
                </div>
            </div>

            <div class="wallet-quick-actions">
                <div class="wallet-action-btn ${activeTab === 'topup' ? 'active' : ''}" onclick="window.switchWalletTab('topup')">
                    <span class="wallet-action-icon">➕</span>
                    <span>Ku Shubo</span>
                </div>
                <div class="wallet-action-btn ${activeTab === 'transfer' ? 'active' : ''}" onclick="window.switchWalletTab('transfer')">
                    <span class="wallet-action-icon">💸</span>
                    <span>U Dir Qof</span>
                </div>
                <div class="wallet-action-btn ${activeTab === 'withdraw' ? 'active' : ''}" onclick="window.switchWalletTab('withdraw')">
                    <span class="wallet-action-icon">🏦</span>
                    <span>Lacag Baxso</span>
                </div>
            </div>

            <div id="wallet-dynamic-panel"></div>

            <div class="wallet-panel">
                <div class="wallet-panel-title">📜 Dhaqdhaqaaqa Jeebka (Transactions)</div>
                <div id="pro-wallet-history">
                    <div style="text-align:center;color:#888;padding:15px;">Waa la soo dejinayaa diiwaanka...</div>
                </div>
            </div>
        `;

        renderActivePanel();
        loadWalletHistory();
    }

    function renderActivePanel() {
        const panel = document.getElementById('wallet-dynamic-panel');
        if (!panel) return;

        if (activeTab === 'topup') {
            const packages = [
                { coins: 100, price: '$1.00' },
                { coins: 500, price: '$5.00' },
                { coins: 1000, price: '$10.00' },
                { coins: 5000, price: '$50.00' }
            ];
            panel.innerHTML = `
                <div class="wallet-panel">
                    <div class="wallet-panel-title">🪙 Dooro Xirmada Coins-ka</div>
                    <div class="coin-packages-grid">
                        ${packages.map(p => `
                            <div class="coin-pkg-card ${selectedPackageCoins === p.coins ? 'selected' : ''}" onclick="window.selectCoinPackage(${p.coins})">
                                <div class="coin-pkg-coins">🪙 ${formatNumber(p.coins)} Coins</div>
                                <div class="coin-pkg-price">${p.price} USD</div>
                            </div>
                        `).join('')}
                    </div>
                    <input type="number" id="custom-topup-coins" class="wallet-input" placeholder="Ama qor tiro gaar ah (tusaale: 250)" value="${selectedPackageCoins}">
                    <select id="topup-method" class="wallet-input">
                        <option value="EVC Plus">📱 EVC Plus (Hormuud)</option>
                        <option value="Zaad Service">📱 Zaad Service (Telesom)</option>
                        <option value="Sahal Service">📱 Sahal Service (Golis)</option>
                        <option value="Mastercard / Visa">💳 Kaarka Bangiga (Visa/Mastercard)</option>
                    </select>
                    <button class="wallet-gold-submit" onclick="window.executeWalletTopup()">✨ Ku Shubo Hadda</button>
                </div>
            `;
        } else if (activeTab === 'transfer') {
            panel.innerHTML = `
                <div class="wallet-panel">
                    <div class="wallet-panel-title">💸 U Dir Coins Isticmaale Kale (P2P)</div>
                    <input type="email" id="transfer-target-email" class="wallet-input" placeholder="Geli Email-ka qofka aad u dirayso">
                    <input type="number" id="transfer-coins-amount" class="wallet-input" placeholder="Tirada Coins-ka (tusaale: 100)">
                    <input type="text" id="transfer-note" class="wallet-input" placeholder="Farriin kooban (Ikhtiyaari)">
                    <button class="wallet-gold-submit" onclick="window.executeP2PTransfer()">🚀 Dir Coins-ka Hadda</button>
                </div>
            `;
        } else if (activeTab === 'withdraw') {
            panel.innerHTML = `
                <div class="wallet-panel">
                    <div class="wallet-panel-title">🏦 Dalbo Lacag-Bixin (Cash Out)</div>
                    <div style="font-size:12px;color:#bbb;margin-bottom:10px;">Ugu yaraan <strong>500 Coins ($5.00)</strong> ayaad u beddelan kartaa lacag caddaan ah.</div>
                    <select id="withdraw-provider" class="wallet-input">
                        <option value="EVC Plus">📱 EVC Plus</option>
                        <option value="Zaad">📱 Zaad</option>
                        <option value="Sahal">📱 Sahal</option>
                        <option value="Premier Wallet">💳 Premier Wallet</option>
                    </select>
                    <input type="tel" id="withdraw-phone" class="wallet-input" placeholder="Lambarka taleefanka lacagta lagu dirayo (tusaale: 061xxxxxxx)">
                    <input type="number" id="withdraw-coins" class="wallet-input" placeholder="Tirada Coins-ka aad sarifayso (ugu yaraan 500)">
                    <button class="wallet-gold-submit" onclick="window.executeWalletWithdraw()">💰 Dir Codsiga Lacag-Bixinta</button>
                </div>
            `;
        }
    }

    window.switchWalletTab = function(tab) {
        activeTab = tab;
        renderWalletUI();
    };

    window.selectCoinPackage = function(coins) {
        selectedPackageCoins = coins;
        const input = document.getElementById('custom-topup-coins');
        if (input) input.value = coins;
        renderActivePanel();
    };

    function addTransaction(uid, type, title, amount, isPositive) {
        const db = getDb();
        if (!db || !uid) return;
        db.ref('wallet_history/' + uid).push({
            type: type,
            title: title,
            amount: amount,
            isPositive: isPositive,
            timestamp: Date.now()
        });
    }

    window.executeWalletTopup = function() {
        const user = getCurrentUser();
        const db = getDb();
        if (!user || !db) return alert('Fadlan marka hore gal akoonkaaga.');

        const amount = parseInt(document.getElementById('custom-topup-coins').value, 10);
        const method = document.getElementById('topup-method').value;

        if (!amount || amount < 10) {
            return alert('Fadlan geli tiro sax ah (ugu yaraan 10 Coins).');
        }

        const newBal = currentBalance + amount;
        db.ref('users/' + user.uid + '/coins').set(newBal).then(() => {
            addTransaction(user.uid, 'topup', 'Ku-shubasho (' + method + ')', amount, true);
            alert('✅ Guul! Waxaa jeebkaaga lagu daray ' + formatNumber(amount) + ' Coins.');
        });
    };

    window.executeP2PTransfer = function() {
        const user = getCurrentUser();
        const db = getDb();
        if (!user || !db) return alert('Fadlan marka hore gal akoonkaaga.');

        const targetEmail = (document.getElementById('transfer-target-email').value || '').trim().toLowerCase();
        const amount = parseInt(document.getElementById('transfer-coins-amount').value, 10);
        const note = (document.getElementById('transfer-note').value || '').trim();

        if (!targetEmail || !targetEmail.includes('@')) return alert('Fadlan geli Email sax ah.');
        if (targetEmail === user.email.toLowerCase()) return alert('Isuma diri kartid Coins adigu.');
        if (!amount || amount <= 0) return alert('Fadlan geli tirada Coins-ka.');
        if (amount > currentBalance) return alert('Hadhaagaaga Coins-ka kuma filna!');

        db.ref('users').once('value').then(snap => {
            let targetUid = null;
            let targetData = null;
            snap.forEach(child => {
                const val = child.val();
                if (val && val.email && val.email.toLowerCase() === targetEmail) {
                    targetUid = child.key;
                    targetData = val;
                }
            });

            if (!targetUid) {
                return alert('❌ Lama helin isticmaale leh email-ka: ' + targetEmail);
            }

            const senderNewBal = currentBalance - amount;
            const receiverNewBal = (targetData.coins || 0) + amount;

            db.ref('users/' + user.uid + '/coins').set(senderNewBal);
            db.ref('users/' + targetUid + '/coins').set(receiverNewBal);

            addTransaction(user.uid, 'transfer_out', 'U diris -> ' + (targetData.name || targetEmail), amount, false);
            addTransaction(targetUid, 'transfer_in', 'Ka helay <- ' + (user.displayName || user.email), amount, true);

            db.ref('notifications/' + targetUid).push({
                type: 'gift',
                fromName: user.displayName || user.email.split('@')[0],
                text: 'wuxuu kuu soo diray ' + formatNumber(amount) + ' Coins! ' + (note ? '(' + note + ')' : ''),
                timestamp: Date.now(),
                read: false
            });

            alert('✅ Si guul leh ayaad ugu dirtay ' + formatNumber(amount) + ' Coins!');
            document.getElementById('transfer-target-email').value = '';
            document.getElementById('transfer-coins-amount').value = '';
        });
    };

    window.executeWalletWithdraw = function() {
        const user = getCurrentUser();
        const db = getDb();
        if (!user || !db) return alert('Fadlan marka hore gal akoonkaaga.');

        const provider = document.getElementById('withdraw-provider').value;
        const phone = (document.getElementById('withdraw-phone').value || '').trim();
        const amount = parseInt(document.getElementById('withdraw-coins').value, 10);

        if (!phone || phone.length < 7) return alert('Fadlan geli lambar taleefan oo sax ah.');
        if (!amount || amount < 500) return alert('Ugu yaraan 500 Coins ($5.00) ayaad la bixi kartaa.');
        if (amount > currentBalance) return alert('Hadhaagaaga Coins-ka kuma filna!');

        const usd = (amount * COIN_TO_USD_RATE).toFixed(2);
        const newBal = currentBalance - amount;

        db.ref('users/' + user.uid + '/coins').set(newBal);
        db.ref('withdraw_requests').push({
            uid: user.uid,
            email: user.email,
            name: user.displayName || user.email.split('@')[0],
            provider: provider,
            phone: phone,
            coins: amount,
            usd: usd,
            status: 'pending',
            timestamp: Date.now()
        });

        addTransaction(user.uid, 'withdraw', 'Codsi Lacag-bixin (' + provider + ' - $' + usd + ')', amount, false);
        alert('✅ Codsigaagii lacag-bixinta ($' + usd + ') waxaa loo diray Maamulka Sare!');
        document.getElementById('withdraw-phone').value = '';
        document.getElementById('withdraw-coins').value = '';
    };

    function loadWalletHistory() {
        const user = getCurrentUser();
        const db = getDb();
        const listEl = document.getElementById('pro-wallet-history');
        if (!user || !db || !listEl) return;

        db.ref('wallet_history/' + user.uid).limitToLast(25).on('value', snap => {
            const items = [];
            snap.forEach(c => { items.push(c.val()); });
            items.reverse();

            if (items.length === 0) {
                listEl.innerHTML = '<div style="text-align:center;color:#777;padding:15px;">Weli wax dhaqdhaqaaq ah ma samayn jeebkaagu.</div>';
                return;
            }

            listEl.innerHTML = items.map(tx => `
                <div class="tx-item">
                    <div class="tx-left">
                        <div class="tx-icon">${tx.isPositive ? '📥' : '📤'}</div>
                        <div>
                            <div class="tx-title">${tx.title}</div>
                            <div class="tx-date">${formatTime(tx.timestamp)}</div>
                        </div>
                    </div>
                    <div class="${tx.isPositive ? 'tx-amount-plus' : 'tx-amount-minus'}">
                        ${tx.isPositive ? '+' : '-'}${formatNumber(tx.amount)} 🪙
                    </div>
                </div>
            `).join('');
        });
    }

    function initProWallet() {
        if (typeof firebase === 'undefined' || !firebase.auth) {
            setTimeout(initProWallet, 500);
            return;
        }

        firebase.auth().onAuthStateChanged(user => {
            if (!user) return;
            const db = getDb();
            db.ref('users/' + user.uid + '/coins').on('value', snap => {
                currentBalance = snap.val() || 0;
                const balEl = document.getElementById('pro-wallet-coins');
                if (balEl) {
                    balEl.textContent = formatNumber(currentBalance);
                } else {
                    renderWalletUI();
                }
            });
        });

        const walletPage = document.getElementById('page-wallet');
        if (walletPage) {
            const observer = new MutationObserver(() => {
                if (walletPage.style.display !== 'none' && !walletPage.classList.contains('hidden')) {
                    if (!document.getElementById('pro-wallet-coins')) {
                        renderWalletUI();
                    }
                }
            });
            observer.observe(walletPage, { attributes: true, attributeFilter: ['style', 'class'] });
        }
    }

    window.loadWalletPage = renderWalletUI;
    document.addEventListener('DOMContentLoaded', initProWallet);
    initProWallet();
})();
