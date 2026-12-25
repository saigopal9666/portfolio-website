// =========================================================================
// Sai Gopal Mayur Malladi — Apple-Style 3D Lakehouse Scrollytelling Engine
// Combines real-time Three.js 3D hardware explosion + synced Studio 3D renders
// =========================================================================

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const state = {
  scrollProgress: 0,
  targetProgress: 0,
  mouseX: 0,
  mouseY: 0,
  smoothMouseX: 0,
  smoothMouseY: 0,
  activeBeat: 0
};

// -------------------------
// Navigation & Mobile Menu
// -------------------------
function initNavigation() {
  const nav = $('#top-nav');
  const toggle = $('#nav-toggle');
  const mobileMenu = $('#mobile-menu');

  const onScrollNav = () => {
    if (!nav) return;
    nav.classList.toggle('is-scrolled', window.scrollY > 24);
  };
  window.addEventListener('scroll', onScrollNav, { passive: true });
  onScrollNav();

  if (toggle && mobileMenu) {
    const closeMenu = () => {
      mobileMenu.classList.remove('is-open');
      mobileMenu.setAttribute('aria-hidden', 'true');
      toggle.setAttribute('aria-expanded', 'false');
    };

    toggle.addEventListener('click', () => {
      const opening = !mobileMenu.classList.contains('is-open');
      mobileMenu.classList.toggle('is-open', opening);
      mobileMenu.setAttribute('aria-hidden', String(!opening));
      toggle.setAttribute('aria-expanded', String(opening));
    });

    $$('.mobile-link', mobileMenu).forEach((link) => {
      link.addEventListener('click', closeMenu);
    });
  }
}

// -------------------------
// Scroll Progress & Beat Sync
// -------------------------
function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function bandWeight(p, inStart, fullStart, fullEnd, outEnd) {
  if (p <= inStart || p >= outEnd) return 0;
  if (p >= fullStart && p <= fullEnd) return 1;
  if (p < fullStart) return (p - inStart) / Math.max(0.0001, fullStart - inStart);
  return 1 - (p - fullEnd) / Math.max(0.0001, outEnd - fullEnd);
}

function computeStageProgress() {
  const stage = $('#overview');
  if (!stage) return 0;
  const rect = stage.getBoundingClientRect();
  const maxScroll = Math.max(1, stage.offsetHeight - window.innerHeight);
  return clamp01(-rect.top / maxScroll);
}

function updateStudioLayers(p, tiltX, tiltY) {
  const assembled = $('#layer-assembled');
  const rings = $('#layer-rings');
  const exploded = $('#layer-exploded');
  const semantic = $('#layer-semantic');

  // Smooth non-overlapping 4-phase studio morph matching the exploded Lakehouse story
  const w0 = clamp01(1 - (p - 0.12) / 0.14);
  const w1 = bandWeight(p, 0.13, 0.24, 0.36, 0.45);
  const w2 = bandWeight(p, 0.40, 0.49, 0.67, 0.74);
  const w3 = bandWeight(p, 0.70, 0.76, 0.83, 0.875);
  const w4 = p > 0.87 ? clamp01((p - 0.87) / 0.08) * 0.94 : 0;

  if (assembled) {
    const finalScale = w4 > 0 ? 0.94 + w4 * 0.04 : 1 + p * 0.08;
    const shiftX = w4 > 0 ? (1 - w4) * 6 : -p * 18;
    assembled.style.opacity = String(Math.max(w0, w4));
    assembled.style.transform = `translate3d(${shiftX + tiltX * 14}px, ${tiltY * 10}px, 0) scale(${finalScale}) rotateY(${tiltX * 5}deg)`;
  }

  if (rings) {
    rings.style.opacity = String(w1);
    const scale = 0.92 + w1 * 0.1;
    rings.style.transform = `translate3d(${(1 - w1) * 28 + tiltX * 18}px, ${tiltY * 12}px, 0) scale(${scale}) rotateY(${tiltX * 6}deg)`;
  }

  if (exploded) {
    exploded.style.opacity = String(w2);
    const scale = 0.90 + Math.sin(clamp01((p - 0.42) / 0.34) * Math.PI) * 0.14;
    exploded.style.transform = `translate3d(${tiltX * 22}px, ${tiltY * 14}px, 0) scale(${scale}) rotateY(${tiltX * 4}deg) rotateX(${-tiltY * 3}deg)`;
  }

  if (semantic) {
    semantic.style.opacity = String(w3);
    const scale = 0.92 + w3 * 0.08;
    semantic.style.transform = `translate3d(${(w3 - 1) * 24 + tiltX * 16}px, ${tiltY * 12}px, 0) scale(${scale}) rotateY(${tiltX * 5}deg)`;
  }
}

