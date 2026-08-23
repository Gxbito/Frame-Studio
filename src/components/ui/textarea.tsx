import { useId, type ComponentProps } from "react";

import { cn } from "@/lib/utils";

export interface TextareaProps extends ComponentProps<"textarea"> {
  containerClassName?: string;
  error?: string;
  helperText?: string;
  label?: string;
  optional?: boolean;
}

export function Textarea({
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  className,
  containerClassName,
  disabled,
  error,
  helperText,
  id,
  label,
  optional = false,
  required,
  ...props
}: TextareaProps) {
  const generatedId = useId();
  const textareaId = id ?? generatedId;
  const message = error ?? helperText;
  const messageId = message ? `${textareaId}-message` : undefined;
  const describedBy = [ariaDescribedBy, messageId].filter(Boolean).join(" ");
  const invalid = Boolean(error) || ariaInvalid === true || ariaInvalid === "true";

  return (
    <div
      data-slot="textarea-field"
      data-disabled={disabled || undefined}
      className={cn("w-full", containerClassName)}
    >
      {label ? (
        <label
          data-slot="textarea-label"
          htmlFor={textareaId}
          className={cn(
            "mb-1.5 block text-[13px] leading-4 font-semibold text-text-primary",
            disabled && "text-text-disabled",
          )}
        >
          {label}
          {required ? (
            <span aria-hidden="true" className="ml-1 text-accent-text">
              *
            </span>
          ) : null}
          {optional ? <span className="ml-1 font-normal text-text-tertiary">optional</span> : null}
        </label>
      ) : null}

      <textarea
        id={textareaId}
        data-slot="textarea"
        disabled={disabled}
        required={required}
        aria-describedby={describedBy || undefined}
        aria-invalid={invalid || undefined}
        className={cn(
          "block min-h-[88px] w-full resize-y rounded-sm border border-border-default bg-surface-1 px-2.5 py-2 text-sm leading-5 text-text-primary outline-none",
          "placeholder:text-text-tertiary",
          "transition-[background-color,border-color,color,outline-color] duration-[var(--duration-normal)] ease-[var(--ease-standard)]",
          "hover:border-border-strong hover:bg-surface-1-hover",
          "focus-visible:border-border-focus focus-visible:bg-surface-1 focus-visible:outline-border-focus",
          "read-only:cursor-default read-only:bg-background-subtle read-only:text-text-secondary read-only:hover:border-border-default read-only:hover:bg-background-subtle",
          "disabled:cursor-not-allowed disabled:border-border-subtle disabled:bg-background-subtle disabled:text-text-disabled disabled:opacity-100 disabled:placeholder:text-text-disabled disabled:hover:border-border-subtle disabled:hover:bg-background-subtle",
          "aria-invalid:border-status-danger aria-invalid:focus-visible:border-status-danger aria-invalid:focus-visible:outline-status-danger",
          className,
        )}
        {...props}
      />

      {message ? (
        <p
          id={messageId}
          data-slot="textarea-message"
          aria-live={error ? "polite" : undefined}
          className={cn(
            "mt-1.5 text-xs leading-4",
            error ? "text-status-danger" : "text-text-tertiary",
          )}
        >
          {message}
        </p>
      ) : null}
    </div>
  );
}
