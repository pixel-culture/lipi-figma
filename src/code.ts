import { getLanguage, LanguageCode } from "./lib/datasets";
import { buildStyleSpans, matchTargetNodesToMaster } from "./lib/mapping";
import { assessOverflow } from "./lib/overflow";
import { Mode, planReplacements } from "./lib/picker";
import { normalizePhrase } from "./lib/phrasebook";
import { buildReport, LayerTypeOverride, LocalLibrary, planTranslations } from "./lib/translate";

figma.skipInvisibleInstanceChildren = true;
figma.showUI(__html__, { width: 420, height: 660, themeColors: false });

const ORIGINAL_KEY = "lipi-original";
const TYPE_KEY = "lipi-type";
const LOCAL_LIBRARY_KEY = "lipi-local-library-v1";

async function loadLocalLibrary(): Promise<LocalLibrary> {
  try {
    const stored = await figma.clientStorage.getAsync(LOCAL_LIBRARY_KEY);
    if (stored && typeof stored === "object") {
      return stored as LocalLibrary;
    }
  } catch (e) {}
  return {};
}

async function saveLocalLibrary(lib: LocalLibrary): Promise<void> {
  try {
    await figma.clientStorage.setAsync(LOCAL_LIBRARY_KEY, lib);
  } catch (e) {}
}

function sendLocalLibrary(lib: LocalLibrary): void {
  const entries: { key: string; language: LanguageCode; translation: string }[] = [];
  for (const key of Object.keys(lib)) {
    const row = lib[key];
    if (!row) continue;
    for (const code of Object.keys(row) as LanguageCode[]) {
      const translation = row[code];
      if (translation) entries.push({ key, language: code, translation });
    }
  }
  figma.ui.postMessage({ type: "local-library", entries, count: entries.length });
}

function getNodeTypeOverride(node: TextNode): LayerTypeOverride {
  const val = node.getPluginData(TYPE_KEY) as LayerTypeOverride;
  return val || "auto";
}

function serializeMappedLayer(node: TextNode): { id: string; name: string; text: string; type: LayerTypeOverride } {
  const trimmed = node.characters.replace(/\s+/g, " ").trim();
  const preview = trimmed.length > 48 ? trimmed.slice(0, 48) + "…" : trimmed;
  return {
    id: node.id,
    name: node.name,
    text: preview,
    type: getNodeTypeOverride(node),
  };
}

interface IssueItem {
  id: string;
  name: string;
  original: string;
  replacement: string;
  status: string;
  reason: string;
  tags?: string[];
}

interface CapturedSegment {
  start: number;
  end: number;
  fontName: FontName;
  fontSize: number;
  fills: readonly Paint[];
  textDecoration: TextDecoration;
  textCase: TextCase;
  lineHeight: LineHeight;
  letterSpacing: LetterSpacing;
  textStyleId: string;
  fillStyleId: string;
  hyperlink: HyperlinkTarget | null;
}

interface MasterTextSnapshot {
  characters: string;
  segments: CapturedSegment[];
  textAlignHorizontal: TextNode["textAlignHorizontal"];
  textAlignVertical: TextNode["textAlignVertical"];
  textAutoResize: TextNode["textAutoResize"];
  textTruncation: TextNode["textTruncation"];
  maxLines: number | null;
  paragraphSpacing: number | typeof figma.mixed;
  paragraphIndent: number | typeof figma.mixed;
  leadingTrim?: TextNode["leadingTrim"];
  opacity: number;
  blendMode: BlendMode;
  effects: readonly Effect[];
  strokes: readonly Paint[];
  strokeWeight: number | typeof figma.mixed;
  strokeAlign: TextNode["strokeAlign"];
  textStyleId: string | typeof figma.mixed;
  fillStyleId: string | typeof figma.mixed;
}

interface FrameMappingInput {
  masterId: string;
  targetId: string; // existing node id or "duplicate"
}

function isHidden(node: SceneNode): boolean {
  let current: BaseNode | null = node;
  while (current && current.type !== "PAGE" && current.type !== "DOCUMENT") {
    const scene = current as SceneNode;
    if ("visible" in scene && scene.visible === false) return true;
    current = current.parent;
  }
  return false;
}

function collectTextNodes(nodes: readonly SceneNode[], skipHidden: boolean): TextNode[] {
  const out: TextNode[] = [];
  const walk = (node: SceneNode) => {
    if (skipHidden && "visible" in node && node.visible === false) return;
    if (node.type === "TEXT") out.push(node);
    if ("children" in node) {
      for (const child of node.children) walk(child);
    }
  };
  for (const n of nodes) {
    if (skipHidden && isHidden(n)) continue;
    walk(n);
  }
  return out;
}

function collectTextNodesWithPath(root: SceneNode, skipHidden: boolean): { node: TextNode; path: string }[] {
  if (skipHidden && isHidden(root)) return [];
  const out: { node: TextNode; path: string }[] = [];
  const walk = (node: SceneNode, prefix: string) => {
    if (skipHidden && "visible" in node && node.visible === false) return;
    const path = prefix ? prefix + "/" + node.name : node.name;
    if (node.type === "TEXT") out.push({ node, path });
    if ("children" in node) {
      for (const child of node.children) walk(child, path);
    }
  };
  if ("children" in root) {
    for (const child of root.children) walk(child, "");
  } else if (root.type === "TEXT") {
    out.push({ node: root, path: root.name });
  }
  return out;
}

