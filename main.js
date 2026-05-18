gsap.registerPlugin(ScrollTrigger);

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ────────────────────────────────────────────────────────────────
// 1. Hero entrance timeline (clip-mask + parallax depth)
// ────────────────────────────────────────────────────────────────
const heroTl = gsap.timeline({ defaults: { ease: "expo.out" } });
heroTl
  .from(".hero-el", { opacity: 0, y: 24, duration: 1, stagger: 0.13, ease: "power3.out" })
  .from(".hero-word", {
    opacity: 0,
    yPercent: 110,
    skewY: 4,
    duration: 1.4,
    stagger: 0.10
  }, "-=1.1");

// ────────────────────────────────────────────────────────────────
// 2. Hero scale + blur + fade on scroll (Apple pin effect)
// ────────────────────────────────────────────────────────────────
if (!prefersReducedMotion) {
  gsap.to("#hero .relative.z-10", {
    scale: 0.92,
    filter: "blur(6px)",
    opacity: 0.4,
    ease: "none",
    scrollTrigger: {
      trigger: "#hero",
      start: "top top",
      end: "bottom top",
      scrub: 0.6
    }
  });
}

// ────────────────────────────────────────────────────────────────
// 3. Scroll reveal · Intersection Observer
// ────────────────────────────────────────────────────────────────
(() => {
  const ioReveal = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      ioReveal.unobserve(entry.target);
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -60px 0px' });

  const ioStagger = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      Array.from(entry.target.children).forEach((child, i) => {
        setTimeout(() => child.classList.add('is-visible'), i * 130);
      });
      ioStagger.unobserve(entry.target);
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });

  document.querySelectorAll('.reveal').forEach(el => ioReveal.observe(el));
  // Skip .reveal-stagger inside sections that GSAP handles (17 below) to avoid double-animation
  const GSAP_HANDLED = new Set(['asg', 'ecodesign', 'kpis', 'dana']);
  document.querySelectorAll('.reveal-stagger').forEach(el => {
    const section = el.closest('section');
    if (section && GSAP_HANDLED.has(section.id) && !prefersReducedMotion) return;
    ioStagger.observe(el);
  });
})();

// ────────────────────────────────────────────────────────────────
// 4. Animated number counters (Spanish locale) + punch on done
// ────────────────────────────────────────────────────────────────
function formatNumber(value, decimals) {
  if (decimals > 0) {
    return value.toFixed(decimals).replace(".", ",");
  }
  return Math.floor(value).toLocaleString("es-ES");
}

gsap.utils.toArray(".counter").forEach(el => {
  const target = parseFloat(el.dataset.target);
  const decimals = parseInt(el.dataset.decimals || "0", 10);
  const obj = { val: 0 };

  gsap.to(obj, {
    val: target,
    duration: 2.4,
    ease: "power3.out",
    scrollTrigger: {
      trigger: el,
      start: "top 85%",
      toggleActions: "play none none reset"
    },
    onUpdate: () => {
      el.textContent = formatNumber(obj.val, decimals);
    },
    onComplete: () => {
      el.classList.add("is-done");
      setTimeout(() => el.classList.remove("is-done"), 700);
    }
  });
});

// ────────────────────────────────────────────────────────────────
// 5. KPI ring stroke animation
// ────────────────────────────────────────────────────────────────
gsap.utils.toArray(".kpi-ring-anim").forEach(ring => {
  const target = parseFloat(ring.dataset.target);
  const circumference = parseFloat(ring.dataset.circumference);
  const targetOffset = circumference * (1 - target / 100);

  gsap.to(ring, {
    strokeDashoffset: targetOffset,
    duration: 2.4,
    ease: "power3.out",
    scrollTrigger: {
      trigger: ring,
      start: "top 85%",
      toggleActions: "play none none reset"
    }
  });
});

// ────────────────────────────────────────────────────────────────
// 6. Timeline progress line + active dot pulse
// ────────────────────────────────────────────────────────────────
gsap.to("#timeline-fill", {
  scaleY: 1,
  ease: "none",
  scrollTrigger: {
    trigger: "#timeline",
    start: "top 70%",
    end: "bottom 60%",
    scrub: 0.6
  }
});

// Highlight the timeline dot closest to the center of the viewport
(() => {
  const items = document.querySelectorAll("#timeline .timeline-item");
  if (!items.length) return;

  const dots = Array.from(items).map(it => it.querySelector(".timeline-dot"));

  ScrollTrigger.create({
    trigger: "#timeline",
    start: "top 80%",
    end: "bottom 30%",
    onUpdate: () => {
      const center = window.innerHeight / 2;
      let closestIdx = -1;
      let closestDist = Infinity;
      items.forEach((it, i) => {
        const rect = it.getBoundingClientRect();
        const mid = rect.top + rect.height / 2;
        const dist = Math.abs(mid - center);
        if (dist < closestDist) {
          closestDist = dist;
          closestIdx = i;
        }
      });
      dots.forEach((d, i) => {
        if (!d) return;
        d.classList.toggle("is-active", i === closestIdx && closestDist < 240);
      });
    },
    onLeave:    () => dots.forEach(d => d && d.classList.remove("is-active")),
    onLeaveBack:() => dots.forEach(d => d && d.classList.remove("is-active"))
  });
})();