function updateStoryBeats(p) {
  const beats = $$('.story-beat');
  const dots = $$('.chapter-dot');
  const scrollCue = $('#scroll-cue');

  let active = 0;
  if (p >= 0.87) active = 4;
  else if (p >= 0.70) active = 3;
  else if (p >= 0.44) active = 2;
  else if (p >= 0.18) active = 1;
  else active = 0;

  if (state.activeBeat !== active) {
    state.activeBeat = active;
    beats.forEach((el, idx) => el.classList.toggle('is-active', idx === active));
    dots.forEach((el, idx) => el.classList.toggle('is-active', idx === active));
  }

  if (scrollCue) {
    scrollCue.style.opacity = p > 0.07 ? '0' : '1';
  }
}

// -------------------------
// Real-time Three.js 3D Core & Particle Field
// (Graceful 2D optical fallback if CDN unavailable)
// -------------------------
async function initThreeCore() {
  const canvas = $('#lakehouse-webgl');
  if (!canvas) return null;

  try {
    const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js');

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 0, window.innerWidth < 768 ? 14.5 : 10.5);

    // Subtle luxury studio rim lights
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.4);
    keyLight.position.set(4, 6, 6);
    scene.add(keyLight);

    const blueRim = new THREE.PointLight(0x0071e3, 4.5, 22);
    blueRim.position.set(-5, 2, 4);
    scene.add(blueRim);

    const copperRim = new THREE.PointLight(0xd97706, 3.2, 20);
    copperRim.position.set(5, -3, 3);
    scene.add(copperRim);

    // Metallic Lakehouse 3D procedural rings framing the studio visuals
    const coreGroup = new THREE.Group();
    scene.add(coreGroup);

    const obsidianMat = new THREE.MeshStandardMaterial({
      color: 0x16181d,
      metalness: 0.88,
      roughness: 0.25
    });

    const copperMat = new THREE.MeshStandardMaterial({
      color: 0xc87544,
      metalness: 0.92,
      roughness: 0.22
    });

    const glassBlueMat = new THREE.MeshStandardMaterial({
      color: 0x0071e3,
      emissive: 0x003377,
      emissiveIntensity: 0.65,
      metalness: 0.55,
      roughness: 0.15,
      transparent: true,
      opacity: 0.58
    });

    const ringOuterLeft = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.045, 20, 96), obsidianMat);
    const ringOuterRight = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.045, 20, 96), obsidianMat);
    const ringCopper = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.032, 16, 84), copperMat);
    const ringBlue = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.024, 16, 84), glassBlueMat);

    coreGroup.add(ringOuterLeft, ringOuterRight, ringCopper, ringBlue);

    // Floating precision micro-bolts & telemetry motes
    const boltGroup = new THREE.Group();
    const boltGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.16, 8);
    const bolts = [];
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(boltGeo, i % 2 === 0 ? copperMat : obsidianMat);
      const angle = (i / 12) * Math.PI * 2;
      m.userData = { angle, baseR: 2.35, zOff: (i % 3 - 1) * 0.45 };
      m.position.set(Math.cos(angle) * 2.35, Math.sin(angle) * 2.35, m.userData.zOff);
      m.rotation.z = angle;
      boltGroup.add(m);
      bolts.push(m);
    }
    coreGroup.add(boltGroup);

    // Subtle spatial particle field (Azure & white pinpoints)
    const particleCount = 260;
    const pGeo = new THREE.BufferGeometry();
    const pPos = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 18;
      pPos[i * 3 + 1] = (Math.random() - 0.5) * 11;
      pPos[i * 3 + 2] = (Math.random() - 0.5) * 9 - 2;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0x3b9eff,
      size: 0.032,
      transparent: true,
      opacity: 0.42
    });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.position.z = window.innerWidth < 768 ? 14.5 : 10.5;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    return {
      update(p, mx, my, time) {
        // Explosion curve peaks at 58% scroll, reassembles smoothly at 95%
        const explodeFactor = Math.sin(clamp01((p - 0.08) / 0.86) * Math.PI);
        const spread = explodeFactor * 3.1;

        ringOuterLeft.position.x = -spread;
        ringOuterRight.position.x = spread;
        ringCopper.position.z = explodeFactor * 1.1;
        ringBlue.position.z = -explodeFactor * 0.9;

        ringOuterLeft.rotation.y = time * 0.25 + p * 3.4;
        ringOuterRight.rotation.y = -time * 0.25 - p * 3.4;
        ringCopper.rotation.x = Math.PI / 2 + Math.sin(time * 0.5) * 0.18 + p * 2;
        ringBlue.rotation.y = time * 0.18 - p * 2.5;

        bolts.forEach((b) => {
          const r = b.userData.baseR + explodeFactor * 1.75;
          const a = b.userData.angle + time * 0.08 + p * 1.5;
          b.position.x = Math.cos(a) * r;
          b.position.y = Math.sin(a) * r;
          b.position.z = b.userData.zOff * (1 + explodeFactor * 2.2);
          b.rotation.x += 0.008;
        });

        // Subtle cursor tilt & stage scaling
        coreGroup.rotation.y = mx * 0.35;
        coreGroup.rotation.x = -my * 0.24;
        coreGroup.position.x = window.innerWidth > 768 ? (1 - clamp01(p * 3.2)) * 1.6 : 0;
        coreGroup.position.y = window.innerWidth <= 768 ? 1.15 : 0;

        particles.rotation.y = time * 0.02 + mx * 0.08;
        particles.rotation.x = my * 0.05;

        renderer.render(scene, camera);
      }
    };
  } catch {
    return null;
  }
}

