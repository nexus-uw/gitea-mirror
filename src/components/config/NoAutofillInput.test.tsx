import { describe, expect, test } from "bun:test";
import { runsIsolated } from "@/tests/isolated";
import { isUserFieldEdit } from "./NoAutofillInput";

// The DOM checks assign window and document. Bun runs every test file in
// one process, so those checks run in a child where that cannot leak.
const isChild = runsIsolated(import.meta.path);

function eventWith(inputType?: string): Event {
  return { inputType } as unknown as Event;
}

describe("isUserFieldEdit", () => {
  test("typing, paste, drop, cut and undo count as the user", () => {
    for (const inputType of [
      "insertText",
      "insertCompositionText",
      "insertFromPaste",
      "insertFromDrop",
      "deleteContentBackward",
      "deleteByCut",
      "historyUndo",
      "historyRedo",
    ]) {
      expect(isUserFieldEdit(eventWith(inputType))).toBe(true);
    }
  });

  test("autofill and a plain input event do not count as the user", () => {
    expect(isUserFieldEdit(eventWith("insertReplacementText"))).toBe(false);
    expect(isUserFieldEdit(eventWith(""))).toBe(false);
    expect(isUserFieldEdit(eventWith(undefined))).toBe(false);
  });
});

if (isChild) {
  await import("./no-autofill-input-dom");
}
