"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Clock, Search, Sparkles, Tag } from "lucide-react";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { Badge } from "@/components/ui/badge";
import { DEV_PREVIEW_CATALOGUE } from "@/lib/dev-preview-catalogue";

interface CommandSearchProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const POPULAR_QUERIES = [
  "Olive Linen",
  "Kurta",
  "Sneakers",
  "Party",
  "Trousers",
];

export function CommandSearch({ open, onOpenChange }: CommandSearchProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, [open, onOpenChange]);

  const brands = useMemo(
    () => Array.from(new Set(DEV_PREVIEW_CATALOGUE.map((p) => p.brand))).sort(),
    []
  );

  const navigateWithQuery = (q: string) => {
    const trimmed = q.trim();
    if (trimmed) {
      setRecentSearches((prev) =>
        [trimmed, ...prev.filter((x) => x !== trimmed)].slice(0, 4)
      );
    }
    onOpenChange(false);
    setQuery("");
    router.push(trimmed ? `/?q=${encodeURIComponent(trimmed)}` : "/");
  };

  const navigateWithHref = (href: string) => {
    onOpenChange(false);
    setQuery("");
    router.push(href);
  };

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Search Myntra Studio Catalogue"
      description="Search products, brands, occasions, or categories"
      className="max-w-xl"
    >
      <Command className="rounded-xl border-0">
        <CommandInput
          value={query}
          onValueChange={setQuery}
          placeholder="Search kurtas, satin shirts, sneakers, Demo Studio..."
        />
        <CommandList className="max-h-96">
          <CommandEmpty className="py-8 text-center text-xs text-[#686B78]">
            <p className="font-semibold text-[#282C3F]">
              No matching demo products found for &ldquo;{query}&rdquo;
            </p>
            <button
              type="button"
              onClick={() => navigateWithQuery(query)}
              className="mt-2 inline-flex items-center gap-1 font-bold text-[#FF3F6C] hover:underline"
            >
              Search catalogue anyway <ArrowRight className="h-3 w-3" />
            </button>
          </CommandEmpty>

          {query.trim().length > 0 && (
            <CommandGroup heading="Search Catalogue">
              <CommandItem
                value={`search-${query}`}
                onSelect={() => navigateWithQuery(query)}
                className="cursor-pointer"
              >
                <Search className="h-4 w-4 text-[#FF3F6C]" />
                <span>
                  Search all products for{" "}
                  <strong className="text-[#282C3F]">&ldquo;{query}&rdquo;</strong>
                </span>
              </CommandItem>
            </CommandGroup>
          )}

          {recentSearches.length > 0 && !query.trim() && (
            <CommandGroup heading="Recent Searches">
              {recentSearches.map((term) => (
                <CommandItem
                  key={term}
                  value={`recent-${term}`}
                  onSelect={() => navigateWithQuery(term)}
                  className="cursor-pointer"
                >
                  <Clock className="h-3.5 w-3.5 text-[#686B78]" />
                  <span>{term}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}

          <CommandGroup heading="Demo Products">
            {DEV_PREVIEW_CATALOGUE.slice(0, 12).map((product) => (
              <CommandItem
                key={product.id}
                value={`${product.brand} ${product.name} ${product.category} ${product.occasion} ${product.color}`}
                onSelect={() => navigateWithQuery(product.name)}
                className="cursor-pointer gap-3 py-2"
              >
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  className="h-10 w-8 rounded object-cover bg-[#F5F5F6] shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-[#282C3F]">
                    {product.name}
                  </p>
                  <p className="truncate text-[11px] text-[#686B78]">
                    {product.brand} · {product.department} · {product.occasion}
                  </p>
                </div>
                <span className="shrink-0 text-xs font-extrabold tabular-nums text-[#282C3F]">
                  ₹{product.price.toLocaleString("en-IN")}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>

          <CommandSeparator />

          <CommandGroup heading="Quick Destinations & Occasions">
            {POPULAR_QUERIES.map((term) => (
              <CommandItem
                key={term}
                value={`quick-${term}`}
                onSelect={() => navigateWithQuery(term)}
                className="cursor-pointer"
              >
                <Tag className="h-3.5 w-3.5 text-[#686B78]" />
                <span>{term}</span>
              </CommandItem>
            ))}
            <CommandItem
              value="lookbook-studio"
              onSelect={() => navigateWithHref("/lookbook")}
              className="cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#FF3F6C]" />
              <span>Open Interactive Lookbook Studio</span>
              <Badge variant="secondary" className="ml-auto text-[10px]">
                Studio
              </Badge>
            </CommandItem>
          </CommandGroup>

          <CommandSeparator />

          <CommandGroup heading="Demo Brands">
            {brands.slice(0, 6).map((b) => (
              <CommandItem
                key={b}
                value={`brand-${b}`}
                onSelect={() => navigateWithQuery(b)}
                className="cursor-pointer"
              >
                <span className="text-xs font-semibold">{b}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </Command>
    </CommandDialog>
  );
}