// ────────────────────────────────────────────────────────────────
// 7. Card tilt on mousemove (GPU-accelerated)
// ────────────────────────────────────────────────────────────────
const tiltCards = document.querySelectorAll(".tilt");
const MAX_TILT = 6;

tiltCards.forEach(card => {
  let frame = null;

  card.addEventListener("mousemove", (e) => {
    if (frame) cancelAnimationFrame(frame);
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const rx = ((y - cy) / cy) * -MAX_TILT;
    const ry = ((x - cx) / cx) * MAX_TILT;

    frame = requestAnimationFrame(() => {
      card.style.transform =
        `perspective(1200px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-4px)`;
    });
  });

  card.addEventListener("mouseleave", () => {
    if (frame) cancelAnimationFrame(frame);
    card.style.transform =
      `perspective(1200px) rotateX(0deg) rotateY(0deg) translateY(0)`;
  });
});

// ────────────────────────────────────────────────────────────────
// 8. Ambient orb drift (slow continuous motion)
// ────────────────────────────────────────────────────────────────
gsap.utils.toArray(".orb").forEach((orb, i) => {
  gsap.to(orb, {
    x: (i % 2 === 0 ? 1 : -1) * (40 + (i * 5)),
    y: (i % 3 === 0 ? -1 : 1) * (30 + (i * 4)),
    duration: 18 + i * 2,
    repeat: -1,
    yoyo: true,
    ease: "sine.inOut"
  });
});

// ────────────────────────────────────────────────────────────────
// 9. Hero word parallax on scroll (kept · gentle)
// ────────────────────────────────────────────────────────────────
gsap.to("#hero .hero-word", {
  yPercent: -22,
  ease: "none",
  scrollTrigger: {
    trigger: "#hero",
    start: "top top",
    end: "bottom top",
    scrub: 0.8
  }
});

// ────────────────────────────────────────────────────────────────
// 10. Team list stagger on view
// ────────────────────────────────────────────────────────────────
gsap.from(".team-list > div", {
  opacity: 0,
  x: -20,
  duration: 0.8,
  stagger: 0.12,
  ease: "power3.out",
  scrollTrigger: {
    trigger: ".team-list",
    start: "top 85%"
  }
});

// ────────────────────────────────────────────────────────────────
// 11. Navigation · always-visible + active link highlight by scroll position
// ────────────────────────────────────────────────────────────────
(() => {
  const nav      = document.getElementById('main-nav');
  const navInner = nav.querySelector('.nav-inner');
  const navLinks = nav.querySelectorAll('.nav-link');

  const sections = [];
  navLinks.forEach(a => {
    const id = a.getAttribute('href').slice(1);
    const el = document.getElementById(id);
    if (el) sections.push({ id, a, el });
  });

  let activeId = null;
  const activateLink = (id) => {
    if (id === activeId) return;
    activeId = id;
    navLinks.forEach(a => a.classList.remove('active'));
    const found = sections.find(s => s.id === id);
    if (found) found.a.classList.add('active');
  };

  // Pick the section whose top is closest above a fixed offset line
  // (just below the floating nav). The last section whose top has crossed
  // that line is the current one.
  const ANCHOR_OFFSET = 120;
  const updateActive = () => {
    let current = null;
    for (const s of sections) {
      const top = s.el.getBoundingClientRect().top;
      if (top - ANCHOR_OFFSET <= 0) current = s.id;
      else break;
    }
    if (current) activateLink(current);
    else {
      activeId = null;
      navLinks.forEach(a => a.classList.remove('active'));
    }
  };

  let ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      navInner.classList.toggle('scrolled', window.scrollY > 20);
      updateActive();
      ticking = false;
    });
  }, { passive: true });

  // Initial state
  navInner.classList.toggle('scrolled', window.scrollY > 20);
  updateActive();
})();

// ────────────────────────────────────────────────────────────────
// 12. Scroll progress bar (top of viewport)
// ────────────────────────────────────────────────────────────────
(() => {
  const bar = document.getElementById('scroll-progress-bar');
  if (!bar) return;
  let ticking = false;

  const update = () => {
    const h = document.documentElement;
    const max = h.scrollHeight - h.clientHeight;
    const pct = max > 0 ? (h.scrollTop / max) * 100 : 0;
    bar.style.width = pct + '%';
    ticking = false;
  };

  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  }, { passive: true });

  update();
})();

