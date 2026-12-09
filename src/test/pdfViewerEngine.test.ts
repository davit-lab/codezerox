import { describe, expect, it } from "vitest";
import { clampZoom, MAX_ZOOM, MIN_ZOOM } from "@/components/reader/pdfViewerEngine";

describe("PDF zoom boundaries", () => {
  it("keeps zoom inside the supported 50%–400% range", () => {
    expect(clampZoom(0.1)).toBe(MIN_ZOOM);
    expect(clampZoom(8)).toBe(MAX_ZOOM);
  });

  it("preserves a valid zoom value", () => {
    expect(clampZoom(1.25)).toBe(1.25);
  });
});
