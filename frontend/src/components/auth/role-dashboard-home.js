import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import SiteFooter from "../site-footer";
import SiteHeader from "../site-header";
import LogoutButton from "./logout-button";

export default function RoleDashboardHome({
  children,
  description,
  roleLabel,
  title,
}) {
  return (
    <>
      <SiteHeader />
      <main className="min-h-[65vh] bg-white">
        <div className="mx-auto max-w-5xl px-5 py-12 sm:px-8 sm:py-16">
          <div className="rounded-3xl border border-[#e4e9ef] bg-white p-6 shadow-sm sm:p-9">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full bg-[#edf3fb] px-3 py-1.5 text-xs font-semibold text-[#315b8e]">
                  <ShieldCheck aria-hidden="true" size={15} />
                  Verified {roleLabel} session
                </span>
                <h1 className="mt-5 text-3xl font-semibold tracking-tight text-[#171717]">
                  {title}
                </h1>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-[#687383]">
                  {description}
                </p>
              </div>
              <LogoutButton className="btn btn-outline btn-sm rounded-lg border-[#cbd8e8] text-[#173b70]" />
            </div>

            {children || (
              <div className="mt-8 rounded-2xl border border-[#e5eaf0] bg-white p-5">
                <h2 className="text-sm font-semibold text-[#354153]">
                  Dashboard workspace
                </h2>
                <p className="mt-2 text-sm leading-6 text-[#687383]">
                  This authenticated route is ready. Role-specific dashboard
                  features will be added in a separate frontend task.
                </p>
              </div>
            )}

            <Link
              className="btn btn-primary btn-sm mt-6 rounded-lg border-0 px-4"
              href="/faculty"
            >
              Explore faculty directory
              <ArrowRight aria-hidden="true" size={15} />
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
