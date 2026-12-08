"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  ClipboardList,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  Menu,
  Network,
  ScrollText,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import LogoutButton from "../auth/logout-button";

const navigation = [
  { label: "Overview", href: "/admin", icon: LayoutDashboard },
  { label: "Students", href: "/admin/students", icon: UsersRound },
  { label: "Faculty", href: "/admin/faculty", icon: GraduationCap },
  { label: "Research Domains", href: "/admin/domains", icon: Network },
  { label: "Research Projects", href: "/admin/projects", icon: FolderKanban },
  { label: "Applications", href: "/admin/applications", icon: ClipboardList },
  { label: "Audit Logs", href: "/admin/audit-logs", icon: ScrollText },
];

function NavigationLinks({ pathname, onNavigate }) {
  return navigation.map((item) => {
    const Icon = item.icon;
    const isActive =
      item.href === "/admin"
        ? pathname === item.href
        : pathname.startsWith(item.href);

    return (
      <li key={item.href}>
        <Link
          aria-current={isActive ? "page" : undefined}
          className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
            isActive
              ? "bg-[#173b70] text-white shadow-sm"
              : "text-[#b8c5d6] hover:bg-white/10 hover:text-white"
          }`}
          href={item.href}
          onClick={onNavigate}
        >
          <Icon aria-hidden="true" size={18} strokeWidth={1.8} />
          {item.label}
        </Link>
      </li>
    );
  });
}

export default function AdminShell({ children }) {
  const pathname = usePathname();
  const isDatabaseWorkspace = pathname.startsWith("/admin");

  return (
    <div className="min-h-screen bg-[#f5f7fa] text-[#171717]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[258px] flex-col bg-[#102c54] px-4 py-6 lg:flex">
        <Link className="flex items-center gap-3 px-2" href="/admin">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#173b70]">
            <ShieldCheck aria-hidden="true" size={21} />
          </span>
          <span className="leading-tight">
            <span className="block text-xs font-bold tracking-[0.16em] text-white/65">
              EWU
            </span>
            <span className="block text-sm font-semibold text-white">
              ResearchHub
            </span>
          </span>
        </Link>

        <div className="mt-10 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#8fa4bf]">
          Workspace
        </div>
        <nav aria-label="Admin navigation" className="mt-3">
          <ul className="menu gap-1 p-0">
            <NavigationLinks pathname={pathname} />
          </ul>
        </nav>

        <div className="mt-auto rounded-2xl border border-white/10 bg-white/[0.06] p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-white">
            <span className="h-2 w-2 rounded-full bg-[#9bd2ae]" />
            {isDatabaseWorkspace ? "Database-managed workspace" : "Preview workspace"}
          </div>
          <p className="mt-2 text-xs leading-5 text-[#b8c5d6]">
            {isDatabaseWorkspace
              ? "Admin resources and activity metrics use the ResearchHub database."
              : "Mock data only. Changes reset when the page is refreshed."}
          </p>
        </div>
      </aside>

      <div className="lg:pl-[258px]">
        <header className="sticky top-0 z-30 border-b border-[#e5eaf0] bg-white/95 backdrop-blur-xl">
          <div className="flex min-h-[72px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <details className="dropdown dropdown-bottom lg:hidden">
                <summary
                  aria-label="Open admin navigation"
                  className="btn btn-ghost btn-square rounded-xl text-[#173b70] marker:hidden"
                >
                  <Menu aria-hidden="true" size={20} />
                </summary>
                <ul className="menu dropdown-content z-50 mt-3 w-64 gap-1 rounded-2xl border border-[#e4e9ef] bg-[#102c54] p-3 shadow-xl">
                  <NavigationLinks pathname={pathname} />
                </ul>
              </details>
              <div>
                <p className="text-xs font-medium text-[#8993a0]">
                  EWU ResearchHub
                </p>
                <p className="text-sm font-semibold text-[#202833]">
                  Administration
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className={`hidden rounded-full px-3 py-1.5 text-[11px] font-semibold sm:inline-flex ${
                isDatabaseWorkspace
                  ? "border border-[#d6eadc] bg-[#f1faf3] text-[#357353]"
                  : "border border-[#eadfcb] bg-[#fffaf0] text-[#80683e]"
              }`}>
                {isDatabaseWorkspace ? "Database-backed" : "Static demo"}
              </span>
              <Link
                className="btn btn-ghost btn-sm rounded-lg text-[#536071] hover:bg-[#f3f6fa] hover:text-[#173b70]"
                href="/"
              >
                <span className="hidden sm:inline">Public site</span>
                <ArrowUpRight aria-hidden="true" size={15} />
              </Link>
              <LogoutButton className="btn btn-ghost btn-sm rounded-lg text-[#536071] hover:bg-[#f3f6fa] hover:text-[#173b70]" />
              <div
                aria-label="Admin preview account"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#eaf0f8] text-xs font-bold text-[#173b70]"
              >
                AD
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