function captureMasterSnapshot(node: TextNode): MasterTextSnapshot {
  const rawSegments = node.getStyledTextSegments([
    "fontName",
    "fontSize",
    "fills",
    "textDecoration",
    "textCase",
    "lineHeight",
    "letterSpacing",
    "textStyleId",
    "fillStyleId",
    "hyperlink",
  ]);
  const segments: CapturedSegment[] = rawSegments.map((seg) => ({
    start: seg.start,
    end: seg.end,
    fontName: { family: seg.fontName.family, style: seg.fontName.style },
    fontSize: seg.fontSize,
    fills: seg.fills,
    textDecoration: seg.textDecoration,
    textCase: seg.textCase,
    lineHeight: seg.lineHeight,
    letterSpacing: seg.letterSpacing,
    textStyleId: seg.textStyleId,
    fillStyleId: seg.fillStyleId,
    hyperlink: seg.hyperlink,
  }));

  const snap: MasterTextSnapshot = {
    characters: node.characters,
    segments,
    textAlignHorizontal: node.textAlignHorizontal,
    textAlignVertical: node.textAlignVertical,
    textAutoResize: node.textAutoResize,
    textTruncation: node.textTruncation,
    maxLines: node.maxLines,
    paragraphSpacing: node.paragraphSpacing,
    paragraphIndent: node.paragraphIndent,
    opacity: node.opacity,
    blendMode: node.blendMode,
    effects: node.effects,
    strokes: node.strokes,
    strokeWeight: node.strokeWeight,
    strokeAlign: node.strokeAlign,
    textStyleId: node.textStyleId,
    fillStyleId: node.fillStyleId,
  };
  if ("leadingTrim" in node) {
    snap.leadingTrim = node.leadingTrim;
  }
  return snap;
}

const loadedFontKeys = new Set<string>();

async function loadFontsForNodesAndSnapshots(
  nodes: TextNode[],
  snapshots: MasterTextSnapshot[]
): Promise<void> {
  const jobs: Promise<void>[] = [];
  const queue = (font: FontName) => {
    const key = font.family + "|" + font.style;
    if (!loadedFontKeys.has(key)) {
      loadedFontKeys.add(key);
      jobs.push(
        figma.loadFontAsync(font).catch(() => {
          loadedFontKeys.delete(key);
        })
      );
    }
  };
  for (const node of nodes) {
    try {
      const segments = node.getStyledTextSegments(["fontName"]);
      for (const seg of segments) queue(seg.fontName);
    } catch (e) {}
  }
  for (const snap of snapshots) {
    for (const seg of snap.segments) queue(seg.fontName);
  }
  if (jobs.length > 0) await Promise.all(jobs);
}

