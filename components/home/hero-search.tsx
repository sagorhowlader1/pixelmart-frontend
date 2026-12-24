"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface HeroSearchProps {
  placeholder?: string;
}

const DEFAULT_PLACEHOLDER = "Search digital products, creators, software...";

/**
 * Homepage hero search. Submits a trimmed query to /explore?search=... and
 * ignores empty submissions. Uses the existing router/navigation conventions.
 */
export function HeroSearch({ placeholder = DEFAULT_PLACEHOLDER }: HeroSearchProps): React.JSX.Element {
  const router = useRouter();
  const [value, setValue] = useState("");

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const trimmed = value.trim();
    if (trimmed === "") {
      return;
    }
    router.push(`/explore?search=${encodeURIComponent(trimmed)}`);
  };

  return (
    <form role="search" onSubmit={handleSubmit} className="mt-8 flex flex-col gap-3 sm:flex-row">
      <label htmlFor="hero-search" className="sr-only">
        Search products, creators, software, and asset types
      </label>
      <Input
        id="hero-search"
        type="search"
        name="search"
        value={value}
        placeholder={placeholder}
        maxLength={120}
        autoComplete="off"
        className="h-12 flex-1"
        aria-label="Search digital products, creators, software, and asset types"
        onChange={(event) => setValue(event.target.value)}
      />
      <Button type="submit" size="lg" className="h-12 shrink-0">
        Search
      </Button>
    </form>
  );
}