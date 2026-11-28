import { expect, spyOn, test } from "bun:test";
import { printFixes } from "./printer";

test("a fix with an empty location is skipped rather than recursing forever", () => {
  const log = spyOn(console, "log").mockImplementation(() => {});
  try {
    expect(() => printFixes([{ location: [], action: "synced" }])).not.toThrow();
  } finally {
    log.mockRestore();
  }
});
