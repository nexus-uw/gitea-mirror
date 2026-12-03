import "./no-autofill-dom-setup";
import { afterEach, describe, expect, test } from "bun:test";
import { createElement, useState, type ChangeEvent } from "react";
import { act } from "react";
import { dom } from "./no-autofill-dom-setup";
import { NoAutofillInput } from "./NoAutofillInput";

// react-dom records whether `input` events exist at import time. Import it
// only after the DOM setup above has run.
const { createRoot } = await import("react-dom/client");
type Root = import("react-dom/client").Root;

function attribute(input: HTMLInputElement, name: string): string | null {
  return input.getAttribute(name);
}

describe("NoAutofillInput in the DOM", () => {
  let root: Root | null = null;

  async function render(type: "password" | "text"): Promise<{
    input: HTMLInputElement;
    changes: string[];
  }> {
    const changes: string[] = [];
    const host = dom.window.document.createElement("div");
    dom.window.document.body.appendChild(host);

    function Field() {
      const [value, setValue] = useState(type === "text" ? "mirror" : "");
      return createElement(NoAutofillInput, {
        id: type === "password" ? "gitea-token" : "gitea-username",
        name: type === "password" ? "token" : "username",
        type,
        value,
        onChange: (event: ChangeEvent<HTMLInputElement>) => {
          changes.push(event.target.value);
          setValue(event.target.value);
        },
      });
    }

    root = createRoot(host);
    await act(async () => {
      root?.render(createElement(Field));
    });
    const input = host.querySelector("input");
    if (!input) throw new Error("input was not rendered");
    return { input, changes };
  }

  async function fill(input: HTMLInputElement, value: string, inputType: string | null): Promise<void> {
    const setter = Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, "value")?.set;
    setter?.call(input, value);
    const event = inputType === null
      ? new dom.window.Event("input", { bubbles: true })
      : new dom.window.InputEvent("input", { bubbles: true, inputType });
    await act(async () => {
      input.dispatchEvent(event);
    });
  }

  test("a password field is readonly and opted out until it is focused", async () => {
    const { input } = await render("password");

    expect(input.type).toBe("password");
    expect(input.readOnly).toBe(true);
    expect(input.autocomplete).toBe("off");
    expect(attribute(input, "autocomplete")).toBe("off");
    expect(input.outerHTML).not.toContain("new-password");
    for (const name of [
      "data-1p-ignore",
      "data-op-ignore",
      "data-lpignore",
      "data-bwignore",
      "data-protonpass-ignore",
    ]) {
      expect(attribute(input, name)).toBe("true");
    }
    expect(attribute(input, "data-form-type")).toBe("other");
    expect(attribute(input, "autocorrect")).toBe("off");
    expect(attribute(input, "autocapitalize")).toBe("none");
    expect(attribute(input, "spellcheck")).toBe("false");

    await act(async () => {
      input.focus();
    });
    expect(input.readOnly).toBe(false);

    await act(async () => {
      input.blur();
    });
    expect(input.readOnly).toBe(true);
  });

  test("a username field is editable and opted out", async () => {
    const { input } = await render("text");
    expect(input.readOnly).toBe(false);
    expect(input.autocomplete).toBe("off");
    expect(attribute(input, "data-1p-ignore")).toBe("true");
    expect(attribute(input, "data-form-type")).toBe("other");
  });

  test("an autofill is restored and not reported", async () => {
    const { input, changes } = await render("password");
    await fill(input, "hunter2", "insertReplacementText");
    expect(changes).toEqual([]);
    expect(input.value).toBe("");
  });

  test("a plain input event from an extension is restored and not reported", async () => {
    const { input, changes } = await render("password");
    await fill(input, "hunter2", null);
    expect(changes).toEqual([]);
    expect(input.value).toBe("");
  });

  test("typing is kept", async () => {
    const { input, changes } = await render("password");
    await act(async () => {
      input.focus();
    });
    await fill(input, "ghp_real", "insertText");
    expect(changes).toEqual(["ghp_real"]);
    expect(input.value).toBe("ghp_real");
  });

  test("a later autofill does not replace what the user typed", async () => {
    const { input, changes } = await render("password");
    await act(async () => {
      input.focus();
    });
    await fill(input, "ghp_real", "insertText");
    await fill(input, "hunter2", "insertReplacementText");
    expect(changes).toEqual(["ghp_real"]);
    expect(input.value).toBe("ghp_real");
  });

  afterEach(async () => {
    await act(async () => {
      root?.unmount();
    });
    root = null;
    dom.window.document.body.replaceChildren();
  });
});
