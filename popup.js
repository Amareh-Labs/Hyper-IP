document.addEventListener('DOMContentLoaded', () => {
    const themeToggle = document.getElementById('theme-toggle');
    const langToggle = document.getElementById('lang-toggle');
    const refreshBtn = document.getElementById('refresh-btn');
    const ipClickZone = document.getElementById('ip-click-zone');
    const copyToast = document.getElementById('copy-toast');
    const historyPanel = document.getElementById('history-panel');
    const historyToggleBox = document.getElementById('history-toggle-box');
    const clearHistoryBtn = document.getElementById('clear-history');
    const historyList = document.getElementById('history-list');
    const historyMiniDots = document.getElementById('history-mini-dots');
    const mouseGlow = document.getElementById('mouseGlow');
    const flagImg = document.getElementById('flag');
    const container = document.querySelector('.container');

    let currentLang = localStorage.getItem('lang') || 'fa';
    let currentTheme = localStorage.getItem('theme') || 'dark';

    const translations = {
        fa: {
            brand: 'Hyper IP',
            ipLabel: 'آدرس آی‌پی شما',
            countryLabel: 'کشور',
            locationLabel: 'شهر و منطقه',
            toast: 'کپی شد!',
            pingTitle: 'پینگ',
            histBoxTitle: 'تاریخچه',
            historyTitle: 'آی‌پی‌های اخیر',
            clearBtn: 'پاک کردن',
            mainCity: 'شهر اصلی',
            countries: {
                'fr': 'فرانسه', 'ir': 'ایران', 'us': 'ایالات متحده', 'de': 'آلمان',
                'gb': 'بریتانیا', 'nl': 'هلند', 'ca': 'کانادا', 'france': 'فرانسه',
                'iran': 'ایران', 'united states': 'ایالات متحده'
            }
        },
        en: {
            brand: 'Hyper IP',
            ipLabel: 'YOUR IP ADDRESS',
            countryLabel: 'Country',
            locationLabel: 'City / Region',
            toast: 'Copied!',
            pingTitle: 'PING',
            histBoxTitle: 'History',
            historyTitle: 'Recent IPs',
            clearBtn: 'Clear',
            mainCity: 'Main City',
            countries: {}
        }
    };

    container.addEventListener('mousemove', (e) => {
        const rect = container.getBoundingClientRect();
        mouseGlow.style.left = `${e.clientX - rect.left}px`;
        mouseGlow.style.top = `${e.clientY - rect.top}px`;
    });

    function updateUIStrings(lang) {
        document.documentElement.setAttribute('lang', lang);
        document.documentElement.setAttribute('dir', lang === 'fa' ? 'rtl' : 'ltr');
        langToggle.textContent = lang === 'fa' ? 'EN' : 'FA';
        
        document.getElementById('text-brand').textContent = translations[lang].brand;
        document.getElementById('text-ip-label').textContent = translations[lang].ipLabel;
        document.getElementById('text-country-label').textContent = translations[lang].countryLabel;
        document.getElementById('text-location-label').textContent = translations[lang].locationLabel;
        document.getElementById('text-ping-title').textContent = translations[lang].pingTitle;
        document.getElementById('text-hist-box-title').textContent = translations[lang].histBoxTitle;
        document.getElementById('text-history-title').textContent = translations[lang].historyTitle;
        clearHistoryBtn.textContent = translations[lang].clearBtn;
        copyToast.textContent = translations[lang].toast;
    }

    langToggle.addEventListener('click', () => {
        currentLang = currentLang === 'fa' ? 'en' : 'fa';
        localStorage.setItem('lang', currentLang);
        updateUIStrings(currentLang);
        fetchData();
    });

    themeToggle.addEventListener('click', () => {
        currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
        localStorage.setItem('theme', currentTheme);
        document.documentElement.setAttribute('data-theme', currentTheme);
    });
    document.documentElement.setAttribute('data-theme', currentTheme);
    updateUIStrings(currentLang);

    function checkPing() {
        const startTime = performance.now();
        const pingDot = document.getElementById('ping-dot');
        const pingValue = document.getElementById('ping-value');

        fetch('https://www.cloudflare.com/cdn-cgi/trace', { method: 'HEAD', cache: 'no-store', mode: 'no-cors' })
            .then(() => {
                const duration = Math.round(performance.now() - startTime);
                pingValue.textContent = `${duration}ms`;
                
                if (duration <= 200) {
                    pingDot.style.backgroundColor = '#00ff66';
                    pingValue.style.color = '#00ff66';
                } else if (duration > 200 && duration <= 300) {
                    pingDot.style.backgroundColor = '#ffcc00';
                    pingValue.style.color = '#ffcc00';
                } else {
                    pingDot.style.backgroundColor = '#ff3b30';
                    pingValue.style.color = '#ff3b30';
                }
            })
            .catch(() => {
                pingValue.textContent = 'Err';
                pingDot.style.backgroundColor = '#ff3b30';
                pingValue.style.color = '#ff3b30';
            });
    }

    refreshBtn.addEventListener('click', () => { fetchData(); });

    ipClickZone.addEventListener('click', () => {
        const ipText = document.getElementById('ip').textContent;
        navigator.clipboard.writeText(ipText).then(() => {
            copyToast.classList.remove('hidden');
            setTimeout(() => copyToast.classList.add('hidden'), 1500);
        });
    });

    // باز و بسته شدن پنل شیک تاریخچه با کلیک روی باکس سمت راست پرچم
    historyToggleBox.addEventListener('click', (e) => {
        e.stopPropagation();
        historyPanel.classList.toggle('hidden');
        renderHistory();
    });

    // بستن تاریخچه با کلیک روی خارج از آن
    document.addEventListener('click', (e) => {
        if (!historyPanel.contains(e.target) && e.target !== historyToggleBox) {
            historyPanel.classList.add('hidden');
        }
    });

    clearHistoryBtn.addEventListener('click', () => {
        localStorage.setItem('ip_history', JSON.stringify([]));
        renderHistory();
        renderMiniDots();
    });

    function saveToHistory(ip, countryName, countryCode) {
        let history = JSON.parse(localStorage.getItem('ip_history')) || [];
        if (history.length > 0 && history[0].ip === ip) return;
        const now = new Date();
        const dateStr = `${now.getMonth()+1}/${now.getDate()} ${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`;
        history.unshift({ ip: ip, country: countryName, code: countryCode || 'un', date: dateStr });
        if (history.length > 3) history.pop();
        localStorage.setItem('ip_history', JSON.stringify(history));
        renderMiniDots();
    }

    // رندر دایره‌های کوچک پرچم‌های اخیر داخل کادر تاریخچه
    function renderMiniDots() {
        historyMiniDots.innerHTML = '';
        const history = JSON.parse(localStorage.getItem('ip_history')) || [];
        if (history.length === 0) {
            historyMiniDots.innerHTML = `<span style="font-size:8px; color:var(--text-muted);">خالی</span>`;
            return;
        }
        history.forEach(item => {
            const dot = document.createElement('div');
            dot.className = 'mini-flag-dot';
            dot.innerHTML = `<img src="https://flagcdn.com/w20/${item.code.toLowerCase()}.png" style="width:100%; height:100%; object-fit:cover;">`;
            historyMiniDots.appendChild(dot);
        });
    }

    function renderHistory() {
        historyList.innerHTML = '';
        const history = JSON.parse(localStorage.getItem('ip_history')) || [];
        if (history.length === 0) {
            historyList.innerHTML = `<li style="font-size:11px; color:var(--text-muted); text-align:center; padding:10px;">تاریخچه‌ای وجود ندارد</li>`;
            return;
        }
        history.forEach(item => {
            const li = document.createElement('li');
            li.className = 'history-item';
            li.innerHTML = `
                <div style="display:flex; align-items:center; gap:6px; direction:ltr;">
                    <img src="https://flagcdn.com/w40/${item.code.toLowerCase()}.png" style="width:16px; border-radius:2px;">
                    <span>${item.ip}</span>
                </div>
                <span style="color:var(--text-muted); font-size:10px;">${item.country}</span>
            `;
            historyList.appendChild(li);
        });
    }

    function fetchData() {
        flagImg.style.display = 'none';

        chrome.runtime.sendMessage({ action: "fetchIP" }, (response) => {
            if (chrome.runtime.lastError || !response || !response.success) {
                document.getElementById('ip').textContent = 'Error';
                return;
            }

            const code = (response.countryCode || 'FR').toLowerCase();
            let rawCountry = response.country || response.countryName || 'France';
            let countryFinal = rawCountry;
            let cityFinal = response.city || '';
            let regionFinal = response.region || '';

            if (currentLang === 'fa') {
                countryFinal = translations.fa.countries[code] || translations.fa.countries[rawCountry.toLowerCase()] || 'فرانسه';
                if (!cityFinal || cityFinal.toLowerCase().includes('main city') || cityFinal.toLowerCase().includes('computed')) {
                    cityFinal = translations.fa.mainCity;
                }
                if (regionFinal.toLowerCase().includes('region')) {
                    regionFinal = 'منطقه اصلی';
                }
            } else {
                countryFinal = rawCountry;
                if (!cityFinal || cityFinal.toLowerCase().includes('main city')) {
                    cityFinal = translations.en.mainCity;
                }
            }

            document.getElementById('ip').textContent = response.ip;
            document.getElementById('country').textContent = countryFinal;
            document.getElementById('location').textContent = regionFinal ? `${cityFinal} (${regionFinal})` : cityFinal;
            
            flagImg.src = `https://flagcdn.com/w160/${code}.png`;
            flagImg.style.display = 'block';

            saveToHistory(response.ip, countryFinal, code);
            checkPing();
        });
    }

    renderMiniDots();
    fetchData();
});