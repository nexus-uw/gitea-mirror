import { describe, expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NoAutofillInput, noPasswordManagerProps } from "./NoAutofillInput";

describe("NoAutofillInput", () => {
  test("a token is masked text, not a password field", () => {
    const html = renderToStaticMarkup(
      createElement(NoAutofillInput, {
        id: "gitea-token",
        name: "token",
        value: "",
        onChange: () => {},
      })
    );

    expect(html).toContain('type="text"');
    expect(html).not.toContain("password");
    expect(html).toContain("-webkit-text-security:disc");
    expect(html.toLowerCase()).toContain('autocomplete="off"');
    expect(html.toLowerCase()).toContain('autocorrect="off"');
    expect(html.toLowerCase()).toContain('spellcheck="false"');
    expect(html).toContain('data-1p-ignore="true"');
    expect(html).toContain('data-op-ignore="true"');
    expect(html).toContain('data-lpignore="true"');
    expect(html).toContain('data-bwignore="true"');
    expect(html).toContain('data-protonpass-ignore="true"');
    expect(html).toContain('data-form-type="other"');
    expect(html).toContain("Show value");
  });

  test("the username beside a token gets the same ignore hints", () => {
    expect(noPasswordManagerProps.autoComplete).toBe("off");
    expect(noPasswordManagerProps.autoCorrect).toBe("off");
    expect(noPasswordManagerProps.spellCheck).toBe(false);
    expect(noPasswordManagerProps["data-1p-ignore"]).toBe("true");
    expect(noPasswordManagerProps["data-lpignore"]).toBe("true");
    expect(noPasswordManagerProps["data-bwignore"]).toBe("true");
    expect(noPasswordManagerProps["data-form-type"]).toBe("other");
  });
});