// -------------------------
// Smooth Animation Loop + Scrub Dots
// -------------------------
function initScrollyLoop(threeRigPromise) {
  let threeRig = null;
  threeRigPromise.then((rig) => {
    threeRig = rig;
  });

  window.addEventListener('pointermove', (e) => {
    state.mouseX = (e.clientX / window.innerWidth) * 2 - 1;
    state.mouseY = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  // Clickable chapter scrub dots
  $$('.chapter-dot').forEach((dot) => {
    dot.addEventListener('click', () => {
      const targetFrac = Number(dot.dataset.scrollTarget || 0);
      const stage = $('#overview');
      if (!stage) return;
      const top = stage.offsetTop + targetFrac * (stage.offsetHeight - window.innerHeight);
      window.scrollTo({ top, behavior: 'smooth' });
    });
  });

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const start = performance.now();

  const tick = (now) => {
    const t = (now - start) * 0.001;
    state.targetProgress = computeStageProgress();

    const lerpRate = reduceMotion ? 1 : 0.1;
    state.scrollProgress += (state.targetProgress - state.scrollProgress) * lerpRate;
    state.smoothMouseX += (state.mouseX - state.smoothMouseX) * 0.08;
    state.smoothMouseY += (state.mouseY - state.smoothMouseY) * 0.08;

    updateStudioLayers(state.scrollProgress, state.smoothMouseX, state.smoothMouseY);
    updateStoryBeats(state.scrollProgress);

    if (threeRig) {
      threeRig.update(state.scrollProgress, state.smoothMouseX, state.smoothMouseY, t);
    }

    requestAnimationFrame(tick);
  };

  requestAnimationFrame(tick);
}

// -------------------------
// Scroll Reveal Observer (Lower Splits & Specs)
// -------------------------
function initScrollReveals() {
  const targets = $$('.reveal-on-scroll');
  if (!targets.length || !('IntersectionObserver' in window)) {
    targets.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const obs = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
  );

  targets.forEach((el) => obs.observe(el));
}

// -------------------------
// Borderless Blueprint Inspector Drawer
// -------------------------
const PROJECT_BLUEPRINTS = {
  routepulse: {
    kicker: 'Databricks Serverless · Lakehouse Core',
    title: 'RoutePulse — Telemetry Lakehouse',
    summary: 'End-to-end streaming & incremental lakehouse built on Databricks Serverless combining Bronze schema enforcement, Silver MERGE with non-destructive Quarantine routing, SCD Type 2 history, Watermarking, Gold Metric Views, Unity Ontology, and Genie AI.',
    meta: [
      { label: 'Compute', value: 'Databricks Serverless' },
      { label: 'Ingestion', value: 'Auto Loader (Bronze)' },
      { label: 'Data Quality', value: 'MERGE · Quarantine · SCD2' },
      { label: 'Semantics & AI', value: 'Gold Metric Views · Unity Ontology · Genie AI' }
    ],
    codeLabel: 'Silver Transform — MERGE + Quarantine + Watermarking Pattern',
    code: `# RoutePulse Silver Transformation (src/03_silver_transform.py pattern)
clean_stream = (
  bronze_df
  .withWatermark("event_time", "10 minutes")
  .dropDuplicates(["trip_id", "event_time"])
)

valid_records = clean_stream.filter(col("vehicle_id").isNotNull() & (col("speed_kmh") >= 0))
quarantine_records = clean_stream.filter(col("vehicle_id").isNull() | (col("speed_kmh") < 0))

# Non-destructive routing preserves malformed payloads for audit without halting Silver MERGE`,
    links: [
      { label: 'Explore GitHub Profile ↗', href: 'https://github.com/saigopal9666', primary: true },
      { label: 'Download CV (PDF) ↓', href: 'resume.pdf', download: 'Sai_Gopal_Mayur_Malladi_CV.pdf' }
    ]
  },
  'ev-fabric': {
    kicker: 'Microsoft Fabric · Azure · In Progress',
    title: 'EV Sales Analytics Platform',
    summary: 'Zero-copy hybrid Lakehouse uniting Azure Data Factory ingestion, Key Vault Managed Identity authentication, ADLS Gen2 storage, and Microsoft Fabric OneLake Shortcuts with PySpark window-function deduplication and Fabric IQ Ontology modeling.',
    meta: [
      { label: 'Status', value: 'In Progress (Active Build)' },
      { label: 'Security', value: 'Azure Key Vault · Managed Identity' },
      { label: 'Storage', value: 'ADLS Gen2 · OneLake Shortcuts' },
      { label: 'Domain Layer', value: 'Fabric IQ Ontology · Star Schema' }
    ],
    codeLabel: 'PySpark Silver Window Deduplication Pattern',
    code: `# EV Sales Silver Deduplication (PySpark Window Function)
from pyspark.sql import Window
import pyspark.sql.functions as F

latest_window = Window.partitionBy("vehicle_vin", "sale_date").orderBy(F.col("ingested_at").desc())

silver_ev_df = (
  bronze_ev_df
  .withColumn("rn", F.row_number().over(latest_window))
  .filter(F.col("rn") == 1)
  .drop("rn")
)`,
    links: [
      { label: 'Azure Pipeline Repo ↗', href: 'https://github.com/saigopal9666/azure-multitool-lakeflow-pipeline', primary: true },
      { label: 'Fabric Medallion Repo ↗', href: 'https://github.com/saigopal9666/microsoft-fabric-lowcode-medallion-pipeline' }
    ]
  },
  retail: {
    kicker: 'PySpark · Delta Lake · Medallion',
    title: 'PySpark Retail Sales Medallion',
    summary: 'Modular Bronze-Silver-Gold transformation project structuring raw transactional sales records into clean fact and dimension models ready for Spark SQL querying and BI reporting.',
    meta: [
      { label: 'Engine', value: 'PySpark · Spark SQL' },
      { label: 'Pattern', value: 'Bronze → Silver → Gold' },
      { label: 'Modeling', value: 'Star Schema Fact / Dim' },
      { label: 'Publication', value: 'Medium Technical Walkthrough' }
    ],
    codeLabel: 'Gold KPI Aggregation SQL Pattern',
    code: `-- Retail Gold Analytical Summary
SELECT
  store_region,
  DATE_TRUNC('month', order_date) AS sales_month,
  COUNT(DISTINCT order_id)        AS total_orders,
  ROUND(SUM(net_revenue), 2)      AS monthly_revenue
FROM gold.fact_retail_sales
GROUP BY store_region, DATE_TRUNC('month', order_date)
ORDER BY sales_month DESC, monthly_revenue DESC;`,
    links: [
      { label: 'GitHub Repository ↗', href: 'https://github.com/saigopal9666/pyspark-retail-sales-medallion', primary: true },
      { label: 'Medium Walkthrough ↗', href: 'https://medium.com/p/a22e3f408d34' }
    ]
  },
  jiddu: {
    kicker: 'Autonomous Voice AI · Telugu & English',
    title: 'Jiddu — Elderly Care Voice AI',
    summary: 'Bilingual (Telugu & English) autonomous voice automation workflow connecting scheduled Vapi outbound phone calls, Azure Speech-to-Text, GPT-4 empathetic dialogue, and Make.com webhook routing into Notion health logs.',
    meta: [
      { label: 'Voice Orchestration', value: 'Vapi Outbound Calls' },
      { label: 'Transcription', value: 'Azure Speech-to-Text' },
      { label: 'Reasoning', value: 'GPT-4 Conversational Agent' },
      { label: 'Persistence', value: 'Make.com Webhooks → Notion' }
    ],
    codeLabel: 'Structured Health Log Payload Schema',
    code: `{
  "patient_check_in": "scheduled_morning",
  "languages": ["te-IN", "en-IN"],
  "extracted_vitals": {
    "systolic_bp": 124,
    "blood_sugar_mg_dl": 112,
    "medication_taken": true
  },
  "destination": "notion_care_log_database"
}`,
    links: [
      { label: 'GitHub Repository ↗', href: 'https://github.com/saigopal9666/Jiddu-voice-ai', primary: true }
    ]
  },
  pushkaralu: {
    kicker: 'Community Web Project · In Development',
    title: 'Godavari Pushkaralu 2027 Portal',
    summary: 'Multi-page responsive web guide crafted for the 2027 Godavari Pushkaralu gathering, combining live countdown telemetry, bathing ghat directories, temple & anna prasadam guides, and an interactive Leaflet live location-sharing prototype.',
    meta: [
      { label: 'Architecture', value: 'Static Multi-Page HTML / JS' },
      { label: 'Mapping', value: 'Leaflet Interactive Track Us' },
      { label: 'Pages', value: 'Home · Ghats · Food · Temples · Track' },
      { label: 'Status', value: 'Local Verified Prototype' }
    ],
    codeLabel: 'Client-Side Leaflet Group Tracker Prototype',
    code: `// Interactive Leaflet group marker & countdown structure
const pushkaraluTarget = new Date("2027-06-26T00:00:00+05:30");
// Renders live day/hour countdown + localStorage coordinate prototype on track.html`,
    links: [
      { label: 'GitHub Profile ↗', href: 'https://github.com/saigopal9666', primary: true }
    ]
  }
};

function initInspectorDrawer() {
  const backdrop = $('#inspector-backdrop');
  const closeBtn = $('#inspector-close');
  const copyBtn = $('#copy-code-btn');

  if (!backdrop) return;

  const openInspector = (key) => {
    const data = PROJECT_BLUEPRINTS[key];
    if (!data) return;

    $('#inspector-kicker').textContent = data.kicker;
    $('#inspector-title').textContent = data.title;
    $('#inspector-summary').textContent = data.summary;
    $('#inspector-code-label').textContent = data.codeLabel;
    $('#inspector-code').textContent = data.code;

    const metaEl = $('#inspector-meta');
    metaEl.innerHTML = data.meta
      .map(
        (m) => `
          <div class="inspector-meta-item">
            <span>${m.label}</span>
            <strong>${m.value}</strong>
          </div>`
      )
      .join('');

    const linksEl = $('#inspector-links');
    linksEl.innerHTML = data.links
      .map((l) => {
        const cls = l.primary ? 'pill-cta pill-cta-sm' : 'link-btn link-btn-muted';
        const dl = l.download ? `download="${l.download}"` : 'target="_blank" rel="noopener noreferrer"';
        return `<a href="${l.href}" ${dl} class="${cls}">${l.label}</a>`;
      })
      .join('');

    backdrop.classList.add('is-open');
    backdrop.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  };

  const closeInspector = () => {
    backdrop.classList.remove('is-open');
    backdrop.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  };

  $$('[data-project]').forEach((btn) => {
    btn.addEventListener('click', () => openInspector(btn.dataset.project));
  });

  if (closeBtn) closeBtn.addEventListener('click', closeInspector);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeInspector();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && backdrop.classList.contains('is-open')) closeInspector();
  });

  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText($('#inspector-code').textContent || '');
        copyBtn.textContent = 'Copied ✓';
        setTimeout(() => (copyBtn.textContent = 'Copy'), 1500);
      } catch {
        copyBtn.textContent = 'Select manually';
      }
    });
  }
}

// -------------------------
// Boot
// -------------------------
document.addEventListener('DOMContentLoaded', () => {
  initNavigation();
  const threePromise = initThreeCore();
  initScrollyLoop(threePromise);
  initScrollReveals();
  initInspectorDrawer();
});