async function applyTextWithMasterStyles(
  target: TextNode,
  replacement: string,
  master: MasterTextSnapshot,
  inheritStyles: boolean
): Promise<{ ok: boolean; mixedPreserved: boolean }> {
  const hadMixed = master.segments.length > 1;
  try {
    target.characters = replacement;
  } catch (e) {
    return { ok: false, mixedPreserved: false };
  }

  if (!inheritStyles) {
    return { ok: true, mixedPreserved: false };
  }

  // Node-level text & visual properties from the master.
  try { target.textAlignHorizontal = master.textAlignHorizontal; } catch (e) {}
  try { target.textAlignVertical = master.textAlignVertical; } catch (e) {}
  try { target.textAutoResize = master.textAutoResize; } catch (e) {}
  try { target.textTruncation = master.textTruncation; } catch (e) {}
  try { target.maxLines = master.maxLines; } catch (e) {}
  try {
    if (master.paragraphSpacing !== figma.mixed) {
      target.paragraphSpacing = master.paragraphSpacing;
    }
  } catch (e) {}
  try {
    if (master.paragraphIndent !== figma.mixed) {
      target.paragraphIndent = master.paragraphIndent;
    }
  } catch (e) {}
  try {
    if (master.leadingTrim && "leadingTrim" in target) {
      target.leadingTrim = master.leadingTrim;
    }
  } catch (e) {}
  try { target.opacity = master.opacity; } catch (e) {}
  try { target.blendMode = master.blendMode; } catch (e) {}
  try { target.effects = master.effects; } catch (e) {}
  try { target.strokes = master.strokes; } catch (e) {}
  try {
    if (master.strokeWeight !== figma.mixed) {
      target.strokeWeight = master.strokeWeight;
    }
  } catch (e) {}
  try { target.strokeAlign = master.strokeAlign; } catch (e) {}

  if (replacement.length === 0 || master.segments.length === 0) {
    return { ok: true, mixedPreserved: false };
  }

  // Apply uniform text/fill style IDs first if the master had a single style.
  if (master.segments.length === 1) {
    const seg = master.segments[0];
    let textStyleApplied = false;
    let fillStyleApplied = false;
    if (master.textStyleId !== figma.mixed && master.textStyleId) {
      try {
        await target.setTextStyleIdAsync(master.textStyleId);
        textStyleApplied = true;
      } catch (e) {}
    }
    if (master.fillStyleId !== figma.mixed && master.fillStyleId) {
      try {
        await target.setFillStyleIdAsync(master.fillStyleId);
        fillStyleApplied = true;
      } catch (e) {}
    }
    if (!textStyleApplied) {
      try { target.setRangeFontName(0, replacement.length, seg.fontName); } catch (e) {}
      try { target.setRangeFontSize(0, replacement.length, seg.fontSize); } catch (e) {}
      try { target.setRangeTextDecoration(0, replacement.length, seg.textDecoration); } catch (e) {}
      try { target.setRangeTextCase(0, replacement.length, seg.textCase); } catch (e) {}
      try { target.setRangeLineHeight(0, replacement.length, seg.lineHeight); } catch (e) {}
      try { target.setRangeLetterSpacing(0, replacement.length, seg.letterSpacing); } catch (e) {}
    }
    if (!fillStyleApplied) {
      try { target.setRangeFills(0, replacement.length, seg.fills.slice()); } catch (e) {}
    }
    try {
      if (seg.hyperlink) target.setRangeHyperlink(0, replacement.length, seg.hyperlink);
    } catch (e) {}
    return { ok: true, mixedPreserved: false };
  }

  // Mixed-style master: map segments onto the translated text (line-by-line,
  // label:value split, or proportional spans) so bold/color/size survive.
  const spans = buildStyleSpans(
    master.characters,
    replacement,
    master.segments.map((s) => ({ start: s.start, end: s.end }))
  );

  let appliedCount = 0;
  for (const span of spans) {
    const seg = master.segments[span.segmentIndex];
    if (!seg || span.end <= span.start) continue;
    let textStyleApplied = false;
    let fillStyleApplied = false;
    if (seg.textStyleId) {
      try {
        await target.setRangeTextStyleIdAsync(span.start, span.end, seg.textStyleId);
        textStyleApplied = true;
      } catch (e) {}
    }
    if (seg.fillStyleId) {
      try {
        await target.setRangeFillStyleIdAsync(span.start, span.end, seg.fillStyleId);
        fillStyleApplied = true;
      } catch (e) {}
    }
    if (!textStyleApplied) {
      try { target.setRangeFontName(span.start, span.end, seg.fontName); } catch (e) {}
      try { target.setRangeFontSize(span.start, span.end, seg.fontSize); } catch (e) {}
      try { target.setRangeTextDecoration(span.start, span.end, seg.textDecoration); } catch (e) {}
      try { target.setRangeTextCase(span.start, span.end, seg.textCase); } catch (e) {}
      try { target.setRangeLineHeight(span.start, span.end, seg.lineHeight); } catch (e) {}
      try { target.setRangeLetterSpacing(span.start, span.end, seg.letterSpacing); } catch (e) {}
    }
    if (!fillStyleApplied) {
      try { target.setRangeFills(span.start, span.end, seg.fills.slice()); } catch (e) {}
    }
    try {
      if (seg.hyperlink) target.setRangeHyperlink(span.start, span.end, seg.hyperlink);
    } catch (e) {}
    appliedCount++;
  }

  return { ok: true, mixedPreserved: hadMixed && appliedCount > 1 };
}

function topLevelSelection(): SceneNode[] {
  return figma.currentPage.selection.filter((node) => {
    let parent = node.parent;
    while (parent && parent.type !== "PAGE") {
      if (figma.currentPage.selection.some((s) => s.id === parent!.id)) return false;
      parent = parent.parent;
    }
    return true;
  });
}

function listAvailableFrames(): { id: string; name: string; width: number; height: number; textCount: number; selected: boolean }[] {
  const selectedIds = new Set(figma.currentPage.selection.map((n) => n.id));
  const out: { id: string; name: string; width: number; height: number; textCount: number; selected: boolean }[] = [];
  const isFrameLike = (n: SceneNode): boolean =>
    n.type === "FRAME" || n.type === "COMPONENT" || n.type === "INSTANCE" || n.type === "GROUP";

  const visit = (node: SceneNode, prefix: string) => {
    if (node.type === "SECTION" || node.type === "COMPONENT_SET") {
      const nextPrefix = prefix ? prefix + " / " + node.name : node.name;
      for (const child of node.children) visit(child, nextPrefix);
    } else if (isFrameLike(node)) {
      out.push({
        id: node.id,
        name: prefix ? prefix + " / " + node.name : node.name,
        width: Math.round(node.width),
        height: Math.round(node.height),
        textCount: collectTextNodes([node], true).length,
        selected: selectedIds.has(node.id),
      });
    }
  };

  for (const node of figma.currentPage.children) visit(node, "");
  return out;
}

function sendFrameList(): void {
  figma.ui.postMessage({ type: "frame-list", frames: listAvailableFrames() });
}

function getAncestorPath(node: SceneNode, cache?: Map<string, string>): string {
  const parent = node.parent;
  if (!parent || parent.type === "PAGE" || parent.type === "DOCUMENT" || parent.type === "SECTION") {
    return "";
  }
  if (cache && cache.has(parent.id)) {
    return cache.get(parent.id)!;
  }
  const parts: string[] = [];
  let current: BaseNode | null = parent;
  while (current && current.type !== "PAGE" && current.type !== "DOCUMENT" && current.type !== "SECTION") {
    if ("name" in current && current.name) {
      parts.unshift(current.name);
    }
    current = current.parent;
  }
  const path = parts.join(" / ");
  if (cache) cache.set(parent.id, path);
  return path;
}

