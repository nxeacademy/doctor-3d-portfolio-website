/* ============================================================
   Heart Care Clinic — main.js
   Nav, reveal, counters, calculators, carousel, FAQ,
   schedule highlight and appointment booking with slot logic.
   ============================================================ */
(function () {
  'use strict';

  var CLINIC_WHATSAPP = '8801712345678';
  var CLINIC_EMAIL = 'appointments@heartcareclinic.example.com';

  function $(id) { return document.getElementById(id); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  /* ---------------- year, header, nav, back-to-top ---------------- */
  var yearEl = $('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  var header = $('siteHeader');
  var backToTop = $('backToTop');
  var ticking = false;
  function onScroll() {
    if (header) header.classList.toggle('scrolled', window.scrollY > 8);
    if (backToTop) backToTop.classList.toggle('visible', window.scrollY > 600);
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; window.requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();
  if (backToTop) backToTop.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  var navToggle = $('navToggle');
  var mainNav = $('mainNav');
  if (navToggle && mainNav) {
    navToggle.addEventListener('click', function () {
      var open = mainNav.classList.toggle('open');
      navToggle.classList.toggle('open', open);
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
    mainNav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') {
        mainNav.classList.remove('open');
        navToggle.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ---------------- toast ---------------- */
  var toastTimer = null;
  function showToast(msg) {
    var t = $('toast');
    if (!t) return;
    t.textContent = msg;
    t.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { t.hidden = true; }, 2600);
  }

  /* ---------------- scroll reveal + counters ---------------- */
  function animateCount(el) {
    var target = parseInt(el.getAttribute('data-count'), 10);
    if (isNaN(target)) return;
    var start = null;
    var duration = 1500;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / duration, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased).toLocaleString('en-US');
      if (p < 1) window.requestAnimationFrame(step);
    }
    window.requestAnimationFrame(step);
  }
  var revealEls = document.querySelectorAll('.reveal');
  var countersDone = false;
  function runCounters(scope) {
    if (countersDone) return;
    countersDone = true;
    scope.querySelectorAll('.stat-num').forEach(animateCount);
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          if (entry.target.classList.contains('stats-band')) runCounters(entry.target);
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
    var band = document.querySelector('.stats-band');
    if (band) runCounters(band);
  }

  /* ---------------- portrait tilt ---------------- */
  var card = $('portraitCard');
  if (card && window.matchMedia('(hover:hover)').matches &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    card.addEventListener('mousemove', function (e) {
      var r = card.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = 'perspective(900px) rotateY(' + (x * 8) + 'deg) rotateX(' + (-y * 8) + 'deg)';
    });
    card.addEventListener('mouseleave', function () { card.style.transform = ''; });
  }

  /* ============================================================
     Chamber sessions & slots
     Sat–Wed: 10:00–13:00 and 17:00–21:00 · Thu: 10:00–14:00 · Fri: closed
     Times are minutes from midnight; slots every 30 minutes.
     ============================================================ */
  function sessionsFor(date) {
    var day = date.getDay();
    if (day === 5) return [];                                   // Friday
    if (day === 4) return [{ start: 600, end: 840 }];           // Thursday
    return [{ start: 600, end: 780 }, { start: 1020, end: 1260 }];
  }
  function fmtTime(mins) {
    var h24 = Math.floor(mins / 60);
    var m = mins % 60;
    var ampm = h24 >= 12 ? 'PM' : 'AM';
    var h = h24 % 12;
    if (h === 0) h = 12;
    return h + ':' + pad(m) + ' ' + ampm;
  }
  function dateKey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function isBooked(key, mins) {
    var s = key + '|' + mins;
    var h = 0;
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return h % 5 === 0; // ~20% of slots shown as already booked, consistently
  }
  function slotsFor(date, now) {
    var sessions = sessionsFor(date);
    var key = dateKey(date);
    var isToday = now && dateKey(date) === dateKey(now);
    var nowMins = now ? now.getHours() * 60 + now.getMinutes() + 30 : -1; // 30-min buffer
    var out = [];
    sessions.forEach(function (s) {
      for (var t = s.start; t + 30 <= s.end; t += 30) {
        if (isToday && t <= nowMins) continue;
        out.push({ mins: t, label: fmtTime(t), booked: isBooked(key, t) });
      }
    });
    return out;
  }
  var DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  function friendlyDate(d, now) {
    var diff = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) -
      new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
    if (diff === 0) return 'Today';
    if (diff === 1) return 'Tomorrow';
    return DAY_NAMES[d.getDay()] + ' ' + d.getDate() + '/' + (d.getMonth() + 1);
  }
  function findNextSlot() {
    var now = new Date();
    for (var add = 0; add < 8; add++) {
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + add);
      var slots = slotsFor(d, now);
      for (var i = 0; i < slots.length; i++) {
        if (!slots[i].booked) return friendlyDate(d, now) + ', ' + slots[i].label;
      }
    }
    return 'please call the clinic';
  }

  var nextSlotEl = $('nextSlot');
  if (nextSlotEl) nextSlotEl.textContent = findNextSlot();

  /* schedule: highlight today + status line */
  (function scheduleToday() {
    var now = new Date();
    var today = now.getDay();
    document.querySelectorAll('.schedule-table tbody tr').forEach(function (row) {
      if (parseInt(row.getAttribute('data-day'), 10) === today) row.classList.add('today-row');
    });
    var statusEl = $('todayStatus');
    if (!statusEl) return;
    var sessions = sessionsFor(now);
    if (!sessions.length) {
      statusEl.textContent = 'the chamber is closed (Friday). Next session: ' + findNextSlot() + '.';
      return;
    }
    var mins = now.getHours() * 60 + now.getMinutes();
    for (var i = 0; i < sessions.length; i++) {
      if (mins >= sessions[i].start && mins < sessions[i].end) {
        statusEl.textContent = 'the chamber is open now, until ' + fmtTime(sessions[i].end) + '.';
        return;
      }
      if (mins < sessions[i].start) {
        statusEl.textContent = 'the chamber opens today at ' + fmtTime(sessions[i].start) + '.';
        return;
      }
    }
    statusEl.textContent = 'the chamber has closed for today. Next session: ' + findNextSlot() + '.';
  })();

  /* ============================================================
     BMI calculator
     ============================================================ */
  function setFieldError(input, errorEl, bad) {
    if (errorEl) errorEl.hidden = !bad;
    if (input) input.classList.toggle('invalid', bad);
    return !bad;
  }
  var bmiForm = $('bmiForm');
  if (bmiForm) {
    bmiForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var hEl = $('bmiHeight'), wEl = $('bmiWeight');
      var h = parseFloat(hEl.value), w = parseFloat(wEl.value);
      var okH = setFieldError(hEl, $('bmiHeightError'), !(h >= 100 && h <= 250));
      var okW = setFieldError(wEl, $('bmiWeightError'), !(w >= 20 && w <= 400));
      if (!okH || !okW) return;
      var m = h / 100;
      var bmi = w / (m * m);
      var bmiRounded = Math.round(bmi * 10) / 10;
      var cat, cls, advice;
      if (bmi < 18.5) {
        cat = 'Underweight'; cls = 'warn';
        advice = 'Your BMI is below the healthy range. Gaining weight safely matters for heart strength too — book a consultation for a nutrition and screening plan.';
      } else if (bmi < 25) {
        cat = 'Healthy range'; cls = 'good';
        advice = 'Your BMI is in the healthy range. Keep it there with daily movement and regular blood-pressure and cholesterol checks.';
      } else if (bmi < 30) {
        cat = 'Overweight'; cls = 'warn';
        advice = 'Your BMI is above the healthy range, which raises heart risk over time. Losing even 5% of your weight measurably helps — a consultation can set a safe target.';
      } else {
        cat = 'Obese'; cls = 'bad';
        advice = 'Your BMI is in the obese range, a major risk factor for heart disease and diabetes. Please book a consultation — a structured, supervised plan works far better than crash diets.';
      }
      var lo = Math.round(18.5 * m * m);
      var hi = Math.round(24.9 * m * m);
      $('bmiValue').textContent = 'Your BMI is ' + bmiRounded.toFixed(1);
      var badge = $('bmiBadge');
      badge.textContent = cat;
      badge.className = 'result-badge ' + cls;
      $('bmiText').textContent = advice + ' For your height, a healthy weight is roughly ' + lo + '–' + hi + ' kg.';
      var pct = Math.max(0, Math.min(100, (bmi - 15) / 25 * 100));
      $('bmiMarker').style.left = pct + '%';
      $('bmiResult').hidden = false;
    });
  }

  /* ============================================================
     Heart risk estimator (simplified Framingham-style points)
     ============================================================ */
  var riskForm = $('riskForm');
  if (riskForm) {
    riskForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var ageEl = $('riskAge'), tcEl = $('riskTc'), hdlEl = $('riskHdl'), sbpEl = $('riskSbp');
      var age = parseInt(ageEl.value, 10), tc = parseInt(tcEl.value, 10),
          hdl = parseInt(hdlEl.value, 10), sbp = parseInt(sbpEl.value, 10);
      var ok = true;
      ok = setFieldError(ageEl, $('riskAgeError'), !(age >= 30 && age <= 79)) && ok;
      ok = setFieldError(tcEl, $('riskTcError'), !(tc >= 100 && tc <= 400)) && ok;
      ok = setFieldError(hdlEl, $('riskHdlError'), !(hdl >= 15 && hdl <= 120)) && ok;
      ok = setFieldError(sbpEl, $('riskSbpError'), !(sbp >= 80 && sbp <= 260)) && ok;
      if (!ok) return;
      var female = $('riskSex').value === 'female';
      var pts = 0;
      // age points
      if (female) pts += age < 35 ? -2 : age < 45 ? 1 : age < 55 ? 4 : age < 65 ? 7 : age < 75 ? 10 : 12;
      else pts += age < 35 ? 0 : age < 45 ? 2 : age < 55 ? 5 : age < 65 ? 8 : age < 75 ? 11 : 13;
      // total cholesterol
      pts += tc < 160 ? 0 : tc < 200 ? 2 : tc < 240 ? 4 : tc < 280 ? 6 : 8;
      // HDL
      pts += hdl >= 60 ? -1 : hdl >= 50 ? 0 : hdl >= 40 ? 1 : 2;
      // systolic BP (+1 if treated)
      pts += sbp < 120 ? 0 : sbp < 130 ? 1 : sbp < 140 ? 2 : sbp < 160 ? 3 : 4;
      if ($('riskBpMeds').checked) pts += 1;
      if ($('riskSmoker').checked) pts += 4;
      if ($('riskDiabetes').checked) pts += 3;
      var range, cat, cls, advice;
      if (pts <= 2) {
        range = 'under 5%'; cat = 'Low risk'; cls = 'good';
        advice = 'Your estimated 10-year risk is low. Keep up the habits that protect your heart and re-check your numbers every year.';
      } else if (pts <= 6) {
        range = 'about 5–10%'; cat = 'Low–moderate risk'; cls = 'good';
        advice = 'Your risk is low to moderate. Small improvements — cholesterol, pressure, activity — can keep it low. A yearly check-up is a good rhythm.';
      } else if (pts <= 10) {
        range = 'about 10–20%'; cat = 'Moderate risk'; cls = 'warn';
        advice = 'Your risk is moderate. This is the stage where treatment works best — book a consultation to build a control plan for your pressure and cholesterol.';
      } else if (pts <= 14) {
        range = 'about 20–30%'; cat = 'High risk'; cls = 'bad';
        advice = 'Your estimated risk is high. Please do not wait for symptoms — book a consultation soon for a full cardiac work-up.';
      } else {
        range = 'over 30%'; cat = 'Very high risk'; cls = 'bad';
        advice = 'Your estimated risk is very high. We strongly recommend a consultation as soon as possible, and urgent care immediately if you have chest pain or breathlessness.';
      }
      $('riskValue').textContent = '10-year risk: ' + range;
      var badge = $('riskBadge');
      badge.textContent = cat;
      badge.className = 'result-badge ' + cls;
      $('riskText').textContent = advice + ' This is a simplified estimate based on the numbers you entered, not a diagnosis.';
      $('riskResult').hidden = false;
    });
  }

  /* ============================================================
     Testimonials carousel
     ============================================================ */
  (function carousel() {
    var track = $('carouselTrack');
    if (!track) return;
    var slides = track.children.length;
    var dotsWrap = $('carouselDots');
    var idx = 0, timer = null;
    var dots = [];
    for (var i = 0; i < slides; i++) {
      var d = document.createElement('button');
      d.className = 'carousel-dot';
      d.setAttribute('aria-label', 'Show patient story ' + (i + 1));
      (function (n) { d.addEventListener('click', function () { go(n); restart(); }); })(i);
      dotsWrap.appendChild(d);
      dots.push(d);
    }
    function go(n) {
      idx = (n + slides) % slides;
      track.style.transform = 'translateX(-' + idx * 100 + '%)';
      dots.forEach(function (dot, j) { dot.classList.toggle('active', j === idx); });
    }
    function restart() {
      window.clearInterval(timer);
      timer = window.setInterval(function () { go(idx + 1); }, 6000);
    }
    $('carouselPrev').addEventListener('click', function () { go(idx - 1); restart(); });
    $('carouselNext').addEventListener('click', function () { go(idx + 1); restart(); });
    var wrap = $('testimonialCarousel');
    wrap.addEventListener('mouseenter', function () { window.clearInterval(timer); });
    wrap.addEventListener('mouseleave', restart);
    go(0); restart();
  })();

  /* ============================================================
     FAQ accordion
     ============================================================ */
  document.querySelectorAll('.faq-item').forEach(function (item) {
    var q = item.querySelector('.faq-q');
    var a = item.querySelector('.faq-a');
    q.addEventListener('click', function () {
      var isOpen = item.classList.contains('open');
      document.querySelectorAll('.faq-item.open').forEach(function (other) {
        other.classList.remove('open');
        other.querySelector('.faq-a').hidden = true;
        other.querySelector('.faq-q').setAttribute('aria-expanded', 'false');
      });
      if (!isOpen) {
        item.classList.add('open');
        a.hidden = false;
        q.setAttribute('aria-expanded', 'true');
      }
    });
  });

  /* ============================================================
     Booking
     ============================================================ */
  var bkForm = $('bookingForm');
  if (bkForm) {
    var serviceSel = $('bkService');
    var dateInput = $('bkDate');
    var slotGrid = $('slotGrid');
    var slotMsg = $('slotMessage');
    var selectedSlot = null;

    function localISO(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
    function parseISO(v) {
      var p = v.split('-');
      return new Date(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10));
    }
    var today = new Date();
    var maxDate = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 30);
    dateInput.min = localISO(today);
    dateInput.max = localISO(maxDate);

    function defaultDate() {
      var now = new Date();
      for (var add = 0; add < 8; add++) {
        var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + add);
        var free = slotsFor(d, now).some(function (s) { return !s.booked; });
        if (free) return d;
      }
      return now;
    }
    dateInput.value = localISO(defaultDate());

    function serviceName() {
      var opt = serviceSel.options[serviceSel.selectedIndex];
      return opt.textContent.split(' — ')[0];
    }
    function updateSummary() {
      $('sumService').textContent = serviceName();
      $('sumFee').textContent = serviceSel.options[serviceSel.selectedIndex].getAttribute('data-fee');
      if (dateInput.value) {
        var d = parseISO(dateInput.value);
        $('sumDate').textContent = friendlyDate(d, new Date()) + ' (' + dateKey(d) + ')';
      }
      $('sumTime').textContent = selectedSlot ? selectedSlot.label : 'Not chosen yet';
    }
    function renderSlots() {
      selectedSlot = null;
      slotGrid.innerHTML = '';
      $('bkSlotError').hidden = true;
      if (!dateInput.value) { slotMsg.textContent = 'Choose a date to see available slots.'; updateSummary(); return; }
      var d = parseISO(dateInput.value);
      if (d.getDay() === 5) {
        slotMsg.textContent = 'The chamber is closed on Fridays. Please choose another day.';
        updateSummary();
        return;
      }
      var slots = slotsFor(d, new Date());
      if (!slots.length) {
        slotMsg.textContent = 'No slots left on this day — please try the next chamber day.';
        updateSummary();
        return;
      }
      slotMsg.textContent = slots.filter(function (s) { return !s.booked; }).length + ' slots available on this day.';
      slots.forEach(function (s) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'slot-btn' + (s.booked ? ' booked' : '');
        b.textContent = s.label;
        if (s.booked) {
          b.disabled = true;
          b.title = 'Already booked';
        } else {
          b.addEventListener('click', function () {
            slotGrid.querySelectorAll('.slot-btn.selected').forEach(function (x) { x.classList.remove('selected'); });
            b.classList.add('selected');
            selectedSlot = s;
            $('bkSlotError').hidden = true;
            updateSummary();
          });
        }
        slotGrid.appendChild(b);
      });
      updateSummary();
    }
    serviceSel.addEventListener('change', updateSummary);
    dateInput.addEventListener('change', function () {
      setFieldError(dateInput, $('bkDateError'), false);
      renderSlots();
    });
    renderSlots();

    document.querySelectorAll('[data-book-service]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        serviceSel.value = btn.getAttribute('data-book-service');
        updateSummary();
        document.getElementById('book').scrollIntoView({ behavior: 'smooth' });
        showToast(serviceName() + ' selected — now pick your slot.');
      });
    });

    bkForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var nameEl = $('bkName'), phoneEl = $('bkPhone');
      var name = nameEl.value.trim();
      var phone = phoneEl.value.replace(/[\s-]/g, '');
      var ok = true;
      ok = setFieldError(nameEl, $('bkNameError'), name.length < 3) && ok;
      ok = setFieldError(phoneEl, $('bkPhoneError'), !/^(\+880|880|0)1[3-9]\d{8}$/.test(phone)) && ok;
      var dateOk = !!dateInput.value;
      if (dateOk) {
        var d = parseISO(dateInput.value);
        dateOk = d.getDay() !== 5 && d >= new Date(today.getFullYear(), today.getMonth(), today.getDate()) && d <= maxDate;
      }
      ok = setFieldError(dateInput, $('bkDateError'), !dateOk) && ok;
      var slotOk = !!selectedSlot;
      $('bkSlotError').hidden = slotOk;
      if (!slotOk) ok = false;
      if (!ok) {
        var firstBad = bkForm.querySelector('.invalid') || $('bkSlotError');
        if (firstBad && firstBad.scrollIntoView) firstBad.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      var ref = 'HC-';
      var alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
      for (var i = 0; i < 6; i++) ref += alphabet.charAt(Math.floor(Math.random() * alphabet.length));
      var whenText = friendlyDate(parseISO(dateInput.value), new Date()) + ', ' + selectedSlot.label;
      $('bkReference').textContent = ref;
      $('okName').textContent = name;
      $('okService').textContent = serviceName();
      $('okWhen').textContent = whenText;
      var msg = 'Hello Heart Care Clinic, I have booked an appointment with Dr. Amelia Hart.\n' +
        'Reference: ' + ref + '\nPatient: ' + name + '\nService: ' + serviceName() + '\nWhen: ' + whenText;
      $('whatsAppBtn').href = 'https://wa.me/' + CLINIC_WHATSAPP + '?text=' + encodeURIComponent(msg);
      $('emailBtn').href = 'mailto:' + CLINIC_EMAIL + '?subject=' + encodeURIComponent('Appointment ' + ref) +
        '&body=' + encodeURIComponent(msg);
      $('summaryCard').hidden = true;
      var success = $('successCard');
      success.hidden = false;
      success.scrollIntoView({ behavior: 'smooth', block: 'center' });
      showToast('Booking confirmed — reference ' + ref);
    });

    $('copyRefBtn').addEventListener('click', function () {
      var ref = $('bkReference').textContent;
      function done() { showToast('Reference copied: ' + ref); }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(ref).then(done, function () { showToast('Reference: ' + ref); });
      } else {
        showToast('Reference: ' + ref);
      }
    });
    $('bookAnotherBtn').addEventListener('click', function () {
      $('successCard').hidden = true;
      $('summaryCard').hidden = false;
      bkForm.reset();
      dateInput.value = localISO(defaultDate());
      renderSlots();
      document.getElementById('book').scrollIntoView({ behavior: 'smooth' });
    });
  }
})();
