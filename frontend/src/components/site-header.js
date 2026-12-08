import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Menu } from "lucide-react";

const navigation = [
  { label: "Home", href: "/#home" },
  { label: "About", href: "/#about" },
  { label: "Faculty", href: "/faculty" },
  { label: "Research Domains", href: "/#research-domains" },
  { label: "Guest Demo", href: "/demo" },
];

export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-[#e9edf2] bg-white/95 backdrop-blur-xl">
      <div className="navbar mx-auto min-h-[76px] max-w-7xl px-5 sm:px-8 lg:px-10">
        <Link
          aria-label="EWU ResearchHub home"
          className="flex shrink-0 items-center gap-2.5"
          href="/#home"
        >
          <Image
            alt="East West University logo"
            className="h-11 w-11 rounded-full object-contain"
            height={447}
            priority
            src="/assets/logo.jpg"
            width={447}
          />
          <span className="leading-tight">
            <span className="block text-sm font-bold tracking-[0.12em] text-[#173b70]">
              EWU
            </span>
            <span className="block text-sm font-semibold text-[#202833]">
              ResearchHub
            </span>
          </span>
        </Link>

        <nav
          aria-label="Main navigation"
          className="mx-auto hidden items-center gap-8 md:flex"
        >
          {navigation.map((item) => (
            <Link
              className="text-sm font-medium text-[#596473] transition hover:text-[#173b70]"
              href={item.href}
              key={item.label}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto hidden items-center gap-2 md:flex">
          <Link
            className="btn btn-ghost btn-sm rounded-lg px-4 text-[#354153] hover:bg-[#f3f6fa] hover:text-[#173b70]"
            href="/login"
          >
            Log in
          </Link>
          <Link
            className="btn btn-primary btn-sm rounded-lg border-0 px-4"
            href="/register"
          >
            Register
            <ArrowUpRight aria-hidden="true" size={15} />
          </Link>
        </div>

        <details className="dropdown dropdown-end ml-auto md:hidden">
          <summary
            aria-label="Open navigation menu"
            className="btn btn-ghost btn-circle list-none text-[#173b70] marker:hidden"
          >
            <Menu aria-hidden="true" size={21} />
          </summary>
          <ul className="menu dropdown-content z-[60] mt-3 w-60 gap-1 rounded-2xl border border-[#e5eaf0] bg-white p-3 shadow-xl">
            {navigation.map((item) => (
              <li key={item.label}>
                <Link
                  className="rounded-lg py-3 text-sm font-medium text-[#354153]"
                  href={item.href}
                >
                  {item.label}
                </Link>
              </li>
            ))}
            <li className="mt-2 border-t border-[#edf0f4] pt-2">
              <Link
                className="rounded-lg py-3 text-sm font-medium text-[#354153]"
                href="/login"
              >
                Log in
              </Link>
            </li>
            <li>
              <Link
                className="rounded-lg bg-[#173b70] py-3 text-sm font-semibold text-white hover:bg-[#102c54]"
                href="/register"
              >
                Register
                <ArrowUpRight aria-hidden="true" size={15} />
              </Link>
            </li>
          </ul>
        </details>
      </div>
    </header>
  );
}