// ────────────────────────────────────────────────────────────────
// 13. Cursor ambient glow (follows mouse · disabled on touch / mobile)
// ────────────────────────────────────────────────────────────────
(() => {
  const glow = document.getElementById('cursor-glow');
  if (!glow || prefersReducedMotion) return;
  if (window.matchMedia('(hover: none)').matches) return;

  let targetX = window.innerWidth / 2;
  let targetY = window.innerHeight / 2;
  let curX = targetX;
  let curY = targetY;
  let raf = null;

  const tick = () => {
    const dx = targetX - curX;
    const dy = targetY - curY;
    if (Math.abs(dx) < 0.3 && Math.abs(dy) < 0.3) {
      raf = null;
      return;
    }
    curX += dx * 0.12;
    curY += dy * 0.12;
    glow.style.transform = `translate(${curX}px, ${curY}px) translate(-50%, -50%)`;
    raf = requestAnimationFrame(tick);
  };

  window.addEventListener('mousemove', (e) => {
    targetX = e.clientX;
    targetY = e.clientY;
    if (!glow.classList.contains('is-active')) {
      glow.classList.add('is-active');
    }
    if (!raf) raf = requestAnimationFrame(tick);
  }, { passive: true });

  window.addEventListener('mouseleave', () => {
    glow.classList.remove('is-active');
  });
})();

// ────────────────────────────────────────────────────────────────
// 14. Magnetic effect on .magnetic elements (nav links + CTA)
// ────────────────────────────────────────────────────────────────
(() => {
  if (prefersReducedMotion) return;
  if (window.matchMedia('(hover: none)').matches) return;

  const elements = document.querySelectorAll('.magnetic');
  const STRENGTH = 0.28;
  const RADIUS = 80;

  elements.forEach(el => {
    let frame = null;

    el.addEventListener('mousemove', (e) => {
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy);
      const factor = Math.max(0, 1 - dist / (RADIUS + rect.width));

      if (frame) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        el.style.transform = `translate(${dx * STRENGTH * factor}px, ${dy * STRENGTH * factor}px)`;
      });
    });

    el.addEventListener('mouseleave', () => {
      if (frame) cancelAnimationFrame(frame);
      el.style.transform = 'translate(0, 0)';
    });
  });
})();

// ────────────────────────────────────────────────────────────────
// 15. Image scroll-zoom (product cards + DANA documentary image)
// ────────────────────────────────────────────────────────────────
(() => {
  if (prefersReducedMotion) return;
  const wraps = document.querySelectorAll('[data-zoom]');
  wraps.forEach(wrap => {
    const img = wrap.querySelector('img');
    if (!img) return;
    gsap.fromTo(img,
      { scale: 1.18, y: -10 },
      {
        scale: 1.0,
        y: 0,
        ease: "none",
        scrollTrigger: {
          trigger: wrap,
          start: "top 95%",
          end: "bottom 20%",
          scrub: 0.8
        }
      }
    );
  });
})();

// ────────────────────────────────────────────────────────────────
// 16. Section heading entrance (h-section gets a vertical clip reveal)
// ────────────────────────────────────────────────────────────────
(() => {
  if (prefersReducedMotion) return;
  const headings = document.querySelectorAll('.h-section, .h-display');
  headings.forEach(h => {
    if (h.closest('#hero')) return;
    gsap.from(h, {
      opacity: 0,
      y: 36,
      duration: 1.1,
      ease: "expo.out",
      scrollTrigger: {
        trigger: h,
        start: "top 88%",
        toggleActions: "play none none reset"
      }
    });
  });
})();

// ────────────────────────────────────────────────────────────────
// 17. Cards · 3D rise entrance (uses fromTo so it overrides CSS reveal-stagger)
// ────────────────────────────────────────────────────────────────
(() => {
  if (prefersReducedMotion) return;
  const groups = [
    "#asg .reveal-stagger",
    "#ecodesign .reveal-stagger",
    "#kpis .reveal-stagger",
    "#dana .reveal-stagger"
  ];
  groups.forEach(sel => {
    const parent = document.querySelector(sel);
    if (!parent) return;
    const children = parent.children;
    gsap.fromTo(children,
      {
        opacity: 0,
        y: 60,
        rotateX: 10,
        scale: 0.96,
        transformOrigin: "50% 100%",
        transformPerspective: 1200
      },
      {
        opacity: 1,
        y: 0,
        rotateX: 0,
        scale: 1,
        duration: 1.1,
        stagger: 0.14,
        ease: "expo.out",
        clearProps: "transform",
        scrollTrigger: {
          trigger: parent,
          start: "top 80%",
          toggleActions: "play none none reset"
        }
      }
    );
  });
})();
