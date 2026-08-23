import { useId, type ComponentProps } from "react";

import { cn } from "@/lib/utils";

type InputControlSize = "sm" | "default" | "lg";

export interface InputProps extends Omit<ComponentProps<"input">, "size"> {
  containerClassName?: string;
  error?: string;
  helperText?: string;
  inputSize?: InputControlSize;
  label?: string;
  optional?: boolean;
}

const sizeClasses: Record<InputControlSize, string> = {
  sm: "h-[30px] px-2 text-[13px]",
  default: "h-9 px-2.5 text-sm",
  lg: "h-[42px] px-3 text-[15px]",
};

export function Input({
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  className,
  containerClassName,
  disabled,
  error,
  helperText,
  id,
  inputSize = "default",
  label,
  optional = false,
  required,
  ...props
}: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const message = error ?? helperText;
  const messageId = message ? `${inputId}-message` : undefined;
  const describedBy = [ariaDescribedBy, messageId].filter(Boolean).join(" ");
  const invalid = Boolean(error) || ariaInvalid === true || ariaInvalid === "true";

  return (
    <div
      data-slot="input-field"
      data-disabled={disabled || undefined}
      className={cn("w-full", containerClassName)}
    >
      {label ? (
        <label
          data-slot="input-label"
          htmlFor={inputId}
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

      <input
        id={inputId}
        data-slot="input"
        disabled={disabled}
        required={required}
        aria-describedby={describedBy || undefined}
        aria-invalid={invalid || undefined}
        className={cn(
          "block w-full rounded-sm border border-border-default bg-surface-1 text-text-primary outline-none",
          "placeholder:text-text-tertiary",
          "transition-[background-color,border-color,color,outline-color] duration-[var(--duration-normal)] ease-[var(--ease-standard)]",
          "hover:border-border-strong hover:bg-surface-1-hover",
          "focus-visible:border-border-focus focus-visible:bg-surface-1 focus-visible:outline-border-focus",
          "read-only:cursor-default read-only:bg-background-subtle read-only:text-text-secondary read-only:hover:border-border-default read-only:hover:bg-background-subtle",
          "disabled:cursor-not-allowed disabled:border-border-subtle disabled:bg-background-subtle disabled:text-text-disabled disabled:opacity-100 disabled:placeholder:text-text-disabled disabled:hover:border-border-subtle disabled:hover:bg-background-subtle",
          "aria-invalid:border-status-danger aria-invalid:focus-visible:border-status-danger aria-invalid:focus-visible:outline-status-danger",
          sizeClasses[inputSize],
          className,
        )}
        {...props}
      />

      {message ? (
        <p
          id={messageId}
          data-slot="input-message"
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
