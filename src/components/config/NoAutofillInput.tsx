import React, { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * Browsers and password managers fill a saved login into type="password"
 * fields, and into a username field sitting next to one. Token fields are
 * plain text instead, masked with CSS. These attributes are what the
 * managers actually read: 1Password (data-1p-ignore or data-op-ignore),
 * LastPass, Bitwarden, Proton Pass and Dashlane. The username beside a
 * token uses the same attributes, so that pair is not a login form.
 */
export const noPasswordManagerProps = {
  autoComplete: "off",
  autoCorrect: "off",
  autoCapitalize: "none",
  spellCheck: false,
  "data-1p-ignore": "true",
  "data-op-ignore": "true",
  "data-lpignore": "true",
  "data-bwignore": "true",
  "data-protonpass-ignore": "true",
  "data-form-type": "other",
} as const;

export const NoAutofillInput = React.forwardRef<
  HTMLInputElement,
  Omit<React.ComponentProps<typeof Input>, "type">
>(function NoAutofillInput({ className, ...props }, ref) {
  const [shown, setShown] = useState(false);
  return (
    <div className="relative">
      <Input
        {...props}
        {...noPasswordManagerProps}
        ref={ref}
        type="text"
        className={cn("pr-9", !shown && "[-webkit-text-security:disc]", className)}
      />
      <button
        type="button"
        tabIndex={-1}
        aria-label={shown ? "Hide value" : "Show value"}
        className="absolute inset-y-0 right-0 flex items-center pr-3"
        onClick={() => setShown((current) => !current)}
      >
        {shown ? (
          <EyeOff className="h-4 w-4 text-muted-foreground" />
        ) : (
          <Eye className="h-4 w-4 text-muted-foreground" />
        )}
      </button>
    </div>
  );
});
