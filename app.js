document.addEventListener('DOMContentLoaded', () => {
    // Scroll Reveal Logic
    const observerOptions = {
        threshold: 0.15
    };

    const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
            }
        });
    }, observerOptions);

    document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

    // Stat Counter Animation
    const stats = document.querySelectorAll('.stat-num');
    const animateStats = () => {
        stats.forEach(stat => {
            const target = +stat.getAttribute('data-val');
            const count = +stat.innerText;
            const speed = target / 100;
            
            if (count < target) {
                stat.innerText = Math.ceil(count + speed);
                setTimeout(animateStats, 20);
            } else {
                stat.innerText = target;
            }
        });
    };

    const statsSection = document.querySelector('.stat-strip');
    const statsObserver = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) {
            animateStats();
            statsObserver.unobserve(statsSection);
        }
    }, { threshold: 0.5 });
    statsObserver.observe(statsSection);

    // Before/After Slider
    const slider = document.getElementById('compare-slider');
    const foregroundImg = document.querySelector('.foreground-img');
    const sliderButton = document.querySelector('.slider-button');

    if (slider) {
        slider.addEventListener('input', (e) => {
            const sliderPos = e.target.value;
            foregroundImg.style.clipPath = `inset(0 ${100 - sliderPos}% 0 0)`;
            sliderButton.style.left = `calc(${sliderPos}% - 20px)`;
        });
    }

    // Estimator Logic
    const areaSlider = document.getElementById('area-slider');
    const areaVal = document.getElementById('area-val');
    const estService = document.getElementById('est-service');
    const outMethod = document.getElementById('out-method');
    const outLife = document.getElementById('out-life');
    const outSavings = document.getElementById('out-savings');

    const updateEstimator = () => {
        const area = areaSlider.value;
        areaVal.innerText = area.toLocaleString();
        
        const service = estService.value;
        
        if (service === 'Sealcoating & Crack Fill') {
            outMethod.innerText = 'Oil-Based Bitumen Seal';
            outLife.innerText = '+3 to 5 Years';
            outSavings.innerText = 'Save ~75% vs Repaving';
        } else if (service === 'Infrared Patching') {
            outMethod.innerText = '300°C Seamless Thermal Bond';
            outLife.innerText = '+5 to 8 Years';
            outSavings.innerText = 'Save ~60% vs Tear-out';
        } else if (service === 'Full Superpave Paving') {
            outMethod.innerText = 'Superpave HT/LT Hot-Mix';
            outLife.innerText = '25 to 30+ Years';
            outSavings.innerText = 'Long-term Asset Growth';
        } else {
            outMethod.innerText = 'Thermoplastic Striping';
            outLife.innerText = '5x Longer than Paint';
            outSavings.innerText = 'Reduced Annual Maintenance';
        }
    };

    areaSlider?.addEventListener('input', updateEstimator);
    estService?.addEventListener('change', updateEstimator);

    // Use Estimator Details in Form
    document.getElementById('use-est-details')?.addEventListener('click', () => {
        const property = document.querySelector('#est-property .pill.active').dataset.val;
        const service = estService.value;
        const area = areaSlider.value;

        // Update Form Pills
        document.querySelectorAll('#form-property .pill').forEach(p => {
            p.classList.toggle('active', p.dataset.val === property);
        });

        // Update Form Notes
        document.getElementById('form-notes').value = `Estimator Details: ${service} for approx ${area} sq ft.`;
        
        document.getElementById('quote').scrollIntoView({ behavior: 'smooth' });
    });

    // Tabs Logic
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            tabBtns.forEach(b => b.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));
            
            btn.classList.add('active');
            document.getElementById(btn.dataset.target).classList.add('active');
        });
    });

    // FAQ Accordion
    document.querySelectorAll('.accordion-trigger').forEach(trigger => {
        trigger.addEventListener('click', () => {
            const panel = trigger.nextElementSibling;
            const isOpen = panel.style.maxHeight;
            
            document.querySelectorAll('.accordion-panel').forEach(p => p.style.maxHeight = null);
            
            if (!isOpen) {
                panel.style.maxHeight = panel.scrollHeight + 'px';
            }
        });
    });

    // Form Handling
    const form = document.getElementById('estimate-form');
    const successCard = document.getElementById('form-success');

    form?.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const name = document.getElementById('form-name').value;
        const phone = document.getElementById('form-phone').value;
        const email = document.getElementById('form-email').value;
        const city = document.getElementById('form-city').value;
        const notes = document.getElementById('form-notes').value;
        
        const summary = `NewDriveways Quote Request:\nName: ${name}\nPhone: ${phone}\nCity: ${city}\nNotes: ${notes}`;
        
        form.classList.add('hidden');
        successCard.classList.remove('hidden');

        document.getElementById('open-email').onclick = () => {
            window.location.href = `mailto:newdriveways@hotmail.com?subject=Estimate Request: ${name}&body=${encodeURIComponent(summary)}`;
        };

        document.getElementById('copy-summary').onclick = () => {
            navigator.clipboard.writeText(summary);
            alert('Summary copied to clipboard!');
        };
    });

    // Pill Toggles
    document.querySelectorAll('.pill-group .pill').forEach(pill => {
        pill.addEventListener('click', () => {
            pill.parentElement.querySelectorAll('.pill').forEach(p => p.classList.remove('active'));
            pill.classList.add('active');
        });
    });
});