function auditAutoLayout(nodes: TextNode[]): { count: number; items: IssueItem[] } {
  const items: IssueItem[] = [];
  for (const node of nodes) {
    const reasons: string[] = [];
    const tags: string[] = [];
    const parent = node.parent;

    if (parent && parent.type !== "PAGE" && parent.type !== "DOCUMENT") {
      if (parent.type === "GROUP") {
        tags.push("Group");
        reasons.push('Inside group "' + parent.name + '"');
      } else if ("layoutMode" in parent && parent.layoutMode === "NONE") {
        tags.push("No auto-layout");
        reasons.push('Parent "' + parent.name + '" has free layout');
      } else if ("layoutPositioning" in node && node.layoutPositioning === "ABSOLUTE") {
        tags.push("Absolute");
        reasons.push('Absolute inside "' + parent.name + '"');
      }
    }

    if (node.textAutoResize === "NONE") {
      tags.push("Fixed box");
      reasons.push("Locked width & height");
    }

    if (reasons.length > 0) {
      const trimmed = node.characters.replace(/\s+/g, " ").trim();
      const preview = trimmed.length > 46 ? trimmed.slice(0, 46) + "…" : trimmed;
      items.push({
        id: node.id,
        name: node.name,
        original: preview,
        replacement: preview,
        status: "snug",
        reason: reasons.join(" · "),
        tags,
      });
    }
  }
  return { count: items.length, items };
}

async function sendSelectionSummary(previewLang?: LanguageCode): Promise<void> {
  const selection = topLevelSelection();
  const texts = collectTextNodes(selection, true);
  let samplePreview: { original: string; translated: string } | null = null;
  const firstNonEmpty = texts.find((n) => n.characters.trim().length > 0 && n.characters.trim().length <= 42);
  if (firstNonEmpty && previewLang) {
    const customLibrary = await loadLocalLibrary();
    const planned = planTranslations(
      [{
        id: firstNonEmpty.id,
        name: firstNonEmpty.name,
        characters: firstNonEmpty.characters,
        typeOverride: getNodeTypeOverride(firstNonEmpty),
        ancestorPath: getAncestorPath(firstNonEmpty),
      }],
      getLanguage(previewLang),
      42,
      customLibrary
    );
    if (planned.length > 0) {
      samplePreview = {
        original: firstNonEmpty.characters.trim(),
        translated: planned[0].text,
      };
    }
  }
  figma.ui.postMessage({
    type: "selection",
    frames: selection.length,
    textLayers: texts.length,
    selectedIds: selection.map((s) => s.id),
    samplePreview,
    mappedCount: texts.filter((n) => getNodeTypeOverride(n) !== "auto").length,
  });
}

function progress(done: number, total: number, label: string): void {
  figma.ui.postMessage({ type: "progress", done, total, label });
}

