export interface BoundingSegment {
  start: number;
  end: number;
}

export interface CardCropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Pure RGBA pixel analyzer that detects 1..N distinct meal cards inside a screenshot
 * (e.g. a 4-card horizontal weekly menu strip, a 2x2 grid, or a single meal card)
 * by finding uniform light-colored background gutters between cards.
 */
export function detectCardRectsFromRgba(
  rgba: Uint8ClampedArray | Uint8Array,
  width: number,
  height: number
): CardCropRect[] {
  if (width < 220 || height < 140) {
    return [{ x: 0, y: 0, width, height }];
  }

  // Helper: is pixel at (x, y) a neutral light background pixel?
  const isLightBg = (x: number, y: number): boolean => {
    const idx = (y * width + x) * 4;
    const r = rgba[idx];
    const g = rgba[idx + 1];
    const b = rgba[idx + 2];
    const a = rgba[idx + 3];
    if (a < 128) return true;
    const minC = Math.min(r, g, b);
    const maxC = Math.max(r, g, b);
    return minC > 226 && maxC - minC < 24;
  };

  // 1. Compute light-background fraction per X column
  const colLightRatio = new Float32Array(width);
  for (let x = 0; x < width; x++) {
    let lightCount = 0;
    for (let y = 0; y < height; y++) {
      if (isLightBg(x, y)) lightCount++;
    }
    colLightRatio[x] = lightCount / height;
  }

  const minColWidth = Math.max(100, Math.floor(width * 0.13));
  const minGutterWidth = Math.max(5, Math.floor(width * 0.005));

  const colSegments: BoundingSegment[] = [];
  let inSeg = false;
  let segStart = 0;

  for (let x = 0; x < width; x++) {
    const isGutter = colLightRatio[x] > 0.89;
    if (!isGutter && !inSeg) {
      inSeg = true;
      segStart = x;
    } else if (isGutter && inSeg) {
      // Confirm gutter persists for at least minGutterWidth pixels
      let sustained = true;
      for (let k = 1; k < minGutterWidth && x + k < width; k++) {
        if (colLightRatio[x + k] <= 0.89) {
          sustained = false;
          break;
        }
      }
      if (sustained) {
        if (x - segStart >= minColWidth) {
          colSegments.push({
            start: Math.max(0, segStart - 4),
            end: Math.min(width, x + 4),
          });
        }
        inSeg = false;
      }
    }
  }
  if (inSeg && width - segStart >= minColWidth) {
    colSegments.push({
      start: Math.max(0, segStart - 4),
      end: width,
    });
  }

  const activeCols: BoundingSegment[] =
    colSegments.length >= 2 ? colSegments : [{ start: 0, end: width }];

  // 2. Within each column, check if multiple meal cards are stacked vertically
  //    A true stacked card below a horizontal gutter must ALSO contain its own rich photo/graphic band (>= 80px tall with < 0.65 light pixels).
  const finalRects: CardCropRect[] = [];

  for (const col of activeCols) {
    const colW = col.end - col.start;
    if (height < 480) {
      finalRects.push({ x: col.start, y: 0, width: colW, height });
      continue;
    }

    const rowLightRatio = new Float32Array(height);
    for (let y = 0; y < height; y++) {
      let light = 0;
      for (let x = col.start; x < col.end; x++) {
        if (isLightBg(x, y)) light++;
      }
      rowLightRatio[y] = light / colW;
    }

    const hasRichGraphicBand = (y0: number, y1: number): boolean => {
      let richRows = 0;
      for (let y = y0; y < y1; y++) {
        if (rowLightRatio[y] < 0.62) {
          richRows++;
          if (richRows >= 75) return true;
        }
      }
      return false;
    };

    // Look for sustained horizontal gutters (>= 12px) separating two rich card bands
    const rowSplits: number[] = [0];
    let y = 200;
    while (y < height - 220) {
      if (rowLightRatio[y] > 0.93) {
        let gEnd = y;
        while (gEnd < height && rowLightRatio[gEnd] > 0.93) gEnd++;
        if (gEnd - y >= 12) {
          const splitY = Math.floor((y + gEnd) / 2);
          const prevSplit = rowSplits[rowSplits.length - 1];
          if (
            splitY - prevSplit >= 210 &&
            hasRichGraphicBand(prevSplit, splitY) &&
            hasRichGraphicBand(splitY, height)
          ) {
            rowSplits.push(splitY);
            y = gEnd + 180;
            continue;
          }
        }
        y = gEnd + 1;
      } else {
        y++;
      }
    }
    rowSplits.push(height);

    for (let r = 0; r < rowSplits.length - 1; r++) {
      finalRects.push({
        x: col.start,
        y: rowSplits[r],
        width: colW,
        height: rowSplits[r + 1] - rowSplits[r],
      });
    }
  }

  return finalRects.slice(0, 12);
}

export interface OcrLineCandidate {
  text: string;
  confidence: number;
}

/**
 * Filters out low-confidence OCR hallucinations generated from food textures in meal photos
 * (e.g., "For PA N yt . pg EY vey", "Ww B", "gs UH od") while preserving real dish titles,
 * subtitles, serving counts, and ingredient lines.
 */
export function filterCleanOcrLines(lines: OcrLineCandidate[]): string[] {
  const cleaned: string[] = [];

  for (const item of lines) {
    const raw = item.text
      .replace(/[|«»“”‘’©®™]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (!raw || raw.length < 2) continue;

    // Allow serving count indicators even at moderate OCR confidence (~40%+)
    if (/\b\d\s*(?:servings?|senings|portions)\b/i.test(raw) && item.confidence >= 35) {
      const m = raw.match(/\b(\d)\s*(?:servings?|senings|portions)\b/i);
      if (m) cleaned.push(`${m[1]} servings`);
      continue;
    }

    // Reject low-confidence photo-texture hallucinations
    if (item.confidence < 62) continue;

    // Strip leading stray symbols/checkmarks
    const text = raw.replace(/^[^A-Za-z0-9½⅓⅔¼¾]+/, "").trim();
    if (text.length < 3) continue;

    // Reject UI overlay pill badges on meal photos (e.g., "GLP-1 SUPPORT", "GLP- SUPPOR1 J sy", "20 MIN OR LESS")
    if (/\bglp[-\s]*[1li]?\b|\bsuppor[t1li]\b|\b20\s*min\s*or\s*less\b/i.test(text)) {
      continue;
    }

    // Lexical sanity check: must contain at least one 4+ letter alphabetic word (or valid qty+unit)
    const alphaWords = text.match(/[A-Za-z]{2,}/g) || [];
    const fourLetterWords = text.match(/[A-Za-z]{4,}/g) || [];
    const startsWithNumber = /^\d/.test(text);

    if (fourLetterWords.length === 0 && !(startsWithNumber && alphaWords.length >= 1)) {
      continue;
    }

    // Reject lines where most tokens are 1-2 char random fragments (classic food-photo OCR noise)
    const allTokens = text.split(/\s+/);
    const tinyTokens = allTokens.filter((t) => t.length <= 2 && !/^(oz|lb|g|in|on|or|of|to|&|\d+)$/i.test(t));
    if (allTokens.length >= 3 && tinyTokens.length / allTokens.length > 0.5) {
      continue;
    }

    // Reject weird internal random caps like "Ww B" or "PA N yt"
    const weirdCapsTokens = allTokens.filter((t) => /^[A-Z][a-z][A-Z]|[a-z][A-Z]{2}/.test(t));
    if (weirdCapsTokens.length >= 2) continue;

    cleaned.push(text);
  }

  return cleaned;
}
