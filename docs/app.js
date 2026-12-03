"use strict";

const services = [
  { id: "tpc-main", name: "The Providence Center", category: "mental", address: "530 North Main Street, Providence, RI", lat: 41.84, lon: -71.41, service: "Community behavioral health / outpatient services", source: "https://preventoverdoseri.org/get-help/", provider: "https://www.providencecenter.org/contact-us", coordinateNote: "Source coordinates rounded to 0.01 degrees; approximate area, not building location." },
  { id: "tpc-hope", name: "The Providence Center — Hope Street", category: "mental", address: "520 Hope Street, Providence, RI", lat: 41.84, lon: -71.40, service: "Outpatient services", source: "https://preventoverdoseri.org/get-help/", provider: "https://www.providencecenter.org/", coordinateNote: "Source coordinates rounded to 0.01 degrees; approximate area, not building location." },
  { id: "tpc-thurbers", name: "The Providence Center — Thurbers Avenue", category: "mental", address: "134 Thurbers Avenue, Suite 212, Providence, RI", lat: 41.80, lon: -71.41, service: "Outpatient services", source: "https://preventoverdoseri.org/get-help/", provider: "https://www.providencecenter.org/", coordinateNote: "Source coordinates rounded to 0.01 degrees; approximate area, not building location." },
  { id: "tpc-prairie", name: "The Providence Center — Prairie Avenue", category: "mental", address: "355 Prairie Avenue, Providence, RI", lat: 41.80, lon: -71.42, service: "Outpatient services", source: "https://preventoverdoseri.org/get-help/", provider: "https://www.providencecenter.org/", coordinateNote: "Source coordinates rounded to 0.01 degrees; approximate area, not building location." },
  { id: "tpc-duncan", name: "The Providence Center — Duncan Drive", category: "addiction", address: "360 Duncan Drive, Providence, RI", lat: 41.84, lon: -71.38, service: "Detoxification / outpatient services", source: "https://preventoverdoseri.org/get-help/", provider: "https://www.providencecenter.org/", coordinateNote: "Source coordinates rounded to 0.01 degrees; approximate area, not building location." },
  { id: "codac", name: "CODAC Providence", category: "addiction", address: "349 Huntington Avenue, Providence, RI", lat: 41.81, lon: -71.44, service: "Medication treatment and outpatient services", source: "https://preventoverdoseri.org/get-help/", provider: "https://www.codacinc.org/locations/codac-providence", coordinateNote: "Source coordinates rounded to 0.01 degrees; approximate area, not building location." },
  { id: "bhg", name: "BHG Providence Treatment Center", category: "addiction", address: "191 Nashua Street, Providence, RI", lat: 41.86, lon: -71.40, service: "Medication-assisted treatment", source: "https://preventoverdoseri.org/get-help/", provider: "https://www.bhgrecovery.com/locations/providence", coordinateNote: "Source coordinates rounded to 0.01 degrees; approximate area, not building location." },
  { id: "amos", name: "Amos House — public service office", category: "housing", address: "460 Pine Street, Providence, RI", lat: 41.81, lon: -71.42, service: "Housing and recovery services; public contact and naloxone drop-in site", source: "https://preventoverdoseri.org/get-naloxone/", provider: "https://amoshouse.com/contact", coordinateNote: "Source coordinates rounded to 0.01 degrees; approximate area, not building location." },
  { id: "victa", name: "VICTA", category: "addiction", address: "110 Elmwood Avenue, Providence, RI", lat: 41.81, lon: -71.42, service: "Outpatient and medication-assisted treatment; outpatient detoxification", source: "https://preventoverdoseri.org/get-help/", provider: "https://www.victalife.com", coordinateNote: "Source coordinates rounded to 0.01 degrees; approximate area, not building location." }
];

const metrics = {
  chronic: [408, "Individuals reported as chronically homeless"],
  mental: [128, "Individuals reported with mental illness"],
  co: [120, "Individuals reported with co-occurring mental illness and substance use"],
  substance: [21, "Individuals reported with chronic substance abuse (source terminology)"]
};

