"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { href: "/", label: "Dashboard", icon: DashboardIcon },
  { href: "/mcp-servers", label: "MCP Servers", icon: ServerIcon },
  { href: "/skills", label: "Skills", icon: SkillIcon },
  { href: "/logs", label: "Logs", icon: LogIcon },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex h-screen w-60 flex-col border-r border-zinc-800 bg-zinc-950 px-3 py-6">
      <Link href="/" className="mb-8 flex items-center gap-2 px-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500 text-sm font-bold text-white">
          A
        </div>
        <span className="text-sm font-semibold text-white">Agent Builder</span>
      </Link>

      <nav className="flex flex-1 flex-col gap-1">
        {navItems.map(({ href, label, icon: Icon }) => {
          const isActive =
            href === "/"
              ? pathname === "/"
              : pathname.startsWith(href);

          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                isActive
                  ? "bg-zinc-800 text-white"
                  : "text-zinc-400 hover:bg-zinc-900 hover:text-white"
              }`}
            >
              <Icon active={isActive} />
              {label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}

function DashboardIcon({ active }: { active: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="1" y="1" width="7" height="7" rx="1.5" stroke={active ? "#3B82F6" : "currentColor"} strokeWidth="1.5" />
      <rect x="10" y="1" width="7" height="7" rx="1.5" stroke={active ? "#3B82F6" : "currentColor"} strokeWidth="1.5" />
      <rect x="1" y="10" width="7" height="7" rx="1.5" stroke={active ? "#3B82F6" : "currentColor"} strokeWidth="1.5" />
      <rect x="10" y="10" width="7" height="7" rx="1.5" stroke={active ? "#3B82F6" : "currentColor"} strokeWidth="1.5" />
    </svg>
  );
}

function ServerIcon({ active }: { active: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="2" y="2" width="14" height="5" rx="1.5" stroke={active ? "#3B82F6" : "currentColor"} strokeWidth="1.5" />
      <rect x="2" y="11" width="14" height="5" rx="1.5" stroke={active ? "#3B82F6" : "currentColor"} strokeWidth="1.5" />
      <circle cx="5" cy="4.5" r="1" fill={active ? "#3B82F6" : "currentColor"} />
      <circle cx="5" cy="13.5" r="1" fill={active ? "#3B82F6" : "currentColor"} />
    </svg>
  );
}

function SkillIcon({ active }: { active: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M9 1L11.5 6.5L17 7.5L13 11.5L14 17L9 14.5L4 17L5 11.5L1 7.5L6.5 6.5L9 1Z" stroke={active ? "#3B82F6" : "currentColor"} strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

function LogIcon({ active }: { active: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M5 5H13" stroke={active ? "#3B82F6" : "currentColor"} strokeWidth="1.5" strokeLinecap="round" />
      <path d="M5 9H13" stroke={active ? "#3B82F6" : "currentColor"} strokeWidth="1.5" strokeLinecap="round" />
      <path d="M5 13H10" stroke={active ? "#3B82F6" : "currentColor"} strokeWidth="1.5" strokeLinecap="round" />
      <rect x="1.5" y="1.5" width="15" height="15" rx="2" stroke={active ? "#3B82F6" : "currentColor"} strokeWidth="1.5" />
    </svg>
  );
}
