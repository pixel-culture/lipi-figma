import { getLanguage, LanguageCode } from "./lib/datasets";
import { Mode, planReplacements } from "./lib/picker";
import { assessOverflow } from "./lib/overflow";
import { buildReport, planTranslations } from "./lib/translate";

figma.showUI(__html__, { width: 380, height: 640, themeColors: false });

const ORIGINAL_KEY = "lipi-original";

interface IssueItem {
  id: string;
  name: string;
  original: string;
  replacement: string;
  status: string;
  reason: string;
}

function isHiddenOrLocked(node: SceneNode): boolean {
  let current: BaseNode | null = node;
  while (current && current.type !== "PAGE" && current.type !== "DOCUMENT") {
    const scene = current as SceneNode;
    if ("visible" in scene && scene.visible === false) return true;
    if ("locked" in scene && scene.locked === true) return true;
    current = current.parent;
  }
  return false;
}

function collectTextNodes(nodes: readonly SceneNode[], skipHiddenLocked: boolean): TextNode[] {
  const out: TextNode[] = [];
  const walk = (node: SceneNode) => {
    if (skipHiddenLocked && isHiddenOrLocked(node)) return;
    if (node.type === "TEXT") out.push(node);
    if ("children" in node) {
      for (const child of node.children) walk(child);
    }
  };
  for (const n of nodes) walk(n);
  return out;
}

async function loadFontsFor(nodes: TextNode[]): Promise<void> {
  const seen = new Set<string>();
  const jobs: Promise<void>[] = [];
  for (const node of nodes) {
    const segments = node.getStyledTextSegments(["fontName"]);
    for (const seg of segments) {
      const key = seg.fontName.family + "|" + seg.fontName.style;
      if (!seen.has(key)) {
        seen.add(key);
        jobs.push(figma.loadFontAsync(seg.fontName).catch(() => undefined));
      }
    }
  }
  await Promise.all(jobs);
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

function sendSelectionSummary(): void {
  const selection = topLevelSelection();
  const textCount = collectTextNodes(selection, true).length;
  figma.ui.postMessage({
    type: "selection",
    frames: selection.length,
    textLayers: textCount,
  });
}

function progress(done: number, total: number, label: string): void {
  figma.ui.postMessage({ type: "progress", done, total, label });
}

// Main flow: duplicate the selected frames, translate the duplicates,
// leave the originals untouched.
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

  // Placement: duplicates keep their relative layout, shifted right of
  // the original selection with a clear gap.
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
    } catch (e) {
      // Section keeps its default size, clones are still placed.
    }
  }

  const textNodes = collectTextNodes(clones, true);
  await loadFontsFor(textNodes);
  const byId = new Map(textNodes.map((n) => [n.id, n]));

  const plan = planTranslations(
    textNodes.map((n) => ({ id: n.id, name: n.name, characters: n.characters })),
    lang, seed
  );
  const report = buildReport(plan);

  // Stress mode: after translation, push sentence-like layers to the
  // longest realistic strings so layout breakage shows up.
  let stressPlan: ReturnType<typeof planReplacements> = [];
  if (mode === "stress") {
    stressPlan = planReplacements(
      textNodes.map((n) => ({ id: n.id, name: n.name, characters: n.characters })),
      lang, seed + 1, "stress"
    );
  }
  const stressById = new Map(stressPlan.map((p) => [p.id, p]));

  const overflow: IssueItem[] = [];
  let changed = 0;
  let mixedStyleFlattened = 0;
  for (let i = 0; i < plan.length; i++) {
    const item = plan[i];
    const node = byId.get(item.id);
    if (!node) continue;
    if (i % 25 === 0) progress(i, plan.length, "Translating text layers");
    let replacement = item.text;
    if (mode === "stress" && (item.kind === "unknown" || item.status === "review")) {
      const stress = stressById.get(item.id);
      if (stress && stress.kind === "sentence") replacement = stress.replacement;
    }
    if (replacement === item.original) continue;
    const before = { width: node.width, height: node.height };
    try {
      const segments = node.getStyledTextSegments(["fontName"]);
      if (segments.length > 1) mixedStyleFlattened++;
      // Setting characters keeps the first segment style for the whole
      // string. Mixed styles flatten, we count and report that.
      node.characters = replacement;
      changed++;
    } catch (e) {
      overflow.push({
        id: item.id, name: item.name, original: item.original,
        replacement, status: "font-error",
        reason: "Could not set text. The font may be missing on this machine.",
      });
      continue;
    }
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
    mixedStyleFlattened,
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
  sendSelectionSummary();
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
  const plan = planReplacements(
    textNodes.map((n) => ({ id: n.id, name: n.name, characters: n.characters })),
    lang, seed, mode
  );
  const byId = new Map(textNodes.map((n) => [n.id, n]));
  await loadFontsFor(textNodes);
  const issues: IssueItem[] = [];
  let changed = 0;
  for (const item of plan) {
    const node = byId.get(item.id);
    if (!node) continue;
    const before = { width: node.width, height: node.height };
    if (!node.getPluginData(ORIGINAL_KEY)) {
      node.setPluginData(ORIGINAL_KEY, item.original);
    }
    try {
      node.characters = item.replacement;
      changed++;
    } catch (e) {
      issues.push({
        id: item.id, name: item.name, original: item.original,
        replacement: item.replacement, status: "font-error",
        reason: "Could not set text. The font may be missing.",
      });
      continue;
    }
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
  await loadFontsFor(scope);
  let restored = 0;
  for (const node of scope) {
    const original = node.getPluginData(ORIGINAL_KEY);
    if (original) {
      try {
        node.characters = original;
        node.setPluginData(ORIGINAL_KEY, "");
        restored++;
      } catch (e) {
        // Font missing, leave the node as is.
      }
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

figma.on("selectionchange", sendSelectionSummary);
sendSelectionSummary();

interface UiMessage {
  type: string;
  language?: LanguageCode;
  mode?: string;
  seed?: number;
  id?: string;
}

figma.ui.onmessage = async (msg: UiMessage) => {
  if (msg.type === "duplicate-translate" && msg.language) {
    await duplicateAndTranslate(
      msg.language,
      msg.mode === "stress" ? "stress" : "translate",
      msg.seed || 42
    );
  } else if (msg.type === "apply" && msg.language) {
    await applyInPlace(msg.language, msg.mode === "stress" ? "stress" : "realistic", msg.seed || 42);
  } else if (msg.type === "restore") {
    await restoreOriginals();
  } else if (msg.type === "select-node" && msg.id) {
    await selectNode(msg.id);
  } else if (msg.type === "close") {
    figma.closePlugin();
  }
};
