// Google Docs draws its text and its blue selection highlight on a canvas, so there is no real
// text selection to read. This works the selection out instead:
//   1. docs-flag.js makes Docs add an invisible <rect aria-label="line text"> for every line.
//   2. Here, we scan the canvas pixels of each line for the light-blue highlight.
//   3. We measure the line's text in its own font to turn the highlight's left and right edges
//      into character positions, then round out to whole words.
// Exposes window.neurocontextGetDocsSelection(), which content.js calls after a click or key press.
(() => {
  const measureCtx = document.createElement("canvas").getContext("2d");
  let warned = false;

  // Docs' default selection color is a light blue (about rgb(180, 205, 250)).
  function isHighlight(r, g, b) {
    return b >= 215 && b - r >= 25 && r >= 130;
  }

  // Returns the left and right edges (in screen pixels) of the highlight on one line, or null.
  function highlightSpan(entry, box) {
    const { ctx, box: canvasBox } = entry;
    const scale = ctx.canvas.width / canvasBox.width;
    const x0 = Math.max(0, Math.floor((box.left - canvasBox.left) * scale));
    const x1 = Math.min(ctx.canvas.width, Math.ceil((box.right - canvasBox.left) * scale));
    if (x1 <= x0) return null;

    let min = Infinity;
    let max = -Infinity;
    // Rows near the top and bottom of the line, where the highlight shows but letters rarely reach.
    for (const fraction of [0.1, 0.2, 0.85]) {
      const y = Math.floor((box.top + box.height * fraction - canvasBox.top) * scale);
      if (y < 0 || y >= ctx.canvas.height) continue;
      const data = ctx.getImageData(x0, y, x1 - x0, 1).data;
      for (let i = 0; i < data.length; i += 4) {
        if (!isHighlight(data[i], data[i + 1], data[i + 2])) continue;
        const x = x0 + i / 4;
        if (x < min) min = x;
        if (x > max) max = x;
      }
    }
    if (max < min) return null;

    const left = canvasBox.left + min / scale;
    const right = canvasBox.left + (max + 1) / scale;
    return right - left >= 2 ? { left, right } : null;
  }

  // Turns the highlight's edges into the words of the line that it covers.
  function wordsInSpan(text, font, box, span) {
    measureCtx.font = font;
    const total = measureCtx.measureText(text).width || 1;
    // Fit the measured widths to the line's real width, which also covers justified text.
    const fit = box.width / total;
    const edges = [0];
    for (let i = 1; i <= text.length; i++) {
      edges.push(measureCtx.measureText(text.slice(0, i)).width * fit);
    }

    const left = span.left - box.left;
    const right = span.right - box.left;
    let start = -1;
    let end = -1;
    for (let i = 0; i < text.length; i++) {
      const middle = (edges[i] + edges[i + 1]) / 2;
      if (middle >= left && middle <= right) {
        if (start < 0) start = i;
        end = i + 1;
      }
    }
    if (start < 0) return "";

    while (start > 0 && !/\s/.test(text[start - 1])) start--;
    while (end < text.length && !/\s/.test(text[end])) end++;
    return text.slice(start, end).trim();
  }

  window.neurocontextGetDocsSelection = () => {
    const canvases = [...document.querySelectorAll("canvas.kix-canvas-tile-content")].map((canvas) => ({
      canvas,
      box: canvas.getBoundingClientRect(),
      ctx: null,
    }));

    const lines = [];
    // The top and bottom of everything Docs has drawn, and the height of one page.
    const drawn = { top: Infinity, bottom: -Infinity, pageHeight: 0 };
    for (const rect of document.querySelectorAll(".kix-canvas-tile-text rect[aria-label]")) {
      const text = rect.getAttribute("aria-label");
      const box = rect.getBoundingClientRect();
      // Lines scrolled out of view still count: their highlight is part of the page's canvas.
      if (!text || box.width === 0) continue;

      const centerX = box.left + box.width / 2;
      const centerY = box.top + box.height / 2;
      const entry = canvases.find(
        (c) => centerX >= c.box.left && centerX <= c.box.right && centerY >= c.box.top && centerY <= c.box.bottom,
      );
      if (!entry) continue;
      drawn.top = Math.min(drawn.top, box.top);
      drawn.bottom = Math.max(drawn.bottom, box.bottom);
      drawn.pageHeight = entry.box.height;

      if (!entry.ctx) {
        entry.ctx = entry.canvas.getContext("2d", { willReadFrequently: true });
        if (!entry.ctx) {
          if (!warned) console.warn("NeuroContext: couldn't read the Google Docs canvas.");
          warned = true;
          continue;
        }
      }

      const span = highlightSpan(entry, box);
      if (!span) continue;
      const font = rect.getAttribute("data-font-css") || "16px sans-serif";
      const words = wordsInSpan(text, font, box, span);
      if (words) lines.push({ words, box, span });
    }
    if (lines.length === 0) return null;

    // Reading order: top to bottom, then left to right within a line.
    lines.sort((a, b) => Math.round(a.box.top) - Math.round(b.box.top) || a.span.left - b.span.left);
    return {
      text: lines.map((l) => l.words).join(" "),
      left: lines[0].span.left,
      top: lines[0].box.top,
      mayBeCutOff: mayBeCutOff(lines, drawn),
    };
  };

  // Docs only draws the pages near the viewport. If the selection reaches the edge of what is drawn
  // and the document continues past that edge, the rest of the selection couldn't be read.
  function mayBeCutOff(lines, drawn) {
    const scroller = document.querySelector(".kix-appview-editor");
    if (!scroller || !drawn.pageHeight) return false;

    const scrollerTop = scroller.getBoundingClientRect().top;
    const spaceAbove = drawn.top - scrollerTop + scroller.scrollTop;
    const spaceBelow = scroller.scrollHeight - (drawn.bottom - scrollerTop + scroller.scrollTop);
    // More than a page of room beyond the edge means more pages exist there. The blank part of the
    // last page is always shorter than one page.
    const limit = drawn.pageHeight * 1.04;

    const touchesTop = lines[0].box.top <= drawn.top + 1;
    const touchesBottom = lines[lines.length - 1].box.bottom >= drawn.bottom - 1;
    return (touchesTop && spaceAbove > limit) || (touchesBottom && spaceBelow > limit);
  }
})();
