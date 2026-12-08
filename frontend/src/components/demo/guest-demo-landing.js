import Link from "next/link";
import {
  ArrowRight,
  GraduationCap,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import SiteFooter from "../site-footer";
import SiteHeader from "../site-header";

const demoRoles = [
  {
    role: "student",
    label: "Student / User",
    description:
      "Explore sample research projects, manage demo interests, and try a simulated application.",
    icon: UsersRound,
  },
  {
    role: "faculty",
    label: "Faculty",
    description:
      "Preview a faculty workspace, sample projects, and simulated application reviews.",
    icon: GraduationCap,
  },
  {
    role: "admin",
    label: "Admin",
    description:
      "Explore the sample administration overview and try in-session mock management tools.",
    icon: ShieldCheck,
  },
];

export default function GuestDemoLanding() {
  return (
    <>
      <SiteHeader />
      <main className="min-h-[65vh] bg-white">
        <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16 lg:px-10">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#edf3fb] px-3 py-1.5 text-xs font-semibold text-[#315b8e]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#173b70]" />
              Guest preview
            </span>
            <h1 className="mt-5 text-3xl font-semibold tracking-[-0.04em] text-[#171717] sm:text-4xl">
              Explore ResearchHub in demo mode
            </h1>
            <p className="mt-4 text-sm leading-7 text-[#687383] sm:text-base">
              Choose a workspace to explore. All records are sample content;
              demo actions stay in this browser session and never change the
              database.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {demoRoles.map((item) => {
              const Icon = item.icon;

              return (
                <article
                  className="card h-full border border-[#e4e9ef] bg-white shadow-sm transition hover:-translate-y-1 hover:border-[#cbd8e8] hover:shadow-lg hover:shadow-[#173b70]/[0.06]"
                  key={item.role}
                >
                  <div className="card-body">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#edf3fb] text-[#173b70]">
                      <Icon aria-hidden="true" size={22} />
                    </span>
                    <h2 className="mt-2 text-lg font-semibold text-[#202833]">
                      {item.label}
                    </h2>
                    <p className="text-sm leading-6 text-[#687383]">
                      {item.description}
                    </p>
                    <Link
                      className="btn btn-primary btn-sm mt-4 w-fit rounded-lg border-0 px-4"
                      href={`/demo/${item.role}`}
                    >
                      Open {item.role} demo
                      <ArrowRight aria-hidden="true" size={15} />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>

          <p className="mt-8 text-center text-xs leading-5 text-[#7b8490]">
            Real Student, Faculty, and Admin dashboards still require an
            authenticated account. Guest demo actions are not saved.
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
