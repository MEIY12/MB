"use client";

import { useState } from "react";

import { PORTAL_RED } from "./portal-tokens";

export function HelpSupportSearch() {
  const [query, setQuery] = useState("");

  return (
    <form
      className="mt-6 flex max-w-2xl overflow-hidden rounded-lg bg-white shadow-md"
      onSubmit={(e) => {
        e.preventDefault();
        const el = document.getElementById("faqs");
        el?.scrollIntoView({ behavior: "smooth" });
      }}
    >
      <label htmlFor="help-search" className="sr-only">
        Search for help topics
      </label>
      <input
        id="help-search"
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search for help topics..."
        className="text-foreground placeholder:text-muted-foreground min-w-0 flex-1 border-0 px-5 py-3.5 text-sm outline-none"
      />
      <button
        type="submit"
        className="px-8 py-3.5 text-sm font-semibold text-white transition-opacity hover:opacity-95"
        style={{ backgroundColor: PORTAL_RED }}
      >
        Search
      </button>
    </form>
  );
}
