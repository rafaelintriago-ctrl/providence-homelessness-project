import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";

const evidencePath = new URL("../docs/research/municipal_evidence.json", import.meta.url);
const htmlPath = new URL("../docs/index.html", import.meta.url);
const scriptPath = new URL("../docs/decision-tool.js", import.meta.url);

const data = JSON.parse(await readFile(evidencePath, "utf8"));
const html = await readFile(htmlPath, "utf8");
const clientScript = await readFile(scriptPath, "utf8");

assert.equal(Object.keys(data.sources).length, 15, "source registry must contain 15 records");
assert.equal(data.metrics.length, 19, "metric registry must contain 19 measures");
assert.equal(data.programs.length, 6, "program registry must contain 6 selected records");
assert.equal(data.evidence.length, 9, "academic evidence registry must contain 9 records");
assert.equal(data.existing_services.length, 3, "existing-service registry must contain 3 records");
assert.equal(data.pathway.length, 6, "pathway must contain 6 proposed stages");
assert.equal(data.policy_options.length, 4, "comparison must contain 4 policy options");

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
  "explore", "decision-support", "funding", "pathway", "evidence-explorer",
  "policy-compare", "scenarios", "accountability", "research", "map-method"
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
assert.match(html, /not a mandatory sequence/i, "missing non-linear pathway warning");
assert.match(html, /not a medication ranking/i, "missing mortality comparison limitation");
assert.match(clientScript, /actual_uncommitted_available_usd:\s*null/, "scenario export must retain missing actual balance");
assert.match(clientScript, /outcome_projection:\s*null/, "scenario export must not invent outcomes");
assert.doesNotMatch(clientScript, /\|\|\s*0/g, "client must not coerce missing evidence values to zero");

console.log("Decision-support validation passed:");
console.log(`  ${Object.keys(data.sources).length} sources, ${data.metrics.length} measures, ${data.programs.length} local records`);
console.log(`  ${data.evidence.length} evidence records, ${data.policy_options.length} policy options, ${data.pathway.length} proposed stages`);
console.log("  Missing balances, unit costs and pathway baselines remain null");
