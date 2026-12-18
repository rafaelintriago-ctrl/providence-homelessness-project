"use strict";

(() => {
  const DATA_URL = "research/municipal_evidence.json?v=20261218precedents2";
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

  const state = {
    data: null,
    programQuery: "",
    programPeriod: "all",
    evidenceOption: "all",
    policyOption: "A",
    tradeoffCriterion: "housing_effectiveness",
    pathwayStage: "Outreach",
    budget: null,
    allocations: [34, 33, 33]
  };

  const gapCustodians = [
    { owner: "City HHS", source: "city_settlement" },
    { owner: "City HHS and Rhode Island EOHHS", source: "state_settlement" },
    { owner: "BHDDH and contracted providers", source: "ccbhc" },
    { owner: "BHDDH, contracted providers and HMIS", source: "hmis" },
    { owner: "City HHS and contracted providers", source: "city_settlement" },
    { owner: "Rhode Island Coalition to End Homelessness / HMIS", source: "hmis" },
    { owner: "City and community partners, with people who have lived experience", source: null }
  ];

  const pathwayRelations = {
    Outreach: { programs: ["ebcap_outreach"], services: [], sources: ["shelter_dashboard"] },
    Assessment: { programs: [], services: ["Family Service of Rhode Island", "The Providence Center"], sources: ["ccbhc"] },
    Treatment: { programs: ["weber_opc"], services: ["Family Service of Rhode Island", "The Providence Center"], sources: ["ccbhc", "open_beds"] },
    Continuity: { programs: [], services: [], sources: ["ccbhc"] },
    Housing: { programs: ["crossroads_rrh", "amos_recovery", "amos_handup"], services: ["Home Base"], sources: ["shelter_dashboard"] },
    Stability: { programs: [], services: [], sources: ["hmis"] }
  };

  const qualifierSymbol = {
    approximately: "≈",
    more_than: ">",
    plus: "+",
    reported: ""
  };

  function escapeHTML(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function externalLink(url, label, className = "") {
    return `<a class="${escapeHTML(className)}" href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(label)}</a>`;
  }

  function formatUSD(value, compact = false) {
    if (value === null || value === undefined || !Number.isFinite(Number(value))) return "Not verified";
    const amount = Number(value);
    if (compact && Math.abs(amount) >= 1000000) {
      const millions = amount / 1000000;
      return `$${millions.toLocaleString("en-US", { maximumFractionDigits: 2 })}M`;
    }
    return amount.toLocaleString("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: Number.isInteger(amount) ? 0 : 2
    });
  }

  function qualifiedValue(record, compactMoney = false) {
    if (!record || record.value === null || record.value === undefined) return "Not verified";
    const prefix = record.qualifier === "plus" ? "" : (qualifierSymbol[record.qualifier] ?? "");
    const suffix = record.qualifier === "plus" ? "+" : "";
    const value = record.unit === "USD"
      ? formatUSD(record.value, compactMoney)
      : Number(record.value).toLocaleString("en-US", { maximumFractionDigits: 1 });
    return `${prefix}${value}${suffix}`;
  }

  function metric(id) {
    return state.data.metrics.find((item) => item.id === id);
  }

  function source(id) {
    return state.data.sources[id];
  }

  function sourceCitation(sourceId, extra = "") {
    const item = source(sourceId);
    if (!item) return "Source record unavailable";
    const details = [item.publisher, item.published, item.locator, extra].filter(Boolean).join(" · ");
    return `${externalLink(item.url, item.title)}${details ? `<small>${escapeHTML(details)}</small>` : ""}`;
  }

  function validateEvidence(data) {
    const errors = [];
    if (Object.keys(data.sources || {}).length !== 17) errors.push("Expected 17 sources");
    if (data.metrics?.length !== 19) errors.push("Expected 19 metrics");
    if (data.programs?.length !== 6) errors.push("Expected 6 program records");
    if (data.evidence?.length !== 9) errors.push("Expected 9 evidence records");
    if (data.pathway?.length !== 6) errors.push("Expected 6 pathway stages");
    if (data.policy_options?.length !== 4) errors.push("Expected 4 policy options");
    if (data.evaluation_criteria?.length !== 7) errors.push("Expected 7 evaluation criteria");
    if (data.policy_option_details?.length !== 4) errors.push("Expected 4 option detail records");

    const sourceIds = new Set(Object.keys(data.sources || {}));
    [...(data.metrics || []), ...(data.programs || []), ...(data.existing_services || [])].forEach((record) => {
      if (record.source_id && !sourceIds.has(record.source_id)) errors.push(`Missing source ${record.source_id}`);
    });
    (data.evidence || []).forEach((record) => {
      if (!sourceIds.has(record.study)) errors.push(`Missing study source ${record.study}`);
    });

    const evidenceIds = new Set((data.evidence || []).map((record) => record.id));
    (data.policy_options || []).forEach((option) => {
      option.evidence_ids.forEach((id) => {
        if (!evidenceIds.has(id)) errors.push(`Missing evidence ${id}`);
      });
    });

    const optionIds = new Set((data.policy_options || []).map((option) => option.id));
    (data.evaluation_criteria || []).forEach((criterion) => {
      const assessments = data.tradeoff_analysis?.[criterion.id];
      if (!Array.isArray(assessments) || assessments.length !== 4) errors.push(`Expected 4 assessments for ${criterion.id}`);
      (assessments || []).forEach((assessment) => {
        if (!optionIds.has(assessment.option_id)) errors.push(`Unknown option ${assessment.option_id}`);
        (assessment.evidence_ids || []).forEach((id) => {
          if (!evidenceIds.has(id)) errors.push(`Missing trade-off evidence ${id}`);
        });
        (assessment.source_ids || []).forEach((id) => {
          if (!sourceIds.has(id)) errors.push(`Missing trade-off source ${id}`);
        });
      });
    });
    (data.policy_option_details || []).forEach((detail) => {
      if (!optionIds.has(detail.id)) errors.push(`Unknown option detail ${detail.id}`);
      (detail.source_ids || []).forEach((id) => {
        if (!sourceIds.has(id)) errors.push(`Missing option source ${id}`);
      });
    });

    if (!optionIds.has(data.preliminary_recommendation?.option_id)) errors.push("Recommendation option is unresolved");
    if (data.preliminary_recommendation?.status !== "Preliminary direction — student review required") errors.push("Recommendation must remain preliminary");
    if (data.preliminary_recommendation?.precedents?.length !== 2) errors.push("Expected 2 recommendation precedents");
    (data.preliminary_recommendation?.precedents || []).forEach((precedent) => {
      if (!sourceIds.has(precedent.source_id)) errors.push(`Missing precedent source ${precedent.source_id}`);
      if (!Array.isArray(precedent.metrics) || precedent.metrics.length !== 3) errors.push(`Expected 3 precedent measures for ${precedent.id}`);
      if (!precedent.interpretation) errors.push(`Missing precedent limitation for ${precedent.id}`);
    });
    if (!Array.isArray(data.ai_contribution?.activities) || data.ai_contribution.activities.length < 4) errors.push("AI disclosure is incomplete");

    if (data.budget_rules?.actual_uncommitted_available_usd !== null) errors.push("Available balance must remain null");
    if (Object.values(data.budget_rules?.unit_costs_usd || {}).some((value) => value !== null)) errors.push("Unit costs must remain null");
    if (errors.length) throw new Error(errors.join("; "));
  }

  function traceLinks(record) {
    const sourceIds = new Set(record.source_ids || []);
    (record.evidence_ids || []).forEach((id) => {
      const evidence = state.data.evidence.find((item) => item.id === id);
      if (evidence) sourceIds.add(evidence.study);
    });
    return Array.from(sourceIds).map((id) => {
      const item = source(id);
      return item ? externalLink(item.url, item.title) : "";
    }).filter(Boolean).join("");
  }

  function renderProblemOpportunity() {
    const expected = metric("settlement_expected");
    const city = source("city_settlement");
    const eligibility = source("state_settlement");
    $("#problem-opportunity").innerHTML = `<article><span>Primary audience</span><strong>Providence Mayor's Office</strong><p>Municipal investment, coordination and accountability decision.</p></article>
      <article><span>Concrete opportunity</span><strong>${qualifiedValue(expected, true)}</strong><p>Expected over ${escapeHTML(expected.period)}. ${externalLink(city.url, city.title)}</p></article>
      <article><span>Non-negotiable guardrail</span><strong>Not current cash</strong><p>The actual uncommitted balance is not verified. ${externalLink(eligibility.url, "Eligibility review required")}</p></article>`;
  }

  function renderBrief() {
    const needIds = ["chronic_homeless", "mental", "cooccurring", "substance"];
    const spendingIds = ["settlement_allocated", "settlement_encumbered", "settlement_spent"];
    $("#brief-need").innerHTML = needIds.map((id) => {
      const item = metric(id);
      return `<div><span>${escapeHTML(item.label)}</span><strong>${qualifiedValue(item)}</strong><small>${escapeHTML(item.scope)} · ${escapeHTML(item.period)}</small></div>`;
    }).join("");
    $("#brief-spending").innerHTML = spendingIds.map((id) => {
      const item = metric(id);
      return `<div><span>${escapeHTML(fundingLabel(item))}</span><strong>${qualifiedValue(item, true)}</strong><small>${escapeHTML(item.notes)}</small></div>`;
    }).join("");
    $("#rail-spent").textContent = `${qualifiedValue(metric("settlement_spent"), true)} spent`;
  }

  function renderFunding() {
    const ids = ["settlement_allocated", "settlement_encumbered", "settlement_spent"];
    const records = ids.map(metric);
    const max = Math.max(...records.map((item) => item.value));
    $("#funding-bars").innerHTML = records.map((item) => {
      const width = (item.value / max) * 100;
      return `<div class="funding-bar-row">
        <div class="funding-bar-label"><span>${escapeHTML(fundingLabel(item))}</span><strong>${qualifiedValue(item, true)}</strong></div>
        <div class="funding-bar-track" aria-hidden="true"><i style="width:${width.toFixed(2)}%"></i></div>
        <p>${escapeHTML(item.notes)} · ${escapeHTML(item.period)} · ${escapeHTML(item.scope)}</p>
      </div>`;
    }).join("");

    const spent = metric("settlement_spent");
    const allocated = metric("settlement_allocated");
    const ratio = (spent.value / allocated.value) * 100;
    $("#lifetime-receipts").textContent = qualifiedValue(metric("settlement_expected"), true);
    $("#spent-ratio").textContent = `≈${ratio.toFixed(1)}%`;
    const citySource = source("city_settlement");
    $("#funding-source-note").innerHTML = `<strong>Source and scope</strong>${sourceCitation("city_settlement", "Providence · calendar year 2025")}<p>${escapeHTML(citySource.limit)}</p>`;
  }

  function outputValue(output) {
    const base = Number(output.value).toLocaleString("en-US");
    if (output.qualifier === "plus") return `${base}+`;
    if (output.qualifier === "more_than") return `>${base}`;
    if (output.qualifier === "approximately") return `≈${base}`;
    return base;
  }

  const programProfiles = {
  "ebcap_outreach": {
    "does": "Brings overdose prevention, basic necessities and support directly to people in the community.",
    "key": "1,458",
    "label": "people served in 2025",
    "results": "3,507 contacts, 2,978 doses of overdose-reversal medication (naloxone), and 3,360 instances of basic-needs support.",
    "unknown": "How many people started treatment, received a referred service or obtained stable housing. A project-specific funding amount was not verified."
  },
  "weber_opc": {
    "does": "Offers supervised consumption, overdose response and access to health care, housing and recovery support.",
    "key": "760",
    "label": "people enrolled in 2025",
    "results": "8,680 visits, 518 referrals, 182 overdose or stimulant-related interventions and two incidents requiring emergency medical services.",
    "extra": [
      [
        "0",
        "fatal overdoses reported during the first 13 months"
      ],
      [
        "85%",
        "of participants experiencing homelessness or unstable housing"
      ],
      [
        "3,000+",
        "clinical visits through partner VICTA"
      ]
    ],
    "extraScope": "Provider testimony, February 18, 2026: first 13 months; different reporting period from the city's 2025 figures. State reporting also documented zero fatal overdoses through November 2025.",
    "links": [
      [
        "Legislative testimony",
        "https://www.cga.ct.gov/2026/phdata/TMY/2026SB-00195-R000218-Yolken%2C%20Annajane-Project%20Weber%20RENEW-Supports-TMY.PDF"
      ],
      [
        "State OSAC update, slide 7",
        "https://eohhs.ri.gov/sites/g/files/xkgbur226/files/2026-02/OSAC%20Meeting%20Deck_Final.pdf#page=7"
      ]
    ],
    "unknown": "How many referrals led to completed services, and how many overdoses would otherwise have been fatal. The municipal project amount was not verified."
  },
  "amos_recovery": {
    "does": "Provides a stable place to live with recovery support, case management, staff training and programming.",
    "key": "$156,824",
    "label": "city-reported FY2025 opioid settlement investment",
    "results": "The city identifies the services supported but does not report the number of people housed or retained through this investment.",
    "extra": [
      [
        "85%",
        "reportedly complete recovery-based shelter, gain sustainable income and move into housing"
      ],
      [
        "~200",
        "people served annually in recovery-based shelter housing"
      ]
    ],
    "extraScope": "Amos House's own program page; the reporting period and link to the specific city grant are not established.",
    "links": [
      [
        "Amos House shelter and housing",
        "https://amoshouse.com/what-we-do/shelter-housing"
      ]
    ],
    "unknown": "Whether the grant-funded participants achieved this same success rate or remained housed long term."
  },
  "crossroads_rrh": {
    "does": "Helps people move into permanent housing through rental assistance, housing searches and help working with landlords.",
    "key": "54",
    "label": "households helped to secure housing in Providence, FY2025",
    "results": "The city reports $423,613 invested. This is a placement count, not a success percentage.",
    "extra": [
      [
        "312",
        "households moved into apartments through Crossroads' broader rapid rehousing program in 2025"
      ]
    ],
    "extraScope": "Crossroads' 2025 annual report, housing section. The 312 households are a broader program total, not additional households to add to the city's 54.",
    "links": [
      [
        "Crossroads 2025 Annual Report, housing section",
        "https://stdidcrossroadsriprod.blob.core.windows.net/crossroadsri/documents/2025-annual-report-final_compressed.pdf#page=12"
      ]
    ],
    "unknown": "The percentage of all participants who secured housing, how many remained housed, and the complete cost per successful placement. A 95% rapid rehousing success rate was not verified."
  },
  "amos_handup": {
    "does": "Provides paid work opportunities and financial and employment support to help people move toward financial stability.",
    "key": "$315,232",
    "label": "city-reported FY2025 investment",
    "results": "Funding from community development and city general funds expanded the program. The city did not publish an employment outcome count for this investment.",
    "extra": [
      [
        "500+",
        "people offered work opportunities each year through A Hand Up"
      ],
      [
        "75%+",
        "of broader Amos House job-training graduates secure employment within three months"
      ]
    ],
    "extraScope": "Provider-reported figures, no specific reporting year given. The employment rate is for the separate broader training program, not A Hand Up.",
    "links": [
      [
        "A Hand Up program",
        "https://amoshouse.com/what-we-do/a-hand-up"
      ],
      [
        "Amos House employment results",
        "https://amoshouse.com/"
      ]
    ],
    "unknown": "How many A Hand Up participants gained lasting employment or financial stability, and the outcome of the city's specific investment."
  },
  "soar": {
    "does": "Helps people experiencing homelessness with disabilities apply for federal SSI or SSDI benefits, which can provide income for basic needs and housing.",
    "key": "50+",
    "label": "federal disability applications filed in Providence, FY2025",
    "results": "200+ referrals, 100+ clients accepted for help and $75,000 in city general-fund support.",
    "extra": [
      [
        "67%",
        "of statewide initial application decisions approved in FY2024 (10 of 15)"
      ],
      [
        "75%",
        "cumulative statewide initial approval rate through FY2024 (241 of 321)"
      ]
    ],
    "extraScope": "2024 SOAR Outcomes, Table 1. These are Rhode Island-wide approval rates among reported decisions, not the approval rate for Providence's FY2025 applicants.",
    "links": [
      [
        "2024 SOAR Outcomes, Table 1",
        "https://www.prainc.com/wp-content/uploads/2025/09/2024-Outcomes-IB-PRA-2.pdf#page=20"
      ]
    ],
    "unknown": "How many of Providence's applications were approved and whether participants subsequently obtained or kept housing."
  }
};

  function renderPrograms() {
    const query = state.programQuery.trim().toLowerCase();
    const records = state.data.programs.filter((program) => {
      const matchesPeriod = state.programPeriod === "all" || program.period === state.programPeriod;
      const haystack = `${program.organization} ${program.program} ${program.funding_source || ""}`.toLowerCase();
      return matchesPeriod && (!query || haystack.includes(query));
    });

    $("#program-summary").textContent = `${records.length} of ${state.data.programs.length} selected records shown. This is not a complete project ledger.`;
    const profiles = $("#program-profiles");
    if (profiles) profiles.innerHTML = records.map((program) => {
      const p = programProfiles[program.id];
      const src = source(program.source_id);
      if (!p) return "";
      return `<article class="program-profile">
        <p class="section-label">${escapeHTML(program.organization)} · ${escapeHTML(program.period)}</p>
        <h3>${escapeHTML(program.program)}</h3>
        <p><strong>What it does</strong><br>${escapeHTML(p.does)}</p>
        <div class="program-key"><strong>${escapeHTML(p.key)}</strong><span>${escapeHTML(p.label)}</span></div>
        <p><strong>What the city reported</strong><br>${escapeHTML(p.results)}</p>
        ${p.extra ? `<div class="program-extra"><p class="section-label">Additional evidence · separate scope</p>${p.extra.map(([value,label])=>`<div><strong>${escapeHTML(value)}</strong><span>${escapeHTML(label)}</span></div>`).join("")}<p class="method-note">${escapeHTML(p.extraScope)}</p></div>` : ""}
        <p><strong>What we still need to know</strong><br>${escapeHTML(p.unknown)}</p>
        <details class="research-disclosure"><summary>Sources and verification</summary><p>${externalLink(src.url,src.title)} ${escapeHTML(program.locator || "")}</p>${(p.links||[]).map(([label,url])=>`<p>${externalLink(url,label)}</p>`).join("")}<p class="method-note">${escapeHTML(src.access)} · ${escapeHTML(src.limit)}</p></details>
      </article>`;
    }).join("");
    $("#program-table-body").innerHTML = records.map((program) => {
      const sourceRecord = source(program.source_id);
      const investment = program.funding_usd === null
        ? `<strong class="missing-value">Not verified</strong><small>Project amount missing</small>`
        : `<strong>${formatUSD(program.funding_usd)}</strong><small>${escapeHTML(program.funding_type || "Type not specified")} · ${escapeHTML(program.funding_source || "Funding stream not specified")}</small>`;
      const outputs = program.outputs.length
        ? `<ul>${program.outputs.map((item) => `<li><strong>${outputValue(item)}</strong> ${escapeHTML(item.unit)} · ${escapeHTML(item.label)}</li>`).join("")}</ul>`
        : `<span class="missing-value">No verified output count</span>`;
      const locator = [program.locator, sourceRecord.locator].filter(Boolean).join(" · ");
      return `<tr>
        <td data-label="Program"><strong>${escapeHTML(program.program)}</strong><small>${escapeHTML(program.organization)}</small></td>
        <td data-label="Period"><strong>${escapeHTML(program.period)}</strong><small>${program.period === "2025" ? "Calendar year" : "Fiscal year"}</small></td>
        <td data-label="Reported investment">${investment}</td>
        <td data-label="Reported activity">${outputs}<small>${escapeHTML(program.outcome_limit)}</small></td>
        <td data-label="Source and qualification">${externalLink(sourceRecord.url, sourceRecord.title)}<small>${escapeHTML(locator)}</small><small>${escapeHTML(sourceRecord.access)}</small><small>${escapeHTML(sourceRecord.limit)}</small></td>
      </tr>`;
    }).join("");
  }

  function pathwayNodeClass(stage) {
    return stage.toLowerCase().replaceAll(" ", "-");
  }

  const plainMeasures = {
    Outreach: "How many eligible people did we reach?",
    Assessment: "How long did people wait between referral and assessment?",
    Treatment: "How many accepted referrals led to a treatment intake within 30 days?",
    Continuity: "How many people who started treatment were still in treatment after 90 days?",
    Housing: "How many eligible participants obtained permanent housing?",
    Stability: "How many people placed in housing were still housed a year later?"
  };
  const fundingLabel = (item) => item.id === "settlement_encumbered" || item.label === "Encumbered" ? "Money committed (encumbered)" : item.label;

  function renderPathway() {
    $("#pathway-diagram").innerHTML = state.data.pathway.map((item) => {
      const selected = item.stage === state.pathwayStage;
      return `<button class="pathway-node node-${pathwayNodeClass(item.stage)}" type="button" data-pathway-stage="${escapeHTML(item.stage)}" aria-pressed="${selected}">
        <span>${escapeHTML(item.stage)}</span>
        <strong>${item.baseline === null ? "Starting data needed" : escapeHTML(item.baseline)}</strong>
      </button>`;
    }).join("");
    $$('[data-pathway-stage]').forEach((button) => {
      button.addEventListener("click", () => {
        state.pathwayStage = button.dataset.pathwayStage;
        renderPathway();
      });
    });
    renderPathwayDetail();

    const links = ["shelter_dashboard", "ccbhc", "open_beds"];
    $("#pathway-links").innerHTML = links.map((id) => {
      const item = source(id);
      return `<a href="${escapeHTML(item.url)}" target="_blank" rel="noopener noreferrer"><span>${escapeHTML(item.publisher)}</span><strong>${escapeHTML(item.title)}</strong><small>${escapeHTML(item.limit)}</small></a>`;
    }).join("");
  }

  function renderPathwayDetail() {
    const stage = state.data.pathway.find((item) => item.stage === state.pathwayStage);
    const relation = pathwayRelations[stage.stage];
    const programRecords = relation.programs.map((id) => state.data.programs.find((item) => item.id === id)).filter(Boolean);
    const serviceRecords = relation.services.map((name) => state.data.existing_services.find((item) => item.name === name)).filter(Boolean);
    const sourceRecords = relation.sources.map((id) => ({ id, ...source(id) }));

    let related = "";
    if (programRecords.length) {
      related += `<h4>Related local records</h4>${programRecords.map((program) => `<div class="related-record"><strong>${escapeHTML(program.organization)} · ${escapeHTML(program.program)}</strong><span>${escapeHTML(program.period)}</span><p>${escapeHTML(program.outcome_limit)}</p></div>`).join("")}`;
    }
    if (serviceRecords.length) {
      related += serviceRecords.map((service) => `<div class="related-record"><strong>${escapeHTML(service.name)}</strong><span>${escapeHTML(service.role)}</span><p>Capacity: ${service.capacity === null ? "Not verified" : escapeHTML(service.capacity)}${service.verification ? ` · ${escapeHTML(service.verification)}` : ""}</p></div>`).join("");
    }
    if (!programRecords.length && !serviceRecords.length) {
      related += `<div class="related-record is-missing"><strong>No verified local stage outcome</strong><p>The canonical evidence does not provide a local baseline for this stage.</p></div>`;
    }

    $("#pathway-detail").innerHTML = `<div class="pathway-detail-main">
      <p class="section-label">${escapeHTML(stage.stage)} / proposed measurement</p>
      <h3>${escapeHTML(plainMeasures[stage.stage] || stage.measure)}</h3><details class="research-disclosure"><summary>Exact measurement definition</summary><p>${escapeHTML(stage.measure)}</p></details>
      <dl><div><dt>Baseline</dt><dd class="missing-value">Current data not yet available</dd></div><div><dt>Likely data owner</dt><dd>${escapeHTML(stage.owner)}</dd></div><div><dt>Status</dt><dd>Proposed indicator · not observed performance</dd></div></dl>
    </div><div class="pathway-related">${related}<h4>Relevant source access</h4>${sourceRecords.map((item) => `${externalLink(item.url, item.title)}<small>${escapeHTML(item.limit)}</small>`).join("")}</div>`;
  }

  const plainOptions = {
    A: { title: "Keep the current approach", explanation: "Continue funding existing housing, treatment and recovery services without introducing a new coordination requirement.", pro: "No major administrative changes or new delivery system.", con: "Does not specifically address potential gaps between providers." },
    B: { title: "Expand treatment and recovery", explanation: "Use eligible funding to increase access to voluntary addiction treatment, recovery support and related care.", pro: "Targets addiction and overdose risk directly.", con: "People may receive treatment but still return to homelessness." },
    C: { title: "Housing First", explanation: "Prioritize stable housing with voluntary support, without requiring sobriety or treatment first.", pro: "Research supports better housing stability.", con: "Requires available housing; improvements in addiction and mental health outcomes are less certain." },
    D: { title: "Connect services and establish accountability", explanation: "Use a competitive city grant to connect existing housing, treatment and outreach providers through a lead case-management organization, verified referrals and city oversight.", pro: "Makes someone responsible for every referral and helps the city find people who were sent to a service but never received it.", con: "Requires coordination staff, partner agreements, secure data sharing and oversight; the combined model has not been tested locally." }
  };

  function plainOptionContent(option) {
    const item = plainOptions[option.id];
    return `<p class="plain-option-intro">${escapeHTML(item.explanation)}</p><dl class="plain-option-procon"><div><dt>Advantage</dt><dd>${escapeHTML(item.pro)}</dd></div><div><dt>Disadvantage</dt><dd>${escapeHTML(item.con)}</dd></div></dl>`;
  }

  function renderAlternativeFramework() {
    $("#alternative-framework").innerHTML = state.data.policy_options.map((option) => {
      const detail = state.data.policy_option_details.find((item) => item.id === option.id);
      const item = plainOptions[option.id];
      return `<article class="alternative-card">
        <header><span>${escapeHTML(option.id)}</span><h3>${escapeHTML(item.title)}</h3></header>
        ${option.id === "D" ? '<p class="section-label" style="margin:0 0 10px">Recommended approach</p>' : ""}
        ${plainOptionContent(option)}
        <details class="research-disclosure"><summary>Funding, implementation and sources</summary><dl>
          <div><dt>Municipal role</dt><dd>${escapeHTML(detail.municipal_role)}</dd></div>
          <div><dt>Settlement relationship</dt><dd>${escapeHTML(detail.settlement_relation)}</dd></div>
          <div><dt>Other funding</dt><dd>${escapeHTML(detail.other_funding)}</dd></div>
          <div><dt>Decision question</dt><dd>${escapeHTML(detail.implementation_question)}</dd></div>
        </dl><footer>${traceLinks(detail)}</footer></details>
      </article>`;
    }).join("");
  }

  function renderCriteriaFramework() {
    $("#criteria-framework").innerHTML = state.data.evaluation_criteria.map((criterion, index) => `<article>
      <span>${String(index + 1).padStart(2, "0")}</span>
      <div><h3>${escapeHTML(criterion.name)}</h3><p>${escapeHTML(criterion.question)}</p></div>
    </article>`).join("");
  }

  function logPosition(value, min = 0.25, max = 4) {
    return ((Math.log(value) - Math.log(min)) / (Math.log(max) - Math.log(min))) * 100;
  }

  function renderForestChart() {
    const records = state.data.evidence.filter((item) => item.study === "baxter" && item.value !== null && item.ci95);
    const ticks = [0.25, 0.5, 1, 2, 4];
    $("#forest-chart").innerHTML = `<div class="forest-axis">${ticks.map((tick) => `<span style="left:${logPosition(tick)}%">${tick}</span>`).join("")}</div>
      <div class="forest-reference" style="left:${logPosition(1)}%" aria-hidden="true"></div>
      ${records.map((item) => {
        const low = logPosition(item.ci95[0]);
        const high = logPosition(item.ci95[1]);
        const point = logPosition(item.value);
        return `<div class="forest-row">
          <div class="forest-label"><strong>${escapeHTML(item.outcome)}</strong><small>${escapeHTML(item.effect_measure)}</small></div>
          <div class="forest-plot" aria-hidden="true"><i class="forest-ci" style="left:${low}%;width:${high - low}%"></i><b style="left:${point}%"></b></div>
          <div class="forest-value">${item.value.toFixed(2)} <small>${item.ci95[0].toFixed(2)}–${item.ci95[1].toFixed(2)}</small></div>
        </div>`;
      }).join("")}`;
  }

  function renderMortalityChart() {
    const records = ["moud_methadone", "moud_buprenorphine"].map((id) => state.data.evidence.find((item) => item.id === id));
    const max = Math.max(...records.flatMap((item) => [item.in_treatment, item.out_of_treatment]));
    $("#mortality-chart").innerHTML = records.map((item) => `<div class="mortality-group">
      <h4>${escapeHTML(item.intervention.replace("Retention in ", ""))}</h4>
      <div class="mortality-row"><span>In treatment</span><i><b style="width:${(item.in_treatment / max) * 100}%"></b></i><strong>${item.in_treatment}</strong></div>
      <div class="mortality-row"><span>Out of treatment</span><i><b style="width:${(item.out_of_treatment / max) * 100}%"></b></i><strong>${item.out_of_treatment}</strong></div>
    </div>`).join("");
  }

  function evidenceValue(item) {
    if (item.value !== null && item.ci95) return `${item.effect_measure} ${item.value} (95% CI ${item.ci95[0]}–${item.ci95[1]})`;
    if (item.in_treatment !== undefined) return `${item.in_treatment} in treatment; ${item.out_of_treatment} out of treatment ${item.effect_measure.toLowerCase()}`;
    return "No verified numeric effect estimate";
  }

  function renderEvidenceFilters() {
    const options = [{ id: "all", name: "All evidence" }, ...state.data.policy_options];
    $("#evidence-filters").innerHTML = options.map((option) => `<button type="button" data-evidence-option="${option.id}" aria-pressed="${state.evidenceOption === option.id}">${option.id === "all" ? "All" : option.id}<span>${escapeHTML(option.name)}</span></button>`).join("");
    $$('[data-evidence-option]').forEach((button) => {
      button.addEventListener("click", () => {
        state.evidenceOption = button.dataset.evidenceOption;
        renderEvidenceFilters();
        renderEvidenceList();
      });
    });
  }

  function renderEvidenceList() {
    const records = state.data.evidence.filter((item) => state.evidenceOption === "all" || item.option_ids.includes(state.evidenceOption));
    $("#evidence-list").innerHTML = records.map((item) => {
      const study = source(item.study);
      return `<article class="evidence-card">
        <div class="status-label study">External study · options ${escapeHTML(item.option_ids.join(", "))}</div>
        <h4>${escapeHTML(item.intervention)}</h4>
        <p class="evidence-outcome">${escapeHTML(item.outcome)}</p>
        <strong class="evidence-estimate">${escapeHTML(evidenceValue(item))}</strong>
        <p>${escapeHTML(item.interpretation || "No additional interpretation recorded.")}</p>
        <dl><div><dt>Design</dt><dd>${escapeHTML(item.design || "See cited study")}</dd></div><div><dt>Comparison</dt><dd>${escapeHTML(item.comparison || "Not specified")}</dd></div></dl>
        <footer>${externalLink(study.url, study.title)}<small>${escapeHTML([study.publisher, study.published].filter(Boolean).join(" · "))}</small><small>${escapeHTML(study.limit)}</small></footer>
      </article>`;
    }).join("");
  }

  function renderTradeoffComparison() {
    const criteria = state.data.evaluation_criteria;
    $("#tradeoff-criteria-tabs").innerHTML = criteria.map((criterion) => `<button type="button" role="tab" data-tradeoff-criterion="${escapeHTML(criterion.id)}" aria-selected="${state.tradeoffCriterion === criterion.id}">${escapeHTML(criterion.name)}</button>`).join("");
    const buttons = $$('[data-tradeoff-criterion]');
    buttons.forEach((button, index) => {
      button.addEventListener("click", () => {
        state.tradeoffCriterion = button.dataset.tradeoffCriterion;
        renderTradeoffComparison();
      });
      button.addEventListener("keydown", (event) => {
        if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
        event.preventDefault();
        const direction = ["ArrowRight", "ArrowDown"].includes(event.key) ? 1 : -1;
        const next = buttons[(index + direction + buttons.length) % buttons.length];
        next.click();
        next.focus();
      });
    });

    const criterion = criteria.find((item) => item.id === state.tradeoffCriterion);
    const assessments = state.data.tradeoff_analysis[state.tradeoffCriterion];
    $("#tradeoff-grid").setAttribute("aria-label", `${criterion.name} comparison`);
    $("#tradeoff-grid").innerHTML = `<div class="tradeoff-question"><span>Selected criterion</span><strong>${escapeHTML(criterion.name)}</strong><p>${escapeHTML(criterion.question)}</p></div>${assessments.map((assessment) => {
      const option = state.data.policy_options.find((item) => item.id === assessment.option_id);
      return `<article class="tradeoff-card">
        <header><span>${escapeHTML(option.id)}</span><h3>${escapeHTML(option.name)}</h3></header>
        <dl>
          <div><dt>Evidence signal</dt><dd>${escapeHTML(assessment.evidence_signal)}</dd></div>
          <div><dt>Uncertainty</dt><dd>${escapeHTML(assessment.uncertainty)}</dd></div>
        </dl>
        <details class="research-disclosure tradeoff-support">
          <summary>Costs, implementation and sources</summary>
          <dl>
            <div><dt>Financial implication</dt><dd>${escapeHTML(assessment.financial_implication)}</dd></div>
            <div><dt>Implementation constraint</dt><dd>${escapeHTML(assessment.implementation_constraint)}</dd></div>
          </dl>
          <footer>${traceLinks(assessment) || "<span>No outcome-specific effect record linked; see stated data gaps.</span>"}</footer>
        </details>
      </article>`;
    }).join("")}`;
  }

  function renderPolicyTabs() {
    $("#policy-option-tabs").innerHTML = state.data.policy_options.map((option) => `<button type="button" role="tab" data-policy-option="${option.id}" aria-selected="${state.policyOption === option.id}"><span>${option.id}</span>${escapeHTML(option.name)}</button>`).join("");
    const buttons = $$('[data-policy-option]');
    buttons.forEach((button, index) => {
      button.addEventListener("click", () => {
        state.policyOption = button.dataset.policyOption;
        renderPolicyTabs();
        renderPolicyDetail();
      });
      button.addEventListener("keydown", (event) => {
        if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
        event.preventDefault();
        const direction = ["ArrowRight", "ArrowDown"].includes(event.key) ? 1 : -1;
        const next = buttons[(index + direction + buttons.length) % buttons.length];
        next.click();
        next.focus();
      });
    });
  }

  function renderPolicyDetail() {
    const option = state.data.policy_options.find((item) => item.id === state.policyOption);
    const detail = state.data.policy_option_details.find((item) => item.id === state.policyOption);
    const evidence = option.evidence_ids.map((id) => state.data.evidence.find((item) => item.id === id)).filter(Boolean);
    const evidenceRows = evidence.length ? evidence.map((item) => `<div><strong>${escapeHTML(item.outcome)}</strong><span>${escapeHTML(evidenceValue(item))}</span><p>${escapeHTML(item.interpretation || "See cited study and limitations.")}</p></div>`).join("") : `<p>Current contracts, capacity, costs and outcomes are required to establish the baseline. Absence of linked evidence is not evidence of no effect.</p>`;
    const isNetwork = option.id === "D";
    const checks = [
      ["01 · City HHS", "Contract and oversight", "Select a lead provider through an RFP. Specify partner obligations, funding eligibility and shared reporting requirements."],
      ["02 · Lead provider", "One accountable case manager", "Give each person a case manager who tracks whether they received the help they were referred to, using secure records with consent."],
      ["03 · Receiving provider", "Confirm the handoff", "Confirm whether someone received help, declined it or could not get it. Sending a person to another provider is not the same as delivering a service."],
      ["04 · Lead and partners", "Follow up when someone misses help", "Find out why someone did not receive help, address barriers with the other providers and give participants a way to raise concerns."],
      ["05 · City HHS", "Verify and review renewal", "Check reported results and spending against provider records where legally permitted. Require improvements before deciding whether to renew or expand funding."]
    ];
    const right = isNetwork ? `<div class="policy-linked-evidence"><h5>Proposed infrastructure · checks and balances</h5>${checks.map(([owner,action,description]) => `<div><strong>${escapeHTML(owner)}</strong><span>${escapeHTML(action)}</span><p>${escapeHTML(description)}</p></div>`).join("")}<p>Proposed contract requirements, not an existing or evaluated Providence system. <a href="#recommendation">See the implementation plan.</a></p><details><summary style="cursor:pointer;padding:12px 0;font-weight:600">Supporting research · ${evidence.length} component evidence records</summary><p>The studies support individual services; they do not establish the effect of this coordination model.</p>${evidenceRows}</details></div>` : `<div class="policy-linked-evidence"><h5>${evidence.length ? `${evidence.length} linked evidence records` : "No linked effect evidence"}</h5>${evidenceRows}</div>`;
    $("#policy-option-detail").innerHTML = `<div class="policy-option-summary"><div class="policy-letter">${option.id}</div><div><p class="section-label">${isNetwork ? "Proposed governance model" : "Evidence-linked option"}</p><h4>${escapeHTML(plainOptions[option.id].title)}</h4>${plainOptionContent(option)}<details class="research-disclosure"><summary>Funding and evidence notes</summary><p>${escapeHTML(option.notes)}</p><dl><div><dt>Settlement</dt><dd>${escapeHTML(detail.settlement_relation)}</dd></div><div><dt>Other funding</dt><dd>${escapeHTML(detail.other_funding)}</dd></div></dl><footer>${traceLinks(detail)}</footer></details></div></div>${right}`;
  }

  function proportionalAllocations(current, index, requested) {
    const next = current.slice();
    if (!Number.isInteger(index) || index < 0 || index >= 3 || !Number.isFinite(requested)) return next;
    const value = Math.max(0, Math.min(100, Math.round(requested)));
    const [first, second] = [0, 1, 2].filter((item) => item !== index);
    const remaining = 100 - value;
    const total = current[first] + current[second];
    // Round one share and assign the remainder to the other: always exactly 100%.
    // When neither category has a prior share, split evenly (first gets an odd point).
    next[index] = value;
    next[first] = total > 0 ? Math.round(remaining * current[first] / total) : Math.ceil(remaining / 2);
    next[second] = remaining - next[first];
    return next;
  }

  function rebalanceAllocation(index, requested, weights = state.allocations) {
    state.allocations = proportionalAllocations(weights, index, requested);
    renderAllocationValues();
  }

  function allocatedDollars(budget, percentages) {
    if (budget === null) return percentages.map(() => null);
    const cents = Math.round(budget * 100);
    if (!Number.isSafeInteger(cents)) return percentages.map((percent) => budget * (percent / 100));
    // Distribute leftover cents by largest fractional remainder, with stable index ties.
    // Splitting the multiplication avoids unsafe intermediate integers.
    const whole = Math.floor(cents / 100);
    const tail = cents % 100;
    const amounts = percentages.map((percent) => whole * percent + Math.floor(tail * percent / 100));
    let leftover = cents - amounts.reduce((sum, value) => sum + value, 0);
    const order = percentages.map((percent, index) => ({ index, remainder: (tail * percent) % 100 }))
      .sort((a, b) => b.remainder - a.remainder || a.index - b.index);
    for (let i = 0; i < leftover; i++) amounts[order[i].index]++;
    return amounts.map((amount) => amount / 100);
  }

  function budgetValue() {
    const raw = $("#budget-total").value.trim();
    if (raw === "") return null;
    const value = Number(raw);
    return Number.isFinite(value) && value >= 0 ? value : null;
  }

  function renderBudgetControls() {
    state.budget = state.data.budget_rules.default_hypothetical_budget_usd;
    const buckets = state.data.budget_rules.allocation_buckets;
    $("#allocation-controls").innerHTML = buckets.map((bucket, index) => `<div class="allocation-row">
      <label for="allocation-${index}"><span>${escapeHTML(bucket)}</span><output id="allocation-percent-${index}" for="allocation-${index}">${state.allocations[index]}%</output></label>
      <input id="allocation-${index}" data-allocation-index="${index}" type="range" min="0" max="100" step="1" value="${state.allocations[index]}">
      <strong id="allocation-amount-${index}"></strong>
    </div>`).join("");

    $("#unit-cost-inputs").innerHTML = buckets.map((bucket, index) => `<div class="unit-cost-row">
      <span>${escapeHTML(bucket)}</span>
      <label>Cost per user-defined unit <input data-unit-cost="${index}" type="number" min="0.01" step="0.01" inputmode="decimal" placeholder="Not verified"></label>
      <label>Unit definition <input data-unit-name="${index}" type="text" placeholder="e.g., service episode"></label>
      <output id="unit-output-${index}">No unit assumption entered</output>
    </div>`).join("");

    $$('[data-allocation-index]').forEach((input) => {
      let gestureWeights = null;
      // Hold the ratio during a drag or held key to avoid cumulative integer rounding drift.
      const captureWeights = () => { gestureWeights = state.allocations.slice(); };
      const clearWeights = () => { gestureWeights = null; };
      input.addEventListener("pointerdown", captureWeights);
      window.addEventListener("pointerup", clearWeights);
      window.addEventListener("pointercancel", clearWeights);
      input.addEventListener("keydown", (event) => {
        if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"].includes(event.key) && !event.repeat) captureWeights();
      });
      input.addEventListener("keyup", clearWeights);
      input.addEventListener("blur", clearWeights);
      input.addEventListener("input", () => rebalanceAllocation(Number(input.dataset.allocationIndex), Number(input.value), gestureWeights || state.allocations));
    });
    $("#budget-total").addEventListener("input", renderAllocationValues);
    $$('[data-unit-cost], [data-unit-name]').forEach((input) => input.addEventListener("input", renderAllocationValues));
    $("#budget-form").addEventListener("submit", (event) => event.preventDefault());
    $("#scenario-reset").addEventListener("click", resetScenario);
    $("#scenario-copy").addEventListener("click", copyScenario);
    $("#scenario-download").addEventListener("click", downloadScenario);
    renderAllocationValues();
  }

  function renderAllocationValues() {
    state.budget = budgetValue();
    const sum = state.allocations.reduce((total, value) => total + value, 0);
    const dollars = allocatedDollars(state.budget, state.allocations);
    state.allocations.forEach((percent, index) => {
      const input = $(`#allocation-${index}`);
      if (input) input.value = String(percent);
      $(`#allocation-percent-${index}`).textContent = `${percent}%`;
      $(`#allocation-amount-${index}`).textContent = state.budget === null ? "Enter a hypothetical amount" : formatUSD(dollars[index]);

      const costInput = $(`[data-unit-cost="${index}"]`);
      const nameInput = $(`[data-unit-name="${index}"]`);
      if (!costInput || !nameInput) return;
      const costRaw = costInput.value.trim();
      const cost = costRaw === "" ? null : Number(costRaw);
      const unit = nameInput.value.trim();
      const output = $(`#unit-output-${index}`);
      if (cost === null && unit === "") output.textContent = "No unit assumption entered";
      else if (!Number.isFinite(cost) || cost <= 0) output.textContent = "Enter a unit cost greater than $0";
      else if (!unit) output.textContent = "Add a unit definition before calculating";
      else if (state.budget === null) output.textContent = "Enter a hypothetical funding amount";
      else output.textContent = `${Math.floor(dollars[index] / cost).toLocaleString("en-US")} ${unit} · illustrative calculation only`;
    });
    $("#allocation-total").innerHTML = `<strong>${sum}% allocated</strong><span>${sum === 100 ? "Buckets are mutually exclusive and sum to 100%. Interface starting point only—not a recommendation." : "Allocation must total 100%."}</span>`;
  }

  function scenarioPayload() {
    const dollars = allocatedDollars(state.budget, state.allocations);
    return {
      scenario_type: "hypothetical additional funding; not a municipal commitment",
      actual_uncommitted_available_usd: null,
      hypothetical_budget_usd: state.budget,
      allocations: state.data.budget_rules.allocation_buckets.map((bucket, index) => ({
        bucket,
        percent: state.allocations[index],
        dollars: dollars[index],
        user_unit_cost_usd: $(`[data-unit-cost="${index}"]`).value.trim() === "" ? null : Number($(`[data-unit-cost="${index}"]`).value),
        user_unit_definition: $(`[data-unit-name="${index}"]`).value.trim() || null
      })),
      eligibility_review_required: true,
      outcome_projection: null,
      notes: state.data.budget_rules.notes
    };
  }

  function resetScenario() {
    $("#budget-total").value = String(state.data.budget_rules.default_hypothetical_budget_usd);
    state.allocations = [34, 33, 33];
    $$('[data-unit-cost], [data-unit-name]').forEach((input) => { input.value = ""; });
    $("#scenario-feedback").textContent = "Scenario reset.";
    renderAllocationValues();
  }

  async function copyScenario() {
    try {
      await navigator.clipboard.writeText(JSON.stringify(scenarioPayload(), null, 2));
      $("#scenario-feedback").textContent = "Hypothetical assumptions copied.";
    } catch (error) {
      $("#scenario-feedback").textContent = "Copy was unavailable. Use Export JSON instead.";
    }
  }

  function downloadScenario() {
    const blob = new Blob([JSON.stringify(scenarioPayload(), null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "providence-hypothetical-budget-scenario.json";
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    $("#scenario-feedback").textContent = "Hypothetical scenario exported.";
  }

  function precedentCard(precedent) {
    const item = source(precedent.source_id);
    return `<article class="precedent-card">
      <header>
        <span>${escapeHTML(precedent.location)} / established ${escapeHTML(precedent.established)}</span>
        <strong>${escapeHTML(precedent.evidence_type)}</strong>
      </header>
      <h5>${escapeHTML(precedent.program)}</h5>
      <p>${escapeHTML(precedent.structure)}</p>
      <div class="precedent-sample">${escapeHTML(precedent.sample)}</div>
      <ul class="precedent-measures">
        ${precedent.metrics.map((metric) => `<li><strong>${escapeHTML(metric.value)}</strong><span>${escapeHTML(metric.label)}</span><small>${escapeHTML(metric.cohort)}</small></li>`).join("")}
      </ul>
      <p class="precedent-limit"><strong>How to read this:</strong> ${escapeHTML(precedent.interpretation)}</p>
      <footer>${externalLink(item.url, `Read the original ${item.publisher} source`)}</footer>
    </article>`;
  }

  function renderRecommendation() {
    const recommendation = state.data.preliminary_recommendation;
    const option = state.data.policy_options.find((item) => item.id === recommendation.option_id);
    $("#recommendation-content").innerHTML = `<div class="recommendation-banner">
      <div class="status-label proposed">${escapeHTML(recommendation.status)}</div>
      <span>Option ${escapeHTML(option.id)} / ${escapeHTML(option.name)}</span>
      <h3>Connect existing providers through a 12-month pilot</h3><p>Give each participant a case manager who connects them to housing, voluntary treatment and recovery support. Require providers to confirm whether people receive help, and have the city verify results before renewing funding. This proposed network has not been tested locally.</p><details class="research-disclosure"><summary>Full recommendation</summary><p>${escapeHTML(recommendation.title)}. ${escapeHTML(recommendation.summary)}</p></details>
    </div>
    <div class="recommendation-rationale">
      <h4>Why this approach?</h4>
      ${recommendation.rationale.map((item) => `<article><p>${escapeHTML(item.text)}</p><footer>${traceLinks(item)}</footer></article>`).join("")}
    </div>
    <div class="recommendation-guardrail">
      <span>What the money can pay for</span>
      <strong>${escapeHTML(recommendation.funding_guardrail)}</strong>
      <p>${externalLink(source("state_settlement").url, source("state_settlement").title)}${externalLink(source("city_settlement").url, source("city_settlement").title)}</p>
    </div>
    <div class="recommendation-columns">
      <div><h4>How the city would do it</h4><ol><li>Check how much money is available, what it can legally pay for, and which providers have capacity. Invite competitive proposals.</li><li>Select a lead provider and give each participant a case manager.</li><li>Require receiving providers to confirm whether people received, declined or could not access services.</li><li>Follow up on missed referrals, resolve problems with partners and give participants a way to raise concerns.</li><li>Have the city check reported results and spending every quarter, protecting personal information.</li><li>Review costs, feedback and outcomes before renewing, changing or expanding the pilot.</li></ol><details class="research-disclosure"><summary>Full contract and implementation requirements</summary><ol>${recommendation.implementation_steps.map((item) => `<li>${escapeHTML(item)}</li>`).join("")}</ol></details></div>
      <div><h4>Potential partners</h4><ul>${recommendation.potential_partners.map((item) => `<li>${escapeHTML(item)}</li>`).join("")}</ul><h4>What the city would measure</h4><ul>${recommendation.measurement.map((item) => `<li>${escapeHTML(item)}</li>`).join("")}</ul></div>
    </div>
    <section class="recommendation-precedents" aria-labelledby="precedents-title">
      <div class="precedents-heading">
        <p class="section-label">External implementation evidence</p>
        <h4 id="precedents-title">Has a similar approach worked elsewhere?</h4>
        <p>Two precedents answer different questions: one tests whether existing providers can be coordinated; the other tests a related supportive-housing intervention.</p>
      </div>
      <div class="precedent-grid">${recommendation.precedents.map(precedentCard).join("")}</div>
      <div class="precedent-takeaway"><span>Meaning for Providence</span><p>${escapeHTML(recommendation.precedent_takeaway)}</p></div>
    </section>
    <div class="recommendation-uncertainty"><p><strong>What we still need to know:</strong> available funding, provider capacity, local costs and whether the pilot actually improves outcomes.</p><details class="research-disclosure"><summary>Full limitations and remaining questions</summary><ul>${recommendation.uncertainties.map((item) => `<li>${escapeHTML(item)}</li>`).join("")}</ul></details></div>`;
  }

  function renderAccountability() {
    $("#kpi-table-body").innerHTML = state.data.pathway.map((item) => `<tr>
      <td data-label="Proposed indicator"><strong>${escapeHTML(plainMeasures[item.stage] || item.measure)}</strong><small>${escapeHTML(item.stage)} stage</small><details class="research-disclosure"><summary>Exact definition</summary><p>${escapeHTML(item.measure)}</p></details></td>
      <td data-label="Baseline"><strong class="missing-value">Current data not yet available</strong></td>
      <td data-label="Likely data owner">${escapeHTML(item.owner)}</td>
      <td data-label="Cadence / status"><strong>Quarterly — proposed</strong><small>Define who is counted and when</small></td>
    </tr>`).join("");

    $("#data-gap-list").innerHTML = state.data.data_gaps.map((gap, index) => {
      const custodian = gapCustodians[index];
      const owner = custodian.source ? externalLink(source(custodian.source).url, custodian.owner) : escapeHTML(custodian.owner);
      return `<article><span>${String(index + 1).padStart(2, "0")}</span><div><h4>${escapeHTML(gap)}</h4><p>Likely custodian: ${owner}</p></div></article>`;
    }).join("");

    $("#verification-list").innerHTML = state.data.verification_log.map((item) => `<li>${escapeHTML(item)}</li>`).join("");
    $("#source-registry").innerHTML = Object.entries(state.data.sources).map(([id, item]) => `<article>
      <div><span>${escapeHTML(id)}</span><strong>${escapeHTML(item.publisher)}</strong></div>
      <h4>${externalLink(item.url, item.title)}</h4>
      <dl><div><dt>Published</dt><dd>${escapeHTML(item.published || "Not recorded")}</dd></div><div><dt>Locator</dt><dd>${escapeHTML(item.locator || "No page locator recorded")}</dd></div><div><dt>Access status</dt><dd>${escapeHTML(item.access)}</dd></div></dl>
      <p>${escapeHTML(item.limit)}</p>
    </article>`).join("");
  }

  function renderAIContribution() {
    const disclosure = state.data.ai_contribution;
    $("#ai-contribution-list").innerHTML = disclosure.activities.map((item, index) => `<li><span>${String(index + 1).padStart(2, "0")}</span><p>${escapeHTML(item)}</p></li>`).join("");
    $("#peer-replication").innerHTML = `<div class="status-label proposed">Peer replication</div><h3>${escapeHTML(disclosure.peer_replication_status)}</h3><p>${escapeHTML(disclosure.peer_replication_note)}</p>`;
  }

  function attachProgramControls() {
    $("#program-search").addEventListener("input", (event) => {
      state.programQuery = event.target.value;
      renderPrograms();
    });
    $("#program-period").addEventListener("change", (event) => {
      state.programPeriod = event.target.value;
      renderPrograms();
    });
  }

  function renderAll() {
    renderProblemOpportunity();
    renderBrief();
    renderFunding();
    renderPrograms();
    attachProgramControls();
    renderPathway();
    renderAlternativeFramework();
    renderCriteriaFramework();
    renderForestChart();
    renderMortalityChart();
    renderEvidenceFilters();
    renderEvidenceList();
    renderTradeoffComparison();
    renderPolicyTabs();
    renderPolicyDetail();
    renderRecommendation();
    renderBudgetControls();
    renderAccountability();
    renderAIContribution();
    const eligibility = source(state.data.budget_rules.eligibility_source);
    $("#eligibility-link").href = eligibility.url;
    $("#eligibility-link").target = "_blank";
    $("#eligibility-link").rel = "noopener noreferrer";
  }

  function showLoadError(error) {
    const intro = $(".decision-intro-copy");
    const notice = document.createElement("p");
    notice.className = "data-load-error";
    notice.textContent = "Decision-support evidence could not be loaded. The map and academic proposal remain available; no missing values have been substituted.";
    intro.append(notice);
    console.error("Decision tool initialization failed", error);
  }

  async function initializeDecisionTool() {
    try {
      const response = await fetch(DATA_URL, { cache: "no-store" });
      if (!response.ok) throw new Error(`Evidence request failed with ${response.status}`);
      const data = await response.json();
      validateEvidence(data);
      state.data = data;
      renderAll();
      if (window.location.hash) {
        const target = document.querySelector(window.location.hash);
        if (target) requestAnimationFrame(() => requestAnimationFrame(() => {
          const root = document.documentElement;
          const priorBehavior = root.style.scrollBehavior;
          root.style.scrollBehavior = "auto";
          target.scrollIntoView({ block: "start" });
          root.style.scrollBehavior = priorBehavior;
        }));
      }
      window.__decisionTool = {
        ready: true,
        sourceCount: Object.keys(data.sources).length,
        metricCount: data.metrics.length,
        programCount: data.programs.length,
        evidenceCount: data.evidence.length,
        pathwayCount: data.pathway.length,
        getScenario: scenarioPayload,
        rebalanceAllocation,
        resetScenario
      };
    } catch (error) {
      window.__decisionTool = { ready: false, error: String(error) };
      showLoadError(error);
    }
  }

  initializeDecisionTool();
})();
