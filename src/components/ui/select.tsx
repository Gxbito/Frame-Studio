"use client";

import { Check, ChevronDown } from "lucide-react";
import { createPortal } from "react-dom";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";

import { cn } from "@/lib/utils";

type SelectControlSize = "sm" | "default" | "lg";

type ListboxPosition = { top: number; left: number; width: number; maxHeight: number };

export type SelectOption = {
  disabled?: boolean;
  label: string;
  value: string;
};

export interface SelectProps {
  "aria-label"?: string;
  className?: string;
  containerClassName?: string;
  defaultValue?: string;
  disabled?: boolean;
  error?: string;
  helperText?: string;
  id?: string;
  inputSize?: SelectControlSize;
  label?: string;
  name?: string;
  onValueChange?: (value: string) => void;
  optional?: boolean;
  options: readonly SelectOption[];
  placeholder?: string;
  required?: boolean;
  value?: string;
}

const sizeClasses: Record<SelectControlSize, string> = {
  sm: "h-[30px] px-2 pr-8 text-[13px]",
  default: "h-9 px-2.5 pr-9 text-sm",
  lg: "h-[42px] px-3 pr-10 text-[15px]",
};

const iconSizeClasses: Record<SelectControlSize, string> = {
  sm: "right-2 size-3.5",
  default: "right-2.5 size-4",
  lg: "right-3 size-4",
};

function findFirstEnabledOption(options: readonly SelectOption[]) {
  return options.findIndex((option) => !option.disabled);
}

function findNextEnabledOption(
  options: readonly SelectOption[],
  currentIndex: number,
  direction: 1 | -1,
) {
  if (options.length === 0) {
    return -1;
  }

  for (let offset = 1; offset <= options.length; offset += 1) {
    const index = (currentIndex + direction * offset + options.length) % options.length;

    if (!options[index]?.disabled) {
      return index;
    }
  }

  return -1;
}

