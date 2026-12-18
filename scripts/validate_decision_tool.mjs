import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";

const evidencePath = new URL("../docs/research/municipal_evidence.json", import.meta.url);
const htmlPath = new URL("../docs/index.html", import.meta.url);
const scriptPath = new URL("../docs/decision-tool.js", import.meta.url);

const data = JSON.parse(await readFile(evidencePath, "utf8"));
const html = await readFile(htmlPath, "utf8");
const clientScript = await readFile(scriptPath, "utf8");

assert.equal(Object.keys(data.sources).length, 17, "source registry must contain 17 records");
assert.equal(data.metrics.length, 19, "metric registry must contain 19 measures");
assert.equal(data.programs.length, 6, "program registry must contain 6 selected records");
assert.equal(data.evidence.length, 9, "academic evidence registry must contain 9 records");
assert.equal(data.existing_services.length, 3, "existing-service registry must contain 3 records");
assert.equal(data.pathway.length, 6, "pathway must contain 6 proposed stages");
assert.equal(data.policy_options.length, 4, "comparison must contain 4 policy options");
assert.equal(data.evaluation_criteria.length, 7, "comparison must contain 7 evaluation criteria");
assert.equal(data.policy_option_details.length, 4, "each policy option must have an implementation record");

const sourceIds = new Set(Object.keys(data.sources));
for (const [sourceId, source] of Object.entries(data.sources)) {
  assert.ok(source.url, `source ${sourceId} must retain a URL`);
  assert.match(source.url, /^https:\/\//, `source ${sourceId} must use an HTTPS URL`);
  assert.ok(source.title, `source ${sourceId} must retain a title`);
  assert.ok(source.access, `source ${sourceId} must retain an access status`);
  assert.ok(source.limit, `source ${sourceId} must retain an explicit limitation`);
}

for (const record of [...data.metrics, ...data.programs, ...data.existing_services]) {
  assert.ok(sourceIds.has(record.source_id), `${record.id || record.name} has an unresolved source_id`);
}

const evidenceIds = new Set(data.evidence.map((record) => record.id));
for (const record of data.evidence) {
  assert.ok(sourceIds.has(record.study), `${record.id} has an unresolved study source`);
  assert.ok(record.option_ids.length > 0, `${record.id} must retain its policy links`);
}
for (const option of data.policy_options) {
  for (const evidenceId of option.evidence_ids) {
    assert.ok(evidenceIds.has(evidenceId), `${option.id} references missing evidence ${evidenceId}`);
  }
}

const optionIds = new Set(data.policy_options.map((option) => option.id));
for (const detail of data.policy_option_details) {
  assert.ok(optionIds.has(detail.id), `option detail ${detail.id} is unresolved`);
  assert.ok(detail.settlement_relation, `${detail.id} must retain an eligibility qualification`);
  assert.ok(detail.other_funding, `${detail.id} must distinguish other funding`);
  for (const sourceId of detail.source_ids) {
    assert.ok(sourceIds.has(sourceId), `${detail.id} references missing source ${sourceId}`);
  }
}
for (const criterion of data.evaluation_criteria) {
  const assessments = data.tradeoff_analysis[criterion.id];
  assert.equal(assessments.length, 4, `${criterion.id} must compare all four options`);
  assert.deepEqual(new Set(assessments.map((item) => item.option_id)), optionIds, `${criterion.id} option coverage is incomplete`);
  for (const assessment of assessments) {
    assert.ok(assessment.evidence_signal, `${criterion.id}/${assessment.option_id} missing evidence signal`);
    assert.ok(assessment.financial_implication, `${criterion.id}/${assessment.option_id} missing financial implication`);
    assert.ok(assessment.implementation_constraint, `${criterion.id}/${assessment.option_id} missing implementation constraint`);
    assert.ok(assessment.uncertainty, `${criterion.id}/${assessment.option_id} missing uncertainty`);
    assert.equal(assessment.rating, undefined, `${criterion.id}/${assessment.option_id} must not contain a rating`);
    for (const evidenceId of assessment.evidence_ids) assert.ok(evidenceIds.has(evidenceId), `${criterion.id} references missing evidence ${evidenceId}`);
    for (const sourceId of assessment.source_ids) assert.ok(sourceIds.has(sourceId), `${criterion.id} references missing source ${sourceId}`);
  }
}

assert.equal(data.preliminary_recommendation.option_id, "D", "preliminary direction must identify option D for review");
assert.equal(data.preliminary_recommendation.status, "Preliminary direction — student review required", "recommendation must remain review-flagged");
assert.match(data.preliminary_recommendation.funding_guardrail, /not a current available balance/i, "recommendation must retain the funding guardrail");
assert.equal(data.preliminary_recommendation.precedents.length, 2, "recommendation must contain two verified precedents");
const vitalPrecedent = data.preliminary_recommendation.precedents.find((item) => item.id === "vital");
const denverPrecedent = data.preliminary_recommendation.precedents.find((item) => item.id === "denver_sib");
assert.ok(vitalPrecedent, "missing Vital precedent");
assert.ok(denverPrecedent, "missing Denver precedent");
assert.equal(vitalPrecedent.sample, "Housing-status cohorts: 74 participants at 12 months; 37 participants at 24 months", "Vital cohort wording changed");
assert.deepEqual(vitalPrecedent.metrics.map((item) => item.value), ["28%", "22%", "46%"], "Vital housing findings changed");
assert.match(vitalPrecedent.interpretation, /not causal estimates/i, "Vital must retain its observational limitation");
assert.match(vitalPrecedent.interpretation, /not measure continuous housing retention/i, "Vital must not be framed as continuous retention");
assert.match(denverPrecedent.sample, /724 individuals randomized/i, "Denver trial sample changed");
assert.deepEqual(denverPrecedent.metrics.map((item) => item.value), ["86%", "40%", "65%"], "Denver trial findings changed");
assert.match(denverPrecedent.interpretation, /three years/i, "Denver service-use horizon must remain explicit");
assert.match(denverPrecedent.interpretation, /living participants who entered housing/i, "Denver housing denominator must remain explicit");
for (const precedent of data.preliminary_recommendation.precedents) {
  assert.ok(sourceIds.has(precedent.source_id), `${precedent.id} has an unresolved precedent source`);
  assert.equal(precedent.metrics.length, 3, `${precedent.id} must contain three verified measures`);
}
assert.match(data.preliminary_recommendation.precedent_takeaway, /Neither city implemented the exact Providence proposal/i, "transfer limitation must remain explicit");
assert.equal(data.ai_contribution.peer_replication_status, "Awaiting student input", "human peer replication must remain awaiting input");
assert.match(data.ai_contribution.peer_replication_note, /No human peer replication/i, "peer disclosure must not claim undocumented review");

const allowedQualifiers = new Set(["reported", "approximately", "more_than", "plus"]);
for (const metric of data.metrics) {
  assert.ok(allowedQualifiers.has(metric.qualifier), `${metric.id} has an unexpected qualifier`);
}
for (const program of data.programs) {
  for (const output of program.outputs) {
    assert.ok(output.qualifier === undefined || allowedQualifiers.has(output.qualifier), `${program.id} has an unexpected output qualifier`);
  }
}

assert.equal(data.budget_rules.actual_uncommitted_available_usd, null, "actual available balance must remain missing");
assert.equal(data.budget_rules.default_hypothetical_budget_usd, 500000, "hypothetical starting amount changed");
assert.equal(data.budget_rules.allocation_buckets.length, 3, "budget must retain 3 mutually exclusive buckets");
for (const [bucket, unitCost] of Object.entries(data.budget_rules.unit_costs_usd)) {
  assert.equal(unitCost, null, `${bucket} unit cost must remain missing`);
}
for (const stage of data.pathway) {
  assert.equal(stage.baseline, null, `${stage.stage} baseline must remain missing`);
  assert.ok(stage.owner, `${stage.stage} must retain a proposed data owner`);
}

const requiredIds = [
  "explore", "decision-support", "problem-definition", "assemble-evidence", "funding", "pathway",
  "alternatives-analysis", "criteria-analysis", "evidence-explorer", "tradeoffs", "policy-compare",
  "recommendation", "decision-workbench", "scenarios", "accountability", "ai-methods", "research", "map-method"
];
for (const id of requiredIds) {
  assert.match(html, new RegExp(`id=["']${id}["']`), `missing required section #${id}`);
}

const documentIds = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
assert.equal(new Set(documentIds).size, documentIds.length, "static HTML contains duplicate IDs");
const documentIdSet = new Set(documentIds);
for (const match of html.matchAll(/href="#([^"]+)"/g)) {
  assert.ok(documentIdSet.has(match[1]), `anchor link #${match[1]} has no static target`);
}

