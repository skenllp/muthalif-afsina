// ===== WISHES WALL =====
// Shared wishes are stored in a Google Sheet via a Google Apps Script Web App
// (see apps-script/README.md). If no URL is configured, wishes are kept in
// this browser only (demo mode).
(function () {
  'use strict';

  var PAGE_SIZE = 12;
  var REFRESH_MS = 60000;
  var LOCAL_KEY = 'wedding_wishes_local';

  var form = document.getElementById('wish-form');
  var listEl = document.getElementById('wishes-list');
  if (!form || !listEl) return;

  var cfg = (window.WEDDING_CONFIG && window.WEDDING_CONFIG.wishes) || {};
  var API = (cfg.apiUrl || '').trim();

  var statusEl = document.getElementById('wish-status');
  var totalEl = document.getElementById('wishes-total');
  var moreBtn = document.getElementById('wishes-more');
  var countEl = document.getElementById('wish-count');
  var btn = form.querySelector('.wish-btn');
  var msgInput = form.querySelector('[name="message"]');

  var wishes = [];
  var shown = PAGE_SIZE;

  // ---------- helpers ----------
  function initials(name) {
    var parts = String(name).trim().split(/\s+/).filter(Boolean);
    var s = (parts[0] || '?').charAt(0) + (parts.length > 1 ? parts[parts.length - 1].charAt(0) : '');
    return s.toUpperCase();
  }

  function timeAgo(ts) {
    var d = new Date(ts);
    if (isNaN(d)) return '';
    var sec = Math.floor((Date.now() - d.getTime()) / 1000);
    if (sec < 60) return 'Just now';
    var min = Math.floor(sec / 60);
    if (min < 60) return min + (min === 1 ? ' minute ago' : ' minutes ago');
    var hr = Math.floor(min / 60);
    if (hr < 24) return hr + (hr === 1 ? ' hour ago' : ' hours ago');
    var day = Math.floor(hr / 24);
    if (day < 7) return day + (day === 1 ? ' day ago' : ' days ago');
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text; // textContent = safe from HTML injection
    return n;
  }

  function setStatus(text, type) {
    statusEl.textContent = text || '';
    statusEl.className = 'wish-status' + (type ? ' is-' + type : '');
  }

  // ---------- rendering ----------
  function render() {
    listEl.innerHTML = '';
    if (!wishes.length) {
      listEl.appendChild(el('p', 'wishes-empty', 'Be the first to send your wishes \u2661'));
      totalEl.textContent = '';
      moreBtn.hidden = true;
      return;
    }

    totalEl.textContent = wishes.length + (wishes.length === 1 ? ' wish' : ' wishes') + ' \u2661';

    wishes.slice(0, shown).forEach(function (w) {
      var card = el('article', 'wish-card');
      var head = el('div', 'wish-card-head');
      head.appendChild(el('span', 'wish-avatar', initials(w.name)));
      var who = el('div');
      who.appendChild(el('div', 'wish-name', w.name));
      head.appendChild(who);
      card.appendChild(head);
      card.appendChild(el('p', 'wish-message', w.message));
      var t = el('time', 'wish-time', timeAgo(w.time));
      t.setAttribute('datetime', w.time);
      card.appendChild(t);
      listEl.appendChild(card);
    });

    moreBtn.hidden = wishes.length <= shown;
  }

  // ---------- data ----------
  function readLocal() {
    try { return JSON.parse(localStorage.getItem(LOCAL_KEY)) || []; } catch (e) { return []; }
  }

  function load() {
    if (!API) {
      wishes = readLocal();
      render();
      return Promise.resolve();
    }
    return fetch(API + (API.indexOf('?') > -1 ? '&' : '?') + 't=' + Date.now())
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (data && Array.isArray(data.wishes)) {
          wishes = data.wishes;
          render();
        }
      })
      .catch(function () {
        if (!wishes.length) {
          listEl.innerHTML = '';
          listEl.appendChild(el('p', 'wishes-empty', 'Could not load wishes right now. Please refresh in a moment.'));
        }
      });
  }

  function send(wish) {
    if (!API) {
      var local = readLocal();
      local.unshift(wish);
      localStorage.setItem(LOCAL_KEY, JSON.stringify(local.slice(0, 200)));
      return Promise.resolve({ ok: true });
    }
    // text/plain avoids a CORS preflight, which Apps Script does not support
    return fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(wish),
      redirect: 'follow'
    }).then(function (r) { return r.json(); });
  }

  // ---------- events ----------
  msgInput.addEventListener('input', function () {
    countEl.textContent = msgInput.value.length;
  });

  moreBtn.addEventListener('click', function () {
    shown += PAGE_SIZE;
    render();
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();

    var f = form.elements;
    var name = f['name'].value.trim();
    var message = msgInput.value.trim();

    if (f['website'].value) return; // spam bot filled the honeypot
    if (name.length < 2) { setStatus('Please enter your name.', 'error'); f['name'].focus(); return; }
    if (message.length < 2) { setStatus('Please write a short wish.', 'error'); msgInput.focus(); return; }

    var wish = {
      name: name.slice(0, 60),
      message: message.slice(0, 500),
      time: new Date().toISOString()
    };

    var original = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin" aria-hidden="true"></i><span>Sending\u2026</span>';
    setStatus('');

    send(wish)
      .then(function (res) {
        if (!res || res.ok === false) throw new Error((res && res.error) || 'Failed');
        wishes.unshift(wish); // show instantly
        render();
        form.reset();
        countEl.textContent = '0';
        setStatus('Jazakallah Khair! Your wish has been added \u2661', 'success');
        listEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setTimeout(load, 2500); // sync with the server copy
      })
      .catch(function () {
        setStatus('Sorry, your wish could not be sent. Please try again.', 'error');
      })
      .then(function () {
        btn.disabled = false;
        btn.innerHTML = original;
      });
  });

  // ---------- init ----------
  load();
  setInterval(function () {
    if (!document.hidden) load();
  }, REFRESH_MS);
})();
