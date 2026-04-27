/* ============================================
   CYBERPLAY NZ - MAIN JAVASCRIPT (FULLY FIXED)
   ============================================ */

(function() {
    'use strict';

    // ========================================
    // 1. DOM Elements
    // ========================================
    function $(selector) { return document.querySelector(selector); }
    function $$(selector) { return document.querySelectorAll(selector); }

    var elements = {
        menuToggle: $('#menuToggle'),
        navList: $('.nav-list'),
        dailyBonusBtn: $('#dailyBonusBtn'),
        quickPlayBtn: $('#quickPlayBtn'),
        showAllGamesBtn: $('#showAllGames'),
        scrollLeftBtn: $('#scrollLeft'),
        scrollRightBtn: $('#scrollRight'),
        gamesScroll: $('#gamesScroll'),
        playNowBtn: $('#playNowBtn'),
        getBonusBtn: $('#getBonusBtn'),
        creditAmountSpan: $('.credit-amount'),
        countdownDigits: $('#tournamentCountdown'),
        bonusTimerSpan: $('#bonusTimer'),
        liveChatBtn: $('#liveChatBtn'),
        newsletterForm: $('#newsletterForm'),
        scrollToTopBtn: $('#scrollToTop'),
        preloader: $('#preloader')
    };

    var faqItems = $$('.faq-compact-item');
    var gameButtons = $$('.btn-game-play, .btn-game-sm');

    // ========================================
    // 2. Credit System
    // ========================================
    var userCredits = 2480;
    var CREDIT_KEY = 'cyberplay_credits';
    var BONUS_KEY = 'cyberplay_last_bonus';
    var BONUS_HOURS = 24;

    function loadCredits() {
        var saved = localStorage.getItem(CREDIT_KEY);
        if (saved !== null) userCredits = parseInt(saved, 10);
        if (elements.creditAmountSpan) {
            elements.creditAmountSpan.textContent = userCredits.toLocaleString();
        }
    }

    function saveCredits() {
        localStorage.setItem(CREDIT_KEY, userCredits);
    }

    function updateCreditDisplay() {
        if (elements.creditAmountSpan) {
            elements.creditAmountSpan.textContent = userCredits.toLocaleString();
        }
    }

    // Toast notifications
    var toastContainer = null;

    function getToastContainer() {
        if (!toastContainer) {
            toastContainer = $('.toast-container');
            if (!toastContainer) {
                toastContainer = document.createElement('div');
                toastContainer.className = 'toast-container';
                toastContainer.style.cssText = 'position:fixed;bottom:20px;right:20px;z-index:9999;display:flex;flex-direction:column;gap:12px';
                document.body.appendChild(toastContainer);
            }
        }
        return toastContainer;
    }

    function showToast(msg, type) {
        var container = getToastContainer();
        var toast = document.createElement('div');
        var colors = {
            success: 'linear-gradient(135deg, #00FF88, #00CC66)',
            error: 'linear-gradient(135deg, #FF2D95, #FF0055)',
            info: 'linear-gradient(135deg, #00F0FF, #0099CC)'
        };

        toast.style.cssText = 'background:' + (colors[type] || colors.info) + ';color:#0A0C12;padding:12px 24px;border-radius:60px;font-weight:600;font-size:14px;animation:slideIn 0.3s ease;box-shadow:0 4px 20px rgba(0,0,0,0.3);cursor:pointer';
        toast.textContent = msg;

        if (!$('#toastAnim')) {
            var style = document.createElement('style');
            style.id = 'toastAnim';
            style.textContent = '@keyframes slideIn{from{transform:translateX(100%);opacity:0}to{transform:translateX(0);opacity:1}}@keyframes slideOut{from{transform:translateX(0);opacity:1}to{transform:translateX(100%);opacity:0}}';
            document.head.appendChild(style);
        }

        container.appendChild(toast);

        var removeToast = function() {
            toast.style.animation = 'slideOut 0.3s ease';
            setTimeout(function() { if (toast.parentNode) toast.remove(); }, 300);
        };

        setTimeout(removeToast, 3000);
        toast.onclick = removeToast;
    }

    function addCredits(amount, reason) {
        userCredits += amount;
        saveCredits();
        updateCreditDisplay();
        showToast('+' + amount + ' credits! ' + (reason || ''), 'success');

        if (elements.creditAmountSpan) {
            elements.creditAmountSpan.style.transform = 'scale(1.1)';
            setTimeout(function() {
                if (elements.creditAmountSpan) elements.creditAmountSpan.style.transform = 'scale(1)';
            }, 200);
        }
    }

    // ========================================
    // 3. Daily Bonus
    // ========================================
    function claimDailyBonus() {
        var lastBonus = localStorage.getItem(BONUS_KEY);

        if (lastBonus) {
            var hoursPassed = (Date.now() - parseInt(lastBonus)) / 3600000;
            if (hoursPassed < BONUS_HOURS) {
                var hoursLeft = Math.ceil(BONUS_HOURS - hoursPassed);
                showToast('Daily bonus available in ' + hoursLeft + ' hours!', 'info');
                return false;
            }
        }

        var bonus = Math.floor(Math.random() * 300) + 200;
        addCredits(bonus, 'Daily bonus!');
        localStorage.setItem(BONUS_KEY, Date.now());
        startBonusTimer();
        return true;
    }

    function startBonusTimer() {
        if (!elements.bonusTimerSpan) return;

        function update() {
            var last = localStorage.getItem(BONUS_KEY);
            if (!last) {
                elements.bonusTimerSpan.textContent = 'Ready!';
                return;
            }

            var hoursPassed = (Date.now() - parseInt(last)) / 3600000;
            if (hoursPassed >= BONUS_HOURS) {
                elements.bonusTimerSpan.textContent = 'Ready!';
                return;
            }

            var remaining = 86400000 - (Date.now() - parseInt(last));
            var h = Math.floor(remaining / 3600000);
            var m = Math.floor((remaining % 3600000) / 60000);
            var s = Math.floor((remaining % 60000) / 1000);
            elements.bonusTimerSpan.textContent = String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
        }

        update();
        setInterval(update, 1000);
    }

    // ========================================
    // 4. Tournament Countdown
    // ========================================
    function getNextFriday() {
        var now = new Date();
        var target = new Date(now);
        var days = (5 - now.getDay() + 7) % 7;
        if (days === 0 && now.getHours() >= 20) days = 7;
        target.setDate(now.getDate() + days);
        target.setHours(20, 0, 0, 0);
        return target;
    }

    var tournamentDate = getNextFriday();
    var countdownInterval = null;

    function updateTournamentCountdown() {
        if (!elements.countdownDigits) return;

        var now = new Date();
        if (now > tournamentDate) tournamentDate = getNextFriday();

        var diff = tournamentDate - now;
        if (diff <= 0) {
            elements.countdownDigits.innerHTML = '<span>00</span>:<span>00</span>:<span>00</span>:<span>00</span>';
            return;
        }

        var d = Math.floor(diff / 86400000);
        var h = Math.floor((diff % 86400000) / 3600000);
        var m = Math.floor((diff % 3600000) / 60000);
        var s = Math.floor((diff % 60000) / 1000);

        elements.countdownDigits.innerHTML = '<span>' + String(d).padStart(2, '0') + '</span>:<span>' + String(h).padStart(2, '0') + '</span>:<span>' + String(m).padStart(2, '0') + '</span>:<span>' + String(s).padStart(2, '0') + '</span>';
    }

    // ========================================
    // 5. Mobile Menu
    // ========================================
    if (elements.menuToggle && elements.navList) {
        elements.menuToggle.addEventListener('click', function() {
            elements.navList.classList.toggle('active');
            elements.menuToggle.textContent = elements.navList.classList.contains('active') ? '✕' : '☰';
        });

        var navLinks = $$('.nav-list a');
        for (var i = 0; i < navLinks.length; i++) {
            navLinks[i].addEventListener('click', function() {
                elements.navList.classList.remove('active');
                if (elements.menuToggle) elements.menuToggle.textContent = '☰';
            });
        }
    }

    // ========================================
    // 6. FAQ Accordion
    // ========================================
    if (faqItems.length) {
        for (var j = 0; j < faqItems.length; j++) {
            var item = faqItems[j];
            var question = item.querySelector('.faq-q');
            if (question) {
                question.addEventListener('click', (function(currentItem) {
                    return function() {
                        for (var k = 0; k < faqItems.length; k++) {
                            var otherItem = faqItems[k];
                            if (otherItem !== currentItem && otherItem.classList.contains('active')) {
                                otherItem.classList.remove('active');
                            }
                        }
                        currentItem.classList.toggle('active');
                    };
                })(item));
            }
        }
    }

    // ========================================
    // 7. Games Scroll (ИСПРАВЛЕНО - СТРЕЛКИ РАБОТАЮТ)
    // ========================================
    if (elements.gamesScroll && elements.scrollLeftBtn && elements.scrollRightBtn) {
        elements.scrollLeftBtn.addEventListener('click', function() {
            elements.gamesScroll.scrollBy({ left: -280, behavior: 'smooth' });
        });

        elements.scrollRightBtn.addEventListener('click', function() {
            elements.gamesScroll.scrollBy({ left: 280, behavior: 'smooth' });
        });
    }

    // ========================================
    // 8. Scroll Animations
    // ========================================
    function initScrollAnimations() {
        var animated = $$('.stat-bubble, .achievement-card, .game-horizontal-card');

        for (var i = 0; i < animated.length; i++) {
            var el = animated[i];
            el.style.opacity = '0';
            el.style.transform = 'translateY(30px)';
            el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        }

        var observer = new IntersectionObserver(function(entries) {
            for (var i = 0; i < entries.length; i++) {
                var entry = entries[i];
                if (entry.isIntersecting) {
                    entry.target.style.opacity = '1';
                    entry.target.style.transform = 'translateY(0)';
                    observer.unobserve(entry.target);
                }
            }
        }, { threshold: 0.1 });

        for (var j = 0; j < animated.length; j++) {
            observer.observe(animated[j]);
        }
    }

    // ========================================
    // 9. Game Buttons
    // ========================================
    function initGameButtons() {
        for (var i = 0; i < gameButtons.length; i++) {
            var btn = gameButtons[i];
            btn.addEventListener('click', function(e) {
                e.preventDefault();
                var card = this.closest('.game-horizontal-card');
                var gameName = card && card.querySelector('h4') ? card.querySelector('h4').textContent : 'game';
                var reward = Math.floor(Math.random() * 30) + 10;
                addCredits(reward, 'Played ' + gameName);
                showToast('🎮 Launching ' + gameName + '...', 'success');
                setTimeout(function() {
                    showToast('Great game! +' + reward + ' credits', 'info');
                }, 1500);
            });
        }
    }

    // ========================================
    // 10. Button Handlers
    // ========================================
    if (elements.quickPlayBtn) {
        elements.quickPlayBtn.addEventListener('click', function() {
            var games = ['Dragon Clash', 'Neon Drift', 'Cyber Arena', 'Puzzle Masters'];
            var random = games[Math.floor(Math.random() * games.length)];
            var reward = Math.floor(Math.random() * 50) + 20;
            addCredits(reward, 'Quick play: ' + random);
            showToast('⚡ Launching ' + random + '!', 'success');
        });
    }

    if (elements.showAllGamesBtn) {
        elements.showAllGamesBtn.addEventListener('click', function() {
            showToast('🎮 Browse all 150+ games in our arcade!', 'info');
        });
    }

    if (elements.playNowBtn) {
        elements.playNowBtn.addEventListener('click', function() {
            var games = ['Dragon Clash', 'Neon Drift', 'Cyber Arena', 'Puzzle Masters', 'Space Invaders'];
            var random = games[Math.floor(Math.random() * games.length)];
            showToast('🎮 Starting ' + random + '... Have fun!', 'success');
        });
    }

    if (elements.dailyBonusBtn) {
        elements.dailyBonusBtn.addEventListener('click', claimDailyBonus);
    }

    if (elements.getBonusBtn) {
        elements.getBonusBtn.addEventListener('click', claimDailyBonus);
    }

    if (elements.liveChatBtn) {
        elements.liveChatBtn.addEventListener('click', function() {
            showToast('💬 Connecting to support... Our team will respond shortly!', 'info');
        });
    }

    // ========================================
    // 11. Newsletter Subscription
    // ========================================
    if (elements.newsletterForm) {
        elements.newsletterForm.addEventListener('submit', function(e) {
            e.preventDefault();
            var emailInput = $('#newsletterEmail');
            var consentInput = $('#newsletterConsent');
            var email = emailInput ? emailInput.value : '';
            var consent = consentInput ? consentInput.checked : false;

            if (!email || !consent) {
                showToast('Please enter email and agree to terms', 'error');
                return;
            }

            localStorage.setItem('newsletter_email', email);
            showToast('✅ Thanks for subscribing! +500 bonus credits!', 'success');
            elements.newsletterForm.reset();
        });
    }

    // ========================================
    // 12. Smooth Scroll
    // ========================================
    var anchors = $$('a[href^="#"]');
    for (var i = 0; i < anchors.length; i++) {
        var anchor = anchors[i];
        anchor.addEventListener('click', function(e) {
            var targetId = this.getAttribute('href');
            if (targetId === '#') return;
            var target = document.querySelector(targetId);
            if (target) {
                e.preventDefault();
                target.scrollIntoView({ behavior: 'smooth' });
            }
        });
    }

    // ========================================
    // 13. Number Animation
    // ========================================
    function animateNumbers() {
        var numbers = $$('.bubble-number');
        var observer = new IntersectionObserver(function(entries) {
            for (var i = 0; i < entries.length; i++) {
                var entry = entries[i];
                if (entry.isIntersecting) {
                    var el = entry.target;
                    var text = el.textContent;
                    var target = parseInt(text.replace(/[^0-9]/g, ''), 10);
                    if (isNaN(target)) continue;

                    var suffix = text.replace(/[0-9]/g, '');
                    var current = 0;
                    var increment = target / 30;
                    var timer = setInterval(function() {
                        current += increment;
                        if (current >= target) {
                            el.textContent = target + suffix;
                            clearInterval(timer);
                        } else {
                            el.textContent = Math.floor(current) + suffix;
                        }
                    }, 20);
                    observer.unobserve(el);
                }
            }
        }, { threshold: 0.5 });

        for (var j = 0; j < numbers.length; j++) {
            observer.observe(numbers[j]);
        }
    }

    // ========================================
    // 14. Preloader
    // ========================================
    function hidePreloader() {
        if (elements.preloader) {
            setTimeout(function() {
                elements.preloader.style.opacity = '0';
                setTimeout(function() {
                    if (elements.preloader) elements.preloader.style.display = 'none';
                }, 500);
            }, 800);
        }
    }

    // ========================================
    // 15. Scroll to Top Button
    // ========================================
    function initScrollToTop() {
        if (!elements.scrollToTopBtn) return;

        window.addEventListener('scroll', function() {
            if (window.pageYOffset > 300) {
                elements.scrollToTopBtn.classList.add('visible');
            } else {
                elements.scrollToTopBtn.classList.remove('visible');
            }
        });

        elements.scrollToTopBtn.addEventListener('click', function() {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }

    // ========================================
    // 16. Initialize Everything
    // ========================================
    function init() {
        loadCredits();
        startBonusTimer();
        updateTournamentCountdown();
        countdownInterval = setInterval(updateTournamentCountdown, 1000);
        initScrollAnimations();
        initGameButtons();
        animateNumbers();
        initScrollToTop();
        hidePreloader();
        console.log('CyberPlay NZ — Fully loaded! 🎮');
    }

    // Start the app
    init();

    // Cleanup on page unload
    window.addEventListener('beforeunload', function() {
        if (countdownInterval) clearInterval(countdownInterval);
    });

})();