const localReferences = [...html.matchAll(/(?:href|src)="([^"]+)"/g)]
  .map((match) => match[1])
  .filter((reference) => !reference.startsWith("#") && !reference.startsWith("http"))
  .map((reference) => reference.split("#")[0].split("?")[0]);
for (const reference of new Set(localReferences)) {
  await access(new URL(`../docs/${reference}`, import.meta.url));
}

for (const asset of [
  "vendor/maplibre-gl.css", "styles.css", "vendor/maplibre-gl.js", "app.js",
  "decision-tool.js", "research/municipal_evidence.json"
]) {
  const escaped = asset.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  assert.match(`${html}\n${clientScript}`, new RegExp(escaped), `missing asset reference ${asset}`);
}

assert.match(html, /Actual current available balance: Not verified/, "missing budget availability warning");
assert.match(html, /not a required sequence/i, "missing non-linear pathway warning");
assert.match(html, /not between medications/i, "missing mortality comparison limitation");
for (let step = 1; step <= 8; step += 1) assert.match(html, new RegExp(`Step ${step}\\b`), `missing eightfold-path step ${step}`);
assert.match(html, /Create a provider coordination and accountability network/i, "missing recommendation heading");
assert.match(html, /original map-rendering failure/i, "missing AI map-failure disclosure");
assert.match(clientScript, /Has a similar approach worked elsewhere\?/, "missing precedent subsection heading");
assert.match(clientScript, /Read the original/, "precedent cards must link to original sources");
assert.match(clientScript, /actual_uncommitted_available_usd:\s*null/, "scenario export must retain missing actual balance");
assert.match(clientScript, /outcome_projection:\s*null/, "scenario export must not invent outcomes");
assert.doesNotMatch(clientScript, /\|\|\s*0/g, "client must not coerce missing evidence values to zero");

console.log("Decision-support validation passed:");
console.log(`  ${Object.keys(data.sources).length} sources, ${data.metrics.length} measures, ${data.programs.length} local records`);
console.log(`  ${data.evidence.length} evidence records, ${data.policy_options.length} policy options, ${data.pathway.length} proposed stages`);
console.log("  Missing balances, unit costs and pathway baselines remain null");
