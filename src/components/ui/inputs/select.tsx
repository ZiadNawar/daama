"use client";

/**
 * select.tsx — Medical Design System unified Select / Combobox
 *
 * API surface is 100% backwards-compatible with the previous Radix-based select.
 * New behaviour added transparently:
 *
 *   ≤ 10 items   → standard Radix select (arrow trigger, keyboard nav, 150 ms animation, flip on edge)
 *   > 10 items   → promoted to searchable combobox (mandatory), max-h scrollable list, 150 ms animation
 *   > 100 items  → virtualised list via @tanstack/react-virtual (36 px row height)
 *
 * Trigger design rules:
 *   - Min 44 px click target (touch-friendly)
 *   - Obvious ChevronDown arrow, rotates 180° when open
 *   - Clear hover + focus ring states
 *   - Full-width by default (pass className="w-fit" to opt out)
 *
 * Content rules:
 *   - Radix avoidCollisions + collisionPadding=8 → flips above/below viewport edge
 *   - 150 ms enter/exit animation (matches design system --duration-fast)
 *   - Scrollable viewport, max 280 px tall
 *   - Keyboard: arrows move, Enter selects, Escape closes
 */

import * as React from "react";
import * as SelectPrimitive from "@radix-ui/react-select";
import { useVirtualizer } from "@tanstack/react-virtual";
import { CheckIcon, ChevronDownIcon, ChevronUpIcon, SearchIcon } from "lucide-react";
import { cn } from "@/utils/id";

// ─── Radix pass-throughs ──────────────────────────────────────────────────────

export function Select(props: React.ComponentProps<typeof SelectPrimitive.Root>) {
  return <SelectPrimitive.Root data-slot="select" {...props} />;
}

export function SelectGroup(props: React.ComponentProps<typeof SelectPrimitive.Group>) {
  return <SelectPrimitive.Group data-slot="select-group" {...props} />;
}

export function SelectValue(props: React.ComponentProps<typeof SelectPrimitive.Value>) {
  return <SelectPrimitive.Value data-slot="select-value" {...props} />;
}

// ─── Trigger ─────────────────────────────────────────────────────────────────

export function SelectTrigger({
  className,
  size = "default",
  children,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Trigger> & {
  size?: "sm" | "default";
}) {
  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      data-size={size}
      className={cn(
        // Layout & shape
        "relative flex w-full items-center justify-between gap-2 rounded-md border",
        // Min 44 px touch target (design system rule)
        "min-h-[44px] px-3 py-2",
        // Size variant — sm is smaller
        size === "sm" && "min-h-[36px]",
        // Typography
        "text-sm whitespace-nowrap",
        // Colour: idle → hover → focus
        "bg-transparent border-input text-foreground",
        "hover:bg-accent/40 hover:border-ring/50",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:border-ring",
        // Placeholder text
        "data-[placeholder]:text-muted-foreground",
        // Disabled
        "disabled:cursor-not-allowed disabled:opacity-50",
        // Error
        "aria-invalid:border-destructive aria-invalid:ring-destructive/20",
        // Dark mode fill
        "dark:bg-input/30 dark:hover:bg-input/50",
        // Icon sizing within trigger
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        // Value slot
        "*:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-2 *:data-[slot=select-value]:line-clamp-1",
        // Transition
        "transition-[color,background-color,border-color,box-shadow] duration-150",
        className,
      )}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon asChild>
        {/* The arrow communicates interactivity; it rotates when open via Radix state */}
        <ChevronDownIcon
          className="size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-data-[state=open]:rotate-180"
          aria-hidden="true"
        />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
}

// ─── Content (standard Radix — used for ≤ 10 items) ─────────────────────────

export function SelectContent({
  className,
  children,
  position = "popper",
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Content>) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        data-slot="select-content"
        // avoidCollisions + collisionPadding → flip when near viewport edge
        avoidCollisions
        collisionPadding={8}
        className={cn(
          "relative z-105 min-w-[8rem] overflow-hidden rounded-md border bg-popover text-popover-foreground shadow-md",
          // ── 150 ms enter/exit ─────────────────────────────────────
          "data-[state=open]:animate-in data-[state=closed]:animate-out",
          "data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0",
          "data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95",
          "data-[state=open]:[animation-duration:150ms] data-[state=closed]:[animation-duration:150ms]",
          // Side-origin slides
          "data-[side=bottom]:slide-in-from-top-2 data-[side=top]:slide-in-from-bottom-2",
          "data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2",
          // Popper offsets
          position === "popper" && [
            "data-[side=bottom]:translate-y-1 data-[side=top]:-translate-y-1",
            "data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1",
          ],
          className,
        )}
        position={position}
        {...props}
      >
        <SelectScrollUpButton />
        <SelectPrimitive.Viewport
          className={cn(
            "p-1 max-h-[280px] overflow-y-auto overflow-x-hidden",
            position === "popper" &&
              "w-full min-w-[var(--radix-select-trigger-width)] scroll-my-1",
          )}
        >
          {children}
        </SelectPrimitive.Viewport>
        <SelectScrollDownButton />
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  );
}