// Main flow: duplicate the selected frames, translate the duplicates,
// inherit all master text properties, leave the originals untouched.
async function duplicateAndTranslate(
  language: LanguageCode,
  mode: "translate" | "stress",
  seed: number
): Promise<void> {
  const selection = topLevelSelection();
  if (selection.length === 0) {
    figma.ui.postMessage({ type: "error", message: "Select the frames of your app first." });
    return;
  }
  const lang = getLanguage(language);
  const customLibrary = await loadLocalLibrary();

  const minX = Math.min(...selection.map((n) => n.x));
  const minY = Math.min(...selection.map((n) => n.y));
  const maxX = Math.max(...selection.map((n) => n.x + n.width));
  const gap = 240;
  const offsetX = maxX + gap - minX;

  const clones: SceneNode[] = [];
  let section: SectionNode | null = null;
  try {
    if (typeof figma.createSection === "function") {
      section = figma.createSection();
      section.name = lang.name + " version";
      section.x = maxX + gap - 80;
      section.y = minY - 120;
    }
  } catch (e) {
    section = null;
  }

  for (let i = 0; i < selection.length; i++) {
    const node = selection[i];
    progress(i, selection.length, "Duplicating " + node.name);
    const clone = node.clone();
    clone.name = node.name + " / " + lang.name;
    if (section) {
      section.appendChild(clone);
      clone.x = node.x - minX + 80;
      clone.y = node.y - minY + 120;
    } else {
      figma.currentPage.appendChild(clone);
      clone.x = node.x + offsetX;
      clone.y = node.y;
    }
    clones.push(clone);
  }
  if (section) {
    const width = Math.max(...selection.map((n) => n.x + n.width)) - minX + 160;
    const height = Math.max(...selection.map((n) => n.y + n.height)) - minY + 200;
    try {
      section.resizeWithoutConstraints(width, height);
    } catch (e) {}
  }

  const textNodes = collectTextNodes(clones, true);
  const byId = new Map(textNodes.map((n) => [n.id, n]));
  const ancestorCache = new Map<string, string>();

  // Plan FIRST so we only snapshot and load fonts for nodes that actually change!
  const plan = planTranslations(
    textNodes.map((n) => ({
      id: n.id,
      name: n.name,
      characters: n.characters,
      typeOverride: getNodeTypeOverride(n),
      ancestorPath: getAncestorPath(n, ancestorCache),
    })),
    lang,
    seed,
    customLibrary
  );
  const report = buildReport(plan);

  let stressPlan: ReturnType<typeof planReplacements> = [];
  if (mode === "stress") {
    stressPlan = planReplacements(
      textNodes.map((n) => ({ id: n.id, name: n.name, characters: n.characters })),
      lang,
      seed + 1,
      "stress"
    );
  }
  const stressById = new Map(stressPlan.map((p) => [p.id, p]));

  const snapshotById = new Map<string, MasterTextSnapshot>();
  const nodesToUpdate: TextNode[] = [];
  const snapshotsToLoad: MasterTextSnapshot[] = [];
  for (let i = 0; i < plan.length; i++) {
    const item = plan[i];
    const node = byId.get(item.id);
    if (!node) continue;
    let replacement = item.text;
    if (mode === "stress" && (item.kind === "unknown" || item.status === "review")) {
      const stress = stressById.get(item.id);
      if (stress && stress.kind === "sentence") replacement = stress.replacement;
    }
    if (replacement === item.original) continue;
    const snap = captureMasterSnapshot(node);
    snapshotById.set(item.id, snap);
    nodesToUpdate.push(node);
    snapshotsToLoad.push(snap);
  }

  await loadFontsForNodesAndSnapshots(nodesToUpdate, snapshotsToLoad);

  const overflow: IssueItem[] = [];
  let changed = 0;
  let mixedStylePreserved = 0;
  let mixedStyleFlattened = 0;
  const progressStep = Math.max(1, Math.floor(plan.length / 12));

  for (let i = 0; i < plan.length; i++) {
    const item = plan[i];
    const node = byId.get(item.id);
    const snap = snapshotById.get(item.id);
    if (!node || !snap) continue;
    if (i % progressStep === 0) progress(i, plan.length, "Translating text layers");

    let replacement = item.text;
    if (mode === "stress" && (item.kind === "unknown" || item.status === "review")) {
      const stress = stressById.get(item.id);
      if (stress && stress.kind === "sentence") replacement = stress.replacement;
    }
    if (replacement === item.original) continue;

    const before = { width: node.width, height: node.height };
    const applied = await applyTextWithMasterStyles(node, replacement, snap, true);
    if (!applied.ok) {
      overflow.push({
        id: item.id, name: item.name, original: item.original,
        replacement, status: "font-error",
        reason: "Could not set text. The font may be missing on this machine.",
      });
      continue;
    }
    if (snap.segments.length > 1) {
      if (applied.mixedPreserved) mixedStylePreserved++;
      else mixedStyleFlattened++;
    }
    changed++;

    const after = { width: node.width, height: node.height };
    const result = assessOverflow(
      before, after, node.textAutoResize,
      item.original.length, replacement.length
    );
    if (result.status !== "ok") {
      overflow.push({
        id: item.id, name: item.name, original: item.original,
        replacement, status: result.status, reason: result.reason,
      });
    }
  }

  const layoutCheckup = auditAutoLayout(textNodes);

  figma.currentPage.selection = clones;
  figma.viewport.scrollAndZoomIntoView(clones);

  figma.ui.postMessage({
    type: "translate-report",
    language: lang.name,
    mode,
    frames: clones.length,
    total: report.total,
    translated: report.translated + report.pattern,
    locale: report.locale,
    kept: report.kept,
    changed,
    mixedStylePreserved,
    mixedStyleFlattened,
    inherited: changed,
    layoutCheckup,
    review: report.review.map((r) => ({
      id: r.id, name: r.name, original: r.original,
      replacement: r.text, status: "needs-review",
      reason: "No phrasebook or pattern match. Kept as is for you to translate.",
    })),
    overflow,
  });
  figma.notify(
    "Lipi: " + clones.length + " frames duplicated in " + lang.name +
    ", " + changed + " text layers updated"
  );
  void sendSelectionSummary(currentUiLanguage);
}