export function Select({
  "aria-label": ariaLabel,
  className,
  containerClassName,
  defaultValue,
  disabled = false,
  error,
  helperText,
  id,
  inputSize = "default",
  label,
  name,
  onValueChange,
  optional = false,
  options,
  placeholder = "Select an option",
  required = false,
  value,
}: SelectProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const listboxId = `${selectId}-listbox`;
  const message = error ?? helperText;
  const messageId = message ? `${selectId}-message` : undefined;
  const labelId = label ? `${selectId}-label` : undefined;
  const isControlled = value !== undefined;
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue ?? "");
  const [isOpen, setIsOpen] = useState(false);
  const selectedValue = isControlled ? value : uncontrolledValue;
  const selectedIndex = options.findIndex((option) => option.value === selectedValue);
  const [activeIndex, setActiveIndex] = useState(
    selectedIndex >= 0 ? selectedIndex : findFirstEnabledOption(options),
  );
  const [listboxPosition, setListboxPosition] = useState<ListboxPosition | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listboxRef = useRef<HTMLDivElement>(null);
  const selectedOption = options[selectedIndex];
  const invalid = Boolean(error) || (required && !selectedValue);

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (!containerRef.current?.contains(target) && !listboxRef.current?.contains(target)) {
        setIsOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function updateListboxPosition() {
      const trigger = triggerRef.current;
      if (!trigger) return;
      const rect = trigger.getBoundingClientRect();
      const spacing = 4;
      const desiredHeight = Math.min(240, Math.max(40, options.length * 32 + 8));
      const spaceBelow = window.innerHeight - rect.bottom - spacing;
      const spaceAbove = rect.top - spacing;
      const opensAbove = spaceBelow < desiredHeight && spaceAbove > spaceBelow;
      const availableHeight = opensAbove ? spaceAbove : spaceBelow;
      const maxHeight = Math.max(40, Math.min(desiredHeight, availableHeight));
      const width = Math.min(rect.width, window.innerWidth - 16);
      const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));

      setListboxPosition({
        top: opensAbove ? rect.top - maxHeight - spacing : rect.bottom + spacing,
        left,
        width,
        maxHeight,
      });
    }

    updateListboxPosition();
    window.addEventListener("resize", updateListboxPosition);
    window.addEventListener("scroll", updateListboxPosition, true);
    return () => {
      window.removeEventListener("resize", updateListboxPosition);
      window.removeEventListener("scroll", updateListboxPosition, true);
    };
  }, [isOpen, options.length]);

  function openListbox() {
    if (disabled) {
      return;
    }

    setActiveIndex(
      selectedIndex >= 0 ? selectedIndex : findFirstEnabledOption(options),
    );
    setIsOpen(true);
  }

  function selectOption(option: SelectOption) {
    if (option.disabled) {
      return;
    }

    if (!isControlled) {
      setUncontrolledValue(option.value);
    }

    onValueChange?.(option.value);
    setIsOpen(false);
    triggerRef.current?.focus();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (disabled) {
      return;
    }

    if (!isOpen && ["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) {
      event.preventDefault();
      openListbox();
      return;
    }

    if (!isOpen) {
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      setIsOpen(false);
      triggerRef.current?.focus();
      return;
    }

    if (event.key === "Home") {
      event.preventDefault();
      setActiveIndex(findFirstEnabledOption(options));
      return;
    }

    if (event.key === "End") {
      event.preventDefault();
      const reversedOptions = [...options].reverse();
      const reversedIndex = findFirstEnabledOption(reversedOptions);
      setActiveIndex(reversedIndex >= 0 ? options.length - 1 - reversedIndex : -1);
      return;
    }

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const startingIndex = activeIndex >= 0 ? activeIndex : findFirstEnabledOption(options);
      setActiveIndex(
        findNextEnabledOption(
          options,
          startingIndex,
          event.key === "ArrowDown" ? 1 : -1,
        ),
      );
      return;
    }

    if (event.key === "Enter" || event.key === " ") {
      const option = options[activeIndex];

      if (option) {
        event.preventDefault();
        selectOption(option);
      }
    }
  }

  return (
    <div
      ref={containerRef}
      data-slot="select-field"
      data-disabled={disabled || undefined}
      className={cn("relative w-full", containerClassName)}
      onKeyDown={handleKeyDown}
    >
      {label ? (
        <span
          id={labelId}
          data-slot="select-label"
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
        </span>
      ) : null}

      {name ? <input type="hidden" name={name} value={selectedValue} disabled={disabled} /> : null}

      <button
        ref={triggerRef}
        id={selectId}
        type="button"
        role="combobox"
        aria-controls={listboxId}
        aria-describedby={messageId}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-label={label ? undefined : ariaLabel}
        aria-invalid={invalid || undefined}
        aria-labelledby={labelId}
        aria-required={required || undefined}
        disabled={disabled}
        data-slot="select"
        data-state={isOpen ? "open" : "closed"}
        className={cn(
          "relative flex w-full items-center rounded-sm border border-border-default bg-surface-1 text-left text-text-primary outline-none",
          "cursor-pointer transition-[background-color,border-color,color,outline-color] duration-[var(--duration-normal)] ease-[var(--ease-standard)]",
          "hover:border-border-strong hover:bg-surface-1-hover",
          "focus-visible:border-border-focus focus-visible:bg-surface-1 focus-visible:outline-border-focus",
          "data-[state=open]:border-border-focus data-[state=open]:bg-surface-1",
          "disabled:cursor-not-allowed disabled:border-border-subtle disabled:bg-background-subtle disabled:text-text-disabled disabled:opacity-100 disabled:hover:border-border-subtle disabled:hover:bg-background-subtle",
          "aria-invalid:border-status-danger aria-invalid:focus-visible:border-status-danger aria-invalid:focus-visible:outline-status-danger",
          sizeClasses[inputSize],
          className,
        )}
        onClick={() => (isOpen ? setIsOpen(false) : openListbox())}
      >
        <span className={cn("truncate", !selectedOption && "text-text-tertiary")}>
          {selectedOption?.label ?? placeholder}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute top-1/2 -translate-y-1/2 text-text-tertiary transition-transform duration-[var(--duration-normal)] ease-[var(--ease-standard)]",
            isOpen && "rotate-180",
            iconSizeClasses[inputSize],
          )}
        />
      </button>

      {isOpen && typeof document !== "undefined" ? createPortal(
        <div
          ref={listboxRef}
          id={listboxId}
          role="listbox"
          aria-label={label ? undefined : ariaLabel}
          aria-labelledby={labelId}
          style={listboxPosition ? {
            position: "fixed",
            top: listboxPosition.top,
            left: listboxPosition.left,
            width: listboxPosition.width,
            maxHeight: listboxPosition.maxHeight,
          } : { position: "fixed", visibility: "hidden" }}
          className="z-[100] overflow-y-auto overscroll-contain rounded-sm bg-surface-2 p-1 shadow-[var(--shadow-popover)] motion-safe:animate-[popover-enter_var(--duration-fast)_var(--ease-enter)_both]"
        >
          {options.length > 0 ? (
            options.map((option, index) => {
              const isSelected = option.value === selectedValue;

              return (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  disabled={option.disabled}
                  data-active={index === activeIndex}
                  className={cn(
                    "flex h-8 w-full items-center justify-between gap-3 rounded-xs px-2 text-left text-[13px] leading-4 text-text-secondary",
                    "hover:bg-surface-1-hover hover:text-text-primary",
                    "data-[active=true]:bg-surface-1-hover data-[active=true]:text-text-primary",
                    "aria-selected:bg-surface-3 aria-selected:text-text-primary",
                    "disabled:cursor-not-allowed disabled:text-text-disabled disabled:hover:bg-transparent",
                  )}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => selectOption(option)}
                >
                  <span className="truncate">{option.label}</span>
                  {isSelected ? <Check aria-hidden="true" className="size-4 shrink-0" /> : null}
                </button>
              );
            })
          ) : (
            <p className="px-2 py-2 text-[13px] leading-4 text-text-tertiary">
              No options available.
            </p>
          )}
        </div>,
        document.body,
      ) : null}

      {message ? (
        <p
          id={messageId}
          data-slot="select-message"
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
