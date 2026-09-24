"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { BotIcon, CloseIcon, HomeIcon, PlusIcon } from "@/components/ui/icons";

const links = [
  { href: "/dashboard", label: "Dashboard", icon: HomeIcon },
  { href: "/chatbots/new", label: "Create chatbot", icon: PlusIcon },
];

function Nav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-1 flex-col gap-1 p-3">
      {links.map(({ href, label, icon: Icon }) => {
        const active = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-brand-soft text-brand"
                : "text-muted hover:bg-surface-muted hover:text-foreground",
            )}
          >
            <Icon className="size-5" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

function Brand() {
  return (
    <Link href="/dashboard" className="flex items-center gap-2.5 px-5 py-4">
      <span className="flex size-8 items-center justify-center rounded-lg bg-brand text-white">
        <BotIcon className="size-5" />
      </span>
      <span className="font-semibold">Chatbot Studio</span>
    </Link>
  );
}

function Footer() {
  return (
    <p className="border-t border-border px-5 py-4 text-xs text-muted">
      Build custom AI assistants backed by your own documents.
    </p>
  );
}

export function Sidebar() {
  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-surface md:flex">
      <Brand />
      <Nav />
      <Footer />
    </aside>
  );
}

export function MobileSidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 md:hidden">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} aria-hidden="true" />
      <div className="relative flex h-full w-64 flex-col border-r border-border bg-surface">
        <div className="flex items-center justify-between pr-2">
          <Brand />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="rounded-lg p-2 text-muted hover:bg-surface-muted"
          >
            <CloseIcon />
          </button>
        </div>
        <Nav onNavigate={onClose} />
        <Footer />
      </div>
    </div>
  );
}
