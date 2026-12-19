import { beforeEach, describe, expect, it, vi } from "vitest";
const upsert = vi.hoisted(() => vi.fn(async (_row: unknown, _options: unknown) => ({ error: null })));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => ({ upsert }) } }));
vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));
import { configureProgress, completeLesson } from "../lib/progress";
describe("Hacklingo account progress", () => {
  beforeEach(() => { upsert.mockClear(); configureProgress(null, {}); });
  it("restores learned lessons and does not award them twice", () => {
    configureProgress("learner-a", { lessons: ["intro"], xp: 20 });
    expect(completeLesson("intro", 20)).toBe(false);
    expect(upsert).not.toHaveBeenCalled();
  });
  it("saves new lessons only under the signed-in owner", async () => {
    configureProgress("learner-a", {});
    expect(completeLesson("intro", 20)).toBe(true);
    await vi.waitFor(() => expect(upsert).toHaveBeenCalledTimes(1));
    expect(upsert.mock.calls[0][0]).toMatchObject({ user_id: "learner-a", progress: { lessons: ["intro"], xp: 20 } });
  });
  it("keeps a guest trial out of account storage", () => {
    expect(completeLesson("intro", 20)).toBe(true);
    expect(upsert).not.toHaveBeenCalled();
  });
});
