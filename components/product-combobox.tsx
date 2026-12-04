"use client";

import * as React from "react";
import { Check, ChevronsUpDown, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

/** Options rendered per batch; scrolling near the bottom loads the next batch. */
const PAGE_SIZE = 100;

/**
 * Lowercase and collapse all whitespace to single normal spaces.
 * Names parsed from HTML reports often contain non-breaking spaces (&nbsp;),
 * which look identical to a typed space but don't match it.
 */
function normalize(text: string) {
  return text.toLowerCase().replace(/\s+/g, " ").trim();
}

interface ProductComboboxProps {
  options: string[];
  selected: string[];
  onChange: (selected: string[]) => void;
  /** Optional label per option, e.g. its current HSN code */
  hints?: Map<string, string>;
  placeholder?: string;
  id?: string;
}

/** Multi-select combobox built from shadcn Popover + Command. */
export const ProductCombobox = React.memo(function ProductCombobox({
  options,
  selected,
  onChange,
  hints,
  placeholder = "Select products...",
  id,
}: ProductComboboxProps) {
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState("");
  // Keep typing responsive: filtering runs at lower priority than the input
  const deferredSearch = React.useDeferredValue(search);
  const [limit, setLimit] = React.useState(PAGE_SIZE);

  // New search -> start again from the first batch
  React.useEffect(() => {
    setLimit(PAGE_SIZE);
  }, [deferredSearch]);

  const selectedSet = React.useMemo(() => new Set(selected), [selected]);

  // Normalize once per options change instead of on every keystroke
  const indexed = React.useMemo(
    () => options.map((o) => ({ value: o, normalized: normalize(o) })),
    [options]
  );

  const matches = React.useMemo(() => {
    // Every typed word must appear somewhere in the name, in any order
    const words = normalize(deferredSearch).split(" ").filter(Boolean);
    const found = words.length
      ? indexed.filter((o) => words.every((w) => o.normalized.includes(w)))
      : indexed;
    return found.map((o) => o.value);
  }, [indexed, deferredSearch]);

  const matchCount = matches.length;
  const visible = React.useMemo(() => matches.slice(0, limit), [matches, limit]);
  const hasMore = limit < matchCount;

  const handleListScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    if (hasMore && el.scrollTop + el.clientHeight >= el.scrollHeight - 80) {
      setLimit((l) => l + PAGE_SIZE);
    }
  };

  const toggle = React.useCallback(
    (value: string) => {
      onChange(
        selectedSet.has(value)
          ? selected.filter((item) => item !== value)
          : [...selected, value]
      );
    },
    [onChange, selected, selectedSet]
  );

  return (
    <div className="space-y-3">
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setSearch("");
        }}
      >
        <PopoverTrigger asChild>
          <Button
            id={id}
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full justify-between font-normal"
          >
            <span className={cn("truncate", !selected.length && "text-muted-foreground")}>
              {selected.length
                ? `${selected.length} product${selected.length > 1 ? "s" : ""} selected`
                : placeholder}
            </span>
            <ChevronsUpDown className="size-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="w-(--radix-popover-trigger-width) p-0"
          align="start"
        >
          {/* shouldFilter={false}: we filter ourselves, cmdk's scoring is slow on large lists */}
          <Command shouldFilter={false}>
            <CommandInput
              placeholder="Search products..."
              value={search}
              onValueChange={setSearch}
            />
            <CommandList className="max-h-72" onScroll={handleListScroll}>
              <CommandEmpty>No product found.</CommandEmpty>
              {visible.length > 0 && (
                <CommandGroup
                  heading={`${matchCount} product${matchCount === 1 ? "" : "s"}`}
                >
                  {visible.map((option) => (
                    <ProductOption
                      key={option}
                      option={option}
                      isSelected={selectedSet.has(option)}
                      hint={hints?.get(option)}
                      onToggle={toggle}
                    />
                  ))}
                </CommandGroup>
              )}
              {hasMore && (
                <p className="py-2 text-center text-xs text-muted-foreground">
                  Showing {visible.length} of {matchCount} · scroll for more
                </p>
              )}
            </CommandList>
            {selected.length > 0 && (
              <>
                <CommandSeparator />
                <div className="p-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full"
                    onClick={() => onChange([])}
                  >
                    Clear selection
                  </Button>
                </div>
              </>
            )}
          </Command>
        </PopoverContent>
      </Popover>

      {selected.length > 0 && (
        <div className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto">
          {selected.map((item) => (
            <Badge key={item} variant="secondary" className="gap-1 pr-1">
              {item}
              <button
                type="button"
                onClick={() => toggle(item)}
                className="rounded-sm opacity-60 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label={`Remove ${item}`}
              >
                <X className="size-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
});

const ProductOption = React.memo(function ProductOption({
  option,
  isSelected,
  hint,
  onToggle,
}: {
  option: string;
  isSelected: boolean;
  hint?: string;
  onToggle: (value: string) => void;
}) {
  return (
    <CommandItem value={option} onSelect={() => onToggle(option)}>
      <div
        className={cn(
          "flex size-4 shrink-0 items-center justify-center rounded-sm border border-primary",
          isSelected
            ? "bg-primary text-primary-foreground"
            : "opacity-50 [&_svg]:invisible"
        )}
      >
        <Check className="size-3 text-primary-foreground" />
      </div>
      <span className="flex-1 truncate">{option}</span>
      {hint && (
        <Badge variant="secondary" className="ml-auto font-mono text-[10px]">
          {hint}
        </Badge>
      )}
    </CommandItem>
  );
});
