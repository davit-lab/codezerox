import { describe, expect, it } from "vitest";
import { academyHref } from "../router";
describe("Hacklingo imported navigation", () => {
 it("carries case selection into the investigation", () => {
  expect(academyHref("/learn", undefined, { case: "invoice" })).toBe("/learn?case=invoice");
 });
 it("turns imported lesson parameters into actual paths", () => {
  expect(academyHref("/theory/$lessonId", { lessonId: "intro-1" })).toBe("/theory/intro-1");
 });
});