// Manual mapping flow: pair master frames with target frames (existing or
// duplicate), translate text from the master, and inherit all master styles.
async function runMappedTranslation(
  language: LanguageCode,
  mode: "translate" | "stress",
  seed: number,
  inheritStyles: boolean,
  mappings: FrameMappingInput[]
): Promise<void> {
  if (!mappings || mappings.length === 0) {
    figma.ui.postMessage({ type: "error", message: "Add at least one master frame mapping first." });
    return;
  }
  const lang = getLanguage(language);
  const customLibrary = await loadLocalLibrary();

  const duplicateMasters: SceneNode[] = [];
  const existingPairs: { master: SceneNode; target: SceneNode }[] = [];

  for (const row of mappings) {
    const masterNode = await figma.getNodeByIdAsync(row.masterId);
    if (!masterNode || masterNode.type === "DOCUMENT" || masterNode.type === "PAGE") continue;
    const master = masterNode as SceneNode;
    if (row.targetId === "duplicate" || !row.targetId) {
      duplicateMasters.push(master);
    } else {
      const targetNode = await figma.getNodeByIdAsync(row.targetId);
      if (!targetNode || targetNode.type === "DOCUMENT" || targetNode.type === "PAGE") continue;
      existingPairs.push({ master, target: targetNode as SceneNode });
    }
  }

  if (duplicateMasters.length === 0 && existingPairs.length === 0) {
    figma.ui.postMessage({ type: "error", message: "Could not find the mapped frames on this page." });
    return;
  }

  const touchedFrames: SceneNode[] = [];
  const allReview: IssueItem[] = [];
  const allOverflow: IssueItem[] = [];
  let totalLayers = 0;
  let totalTranslated = 0;
  let totalLocale = 0;
  let totalKept = 0;
  let totalChanged = 0;
  let totalInherited = 0;
  let mixedStylePreserved = 0;
  let mixedStyleFlattened = 0;

  // Handle rows set to "duplicate": clone master into a section.
  if (duplicateMasters.length > 0) {
    const minX = Math.min(...duplicateMasters.map((n) => n.x));
    const minY = Math.min(...duplicateMasters.map((n) => n.y));
    const maxX = Math.max(...duplicateMasters.map((n) => n.x + n.width));
    const gap = 240;
    let section: SectionNode | null = null;
    try {
      if (typeof figma.createSection === "function") {
        section = figma.createSection();
        section.name = lang.name + " version";
        section.x = maxX + gap - 80;
        section.y = minY - 120;
      }
    } catch (e) {
      section = null;
    }
    for (const master of duplicateMasters) {
      const clone = master.clone();
      clone.name = master.name + " / " + lang.name;
      if (section) {
        section.appendChild(clone);
        clone.x = master.x - minX + 80;
        clone.y = master.y - minY + 120;
      } else {
        figma.currentPage.appendChild(clone);
        clone.x = master.x + (maxX + gap - minX);
        clone.y = master.y;
      }
      existingPairs.push({ master, target: clone });
    }
    if (section) {
      const width = Math.max(...duplicateMasters.map((n) => n.x + n.width)) - minX + 160;
      const height = Math.max(...duplicateMasters.map((n) => n.y + n.height)) - minY + 200;
      try { section.resizeWithoutConstraints(width, height); } catch (e) {}
    }
  }

  // Process every master -> target pair.
  const ancestorCache = new Map<string, string>();
  for (let p = 0; p < existingPairs.length; p++) {
    const { master, target } = existingPairs[p];
    progress(p, existingPairs.length, "Mapping " + master.name + " → " + target.name);
    touchedFrames.push(target);

    const masterList = collectTextNodesWithPath(master, true);
    const targetList = collectTextNodesWithPath(target, true);
    const masterById = new Map(masterList.map((x) => [x.node.id, x.node]));
    const targetById = new Map(targetList.map((x) => [x.node.id, x.node]));

    const matches = matchTargetNodesToMaster(
      masterList.map((x) => ({ id: x.node.id, name: x.node.name, path: x.path, characters: x.node.characters })),
      targetList.map((x) => ({ id: x.node.id, name: x.node.name, path: x.path, characters: x.node.characters }))
    );
    const matchByTargetId = new Map(matches.map((m) => [m.targetId, m]));

    const planInput: { id: string; name: string; characters: string; typeOverride: LayerTypeOverride; ancestorPath: string }[] = [];
    const sourceByTargetId = new Map<string, TextNode>();

    for (const t of targetList) {
      const m = matchByTargetId.get(t.node.id);
      const sourceNode = m ? (masterById.get(m.masterId) || t.node) : t.node;
      sourceByTargetId.set(t.node.id, sourceNode);
      const sourceType = getNodeTypeOverride(sourceNode);
      const targetType = getNodeTypeOverride(t.node);
      planInput.push({
        id: t.node.id,
        name: t.node.name,
        characters: sourceNode.characters,
        typeOverride: sourceType !== "auto" ? sourceType : targetType,
        ancestorPath: getAncestorPath(sourceNode, ancestorCache),
      });
    }

    const plan = planTranslations(planInput, lang, seed + p, customLibrary);
    const report = buildReport(plan);
    totalLayers += report.total;
    totalTranslated += report.translated + report.pattern;
    totalLocale += report.locale;
    totalKept += report.kept;

    let stressPlan: ReturnType<typeof planReplacements> = [];
    if (mode === "stress") {
      stressPlan = planReplacements(planInput, lang, seed + p + 1, "stress");
    }
    const stressById = new Map(stressPlan.map((sp) => [sp.id, sp]));

    const snapshotsToLoad: MasterTextSnapshot[] = [];
    const nodesToLoad: TextNode[] = [];
    const snapByTargetId = new Map<string, MasterTextSnapshot>();
    for (const item of plan) {
      const tNode = targetById.get(item.id);
      const sourceNode = sourceByTargetId.get(item.id);
      if (!tNode || !sourceNode) continue;
      let replacement = item.text;
      if (mode === "stress" && (item.kind === "unknown" || item.status === "review")) {
        const stress = stressById.get(item.id);
        if (stress && stress.kind === "sentence") replacement = stress.replacement;
      }
      const matched = matchByTargetId.has(item.id);
      if (replacement === tNode.characters && !inheritStyles) continue;
      const snap = captureMasterSnapshot(sourceNode);
      snapByTargetId.set(item.id, snap);
      snapshotsToLoad.push(snap);
      nodesToLoad.push(tNode);
    }

    await loadFontsForNodesAndSnapshots(nodesToLoad, snapshotsToLoad);

    for (const r of report.review) {
      allReview.push({
        id: r.id, name: target.name + " / " + r.name, original: r.original,
        replacement: r.text, status: "needs-review",
        reason: "No phrasebook or pattern match. Kept as is for you to translate.",
      });
    }

    for (const item of plan) {
      const tNode = targetById.get(item.id);
      const snap = snapByTargetId.get(item.id);
      if (!tNode || !snap) continue;
      let replacement = item.text;
      if (mode === "stress" && (item.kind === "unknown" || item.status === "review")) {
        const stress = stressById.get(item.id);
        if (stress && stress.kind === "sentence") replacement = stress.replacement;
      }

      const matched = matchByTargetId.has(item.id);
      const previousCharacters = tNode.characters;
      if (replacement === previousCharacters && !inheritStyles) continue;

      const before = { width: tNode.width, height: tNode.height };
      const applied = await applyTextWithMasterStyles(tNode, replacement, snap, inheritStyles && matched);
      if (!applied.ok) {
        allOverflow.push({
          id: item.id, name: target.name + " / " + item.name, original: item.original,
          replacement, status: "font-error",
          reason: "Could not set text. The font may be missing on this machine.",
        });
        continue;
      }
      if (inheritStyles && matched) totalInherited++;
      if (snap.segments.length > 1) {
        if (applied.mixedPreserved) mixedStylePreserved++;
        else if (inheritStyles && matched) mixedStyleFlattened++;
      }
      if (replacement !== previousCharacters) {
        totalChanged++;
      }

      const after = { width: tNode.width, height: tNode.height };
      const ov = assessOverflow(before, after, tNode.textAutoResize, item.original.length, replacement.length);
      if (ov.status !== "ok") {
        allOverflow.push({
          id: item.id, name: target.name + " / " + item.name, original: item.original,
          replacement, status: ov.status, reason: ov.reason,
        });
      }
    }
  }

  const allTargetTextNodes = collectTextNodes(touchedFrames, true);
  const layoutCheckup = auditAutoLayout(allTargetTextNodes);

  figma.currentPage.selection = touchedFrames;
  figma.viewport.scrollAndZoomIntoView(touchedFrames);

  figma.ui.postMessage({
    type: "translate-report",
    language: lang.name,
    mode: "mapped",
    frames: touchedFrames.length,
    total: totalLayers,
    translated: totalTranslated,
    locale: totalLocale,
    kept: totalKept,
    changed: totalChanged,
    inherited: totalInherited,
    mixedStylePreserved,
    mixedStyleFlattened,
    layoutCheckup,
    review: allReview,
    overflow: allOverflow,
  });
  figma.notify(
    "Lipi: mapped " + touchedFrames.length + " frames in " + lang.name +
    ", inherited styles on " + totalInherited + " layers"
  );
  void sendSelectionSummary(currentUiLanguage);
}