const policies = [
  {
    label: "A / Baseline",
    title: "Maintain existing programs",
    description: "Continue current housing and behavioral health services without a new municipal initiative. Assess existing coverage, costs and outcomes.",
    evidence: "Establish a baseline for coverage, expenditure and outcomes. Evidence needed: current service capacity and housing placements."
  },
  {
    label: "B / Treatment-focused",
    title: "Expand treatment and recovery services",
    description: "Prioritize voluntary psychiatric care, evidence-based addiction treatment, peer support, outreach and recovery housing for people who choose it. Evaluate access and continuity of treatment without making emergency shelter conditional on treatment.",
    evidence: "Evidence needed: engagement, continuity, overdose outcomes, waiting times and costs."
  },
  {
    label: "C / Housing-focused",
    title: "Expand Housing First",
    description: "Prioritize stable housing without sobriety or treatment prerequisites, with accessible voluntary behavioral health and supportive services.",
    evidence: "Evidence needed: housing retention, availability, clinical outcomes and fiscal cost."
  },
  {
    label: "D / Integrated care",
    title: "Coordinate housing, treatment and case management",
    description: "Develop a coordinated pathway linking housing assistance to individualized psychiatric care, addiction treatment, harm reduction and ongoing case management through partnerships. Preserve voluntary treatment access and low-barrier housing.",
    evidence: "Evidence needed: staffing, partnerships, access, outcomes and implementation costs."
  }
];

const categoryNames = {
  mental: "Behavioral health",
  addiction: "Addiction treatment",
  housing: "Housing / recovery"
};

const categoryColors = {
  mental: "#f36f50",
  addiction: "#e8ba65",
  housing: "#79bfd3"
};

const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

let map = null;
let selectedServiceId = null;
let markerRecords = [];
const activeCategories = new Set(["mental", "addiction", "housing"]);
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

window.__providenceApp = {
  mapReady: false,
  tileErrors: 0,
  serviceCount: services.length,
  visibleServiceCount: services.length,
  mapEngine: "MapLibre GL JS 5.24.0"
};

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function createExternalLink(text, href) {
  const anchor = createElement("a", "", text);
  anchor.href = href;
  anchor.target = "_blank";
  anchor.rel = "noopener noreferrer";
  return anchor;
}

function switchRailTab(name) {
  const isOverview = name === "overview";
  $("#tab-overview").setAttribute("aria-selected", String(isOverview));
  $("#tab-services").setAttribute("aria-selected", String(!isOverview));
  $("#overview-panel").hidden = !isOverview;
  $("#services-panel").hidden = isOverview;
}

$("#tab-overview").addEventListener("click", () => switchRailTab("overview"));
$("#tab-services").addEventListener("click", () => switchRailTab("services"));

$$('[data-metric]').forEach((button) => {
  button.addEventListener("click", () => {
    const [value, description] = metrics[button.dataset.metric];
    $("#metric-value").textContent = String(value);
    $("#metric-description").textContent = description;
    $$('[data-metric]').forEach((candidate) => {
      const active = candidate === button;
      candidate.classList.toggle("is-active", active);
      candidate.setAttribute("aria-pressed", String(active));
    });
  });
});

function visibleServices() {
  return services.filter((service) => activeCategories.has(service.category));
}

