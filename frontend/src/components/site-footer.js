import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

const footerLinks = [
  { label: "About", href: "/#about" },
  { label: "Faculty", href: "/faculty" },
  { label: "Research domains", href: "/#research-domains" },
  { label: "How it works", href: "/#how-it-works" },
];

export default function SiteFooter() {
  return (
    <footer className="border-t border-[#e7ebf0] bg-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 sm:px-8 md:grid-cols-[1.3fr_0.7fr] lg:px-10">
        <div>
          <Link
            aria-label="EWU ResearchHub home"
            className="inline-flex items-center gap-3"
            href="/#home"
          >
            <Image
              alt="East West University logo"
              className="h-12 w-12 rounded-full object-contain"
              height={447}
              src="/assets/logo.jpg"
              width={447}
            />
            <span>
              <span className="block text-sm font-bold tracking-[0.12em] text-[#173b70]">
                EWU
              </span>
              <span className="block text-sm font-semibold text-[#202833]">
                ResearchHub
              </span>
            </span>
          </Link>
          <p className="mt-4 max-w-md text-sm leading-6 text-[#687383]">
            A research discovery and collaboration space for the East West
            University community.
          </p>
          <a
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#173b70] hover:underline"
            href="https://www.ewubd.edu/"
            rel="noreferrer"
            target="_blank"
          >
            East West University
            <ArrowUpRight aria-hidden="true" size={15} />
          </a>
        </div>

        <div className="md:justify-self-end">
          <h2 className="text-sm font-semibold text-[#202833]">
            Explore ResearchHub
          </h2>
          <nav aria-label="Footer navigation" className="mt-4">
            <ul className="grid grid-cols-2 gap-x-8 gap-y-3">
              {footerLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    className="text-sm text-[#687383] transition hover:text-[#173b70]"
                    href={link.href}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>

      <div className="border-t border-[#edf0f4]">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-5 text-xs text-[#7a8491] sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-10">
          <p>© EWU ResearchHub</p>
          <p>East West University · Dhaka, Bangladesh</p>
        </div>
      </div>
    </footer>
  );
}