// Legacy in-place stress test, kept as a secondary function.
async function applyInPlace(language: LanguageCode, mode: Mode, seed: number): Promise<void> {
  const selection = figma.currentPage.selection;
  if (selection.length === 0) {
    figma.ui.postMessage({ type: "error", message: "Select a frame first, then run the test." });
    return;
  }
  const textNodes = collectTextNodes(selection, true);
  if (textNodes.length === 0) {
    figma.ui.postMessage({ type: "error", message: "No text layers found in the selection." });
    return;
  }
  const lang = getLanguage(language);
  const snapshots = textNodes.map(captureMasterSnapshot);
  const snapById = new Map<string, MasterTextSnapshot>();
  textNodes.forEach((n, idx) => snapById.set(n.id, snapshots[idx]));

  const plan = planReplacements(
    textNodes.map((n) => ({ id: n.id, name: n.name, characters: n.characters })),
    lang, seed, mode
  );
  const byId = new Map(textNodes.map((n) => [n.id, n]));
  await loadFontsForNodesAndSnapshots(textNodes, snapshots);
  const issues: IssueItem[] = [];
  let changed = 0;
  for (const item of plan) {
    const node = byId.get(item.id);
    const snap = snapById.get(item.id);
    if (!node || !snap) continue;
    const before = { width: node.width, height: node.height };
    if (!node.getPluginData(ORIGINAL_KEY)) {
      node.setPluginData(ORIGINAL_KEY, item.original);
    }
    const applied = await applyTextWithMasterStyles(node, item.replacement, snap, true);
    if (!applied.ok) {
      issues.push({
        id: item.id, name: item.name, original: item.original,
        replacement: item.replacement, status: "font-error",
        reason: "Could not set text. The font may be missing.",
      });
      continue;
    }
    changed++;
    const after = { width: node.width, height: node.height };
    const result = assessOverflow(before, after, node.textAutoResize, item.original.length, item.replacement.length);
    if (result.status !== "ok") {
      issues.push({
        id: item.id, name: item.name, original: item.original,
        replacement: item.replacement, status: result.status, reason: result.reason,
      });
    }
  }
  figma.ui.postMessage({
    type: "report", language: lang.name, mode, changed,
    total: plan.length, issues,
  });
  figma.notify("Lipi: " + changed + " text layers updated in " + lang.name);
}

async function restoreOriginals(): Promise<void> {
  const selection = figma.currentPage.selection;
  const scope = selection.length > 0
    ? collectTextNodes(selection, false)
    : collectTextNodes(figma.currentPage.children, false);
  await loadFontsForNodesAndSnapshots(scope, []);
  let restored = 0;
  for (const node of scope) {
    const original = node.getPluginData(ORIGINAL_KEY);
    if (original) {
      try {
        node.characters = original;
        node.setPluginData(ORIGINAL_KEY, "");
        restored++;
      } catch (e) {}
    }
  }
  figma.ui.postMessage({ type: "restored", count: restored });
  figma.notify(restored > 0
    ? "Lipi: restored " + restored + " text layers"
    : "Lipi: nothing to restore here");
}