// ─── Item ─────────────────────────────────────────────────────────────────────

export function SelectItem({
  className,
  children,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Item>) {
  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      className={cn(
        "relative flex w-full cursor-pointer select-none items-center gap-2 rounded-sm py-2 pr-8 pl-2 text-sm outline-none",
        "transition-colors duration-100",
        "hover:bg-accent hover:text-accent-foreground",
        "focus:bg-accent focus:text-accent-foreground",
        "data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    >
      <span className="absolute right-2 flex size-3.5 items-center justify-center">
        <SelectPrimitive.ItemIndicator>
          <CheckIcon className="size-4" />
        </SelectPrimitive.ItemIndicator>
      </span>
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
    </SelectPrimitive.Item>
  );
}

// ─── Label / Separator ────────────────────────────────────────────────────────

export function SelectLabel({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Label>) {
  return (
    <SelectPrimitive.Label
      data-slot="select-label"
      className={cn("px-2 py-1.5 text-xs font-semibold text-muted-foreground", className)}
      {...props}
    />
  );
}

export function SelectSeparator({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Separator>) {
  return (
    <SelectPrimitive.Separator
      data-slot="select-separator"
      className={cn("pointer-events-none -mx-1 my-1 h-px bg-border", className)}
      {...props}
    />
  );
}

// ─── Scroll buttons ───────────────────────────────────────────────────────────

export function SelectScrollUpButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollUpButton>) {
  return (
    <SelectPrimitive.ScrollUpButton
      data-slot="select-scroll-up-button"
      className={cn(
        "flex cursor-default items-center justify-center py-1 text-muted-foreground hover:text-foreground",
        className,
      )}
      {...props}
    >
      <ChevronUpIcon className="size-4" />
    </SelectPrimitive.ScrollUpButton>
  );
}

export function SelectScrollDownButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollDownButton>) {
  return (
    <SelectPrimitive.ScrollDownButton
      data-slot="select-scroll-down-button"
      className={cn(
        "flex cursor-default items-center justify-center py-1 text-muted-foreground hover:text-foreground",
        className,
      )}
      {...props}
    >
      <ChevronDownIcon className="size-4" />
    </SelectPrimitive.ScrollDownButton>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// Searchable Combobox — auto-used when item count > 10
// ═══════════════════════════════════════════════════════════════════════════════

export interface ComboboxOption {
  value: string;
  label: string;
  disabled?: boolean;
}

interface ComboboxProps {
  value?: string;
  onValueChange?: (value: string) => void;
  options: ComboboxOption[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  size?: "sm" | "default";
  searchPlaceholder?: string;
}

const ITEM_HEIGHT = 36;      // px — must match CSS h-9
const VIRTUAL_THRESHOLD = 100;
const MAX_LIST_HEIGHT = 280; // px

/**
 * SearchableCombobox — mandatory when item count > 10, auto-virtualises above 100.
 *
 * Keyboard:
 *   ↑ / ↓     navigate highlighted row
 *   Enter      select highlighted item
 *   Escape     close
 *   Tab        close (natural tab order)
 *   Any char   types into the search box (which is focused on open)
 */
export function SearchableCombobox({
  value,
  onValueChange,
  options,
  placeholder = "Select…",
  disabled = false,
  className,
  size = "default",
  searchPlaceholder = "Search…",
}: ComboboxProps) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [highlighted, setHighlighted] = React.useState(0);

  const triggerRef = React.useRef<HTMLInputElement>(null);
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const listboxId = React.useId();

  // ── Filter ─────────────────────────────────────────────────────────────────
  const filtered = React.useMemo(() => {
    if (!query.trim()) return options;
    const q = query.toLowerCase();
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [options, query]);

  const selectedLabel = options.find((o) => o.value === value)?.label;

  // ── Virtualizer (tanstack/react-virtual) ───────────────────────────────────
  const virtualizer = useVirtualizer({
    count: filtered.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ITEM_HEIGHT,
    overscan: 5,
  });

  const useVirtual = filtered.length > VIRTUAL_THRESHOLD;
  const listHeight = useVirtual
    ? Math.min(filtered.length * ITEM_HEIGHT, MAX_LIST_HEIGHT)
    : Math.min(filtered.length * ITEM_HEIGHT, MAX_LIST_HEIGHT);

  // ── Open/close ─────────────────────────────────────────────────────────────
  const openDropdown = () => {
    if (disabled) return;
    setOpen(true);
    setHighlighted(0);
    // Don't clear query here — user may have already started typing
  };

  const closeDropdown = () => {
    setOpen(false);
    setQuery(""); // revert trigger display to selected label
  };

  const selectItem = (opt: ComboboxOption) => {
    if (opt.disabled) return;
    onValueChange?.(opt.value);
    closeDropdown();
  };

  // ── Keyboard navigation ────────────────────────────────────────────────────
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open) {
      if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
        e.preventDefault();
        openDropdown();
      }
      return;
    }

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setHighlighted((h) => {
          const next = Math.min(h + 1, filtered.length - 1);
          if (useVirtual) virtualizer.scrollToIndex(next);
          else scrollIntoViewInList(scrollRef.current, next);
          return next;
        });
        break;
      case "ArrowUp":
        e.preventDefault();
        setHighlighted((h) => {
          const prev = Math.max(h - 1, 0);
          if (useVirtual) virtualizer.scrollToIndex(prev);
          else scrollIntoViewInList(scrollRef.current, prev);
          return prev;
        });
        break;
      case "Enter":
        e.preventDefault();
        if (filtered[highlighted]) selectItem(filtered[highlighted]);
        break;
      case "Escape":
        e.preventDefault();
        closeDropdown();
        break;
      case "Tab":
        closeDropdown();
        break;
    }
  };

  // Reset highlighted when query changes
  React.useEffect(() => {
    setHighlighted(0);
    if (useVirtual) virtualizer.scrollToIndex(0);
    else scrollRef.current?.scrollTo({ top: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  // Close on outside click
  React.useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        closeDropdown();
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
     
  }, [open]);

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      {/* ── Trigger — editable input that is ALSO the search filter ── */}
      <div
        className={cn(
          "relative flex w-full items-center gap-2 rounded-md border",
          "min-h-[44px] px-3 py-2",
          size === "sm" && "min-h-[36px]",
          "bg-transparent border-input",
          open
            ? "border-ring ring-2 ring-ring/50"
            : "hover:bg-accent/40 hover:border-ring/50",
          disabled && "pointer-events-none opacity-50",
          "transition-[color,background-color,border-color,box-shadow] duration-150",
        )}
      >
        <input
          ref={triggerRef}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-haspopup="listbox"
          aria-autocomplete="list"
          disabled={disabled}
          // Closed: show selected label (or placeholder). Open: show typed query.
          value={open ? query : (selectedLabel ?? "")}
          placeholder={open ? searchPlaceholder : placeholder}
          onClick={openDropdown}
          onFocus={openDropdown}
          onKeyDown={handleKeyDown}
          onChange={(e) => {
            const val = e.target.value;
            setQuery(val);
            if (!open) setOpen(true); // first keystroke opens dropdown
          }}
          className={cn(
            "flex-1 min-w-0 bg-transparent text-sm outline-none cursor-pointer",
            !open && !selectedLabel
              ? "text-muted-foreground placeholder:text-muted-foreground"
              : "text-foreground",
            open && "cursor-text placeholder:text-muted-foreground/60",
          )}
        />
        {/* Icon: search while open to hint "you're filtering", chevron while closed */}
        {open ? (
          <SearchIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        ) : (
          <ChevronDownIcon
            className="size-4 shrink-0 text-muted-foreground transition-transform duration-150"
            aria-hidden="true"
          />
        )}
      </div>
      {/* ── Dropdown panel ── */}
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          className={cn(
            "absolute left-0 right-0 z-[105] mt-1",
            "rounded-md border bg-popover text-popover-foreground shadow-md",
            "animate-in fade-in-0 zoom-in-95 slide-in-from-top-2 [animation-duration:150ms]",
          )}
          style={{ top: "100%" }}
          onKeyDown={handleKeyDown}
        >
          {/* List */}
          <div id={listboxId} role="listbox" aria-label="Options" className="p-1">
            {filtered.length === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">No results found.</p>
            ) : useVirtual ? (
              /* ── Virtualised list ── */
              <div
                ref={scrollRef}
                className="overflow-y-auto overflow-x-hidden"
                style={{ height: listHeight }}
              >
                <div style={{ height: virtualizer.getTotalSize(), position: "relative" }}>
                  {virtualizer.getVirtualItems().map((vItem) => {
                    const opt = filtered[vItem.index];
                    const isSelected = opt.value === value;
                    const isHighlighted = vItem.index === highlighted;
                    return (
                      <div
                        key={opt.value}
                        style={{
                          position: "absolute",
                          top: 0,
                          left: 0,
                          width: "100%",
                          height: `${vItem.size}px`,
                          transform: `translateY(${vItem.start}px)`,
                        }}
                        role="option"
                        aria-selected={isSelected}
                        aria-disabled={opt.disabled}
                        className={cn(
                          "flex cursor-pointer select-none items-center gap-2 rounded-sm px-2 text-sm transition-colors duration-100",
                          isHighlighted && "bg-accent text-accent-foreground",
                          isSelected && !isHighlighted && "font-medium",
                          opt.disabled && "pointer-events-none opacity-50",
                        )}
                        onMouseEnter={() => setHighlighted(vItem.index)}
                        onClick={() => selectItem(opt)}
                      >
                        <span className="flex-1 truncate">{opt.label}</span>
                        {isSelected && <CheckIcon className="size-4 shrink-0 text-primary" />}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* ── Scrollable (non-virtual) list ── */
              <div
                ref={scrollRef}
                className="overflow-y-auto overflow-x-hidden"
                style={{ maxHeight: MAX_LIST_HEIGHT }}
              >
                {filtered.map((opt, index) => {
                  const isSelected = opt.value === value;
                  const isHighlighted = index === highlighted;
                  return (
                    <div
                      key={opt.value}
                      role="option"
                      aria-selected={isSelected}
                      aria-disabled={opt.disabled}
                      data-index={index}
                      className={cn(
                        "flex h-9 cursor-pointer select-none items-center gap-2 rounded-sm px-2 text-sm transition-colors duration-100",
                        isHighlighted && "bg-accent text-accent-foreground",
                        isSelected && !isHighlighted && "font-medium",
                        opt.disabled && "pointer-events-none opacity-50",
                      )}
                      onMouseEnter={() => setHighlighted(index)}
                      onClick={() => selectItem(opt)}
                    >
                      <span className="flex-1 truncate">{opt.label}</span>
                      {isSelected && <CheckIcon className="size-4 shrink-0 text-primary" />}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/** Scrolls item at index into view within a non-virtual scroll container */
function scrollIntoViewInList(container: HTMLDivElement | null, index: number) {
  if (!container) return;
  const target = container.querySelector(`[data-index="${index}"]`);
  if (target) target.scrollIntoView({ block: "nearest" });
}

// ═══════════════════════════════════════════════════════════════════════════════
// SmartSelect — unified backwards-compatible wrapper
// ═══════════════════════════════════════════════════════════════════════════════

interface SmartSelectProps {
  value?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  size?: "sm" | "default";
  className?: string;
  children: React.ReactNode;
}

/**
 * SmartSelect — reads <SelectItem> children, counts them, and auto-promotes to
 * SearchableCombobox when count > 10.  Zero call-site changes required.
 */
export function SmartSelect({
  value,
  onValueChange,
  placeholder,
  disabled,
  size,
  className,
  children,
}: SmartSelectProps) {
  const options = React.useMemo<ComboboxOption[]>(
    () => extractOptions(children),
    [children],
  );

  if (options.length > 10) {
    return (
      <SearchableCombobox
        value={value}
        onValueChange={onValueChange}
        options={options}
        placeholder={placeholder}
        disabled={disabled}
        size={size}
        className={className}
      />
    );
  }

  return (
    <Select value={value} onValueChange={onValueChange} disabled={disabled}>
      <SelectTrigger size={size} className={className}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      {children}
    </Select>
  );
}

/** Recursively extract SelectItem options from JSX children */
function extractOptions(children: React.ReactNode): ComboboxOption[] {
  const items: ComboboxOption[] = [];

  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return;

    const rawProps = child.props as Record<string, unknown>;

    // Direct SelectItem — has a value prop
    if (rawProps.value !== undefined && typeof rawProps.value !== "object") {
      items.push({
        value: String(rawProps.value),
        label: extractText(child),
        disabled: Boolean(rawProps.disabled),
      });
      return;
    }

    // Wrapper element (SelectContent, SelectGroup, Fragment…) — recurse into children
    if (rawProps.children) {
      items.push(...extractOptions(rawProps.children as React.ReactNode));
    }
  });

  return items;
}

/** Recursively extract text content from a React element */
function extractText(el: React.ReactElement): string {
  const rawProps = el.props as Record<string, unknown>;
  const children = rawProps.children;
  if (typeof children === "string") return children;
  if (typeof children === "number") return String(children);
  if (Array.isArray(children)) {
    return children
      .map((c) => (React.isValidElement(c) ? extractText(c) : String(c ?? "")))
      .join("");
  }
  if (React.isValidElement(children)) return extractText(children);
  return "";
}