function coordinateGroups(items) {
  const groups = new Map();
  items.forEach((service) => {
    const key = `${service.lat},${service.lon}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(service);
  });
  return Array.from(groups.values());
}

function renderServiceList() {
  const visible = visibleServices();
  const list = $("#service-list");
  list.replaceChildren();
  $("#service-summary").textContent = `${visible.length} selected public location${visible.length === 1 ? "" : "s"}`;
  $("#visible-count").textContent = `${visible.length} location${visible.length === 1 ? "" : "s"}`;
  window.__providenceApp.visibleServiceCount = visible.length;

  visible.forEach((service) => {
    const button = createElement("button", "service-item");
    button.type = "button";
    button.dataset.serviceId = service.id;
    button.setAttribute("aria-current", String(service.id === selectedServiceId));
    const dot = createElement("i", `service-dot ${service.category}`);
    dot.setAttribute("aria-hidden", "true");
    const copy = createElement("span", "", service.name);
    copy.append(createElement("small", "", service.address));
    button.append(dot, copy);
    button.addEventListener("click", () => selectService(service, true));
    list.append(button);
  });
}

function updateFilterControls() {
  const allActive = activeCategories.size === Object.keys(categoryNames).length;
  const allButton = $('[data-filter="all"]');
  allButton.classList.toggle("is-active", allActive);
  allButton.setAttribute("aria-pressed", String(allActive));

  $$('[data-filter]:not([data-filter="all"])').forEach((button) => {
    const active = activeCategories.has(button.dataset.filter);
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}

function applyFilters() {
  if (selectedServiceId && !visibleServices().some((service) => service.id === selectedServiceId)) {
    closeDetail();
  }
  updateFilterControls();
  renderServiceList();
  renderMarkers();
}

$$('[data-filter]').forEach((button) => {
  button.addEventListener("click", () => {
    const category = button.dataset.filter;
    if (category === "all") {
      Object.keys(categoryNames).forEach((name) => activeCategories.add(name));
    } else if (activeCategories.has(category)) {
      if (activeCategories.size > 1) activeCategories.delete(category);
    } else {
      activeCategories.add(category);
    }
    applyFilters();
  });
});

function closeDetail() {
  selectedServiceId = null;
  $("#map-detail").hidden = true;
  updateSelectedMarkers();
  renderServiceList();
}

$("#detail-close").addEventListener("click", closeDetail);

function updateSelectedMarkers() {
  markerRecords.forEach(({ element, services: markerServices }) => {
    element.classList.toggle("is-selected", markerServices.some((service) => service.id === selectedServiceId));
  });
}

function selectService(service, moveMap) {
  selectedServiceId = service.id;
  const detail = $("#map-detail");
  const content = $("#map-detail-content");
  const label = createElement("p", "section-label", categoryNames[service.category]);
  const title = createElement("h3", "", service.name);
  const address = createElement("p", "", service.address);
  const serviceText = createElement("p", "", service.service);
  const coordinateNote = createElement("p", "", "Coordinates are rounded; contact the provider to verify availability and eligibility.");
  const provider = createExternalLink("Provider website", service.provider);
  const source = createExternalLink("Source directory", service.source);
  content.replaceChildren(label, title, address, serviceText, coordinateNote, provider, source);
  detail.hidden = false;
  updateSelectedMarkers();
  renderServiceList();

  if (moveMap && map) {
    map.flyTo({ center: [service.lon, service.lat], zoom: Math.max(map.getZoom(), 14.2), duration: reduceMotion ? 0 : 900 });
  }
}

function showSharedLocation(group) {
  selectedServiceId = null;
  const detail = $("#map-detail");
  const content = $("#map-detail-content");
  const label = createElement("p", "section-label", "Shared approximate coordinate");
  const title = createElement("h3", "", `${group.length} services in this area`);
  const explanation = createElement("p", "", "The source publishes rounded coordinates. Choose a provider to view its exact reported street address.");
  const choices = createElement("div", "shared-location-list");
  group.forEach((service) => {
    const button = createElement("button", "", service.name);
    button.type = "button";
    button.addEventListener("click", () => selectService(service, false));
    choices.append(button);
  });
  content.replaceChildren(label, title, explanation, choices);
  detail.hidden = false;
  updateSelectedMarkers();
}

function renderMarkers() {
  markerRecords.forEach(({ marker }) => marker.remove());
  markerRecords = [];
  if (!map) return;

  coordinateGroups(visibleServices()).forEach((group) => {
    const first = group[0];
    const element = createElement("button", "service-marker");
    element.type = "button";
    element.style.setProperty("--marker", categoryColors[first.category]);
    element.dataset.serviceIds = group.map((service) => service.id).join(",");
    element.setAttribute("aria-label", group.length === 1 ? first.name : `${group.length} services near this approximate coordinate`);
    element.title = group.map((service) => service.name).join(" / ");
    if (group.length > 1) element.append(createElement("span", "marker-count", String(group.length)));
    element.addEventListener("click", () => {
      if (group.length === 1) selectService(first, false);
      else showSharedLocation(group);
    });
    const marker = new maplibregl.Marker({ element, anchor: "center" })
      .setLngLat([first.lon, first.lat])
      .addTo(map);
    markerRecords.push({ marker, element, services: group });
  });
  updateSelectedMarkers();
}

function mapStyle() {
  return {
    version: 8,
    glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
    sources: {
      "osm-fallback": {
        type: "raster",
        tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
        tileSize: 256,
        maxzoom: 19,
        attribution: "© OpenStreetMap contributors"
      },
      openmaptiles: {
        type: "vector",
        url: "https://tiles.openfreemap.org/backup_planet",
        attribution: "© OpenStreetMap contributors · OpenFreeMap"
      }
    },
    layers: [
      { id: "background", type: "background", paint: { "background-color": "#12171c" } },
      {
        id: "osm-fallback-layer",
        type: "raster",
        source: "osm-fallback",
        paint: {
          "raster-saturation": -1,
          "raster-brightness-min": 0.02,
          "raster-brightness-max": 0.42,
          "raster-contrast": 0.25
        }
      },
      {
        id: "landcover",
        type: "fill",
        source: "openmaptiles",
        "source-layer": "landcover",
        paint: { "fill-color": "#151d20", "fill-opacity": 0.78 }
      },
      {
        id: "landuse",
        type: "fill",
        source: "openmaptiles",
        "source-layer": "landuse",
        paint: { "fill-color": "#182127", "fill-opacity": 0.72 }
      },
      {
        id: "water",
        type: "fill",
        source: "openmaptiles",
        "source-layer": "water",
        paint: { "fill-color": "#091015" }
      },
      {
        id: "waterway",
        type: "line",
        source: "openmaptiles",
        "source-layer": "waterway",
        paint: { "line-color": "#25323a", "line-width": 1 }
      },
      {
        id: "buildings",
        type: "fill",
        source: "openmaptiles",
        "source-layer": "building",
        minzoom: 12,
        paint: { "fill-color": "#0d1216", "fill-outline-color": "#20282e", "fill-opacity": 0.74 }
      },
      {
        id: "roads-minor",
        type: "line",
        source: "openmaptiles",
        "source-layer": "transportation",
        filter: ["match", ["get", "class"], ["minor", "service", "track", "path"], true, false],
        paint: {
          "line-color": "#2b343a",
          "line-opacity": 0.78,
          "line-width": ["interpolate", ["linear"], ["zoom"], 11, 0.35, 16, 1.8]
        }
      },
      {
        id: "roads-major-casing",
        type: "line",
        source: "openmaptiles",
        "source-layer": "transportation",
        filter: ["match", ["get", "class"], ["primary", "secondary", "tertiary", "trunk"], true, false],
        paint: {
          "line-color": "#0c1014",
          "line-width": ["interpolate", ["linear"], ["zoom"], 10, 1.9, 16, 6.5]
        }
      },
      {
        id: "roads-major",
        type: "line",
        source: "openmaptiles",
        "source-layer": "transportation",
        filter: ["match", ["get", "class"], ["primary", "secondary", "tertiary", "trunk"], true, false],
        paint: {
          "line-color": "#374147",
          "line-width": ["interpolate", ["linear"], ["zoom"], 10, 0.75, 16, 3.4]
        }
      },
      {
        id: "motorway-casing",
        type: "line",
        source: "openmaptiles",
        "source-layer": "transportation",
        filter: ["==", ["get", "class"], "motorway"],
        paint: {
          "line-color": "#090d10",
          "line-width": ["interpolate", ["linear"], ["zoom"], 9, 2.5, 16, 8]
        }
      },
      {
        id: "motorway",
        type: "line",
        source: "openmaptiles",
        "source-layer": "transportation",
        filter: ["==", ["get", "class"], "motorway"],
        paint: {
          "line-color": "#485259",
          "line-width": ["interpolate", ["linear"], ["zoom"], 9, 1.1, 16, 4.5]
        }
      },
      {
        id: "railways",
        type: "line",
        source: "openmaptiles",
        "source-layer": "transportation",
        filter: ["==", ["get", "class"], "rail"],
        paint: { "line-color": "#556169", "line-dasharray": [2, 2], "line-opacity": 0.52, "line-width": 1 }
      },
      {
        id: "road-labels",
        type: "symbol",
        source: "openmaptiles",
        "source-layer": "transportation_name",
        minzoom: 12,
        layout: {
          "symbol-placement": "line",
          "symbol-spacing": 350,
          "text-field": ["coalesce", ["get", "name_en"], ["get", "name"]],
          "text-font": ["Noto Sans Regular"],
          "text-size": 9,
          "text-letter-spacing": 0.05
        },
        paint: { "text-color": "#727b80", "text-halo-color": "#11171b", "text-halo-width": 1 }
      },
      {
        id: "place-labels",
        type: "symbol",
        source: "openmaptiles",
        "source-layer": "place",
        filter: ["match", ["get", "class"], ["city", "town", "village", "suburb", "neighbourhood"], true, false],
        layout: {
          "text-field": ["coalesce", ["get", "name_en"], ["get", "name"]],
          "text-font": ["Noto Sans Regular"],
          "text-size": ["interpolate", ["linear"], ["zoom"], 10, 9, 15, 13],
          "text-letter-spacing": 0.08,
          "text-transform": "uppercase"
        },
        paint: { "text-color": "#899297", "text-halo-color": "#11171b", "text-halo-width": 1.4 }
      }
    ]
  };
}

function initializeMap() {
  if (typeof maplibregl === "undefined") {
    $("#map-status-text").textContent = "Map engine unavailable — use the locations list";
    return;
  }

  try {
    map = new maplibregl.Map({
      container: "map",
      style: mapStyle(),
      center: [-71.414, 41.824],
      zoom: 12.35,
      minZoom: 10.8,
      maxZoom: 17,
      maxBounds: [[-71.56, 41.70], [-71.25, 41.97]],
      attributionControl: false,
      cooperativeGestures: true,
      dragRotate: false,
      pitchWithRotate: false,
      fadeDuration: reduceMotion ? 0 : 300
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: false, visualizePitch: false }), "bottom-right");
    map.addControl(new maplibregl.AttributionControl({ compact: true }), "bottom-right");

    map.on("load", () => {
      window.__providenceApp.mapReady = true;
      $("#map-status-text").textContent = "Map ready";
      renderMarkers();
    });

    map.once("idle", () => {
      $("#map-status").classList.add("is-ready");
    });

    map.on("error", (event) => {
      if (!event.sourceId) return;
      window.__providenceApp.tileErrors += 1;
      if (window.__providenceApp.tileErrors > 12) {
        $("#map-status").classList.remove("is-ready");
        $("#map-status-text").textContent = "Basemap partially unavailable — service layer remains active";
      }
    });
  } catch (error) {
    $("#map-status-text").textContent = "Interactive map unavailable — use the locations list";
  }
}

$("#map-reset").addEventListener("click", () => {
  closeDetail();
  if (map) map.easeTo({ center: [-71.414, 41.824], zoom: 12.35, duration: reduceMotion ? 0 : 750 });
});

$("#rail-toggle").addEventListener("click", () => {
  const rail = $("#research-rail");
  const collapsed = rail.classList.toggle("is-collapsed");
  $("#rail-toggle").setAttribute("aria-expanded", String(!collapsed));
  window.setTimeout(() => map?.resize(), 380);
});

function renderPolicy(index) {
  const policy = policies[index];
  const detail = $("#policy-detail");
  detail.replaceChildren(
    createElement("p", "section-label", policy.label),
    createElement("h3", "", policy.title),
    createElement("p", "", policy.description),
    createElement("p", "policy-evidence", policy.evidence),
    createElement("p", "policy-evidence", "Preliminary research questions, not scored findings.")
  );
  $$('[data-policy]').forEach((button, buttonIndex) => {
    button.setAttribute("aria-selected", String(buttonIndex === index));
  });
}

$$('[data-policy]').forEach((button) => {
  button.addEventListener("click", () => renderPolicy(Number(button.dataset.policy)));
});

const revealObserver = "IntersectionObserver" in window
  ? new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 })
  : null;

$$('.reveal').forEach((element) => {
  if (revealObserver) revealObserver.observe(element);
  else element.classList.add("is-visible");
});

renderServiceList();
renderPolicy(0);
initializeMap();