async function selectNode(id: string): Promise<void> {
  const node = await figma.getNodeByIdAsync(id);
  if (node && node.type !== "DOCUMENT" && node.type !== "PAGE") {
    figma.currentPage.selection = [node as SceneNode];
    figma.viewport.scrollAndZoomIntoView([node as SceneNode]);
  }
}

let currentUiLanguage: LanguageCode = "ml";

figma.on("selectionchange", () => { void sendSelectionSummary(currentUiLanguage); });
void sendSelectionSummary(currentUiLanguage);

interface UiMessage {
  type: string;
  language?: LanguageCode;
  mode?: string;
  seed?: number;
  id?: string;
  ids?: string[];
  source?: string;
  translation?: string;
  layerType?: LayerTypeOverride;
  inheritStyles?: boolean;
  mappings?: FrameMappingInput[];
}

function sendCapturedSelectionLayers(): void {
  const selection = figma.currentPage.selection;
  if (selection.length === 0) {
    figma.ui.postMessage({ type: "error", message: "Select one or more text layers (or a frame) first." });
    return;
  }
  const nodes = collectTextNodes(selection, true);
  if (nodes.length === 0) {
    figma.ui.postMessage({ type: "error", message: "No text layers found in your selection." });
    return;
  }
  figma.ui.postMessage({
    type: "captured-layers",
    layers: nodes.map(serializeMappedLayer),
  });
}

function sendAllMappedLayers(): void {
  const all = collectTextNodes(figma.currentPage.children, false);
  const mapped = all.filter((n) => getNodeTypeOverride(n) !== "auto");
  figma.ui.postMessage({
    type: "mapped-layers",
    layers: mapped.map(serializeMappedLayer),
  });
}

figma.ui.onmessage = async (msg: UiMessage) => {
  if (msg.language) currentUiLanguage = msg.language;
  if (msg.type === "set-language" && msg.language) {
    await sendSelectionSummary(msg.language);
  } else if (msg.type === "duplicate-translate" && msg.language) {
    await duplicateAndTranslate(
      msg.language,
      msg.mode === "stress" ? "stress" : "translate",
      msg.seed || 42
    );
  } else if (msg.type === "list-frames") {
    sendFrameList();
  } else if (msg.type === "capture-selection-layers") {
    sendCapturedSelectionLayers();
  } else if (msg.type === "load-mapped-layers") {
    sendAllMappedLayers();
  } else if (msg.type === "set-layer-type" && msg.id && msg.layerType) {
    const node = await figma.getNodeByIdAsync(msg.id);
    if (node && node.type === "TEXT") {
      node.setPluginData(TYPE_KEY, msg.layerType === "auto" ? "" : msg.layerType);
    }
  } else if (msg.type === "set-layer-types-bulk" && msg.ids && msg.layerType) {
    for (const id of msg.ids) {
      const node = await figma.getNodeByIdAsync(id);
      if (node && node.type === "TEXT") {
        node.setPluginData(TYPE_KEY, msg.layerType === "auto" ? "" : msg.layerType);
      }
    }
  } else if (msg.type === "clear-mapped-layers") {
    if (msg.ids && msg.ids.length > 0) {
      for (const id of msg.ids) {
        const node = await figma.getNodeByIdAsync(id);
        if (node && node.type === "TEXT") node.setPluginData(TYPE_KEY, "");
      }
    } else {
      const all = collectTextNodes(figma.currentPage.children, false);
      for (const node of all) {
        if (node.getPluginData(TYPE_KEY)) node.setPluginData(TYPE_KEY, "");
      }
    }
    sendAllMappedLayers();
  } else if (msg.type === "run-mapped" && msg.language) {
    await runMappedTranslation(
      msg.language,
      msg.mode === "stress" ? "stress" : "translate",
      msg.seed || 42,
      msg.inheritStyles !== false,
      msg.mappings || []
    );
  } else if (msg.type === "apply" && msg.language) {
    await applyInPlace(msg.language, msg.mode === "stress" ? "stress" : "realistic", msg.seed || 42);
  } else if (msg.type === "restore") {
    await restoreOriginals();
  } else if (msg.type === "get-local-library") {
    const lib = await loadLocalLibrary();
    sendLocalLibrary(lib);
  } else if (msg.type === "save-library-entry" && msg.source && msg.language && msg.translation) {
    const lib = await loadLocalLibrary();
    const key = normalizePhrase(msg.source);
    if (key) {
      if (!lib[key]) lib[key] = {};
      lib[key][msg.language] = msg.translation.trim();
      await saveLocalLibrary(lib);
      sendLocalLibrary(lib);
      figma.notify("Lipi: saved to local offline library");
    }
  } else if (msg.type === "delete-library-entry" && msg.source && msg.language) {
    const lib = await loadLocalLibrary();
    const key = normalizePhrase(msg.source);
    if (lib[key]) {
      delete lib[key][msg.language];
      if (Object.keys(lib[key]).length === 0) delete lib[key];
      await saveLocalLibrary(lib);
    }
    sendLocalLibrary(lib);
  } else if (msg.type === "select-node" && msg.id) {
    await selectNode(msg.id);
  } else if (msg.type === "close") {
    figma.closePlugin();
  }
};
