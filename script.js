(() => {
  /* ============================================================
     1. Cursor Ambient Spotlight & Scroll Reveal Animations
     ============================================================ */
  const spotlight = document.getElementById('cursorSpotlight');
  if (spotlight && window.matchMedia('(pointer: fine)').matches) {
    window.addEventListener('pointermove', (e) => {
      spotlight.style.setProperty('--mx', `${e.clientX}px`);
      spotlight.style.setProperty('--my', `${e.clientY}px`);
    }, { passive: true });
  }

  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
    );
    revealEls.forEach((el) => observer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('visible'));
  }

  /* ============================================================
     2. Mobile Navigation Drawer & Active Nav Tracking
     ============================================================ */
  const menuToggle = document.getElementById('menuToggle');
  const mobileDrawer = document.getElementById('mobileDrawer');
  if (menuToggle && mobileDrawer) {
    menuToggle.addEventListener('click', () => {
      const open = mobileDrawer.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    mobileDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        mobileDrawer.classList.remove('open');
        menuToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  const navLinks = document.querySelectorAll('.nav-link');
  const sections = document.querySelectorAll('main section[id]');
  window.addEventListener('scroll', () => {
    const y = window.scrollY + 130;
    let current = '';
    sections.forEach((s) => {
      if (y >= s.offsetTop) current = s.id;
    });
    navLinks.forEach((a) => {
      a.classList.toggle('active', a.getAttribute('href') === `#${current}`);
    });
  }, { passive: true });

  /* ============================================================
     3. Toast Helper
     ============================================================ */
  const toastEl = document.getElementById('toast');
  let toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }

  /* ============================================================
     4. Hero Live Platform Switcher (Databricks vs Fabric)
     ============================================================ */
  const PLATFORMS = {
    databricks: {
      label: 'RoutePulse Stack',
      foot: 'Auto Loader · Delta · Unity Ontology · DAB CI/CD',
      stages: [
        { tag: '01 INGEST', cls: 'amber', title: 'Auto Loader (cloudFiles)', detail: 'trigger(availableNow=True) · addNewColumns · _rescued_data' },
        { tag: '02 SILVER', cls: '', title: 'MERGE · Quarantine · SCD Type 2', detail: 'bad weights -> shipments_quarantine · 2h watermark' },
        { tag: '03 GOLD', cls: 'teal', title: 'Aggregates & Metric Views', detail: 'WITH METRICS LANGUAGE YAML · CHECK (weight_kg > 0)' },
        { tag: '04 SEMANTIC', cls: 'violet', title: 'Unity Ontology & Genie AI', detail: '4 Domains · 5 Knowledge Pages · Dest Hub RTO Rule' },
      ],
    },
    fabric: {
      label: 'EV Sales Stack (In Progress)',
      foot: 'ADF Key Vault MI · OneLake Shortcuts · Fabric IQ Ontology',
      stages: [
        { tag: '01 SECURE', cls: '', title: 'ADF + Key Vault Managed Identity', detail: 'Password-less Azure AD auth -> ADLS Gen2' },
        { tag: '02 SHORTCUT', cls: 'teal', title: 'OneLake Zero-Copy Shortcuts', detail: 'Unified Delta Lakehouse without duplicating storage' },
        { tag: '03 SILVER', cls: 'amber', title: 'PySpark Window Deduplication', detail: 'Strict StructType · null & revenue validation' },
        { tag: '04 SEMANTIC', cls: 'violet', title: 'Microsoft Fabric IQ Ontology', detail: 'Entity relationships & business rules (Direct Lake next)' },
      ],
    },
  };

  const flowCanvas = document.getElementById('heroFlowCanvas');
  const panelLabel = document.getElementById('panelLabel');
  const panelFootLeft = document.getElementById('panelFootLeft');

  function renderHeroFlow(key) {
    const data = PLATFORMS[key];
    if (!data || !flowCanvas) return;
    panelLabel.textContent = data.label;
    panelFootLeft.textContent = data.foot;

    flowCanvas.innerHTML = data.stages
      .map(
        (st, i) => `
      <div class="flow-stage">
        <div class="fs-left">
          <span class="fs-step ${st.cls}">${st.tag}</span>
          <div style="min-width:0;">
            <div class="fs-title">${st.title}</div>
            <div class="fs-detail">${st.detail}</div>
          </div>
        </div>
      </div>
      ${i < data.stages.length - 1 ? '<div class="fs-connector"><span class="flow-packet"></span></div>' : ''}
    `
      )
      .join('');
  }

  document.querySelectorAll('.plat-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.plat-btn').forEach((b) => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      renderHeroFlow(btn.dataset.plat);
    });
  });
  renderHeroFlow('databricks');

  /* ============================================================
     5. Architecture & Real Code Lab
     ============================================================ */
  const ARCH_STAGES = {
    ingest: {
      title: '01 · Incremental Auto Loader & Zero-Trust Ingestion',
      summary: 'RoutePulse uses Databricks Auto Loader with checkpoints and schema evolution so re-runs only process newly arrived files without failing on unexpected columns.',
      points: [
        'Tracks processed landing files automatically via checkpointLocation.',
        'Captures unparsed fields safely in _rescued_data.',
        'In Azure/Fabric (EV Sales), ADF uses Key Vault + Managed Identity and OneLake Shortcuts to avoid credential leaks and duplicate storage.',
      ],
      stack: 'Databricks Auto Loader · ADF · Key Vault MI · OneLake Shortcuts',
      filename: 'src/02_bronze_autoloader.py',
      code: `df_raw = (
    spark.readStream.format("cloudFiles")
    .option("cloudFiles.format", file_format)
    .option("cloudFiles.schemaLocation", f"{ckpt_path}/schema")
    .option("cloudFiles.schemaEvolutionMode", "addNewColumns")
    .option("cloudFiles.rescuedDataColumn", "_rescued_data")
    .load(src_path)
    .withColumn("_ingested_at", F.current_timestamp())
    .withColumn("_source_file", F.col("_metadata.file_path"))
)

(df_raw.writeStream.format("delta")
    .option("checkpointLocation", ckpt_path)
    .option("mergeSchema", "true")
    .trigger(availableNow=True)
    .toTable(f"{BRONZE_SCHEMA}.{source_name}")
    .awaitTermination())`,
    },
    quarantine: {
      title: '02 · Non-Destructive Quarantine Validation',
      summary: 'Instead of silently dropping bad logistics telemetry or crashing Delta CHECK constraints, corrupt rows are split cleanly into an auditable Quarantine Delta table.',
      points: [
        'Validates shipment_id IS NOT NULL and numeric weight_kg > 0 via try_cast.',
        'Preserves audit trail with quarantine_reason and _ingested_at.',
        'Prevents poisoned metrics from reaching executive dashboards.',
      ],
      stack: 'PySpark · Delta Lake · StructType · Data Quality Gates',
      filename: 'src/03_silver_transform.py (Quarantine)',
      code: `clean_weight = F.expr("try_cast(weight_kg AS DOUBLE)")

valid_df = bronze_shipments.filter(
    F.col("shipment_id").isNotNull() & (clean_weight.isNotNull()) & (clean_weight > 0)
)

quarantine_df = (
    bronze_shipments
    .filter(F.col("shipment_id").isNull() | clean_weight.isNull() | (clean_weight <= 0))
    .withColumn("quarantine_reason", F.lit("INVALID_WEIGHT_OR_ID"))
)

quarantine_df.write.mode("append").saveAsTable(f"{SILVER}.shipments_quarantine")`,
    },
    scd2: {
      title: '03 · MERGE Upserts, SCD Type 2 History & Watermark',
      summary: 'Shipments transition across BOOKED -> DELIVERED -> RTO states via MERGE, while partner hub transfers preserve point-in-time attribution via SCD Type 2.',
      points: [
        'Closes expired rider records (is_current = false) and opens new effective intervals.',
        'Gold joins partner_performance strictly between valid_from and valid_to.',
        'Applies a 2-hour streaming watermark for late-arriving offline scanner scans.',
      ],
      stack: 'Delta MERGE · SCD Type 2 · Window Dedup · Streaming Watermark',
      filename: 'src/03_silver_transform.py (SCD Type 2)',
      code: `-- Point-in-time join in Gold preserving historical hub ownership
SELECT DATE(s.booked_at) AS ship_date,
       s.last_partner_id AS partner_id,
       dp.partner_name,
       dp.home_hub_id,
       COUNT(*) AS attempts,
       SUM(CASE WHEN s.status = 'DELIVERED' THEN 1 ELSE 0 END) AS delivered
FROM silver.shipments_enriched s
LEFT JOIN silver.delivery_partners dp
  ON s.last_partner_id = dp.partner_id
 AND DATE(s.booked_at) BETWEEN dp.valid_from AND dp.valid_to
GROUP BY 1, 2, 3, 4;`,
    },
    metrics: {
      title: '04 · Gold Layer Tables & Unity Catalog Metric Views',
      summary: 'Metric Views lock governed KPI formulas in one place so Power BI and AI agents never invent conflicting denominators for On-Time % or RTO %.',
      points: [
        'Enforces ALTER TABLE ... ADD CONSTRAINT weight_positive CHECK (weight_kg > 0).',
        'RTO % explicitly excludes IN_TRANSIT shipments from the denominator.',
        'COD Revenue includes payment_status = COLLECTED only.',
      ],
      stack: 'Unity Catalog Metric Views · YAML · Delta Constraints · Power BI',
      filename: 'src/04_gold_build.py',
      code: `CREATE OR REPLACE VIEW gold.mv_shipment_metrics
WITH METRICS LANGUAGE YAML AS $$
version: 1.1
source: silver.shipments_enriched
measures:
  - name: delivered_count
    expr: SUM(CASE WHEN status = 'DELIVERED' THEN 1 ELSE 0 END)
  - name: rto_pct
    expr: >
      ROUND(
        SUM(CASE WHEN status = 'RTO' THEN 1 ELSE 0 END) * 100.0 /
        NULLIF(SUM(CASE WHEN status IN ('DELIVERED', 'RTO') THEN 1 ELSE 0 END), 0),
        2
      )
$$;`,
    },
    ontology: {
      title: '05 · Semantic Context: Unity Ontology & Fabric IQ Ontology',
      summary: 'Modeled business rules sit above Gold tables and Metric Views so Databricks Genie AI and Fabric Ontology Agent translate natural-language questions accurately.',
      points: [
        'RoutePulse Unity Ontology defines 4 operational Domains & 5 Knowledge Pages.',
        'Critical Rule: RTO attribution goes to dest_hub_id, never origin_hub_id.',
        'EV Sales & Retail Fabric workspaces model Customer -> Sales -> Product relationships & rules in Fabric IQ Ontology.',
      ],
      stack: 'Unity Ontology · Genie AI · Microsoft Fabric IQ Ontology · DAX',
      filename: 'ontology/routepulse_ontology.md',
      code: `## Knowledge Page: RTO (Return to Origin)
- Domain: Shipment Operations
- Definition: Parcel returning after failed delivery attempts
  (NOT a post-delivery customer return).
- Critical Rule: Always attribute RTO to dest_hub_id (where delivery
  failed) — NEVER origin_hub_id.
- Denominator: DELIVERED + RTO only (exclude IN_TRANSIT).
- Verified with Genie AI Before/After natural-language tests.`,
    },
  };

  window.selectStage = function (stageKey) {
    const st = ARCH_STAGES[stageKey];
    if (!st) return;
    document.querySelectorAll('.arch-tab').forEach((t) => {
      t.classList.toggle('active', t.dataset.stage === stageKey);
    });
    document.getElementById('stageTitle').textContent = st.title;
    document.getElementById('stageSummary').textContent = st.summary;
    document.getElementById('stageStack').textContent = st.stack;
    document.getElementById('stageFilename').textContent = st.filename;
    document.getElementById('stageCode').textContent = st.code;
    document.getElementById('stagePoints').innerHTML = st.points.map((p) => `<li>${p}</li>`).join('');
  };

  document.querySelectorAll('.arch-tab').forEach((tab) => {
    tab.addEventListener('click', () => window.selectStage(tab.dataset.stage));
  });
  window.selectStage('ingest');

  document.getElementById('copyStageCode')?.addEventListener('click', async () => {
    const txt = document.getElementById('stageCode')?.textContent || '';
    try {
      await navigator.clipboard.writeText(txt);
      showToast('Code snippet copied!');
    } catch {
      showToast('Select text to copy manually');
    }
  });

  /* ============================================================
     6. Project Category Filter
     ============================================================ */
  const projCards = document.querySelectorAll('.proj-card[data-cat]');
  document.querySelectorAll('.filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const f = btn.dataset.filter;
      document.querySelectorAll('.filter-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      projCards.forEach((card) => {
        const show = f === 'all' || card.dataset.cat === f;
        card.style.display = show ? 'flex' : 'none';
        if (show) card.classList.add('visible');
      });
    });
  });

  /* ============================================================
     7. SQL & PySpark Interactive Playground
     ============================================================ */
  const PRESETS = {
    dedup: {
      code: `SELECT shipment_id, event_time, scan_hub, status
FROM (
  SELECT *,
         ROW_NUMBER() OVER (
           PARTITION BY shipment_id, event_time
           ORDER BY _ingested_at DESC
         ) AS rn
  FROM bronze.tracking_events
)
WHERE rn = 1;`,
      output: `[OK] Executed on Spark SQL (1,240 raw events -> 1,203 unique scans)
+-------------+---------------------+----------+-----------+
| shipment_id | event_time          | scan_hub | status    |
+-------------+---------------------+----------+-----------+
| SHP-10421   | 2026-12-18 09:14:00 | HYD-01   | IN_TRANSIT|
| SHP-10422   | 2026-12-18 09:18:00 | BLR-02   | DELIVERED |
| SHP-10423   | 2026-12-18 09:22:00 | MAA-01   | RTO       |
+-------------+---------------------+----------+-----------+
Duplicates removed: 37 scanner retry rows`,
    },
    scd2: {
      code: `-- Day 4 transfer: Rider P-017 transfers HYD-01 -> BLR-02
SELECT partner_id, home_hub_id, valid_from, valid_to, is_current
FROM silver.delivery_partners
WHERE partner_id = 'P-017'
ORDER BY valid_from;`,
      output: `[OK] SCD Type 2 History Verified (zero retrospective corruption)
+------------+-------------+------------+------------+------------+
| partner_id | home_hub_id | valid_from | valid_to   | is_current |
+------------+-------------+------------+------------+------------+
| P-017      | HYD-01      | 2026-12-01 | 2026-12-14 | false      |
| P-017      | BLR-02      | 2026-12-15 | 9999-12-31 | true       |
+------------+-------------+------------+------------+------------+`,
    },
    quarantine: {
      code: `clean_wt = F.expr("try_cast(weight_kg AS DOUBLE)")
bad_rows = df_bronze.filter(clean_wt.isNull() | (clean_wt <= 0))
bad_rows.withColumn("quarantine_reason", F.lit("INVALID_WEIGHT")).display()`,
      output: `[OK] Routed 14 dirty rows to silver.shipments_quarantine (0 Silver failures)
+-------------+-----------+-------------------+-------------------------+
| shipment_id | weight_kg | quarantine_reason | _source_file            |
+-------------+-----------+-------------------+-------------------------+
| SHP-10089   | -2.4      | INVALID_WEIGHT    | day2_batch_04.csv       |
| SHP-10112   | N/A       | INVALID_WEIGHT    | day2_batch_05.csv       |
+-------------+-----------+-------------------+-------------------------+`,
    },
    rto: {
      code: `-- Unity Ontology Rule: Dest Hub Attribution, Exclude IN_TRANSIT
SELECT dest_hub_id,
       MEASURE(delivered_count) AS delivered,
       MEASURE(rto_pct) AS rto_pct
FROM gold.mv_shipment_metrics
GROUP BY dest_hub_id
ORDER BY rto_pct DESC;`,
      output: `[OK] Computed via Governed Metric View + Unity Ontology Rules
+-------------+-----------+---------+
| dest_hub_id | delivered | rto_pct |
+-------------+-----------+---------+
| DEL-03      | 412       | 11.40%  |
| BLR-02      | 589       | 6.21%   |
| HYD-01      | 634       | 4.80%   |
+-------------+-----------+---------+`,
    },
  };

  let activePreset = 'dedup';
  const pgEditor = document.getElementById('pgEditor');
  const pgOutput = document.getElementById('pgOutput');

  function loadPreset(key) {
    activePreset = key;
    document.querySelectorAll('.pg-preset').forEach((p) => {
      p.classList.toggle('active', p.dataset.preset === key);
    });
    if (pgEditor && pgOutput && PRESETS[key]) {
      pgEditor.value = PRESETS[key].code;
      pgOutput.textContent = PRESETS[key].output;
    }
  }

  document.querySelectorAll('.pg-preset').forEach((btn) => {
    btn.addEventListener('click', () => loadPreset(btn.dataset.preset));
  });
  document.getElementById('runPgBtn')?.addEventListener('click', () => {
    if (!pgOutput || !pgEditor) return;
    const raw = pgEditor.value.trim();
    if (!raw) {
      pgOutput.textContent = '[ERROR] Enter a SQL or PySpark snippet to simulate.';
      return;
    }
    pgOutput.textContent = 'Running simulation...';
    setTimeout(() => {
      pgOutput.textContent = PRESETS[activePreset]?.output || '[OK] Simulation complete.';
    }, 180);
  });
  loadPreset('dedup');

  /* ============================================================
     8. Jiddu Voice AI Modal
     ============================================================ */
  const jidduModal = document.getElementById('jidduModal');
  const jidduLog = document.getElementById('jidduLog');
  let jidduTimers = [];

  function runJidduSimulation() {
    jidduTimers.forEach(clearTimeout);
    jidduTimers = [];
    if (!jidduLog) return;
    jidduLog.innerHTML = '<div>[08:00 AM] Vapi -> Calling Elderly Parent (+Telugu/+English)...</div>';
    const steps = [
      [850, '[Azure STT] "ఉదయం టాబ్లెట్ వేసుకున్నాను, షుగర్ 128 ఉంది."'],
      [1750, '[GPT-4] Polite confirmation + next check reminder generated'],
      [2650, '[Make.com Webhook] Parsed JSON -> Notion Health Dashboard [LOGGED]'],
      [3300, '[Family Alert] Morning check-in marked complete.'],
    ];
    steps.forEach(([ms, line]) => {
      jidduTimers.push(
        setTimeout(() => {
          const div = document.createElement('div');
          div.textContent = line;
          if (line.includes('[LOGGED]') || line.includes('Family Alert')) {
            div.style.color = '#6ee7b7';
          }
          jidduLog.appendChild(div);
        }, ms)
      );
    });
  }

  document.getElementById('openJidduBtn')?.addEventListener('click', () => {
    jidduModal?.classList.add('open');
    runJidduSimulation();
  });
  document.getElementById('replayJidduBtn')?.addEventListener('click', runJidduSimulation);
  document.getElementById('closeJidduBtn')?.addEventListener('click', () => {
    jidduTimers.forEach(clearTimeout);
    jidduModal?.classList.remove('open');
  });
  jidduModal?.addEventListener('click', (e) => {
    if (e.target === jidduModal) {
      jidduTimers.forEach(clearTimeout);
      jidduModal.classList.remove('open');
    }
  });

  /* ============================================================
     9. Contact Copy & Email Composer
     ============================================================ */
  document.getElementById('copyEmailBtn')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText('saigopalmayur@gmail.com');
      showToast('Copied saigopalmayur@gmail.com');
    } catch {
      showToast('saigopalmayur@gmail.com');
    }
  });

  function buildMailPayload() {
    const name = document.getElementById('msgName')?.value.trim() || 'Recruiter / Hiring Team';
    const subj = document.getElementById('msgRole')?.value.trim() || 'Data Engineering Opportunity';
    const body = document.getElementById('msgBody')?.value.trim() || '';
    return {
      subject: subj,
      body: `Hi Sai Gopal,\n\n${body}\n\nBest regards,\n${name}`,
    };
  }

  document.getElementById('contactForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const { subject, body } = buildMailPayload();
    window.location.href = `mailto:saigopalmayur@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    showToast('Opening your email draft...');
  });

  document.getElementById('copyMsgBtn')?.addEventListener('click', async () => {
    const { subject, body } = buildMailPayload();
    try {
      await navigator.clipboard.writeText(`To: saigopalmayur@gmail.com\nSubject: ${subject}\n\n${body}`);
      showToast('Message copied to clipboard!');
    } catch {
      showToast('Could not copy automatically');
    }
  });
})();
