import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  FlaskConical,
  Handshake,
  Search,
  Sparkles,
} from "lucide-react";
import SiteFooter from "../components/site-footer";
import SiteHeader from "../components/site-header";
import SectionHeading from "../components/section-heading";
import StatCard from "../components/stat-card";
import DomainCard from "../components/domain-card";
import FeaturedFaculty from "../components/faculty/featured-faculty";
import {
  researchDomains,
  researchStats,
} from "../data/homepage";

const steps = [
  {
    number: "01",
    icon: Search,
    title: "Discover expertise",
    description:
      "Explore people, projects, and research areas across the EWU community.",
  },
  {
    number: "02",
    icon: BookOpen,
    title: "Share your work",
    description:
      "Bring your questions and ideas into a space built for thoughtful exchange.",
  },
  {
    number: "03",
    icon: Handshake,
    title: "Create together",
    description:
      "Find complementary perspectives and turn shared curiosity into collaboration.",
  },
];

export default function Home() {
  return (
    <>
      <a
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-white focus:px-4 focus:py-3 focus:text-primary focus:shadow-lg"
        href="#main"
      >
        Skip to content
      </a>
      <SiteHeader />

      <main id="main">
        <section
          aria-labelledby="hero-title"
          className="relative overflow-hidden bg-white"
          id="home"
        >
          <div className="pointer-events-none absolute -left-40 top-12 h-80 w-80 rounded-full bg-[#edf3fb] blur-3xl" />
          <div className="pointer-events-none absolute right-0 top-0 h-72 w-72 rounded-full bg-[#f5f8fc] blur-3xl" />

          <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[1.04fr_0.96fr] lg:gap-16 lg:px-10 lg:py-24">
            <div className="relative z-10">
              <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#dce6f3] bg-white px-3.5 py-2 text-sm font-medium text-[#173b70] shadow-sm">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#eef4fc]">
                  <Sparkles aria-hidden="true" size={14} />
                </span>
                Research at East West University
              </div>

              <h1
                className="max-w-3xl text-4xl font-semibold leading-[1.13] tracking-[-0.045em] text-[#171717] sm:text-5xl lg:text-[3.65rem]"
                id="hero-title"
              >
                Discover Research.
                <br />
                <span className="text-[#173b70]">Connect Ideas.</span>
                <br />
                Create Impact.
              </h1>

              <p className="mt-6 max-w-xl text-base leading-7 text-[#525b68] sm:text-lg sm:leading-8">
                EWU ResearchHub brings the East West University community
                together to discover expertise, share ideas, and build
                meaningful research collaborations.
              </p>

              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <a
                  className="btn btn-primary h-12 rounded-xl border-0 px-6 text-sm font-semibold shadow-[0_8px_24px_rgba(23,59,112,0.18)] transition hover:-translate-y-0.5"
                  href="#research-domains"
                >
                  Explore Research
                  <ArrowRight aria-hidden="true" size={17} />
                </a>
                <Link
                  className="btn h-12 rounded-xl border border-[#dce2e9] bg-white px-6 text-sm font-semibold text-[#202833] shadow-sm transition hover:border-[#b8c8dc] hover:bg-[#f8fafc]"
                  href="/faculty"
                >
                  Browse Faculty
                  <ArrowUpRight aria-hidden="true" size={16} />
                </Link>
              </div>

              <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-3 border-t border-[#e9edf2] pt-6 text-sm text-[#697381]">
                <span className="inline-flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#2b7a62]" />
                  Interdisciplinary by design
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#173b70]" />
                  Built for collaboration
                </span>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-[560px] lg:ml-auto">
              <div className="absolute -right-4 -top-4 h-28 w-28 rounded-3xl border border-[#dce6f3] bg-[#f6f9fd] sm:-right-6 sm:-top-6" />
              <div className="absolute -bottom-5 -left-5 h-32 w-32 rounded-full bg-[#e8eff8]" />
              <div className="relative aspect-[1.12/1] overflow-hidden rounded-[1.75rem] border border-[#e1e7ee] bg-[#e8edf4] shadow-[0_28px_70px_rgba(23,42,71,0.16)] sm:aspect-[1.15/1]">
                <Image
                  alt="East West University campus courtyard"
                  className="object-cover"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 48vw"
                  src="/assets/ewu.jpg"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#101d32]/55 via-transparent to-[#173b70]/5" />
                <div className="absolute left-5 top-5 inline-flex items-center gap-2 rounded-full border border-white/60 bg-white/90 px-3 py-2 text-xs font-semibold text-[#26364c] shadow-sm backdrop-blur sm:left-7 sm:top-7">
                  <span className="h-2 w-2 rounded-full bg-[#2b7a62]" />
                  Ideas move further together
                </div>
                <div className="absolute bottom-5 left-5 right-5 rounded-2xl border border-white/60 bg-white/95 p-4 shadow-xl backdrop-blur sm:bottom-7 sm:left-7 sm:right-auto sm:max-w-[330px] sm:p-5">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#edf3fb] text-[#173b70]">
                      <FlaskConical aria-hidden="true" size={19} />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-[#171717]">
                        A shared space for discovery
                      </p>
                      <p className="mt-1 text-xs leading-5 text-[#677282]">
                        Find research interests that connect across disciplines.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="absolute -right-2 bottom-12 hidden items-center gap-3 rounded-2xl border border-[#e7ebf0] bg-white px-4 py-3 shadow-lg sm:flex lg:-right-8">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#173b70] text-white">
                  <Handshake aria-hidden="true" size={18} />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-[#171717]">
                    Connect
                  </span>
                  <span className="block text-xs text-[#737d89]">
                    Ideas to impact
                  </span>
                </span>
              </div>
            </div>
          </div>
        </section>

        <section
          aria-labelledby="about-title"
          className="border-y border-[#edf0f4] bg-[#f8fafc]"
          id="about"
        >
          <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20 lg:px-10">
            <div className="mb-9 flex flex-col justify-between gap-5 md:flex-row md:items-end">
              <div className="max-w-2xl">
                <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-[#315b8e]">
                  A community of ideas
                </p>
                <h2
                  className="text-2xl font-semibold tracking-tight text-[#171717] sm:text-3xl"
                  id="about-title"
                >
                  Research is stronger when it connects.
                </h2>
                <p className="mt-3 max-w-xl text-sm leading-6 text-[#657080] sm:text-base">
                  A starting point to explore the people, questions, and
                  possibilities shaping research at EWU.
                </p>
              </div>
              <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[#e1e7ee] bg-white px-3 py-2 text-xs font-medium text-[#697381]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#d49a3a]" />
                Illustrative demo figures
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {researchStats.map((stat) => (
                <StatCard key={stat.label} {...stat} />
              ))}
            </div>
          </div>
        </section>

        <section
          aria-labelledby="domains-title"
          className="bg-white"
          id="research-domains"
        >
          <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24 lg:px-10">
            <SectionHeading
              description="Explore broad areas where fresh questions and complementary expertise can come together."
              eyebrow="Explore what’s possible"
              id="domains-title"
              title="Research domains"
            />
            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {researchDomains.map((domain) => (
                <DomainCard key={domain.title} {...domain} />
              ))}
            </div>
          </div>
        </section>

        <section
          aria-labelledby="faculty-title"
          className="border-y border-[#edf0f4] bg-[#f8fafc]"
          id="faculty"
        >
          <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24 lg:px-10">
            <SectionHeading
              description="Meet a few illustrative profiles showing the range of expertise this community can bring together."
              eyebrow="People behind the research"
              id="faculty-title"
              title="Featured faculty"
            />
            <FeaturedFaculty />
          </div>
        </section>

        <section
          aria-labelledby="steps-title"
          className="bg-white"
          id="how-it-works"
        >
          <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24 lg:px-10">
            <SectionHeading
              description="From a first search to a shared project, ResearchHub makes it easier to find your next connection."
              eyebrow="From curiosity to collaboration"
              id="steps-title"
              title="How it works"
            />
            <div className="relative mt-14 grid gap-8 md:grid-cols-3 md:gap-6">
              <div className="absolute left-[16.7%] right-[16.7%] top-7 hidden border-t border-dashed border-[#cbd6e3] md:block" />
              {steps.map((step) => {
                const Icon = step.icon;

                return (
                  <article
                    className="relative flex flex-col items-center px-4 text-center"
                    key={step.number}
                  >
                    <div className="relative z-10 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#dce6f3] bg-white text-[#173b70] shadow-sm">
                      <Icon aria-hidden="true" size={22} />
                    </div>
                    <span className="mt-5 text-xs font-bold tracking-[0.16em] text-[#52749e]">
                      STEP {step.number}
                    </span>
                    <h3 className="mt-2 text-lg font-semibold text-[#171717]">
                      {step.title}
                    </h3>
                    <p className="mt-2 max-w-xs text-sm leading-6 text-[#687383]">
                      {step.description}
                    </p>
                  </article>
                );
              })}
            </div>
            <div className="mt-14 text-center">
              <a
                className="btn btn-primary rounded-xl border-0 px-6"
                href="/register"
              >
                Join the community
                <ArrowRight aria-hidden="true" size={17} />
              </a>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
