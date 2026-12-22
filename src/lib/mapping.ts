// Pure helpers for manual frame mapping and preserving master text styles
// when replacement strings have a different length than the original text.

export interface MappedLayerRef {
  id: string;
  name: string;
  path: string;
  characters: string;
}

export interface LayerMatchResult {
  targetId: string;
  masterId: string;
  matchBy: "path" | "name" | "order";
}

export function matchTargetNodesToMaster(
  masterNodes: MappedLayerRef[],
  targetNodes: MappedLayerRef[]
): LayerMatchResult[] {
  const usedMasterIds = new Set<string>();
  const matches: LayerMatchResult[] = [];
  const unmatchedTargets: { node: MappedLayerRef; index: number }[] = [];

  // Pass 1: exact relative path match.
  const byPath = new Map<string, MappedLayerRef[]>();
  for (const m of masterNodes) {
    const list = byPath.get(m.path) || [];
    list.push(m);
    byPath.set(m.path, list);
  }
  const matchedTargetIds = new Set<string>();
  targetNodes.forEach((t) => {
    const candidates = (byPath.get(t.path) || []).filter((m) => !usedMasterIds.has(m.id));
    if (candidates.length > 0) {
      const m = candidates[0];
      usedMasterIds.add(m.id);
      matchedTargetIds.add(t.id);
      matches.push({ targetId: t.id, masterId: m.id, matchBy: "path" });
    }
  });

  // Pass 2: exact layer name match (case-sensitive first, then insensitive).
  targetNodes.forEach((t, index) => {
    if (matchedTargetIds.has(t.id)) return;
    let m = masterNodes.find((x) => !usedMasterIds.has(x.id) && x.name === t.name);
    if (!m) {
      const lower = t.name.toLowerCase();
      m = masterNodes.find((x) => !usedMasterIds.has(x.id) && x.name.toLowerCase() === lower);
    }
    if (m) {
      usedMasterIds.add(m.id);
      matchedTargetIds.add(t.id);
      matches.push({ targetId: t.id, masterId: m.id, matchBy: "name" });
    } else {
      unmatchedTargets.push({ node: t, index });
    }
  });

  // Pass 3: reading-order fallback for remaining unmatched layers.
  const remainingMasters = masterNodes.filter((m) => !usedMasterIds.has(m.id));
  if (remainingMasters.length > 0) {
    for (let i = 0; i < unmatchedTargets.length && i < remainingMasters.length; i++) {
      const target = unmatchedTargets[i].node;
      const master = remainingMasters[i];
      usedMasterIds.add(master.id);
      matches.push({ targetId: target.id, masterId: master.id, matchBy: "order" });
    }
  }

  return matches;
}

export interface SimpleTextSegment {
  start: number;
  end: number;
}

export interface StyleSpan {
  start: number;
  end: number;
  segmentIndex: number;
}

function mapProportional(
  origStart: number,
  origEnd: number,
  repStart: number,
  repEnd: number,
  segments: SimpleTextSegment[]
): StyleSpan[] {
  const origLen = origEnd - origStart;
  const repLen = repEnd - repStart;
  if (repLen <= 0) return [];
  const overlapping: { index: number; start: number; end: number }[] = [];
  for (let i = 0; i < segments.length; i++) {
    const s = segments[i];
    const start = Math.max(origStart, s.start);
    const end = Math.min(origEnd, s.end);
    if (end > start) overlapping.push({ index: i, start, end });
  }
  if (overlapping.length === 0) {
    return [{ start: repStart, end: repEnd, segmentIndex: 0 }];
  }
  if (overlapping.length === 1 || origLen <= 0) {
    return [{ start: repStart, end: repEnd, segmentIndex: overlapping[0].index }];
  }

  const out: StyleSpan[] = [];
  let cursor = repStart;
  for (let i = 0; i < overlapping.length; i++) {
    const item = overlapping[i];
    const isLast = i === overlapping.length - 1;
    let end = isLast
      ? repEnd
      : repStart + Math.round(((item.end - origStart) / origLen) * repLen);
    if (end < cursor) end = cursor;
    if (end > repEnd) end = repEnd;
    if (end > cursor) {
      out.push({ start: cursor, end, segmentIndex: item.index });
      cursor = end;
    }
  }
  if (out.length === 0) {
    return [{ start: repStart, end: repEnd, segmentIndex: overlapping[0].index }];
  }
  // Ensure the final span reaches repEnd.
  out[out.length - 1].end = repEnd;
  return out;
}

function lineBounds(text: string): { start: number; end: number }[] {
  const bounds: { start: number; end: number }[] = [];
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "\n") {
      bounds.push({ start, end: i });
      start = i + 1;
    }
  }
  bounds.push({ start, end: text.length });
  return bounds;
}

function findDelimiter(text: string): number {
  const m = text.match(/[:\-–]/);
  return m && m.index !== undefined ? m.index : -1;
}

// Maps master styled-text segment boundaries onto the translated text so
// single-style, multi-line, label:value, and inline mixed-style nodes
// keep their styling instead of collapsing everything to segment 0.
export function buildStyleSpans(
  originalText: string,
  replacementText: string,
  segments: SimpleTextSegment[]
): StyleSpan[] {
  const repLen = replacementText.length;
  if (repLen === 0) return [];
  if (segments.length <= 1) {
    return [{ start: 0, end: repLen, segmentIndex: 0 }];
  }

  // Case 1: Multi-line text with matching line counts.
  if (originalText.includes("\n") && replacementText.includes("\n")) {
    const origLines = lineBounds(originalText);
    const repLines = lineBounds(replacementText);
    if (origLines.length === repLines.length) {
      const spans: StyleSpan[] = [];
      for (let i = 0; i < origLines.length; i++) {
        const lineSpans = mapProportional(
          origLines[i].start,
          origLines[i].end,
          repLines[i].start,
          repLines[i].end,
          segments
        );
        spans.push(...lineSpans);
      }
      if (spans.length > 0) return spans;
    }
  }

  // Case 2: Labelled text ("Label: value" / "Label - value").
  const origDelim = findDelimiter(originalText);
  const repDelim = findDelimiter(replacementText);
  if (origDelim > 0 && repDelim > 0 && origDelim < originalText.length - 1 && repDelim < repLen - 1) {
    const hasSplit = segments.some((s) => s.end > origDelim && s.start < origDelim) ||
      segments.some((s) => s.start >= origDelim);
    if (hasSplit) {
      const left = mapProportional(0, origDelim + 1, 0, repDelim + 1, segments);
      const right = mapProportional(origDelim + 1, originalText.length, repDelim + 1, repLen, segments);
      return [...left, ...right];
    }
  }

  // Case 3: General proportional mapping across segments.
  return mapProportional(0, originalText.length, 0, repLen, segments);
}
