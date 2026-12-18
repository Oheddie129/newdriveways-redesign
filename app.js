(() => {
    'use strict';
    const $ = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const headerOffset = () => { const h = $('.glass-header'); return h ? h.getBoundingClientRect().height + 16 : 0; };

    function scrollToTarget(target) {
        if (!target) return;
        if (target === document.body || target.id === 'top') { window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }); return; }
        const top = target.getBoundingClientRect().top + window.scrollY - headerOffset();
        window.scrollTo({ top: Math.max(0, top), behavior: reduceMotion ? 'auto' : 'smooth' });
        revealCheck();
    }

    /* ---------- Mobile menu ---------- */
    const toggle = $('.mobile-toggle');
    const menu = $('#mobile-menu');
    function setMenu(open) {
        if (!toggle || !menu) return;
        menu.hidden = !open;
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
        toggle.classList.toggle('is-open', open);
        document.body.classList.toggle('menu-open', open);
    }
    if (toggle && menu) {
        toggle.addEventListener('click', (e) => { e.stopPropagation(); setMenu(menu.hidden); });
        menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
        document.addEventListener('click', (e) => { if (!menu.hidden && !menu.contains(e.target) && !toggle.contains(e.target)) setMenu(false); });
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); toggle.focus(); } });
        window.addEventListener('resize', () => { if (window.innerWidth > 992 && !menu.hidden) setMenu(false); });
    }

    /* ---------- Smooth anchor navigation ---------- */
    document.addEventListener('click', (e) => {
        const a = e.target.closest('a[href^="#"]');
        if (!a || a.hasAttribute('data-no-scroll')) return;
        const hash = a.getAttribute('href');
        if (!hash || hash === '#') return;
        let target = null;
        try { target = document.querySelector(hash); } catch (_) { return; }
        if (!target) return;
        if (a.classList.contains('card-cta')) prefillService(a.dataset.service);
        if (a.classList.contains('pds-request')) {
            prefillService(a.dataset.service);
            const notes = $('#form-notes');
            if (notes) notes.value = 'Please send me the product data sheet for ' + a.dataset.product + '.';
        }
        e.preventDefault();
        scrollToTarget(target);
        try { history.replaceState(null, '', hash); } catch (_) {}
    });

    /* ---------- Scroll reveal (with fallbacks) ---------- */
    const reveals = $$('.reveal');
    function show(el) { el.classList.add('is-visible'); }
    function revealCheck() {
        const vh = window.innerHeight || document.documentElement.clientHeight;
        reveals.forEach((el) => {
            if (el.classList.contains('is-visible')) return;
            const r = el.getBoundingClientRect();
            if (r.top < vh * 0.98 && r.bottom > 0) show(el);
        });
    }
    if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver((entries) => {
            entries.forEach((en) => { if (en.isIntersecting) { show(en.target); io.unobserve(en.target); } });
        }, { threshold: 0, rootMargin: '0px 0px -4% 0px' });
        reveals.forEach((el) => io.observe(el));
    }
    let ticking = false;
    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { revealCheck(); ticking = false; }); } };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    window.addEventListener('load', revealCheck);
    window.addEventListener('hashchange', () => setTimeout(revealCheck, 50));
    revealCheck();
    setTimeout(revealCheck, 300);
    // Safety net: anything at or above the fold that is still hidden gets revealed.
    setInterval(revealCheck, 1500);

    /* ---------- Stat counters ---------- */
    const stats = $$('.stat-num');
    let statsDone = false;
    function runStats() {
        if (statsDone) return;
        statsDone = true;
        stats.forEach((stat) => {
            const target = parseInt(stat.getAttribute('data-val'), 10) || 0;
            if (reduceMotion) { stat.textContent = String(target); return; }
            const dur = 1400, start = performance.now();
            const tick = (now) => {
                const t = Math.min(1, (now - start) / dur);
                const eased = 1 - Math.pow(1 - t, 3);
                stat.textContent = String(Math.round(target * eased));
                if (t < 1) requestAnimationFrame(tick); else stat.textContent = String(target);
            };
            requestAnimationFrame(tick);
        });
    }
    const statsSection = $('.stat-strip');
    if (statsSection && 'IntersectionObserver' in window) {
        const so = new IntersectionObserver((entries) => { if (entries[0].isIntersecting) { runStats(); so.disconnect(); } }, { threshold: 0.2 });
        so.observe(statsSection);
    } else { runStats(); }
    setTimeout(runStats, 4000);

    /* ---------- Before/After slider ---------- */
    const slider = $('#compare-slider');
    const fg = $('.foreground-img');
    const handle = $('.slider-button');
    const baBox = $('.before-after-slider');
    function setCompare(v) {
        v = Math.max(0, Math.min(100, Number(v)));
        if (slider && Number(slider.value) !== v) slider.value = String(v);
        if (fg) fg.style.clipPath = 'inset(0 ' + (100 - v) + '% 0 0)';
        if (handle) handle.style.left = v + '%';
        if (baBox) baBox.style.setProperty('--pos', v + '%');
    }
    if (slider && baBox) {
        slider.addEventListener('input', (e) => setCompare(e.target.value));
        const fromPointer = (clientX) => { const r = baBox.getBoundingClientRect(); setCompare(((clientX - r.left) / r.width) * 100); };
        let dragging = false;
        baBox.addEventListener('pointerdown', (e) => { dragging = true; try { baBox.setPointerCapture(e.pointerId); } catch (_) {} fromPointer(e.clientX); slider.focus({ preventScroll: true }); });
        baBox.addEventListener('pointermove', (e) => { if (dragging) { e.preventDefault(); fromPointer(e.clientX); } });
        const stop = () => { dragging = false; };
        baBox.addEventListener('pointerup', stop);
        baBox.addEventListener('pointercancel', stop);
        baBox.addEventListener('lostpointercapture', stop);
        slider.addEventListener('keydown', (e) => {
            const cur = Number(slider.value);
            const map = { ArrowLeft: cur - 2, ArrowDown: cur - 2, ArrowRight: cur + 2, ArrowUp: cur + 2, Home: 0, End: 100 };
            if (e.key in map) { e.preventDefault(); setCompare(map[e.key]); }
        });
        setCompare(slider.value || 50);
    }

    /* ---------- Residential / Commercial filter ---------- */
    const filterPills = $$('.filter-pill');
    const serviceCards = $$('.service-card');
    filterPills.forEach((pill) => {
        pill.addEventListener('click', () => {
            const type = pill.dataset.type || 'all';
            filterPills.forEach((p) => { const on = p === pill; p.classList.toggle('active', on); p.setAttribute('aria-pressed', String(on)); });
            serviceCards.forEach((card) => {
                const cats = (card.dataset.cat || '').split(/\s+/);
                const match = type === 'all' || cats.includes(type);
                card.classList.toggle('is-hidden', !match);
                card.hidden = !match;
            });
            const grid = $('.bento-grid');
            if (grid) grid.dataset.filter = type;
            const status = $('#filter-status');
            if (status) status.textContent = 'Showing ' + serviceCards.filter((c) => !c.hidden).length + ' services';
            scrollToTarget($('#services'));
        });
    });

    /* ---------- Estimator ---------- */
    const areaSlider = $('#area-slider');
    const areaVal = $('#area-val');
    const estService = $('#est-service');
    const outMethod = $('#out-method');
    const outLife = $('#out-life');
    const outSavings = $('#out-savings');
    const outProject = $('#out-project');
    const estProperty = () => { const p = $('#est-property .pill.active'); return p ? p.dataset.val : 'Residential'; };
    const fmt = (n) => Number(n).toLocaleString('en-US');

    const SERVICE_MAP = {
        'Sealcoating & Crack Fill': ['Sealcoating', 'Crack Fill'],
        'Infrared Patching': ['Infrared'],
        'Full Superpave Paving': ['Paving'],
        'Commercial Striping': ['Striping']
    };

    function updateEstimator() {
        if (!areaSlider || !estService) return;
        const area = Number(areaSlider.value);
        if (areaVal) areaVal.textContent = fmt(area);
        const commercial = estProperty() === 'Commercial';
        if (outProject) outProject.textContent = estProperty() + ' \u00B7 ' + fmt(area) + ' sq ft';
        switch (estService.value) {
            case 'Sealcoating & Crack Fill':
                if (outMethod) outMethod.textContent = 'Oil-Based Bitumen Seal';
                if (outLife) outLife.textContent = '+3 to 5 Years';
                if (outSavings) outSavings.textContent = commercial ? 'Save ~70% vs Repaving' : 'Save ~75% vs Repaving';
                break;
            case 'Infrared Patching':
                if (outMethod) outMethod.textContent = '300\u00B0C Seamless Thermal Bond';
                if (outLife) outLife.textContent = '+5 to 8 Years';
                if (outSavings) outSavings.textContent = commercial ? 'Save ~55% vs Tear-out' : 'Save ~60% vs Tear-out';
                break;
            case 'Full Superpave Paving':
                if (outMethod) outMethod.textContent = commercial ? 'Superpave HT Heavy-Duty Hot-Mix' : 'Superpave LT Flexible Hot-Mix';
                if (outLife) outLife.textContent = '25 to 30+ Years';
                if (outSavings) outSavings.textContent = 'Long-term Asset Growth';
                break;
            default:
                if (outMethod) outMethod.textContent = commercial ? 'Hot-Applied Thermoplastic Striping' : 'Solvent-Based Reflective Striping';
                if (outLife) outLife.textContent = '5x Longer than Paint';
                if (outSavings) outSavings.textContent = 'Reduced Annual Maintenance';
        }
    }
    areaSlider && areaSlider.addEventListener('input', updateEstimator);
    estService && estService.addEventListener('change', updateEstimator);

    /* ---------- Pill groups ---------- */
    $$('.pill-group .pill').forEach((pill) => {
        pill.addEventListener('click', () => {
            pill.parentElement.querySelectorAll('.pill').forEach((p) => { p.classList.remove('active'); p.setAttribute('aria-pressed', 'false'); });
            pill.classList.add('active');
            pill.setAttribute('aria-pressed', 'true');
            if (pill.closest('#est-property')) updateEstimator();
        });
    });
    updateEstimator();

    function setFormProperty(val) {
        $$('#form-property .pill').forEach((p) => { const on = p.dataset.val === val; p.classList.toggle('active', on); p.setAttribute('aria-pressed', String(on)); });
    }
    function prefillService(svc) {
        if (!svc) return;
        $$('#estimate-form input[name="service"]').forEach((c) => { if (c.value === svc) c.checked = true; });
    }
    function showForm() {
        const form = $('#estimate-form'), ok = $('#form-success');
        if (form) form.classList.remove('hidden');
        if (ok) ok.classList.add('hidden');
    }

    const useDetails = $('#use-est-details');
    if (useDetails) useDetails.addEventListener('click', () => {
        showForm();
        setFormProperty(estProperty());
        const service = estService ? estService.value : '';
        $$('#estimate-form input[name="service"]').forEach((c) => { c.checked = (SERVICE_MAP[service] || []).includes(c.value); });
        const notes = $('#form-notes');
        if (notes && areaSlider) notes.value = 'Estimator Details: ' + estProperty() + ' \u2013 ' + service + ' for approx ' + fmt(areaSlider.value) + ' sq ft.';
        scrollToTarget($('#quote'));
        if (notes) setTimeout(() => notes.focus({ preventScroll: true }), reduceMotion ? 0 : 700);
    });

    /* ---------- Specs tabs ---------- */
    const tabBtns = $$('.tab-btn');
    function activateTab(btn) {
        const panel = document.getElementById(btn.dataset.target);
        tabBtns.forEach((b) => { const on = b === btn; b.classList.toggle('active', on); b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
        $$('.tab-content').forEach((c) => c.classList.toggle('active', c === panel));
        if (!panel) { const first = document.getElementById(tabBtns[0] && tabBtns[0].dataset.target); if (first) first.classList.add('active'); }
    }
    tabBtns.forEach((btn, i) => {
        btn.type = 'button';
        btn.addEventListener('click', () => activateTab(btn));
        btn.addEventListener('keydown', (e) => {
            if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
            e.preventDefault();
            const next = tabBtns[(i + (e.key === 'ArrowRight' ? 1 : tabBtns.length - 1)) % tabBtns.length];
            activateTab(next); next.focus();
        });
    });

    /* ---------- FAQ accordion ---------- */
    $$('.accordion-trigger').forEach((trigger) => {
        trigger.addEventListener('click', () => {
            const panel = trigger.nextElementSibling;
            if (!panel) return;
            const isOpen = trigger.getAttribute('aria-expanded') === 'true';
            $$('.accordion-trigger').forEach((t) => { t.setAttribute('aria-expanded', 'false'); if (t.nextElementSibling) t.nextElementSibling.style.maxHeight = null; });
            if (!isOpen) { trigger.setAttribute('aria-expanded', 'true'); panel.style.maxHeight = panel.scrollHeight + 'px'; }
        });
    });

    /* ---------- Quote form ---------- */
    const form = $('#estimate-form');
    const successCard = $('#form-success');
    const formError = $('#form-error');
    let lastSummary = '';
    function showError(msg, field) {
        if (formError) { formError.textContent = msg; formError.classList.remove('hidden'); }
        if (field) field.focus({ preventScroll: false });
    }
    if (form) form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (formError) formError.classList.add('hidden');
        const nameEl = $('#form-name'), phoneEl = $('#form-phone'), emailEl = $('#form-email'), cityEl = $('#form-city'), notesEl = $('#form-notes');
        const name = nameEl.value.trim(), phone = phoneEl.value.trim(), email = emailEl.value.trim(), city = cityEl.value.trim(), notes = notesEl.value.trim();
        if (!name || !phone || !email || !city) { showError('Please fill in your name, phone, email and city.'); return; }
        if ((phone.match(/\d/g) || []).length < 7) { showError('Please enter a valid phone number.', phoneEl); return; }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { showError('Please enter a valid email address.', emailEl); return; }
        const prop = $('#form-property .pill.active');
        const services = $$('#estimate-form input[name="service"]:checked').map((c) => c.value);
        lastSummary = 'NewDriveways Quote Request:\n' +
            'Name: ' + name + '\nPhone: ' + phone + '\nEmail: ' + email + '\nCity: ' + city +
            '\nProperty Type: ' + (prop ? prop.dataset.val : '') +
            '\nServices: ' + (services.length ? services.join(', ') : 'Not specified') +
            '\nNotes: ' + (notes || '-');
        const sn = $('#success-name'); if (sn) sn.textContent = name.split(/\s+/)[0];
        const ss = $('#success-summary'); if (ss) ss.textContent = lastSummary;
        const mail = $('#open-email');
        if (mail) mail.href = 'mailto:newdriveways@hotmail.com?subject=' + encodeURIComponent('Free Estimate Request: ' + name + ' (' + city + ')') + '&body=' + encodeURIComponent(lastSummary);
        const copyBtn = $('#copy-summary'); if (copyBtn) copyBtn.textContent = 'Copy Summary';
        form.classList.add('hidden');
        if (successCard) { successCard.classList.remove('hidden'); successCard.setAttribute('tabindex', '-1'); successCard.focus({ preventScroll: true }); }
    });
    const copyBtn = $('#copy-summary');
    if (copyBtn) copyBtn.addEventListener('click', async () => {
        let ok = false;
        try { await navigator.clipboard.writeText(lastSummary); ok = true; } catch (_) {
            try { const ta = document.createElement('textarea'); ta.value = lastSummary; document.body.appendChild(ta); ta.select(); ok = document.execCommand('copy'); ta.remove(); } catch (_) {}
        }
        copyBtn.textContent = ok ? 'Copied!' : 'Select the summary above to copy';
    });
    const resetBtn = $('#reset-form');
    if (resetBtn) resetBtn.addEventListener('click', () => { if (form) form.reset(); showForm(); const n = $('#form-name'); if (n) n.focus({ preventScroll: true }); });

    /* ---------- PDS preview modal ---------- */
    const modal = $('#pds-modal');
    let lastFocus = null;
    function openModal(pdf, title) {
        if (!modal) return;
        lastFocus = document.activeElement;
        $('#pds-modal-title').textContent = title || 'Product Data Sheet';
        $('#pds-modal-frame').src = pdf;
        ['#pds-modal-open', '#pds-modal-download', '#pds-modal-fallback-link'].forEach((s) => { const a = $(s); if (a) a.href = pdf; });
        modal.hidden = false;
        document.body.classList.add('modal-open');
        const c = $('.pds-modal-close'); if (c) c.focus();
    }
    function closeModal() {
        if (!modal || modal.hidden) return;
        modal.hidden = true;
        $('#pds-modal-frame').src = 'about:blank';
        document.body.classList.remove('modal-open');
        if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    $$('.pds-preview').forEach((b) => b.addEventListener('click', () => openModal(b.dataset.pdf, b.dataset.title)));
    if (modal) {
        modal.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeModal(); });
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });
    }
})();
