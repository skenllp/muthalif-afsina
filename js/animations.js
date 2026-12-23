// ===== SCROLL ANIMATIONS (Custom AOS-like) =====
(function() {
  'use strict';

  let observer;

  function initAOS() {
    const elements = document.querySelectorAll('[data-aos]');
    
    observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const el = entry.target;
          const delay = parseInt(el.getAttribute('data-aos-delay') || 0);
          setTimeout(() => {
            el.classList.add('aos-animate');
          }, delay);
          observer.unobserve(el);
        }
      });
    }, {
      threshold: 0.12,
      rootMargin: '0px 0px -40px 0px'
    });

    elements.forEach(el => observer.observe(el));
  }

  // ===== NAV SCROLL EFFECT =====
  function initNav() {
    const nav = document.querySelector('.nav');
    if (!nav) return;

    window.addEventListener('scroll', () => {
      if (window.pageYOffset > 80) {
        nav.classList.add('scrolled');
      } else {
        nav.classList.remove('scrolled');
      }
    });
  }

  // ===== SMOOTH SCROLL =====
  function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
      anchor.addEventListener('click', function(e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });
  }

  // ===== RSVP FORM =====
  // Uses the same Google Apps Script backend as the Wishes Wall (config.wishes.apiUrl)
  function initRSVP() {
    var form = document.getElementById('rsvp-form');
    if (!form) return;

    var f = form.elements;
    var statusEl = document.getElementById('rsvp-status');
    var guestsGroup = document.getElementById('rsvp-guests-group');

    function setStatus(text, type) {
      if (!statusEl) return;
      statusEl.textContent = text || '';
      statusEl.className = 'rsvp-status' + (type ? ' is-' + type : '');
    }

    // Hide guest count when declining
    function syncGuests() {
      var attending = form.querySelector('[name="attend"]:checked');
      if (guestsGroup) guestsGroup.style.display = attending && attending.value === 'No' ? 'none' : '';
    }
    Array.prototype.forEach.call(form.querySelectorAll('[name="attend"]'), function (r) {
      r.addEventListener('change', syncGuests);
    });

    form.addEventListener('submit', function(e) {
      e.preventDefault();
      var btn = form.querySelector('.rsvp-btn');
      var originalHTML = btn.innerHTML;
      var cfg = (window.WEDDING_CONFIG || {});

      var attendEl = form.querySelector('[name="attend"]:checked');
      var data = {
        type:    'rsvp',
        name:    f['name'].value.trim().slice(0, 60),
        phone:   f['phone'].value.trim().slice(0, 15),
        attend:  attendEl ? attendEl.value : 'Yes',
        guests:  f['guests'].value,
        message: f['message'].value.trim().slice(0, 300),
      };
      if (data.attend === 'No') data.guests = '0';

      // Validation
      if (data.name.length < 2) { setStatus('Please enter your name.', 'error'); f['name'].focus(); return; }
      if (data.phone.replace(/\D/g, '').length < 10) { setStatus('Please enter a valid phone number.', 'error'); f['phone'].focus(); return; }
      setStatus('');

      btn.innerHTML = '<i class="fas fa-spinner fa-spin" aria-hidden="true"></i><span>Sending\u2026</span>';
      btn.disabled = true;

      var url = (cfg.wishes && cfg.wishes.apiUrl) || cfg.sheetsUrl || '';
      var doPost;
      if (url) {
        // text/plain avoids a CORS preflight (Apps Script does not support it)
        doPost = fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(data),
          redirect: 'follow'
        }).then(function (r) { return r.json(); })
          .then(function (res) { if (res && res.ok === false) throw new Error(res.error); });
      } else {
        // Demo mode: keep on this device only
        try {
          var list = JSON.parse(localStorage.getItem('wedding_rsvp_local') || '[]');
          list.push(Object.assign({ time: new Date().toISOString() }, data));
          localStorage.setItem('wedding_rsvp_local', JSON.stringify(list));
        } catch (err) {}
        console.warn('RSVP: no apiUrl configured in js/config.js \u2014 saved locally only.');
        doPost = Promise.resolve();
      }

      doPost
        .then(function() {
          btn.innerHTML = '<span style="color:#fff">\u2713 Jazakallah Khair!</span>';
          btn.style.background = 'linear-gradient(135deg,#6a9f6a,#3d7a3d)';
          setStatus(data.attend === 'Yes'
            ? 'Thank you, ' + data.name + '! We look forward to seeing you.'
            : 'Thank you for letting us know, ' + data.name + '. You will be missed!', 'success');
          setTimeout(function() {
            btn.innerHTML = originalHTML;
            btn.style.background = '';
            btn.disabled = false;
            form.reset();
            syncGuests();
          }, 3500);
        })
        .catch(function() {
          btn.innerHTML = originalHTML;
          btn.disabled = false;
          setStatus('Sorry, your RSVP could not be sent. Please try again.', 'error');
        });
    });
  }


  // ===== COUNTDOWN FLIP ANIMATION STYLE =====
  function addCountdownStyle() {
    const style = document.createElement('style');
    style.textContent = `
      .countdown-number.flip {
        animation: countFlip 0.3s ease;
      }
      @keyframes countFlip {
        0% { transform: translateY(0); opacity: 1; }
        50% { transform: translateY(-8px); opacity: 0; }
        100% { transform: translateY(0); opacity: 1; }
      }
    `;
    document.head.appendChild(style);
  }

  // ===== INIT ALL =====
  function init() {
    initAOS();
    initNav();
    initSmoothScroll();
    initRSVP();
    addCountdownStyle();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
