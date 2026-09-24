"use client";

import { ButtonLink } from "@/components/ui/Button";
import { BotIcon, MenuIcon, PlusIcon } from "@/components/ui/icons";

export function Navbar({ onOpenMenu }: { onOpenMenu: () => void }) {
  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-surface px-4 md:px-6">
      <div className="flex items-center gap-2 md:hidden">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Open menu"
          className="rounded-lg p-2 text-muted hover:bg-surface-muted"
        >
          <MenuIcon />
        </button>
        <span className="flex items-center gap-2 font-semibold">
          <BotIcon className="size-5 text-brand" />
          Chatbot Studio
        </span>
      </div>
      <div className="hidden text-sm text-muted md:block">
        Manage your assistants and their knowledge bases.
      </div>
      <ButtonLink href="/chatbots/new" size="sm">
        <PlusIcon className="size-4" />
        <span className="hidden sm:inline">New chatbot</span>
      </ButtonLink>
    </header>
  );
}
