import React, { useState } from "react";
import { Input } from "@/components/ui/input";

/**
 * inputTypes a person produces by typing, pasting, dropping or cutting.
 * Autofill uses insertReplacementText (Chrome, Firefox and Safari) or a
 * plain input event with no inputType (Bitwarden and several other
 * extensions). Spellcheck uses insertReplacementText too, and a token
 * should not take a spelling replacement.
 *
 * https://w3c.github.io/input-events/#interface-InputEvent-Attributes
 */
const USER_EDIT_INPUT_TYPES = new Set([
  "insertText",
  "insertCompositionText",
  "insertLineBreak",
  "insertParagraph",
  "insertFromYank",
  "insertFromDrop",
  "insertFromPaste",
  "insertFromPasteAsQuotation",
  "insertTranspose",
  "deleteByCut",
  "deleteByDrag",
  "deleteContent",
  "deleteContentBackward",
  "deleteContentForward",
  "deleteWordBackward",
  "deleteWordForward",
  "deleteSoftLineBackward",
  "deleteSoftLineForward",
  "deleteHardLineBackward",
  "deleteHardLineForward",
  "deleteEntireSoftLine",
  "historyUndo",
  "historyRedo",
]);

/**
 * True when this input event is the user editing the field.
 * A password manager fill is not, so the caller can drop it.
 */
export function isUserFieldEdit(event: Event): boolean {
  const inputType = (event as Partial<InputEvent>).inputType;
  return typeof inputType === "string" && USER_EDIT_INPUT_TYPES.has(inputType);
}

/**
 * Put the controlled value back. Assigning through the prototype setter
 * updates the DOM even when React is tracking the node, and resetting
 * the tracker makes the next real keystroke register as a change.
 */
function restoreInputValue(element: HTMLInputElement, value: string): void {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
  if (setter) setter.call(element, value);
  else element.value = value;
  const tracker = (
    element as HTMLInputElement & { _valueTracker?: { setValue: (next: string) => void } }
  )._valueTracker;
  tracker?.setValue(value);
}

/**
 * A field password managers should not fill.
 *
 * The configuration page saves on every change, and an empty token means
 * "keep the saved one". A password dropped into the Gitea token field was
 * stored in its place. autocomplete="new-password" did not stop that: it
 * tells the browser the field is a password, so the saved login stays a
 * candidate, and Chrome still treats a readonly password as part of a login
 * form when that attribute is present. autocomplete="off" is ignored once a
 * browser has decided a field is a login (MDN; Safari ignores it outright).
 *
 * What does stop a page-load fill is readonly. Chromium does not fill a
 * readonly password, and does not fill the username next to it either
 * (PasswordAutofillAgentTest.NoInitialAutocompleteForReadOnlyPassword).
 * Firefox and Safari skip a control that cannot be edited. A password field
 * here stays readonly until the user focuses it, then they can type.
 *
 * Extensions do not share one attribute. 1Password reads data-1p-ignore
 * (or data-op-ignore), LastPass data-lpignore="true", Bitwarden
 * data-bwignore, Proton Pass data-protonpass-ignore, and Dashlane
 * data-form-type="other". Bitwarden only honors its attribute when the
 * user has allowed sites to exclude fields, so attributes are not the
 * guarantee. A value that arrives without a user edit is put back and
 * onChange is not called, so it is never saved. Typing, paste, drop and
 * cut still go through.
 */
export const NoAutofillInput = React.forwardRef<
  HTMLInputElement,
  React.ComponentProps<typeof Input>
>(function NoAutofillInput(
  {
    onChange,
    onFocus,
    onBlur,
    onPointerDown,
    value,
    type = "text",
    readOnly,
    ...props
  },
  ref
) {
  const mask = type === "password";
  const [unlocked, setUnlocked] = useState(false);

  const unlock = (element: HTMLInputElement) => {
    if (!mask || readOnly || props.disabled) return;
    element.readOnly = false;
    if (!unlocked) setUnlocked(true);
  };

  return (
    <Input
      {...props}
      ref={ref}
      type={type}
      value={value}
      readOnly={Boolean(readOnly) || (mask && !unlocked)}
      autoComplete="off"
      autoCorrect="off"
      autoCapitalize="none"
      spellCheck={false}
      data-1p-ignore="true"
      data-op-ignore="true"
      data-lpignore="true"
      data-bwignore="true"
      data-protonpass-ignore="true"
      data-form-type="other"
      onPointerDown={(event) => {
        unlock(event.currentTarget);
        onPointerDown?.(event);
      }}
      onFocus={(event) => {
        unlock(event.currentTarget);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        // Back to readonly once the user leaves, so a fill that runs after
        // the field is idle is skipped the same way as the one on page load.
        if (mask && !readOnly) setUnlocked(false);
        onBlur?.(event);
      }}
      onChange={(event) => {
        if (!isUserFieldEdit(event.nativeEvent)) {
          const keep = value == null ? "" : String(value);
          const element = event.currentTarget;
          restoreInputValue(element, keep);
          queueMicrotask(() => {
            if (element.isConnected && element.value !== keep) restoreInputValue(element, keep);
          });
          return;
        }
        onChange?.(event);
      }}
    />
  );
});
