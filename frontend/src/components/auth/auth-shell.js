import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Sparkles } from "lucide-react";

export default function AuthShell({
  alternateHref,
  alternateLinkText,
  alternatePrompt,
  children,
  description,
  title,
}) {
  return (
    <main className="min-h-screen bg-white px-4 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex items-center justify-between">
          <Link
            aria-label="EWU ResearchHub home"
            className="flex items-center gap-2.5"
            href="/"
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
              <span className="block text-xs font-bold tracking-[0.14em] text-[#173b70]">
                EWU
              </span>
              <span className="block text-sm font-semibold text-[#202833]">
                ResearchHub
              </span>
            </span>
          </Link>
          <Link
            className="btn btn-ghost btn-sm rounded-lg text-[#536071] hover:bg-white hover:text-[#173b70]"
            href="/"
          >
            <ArrowLeft aria-hidden="true" size={15} />
            <span className="hidden sm:inline">Back to home</span>
            <span className="sm:hidden">Home</span>
          </Link>
        </div>

        <div className="grid overflow-hidden rounded-[1.75rem] border border-[#e4e9ef] bg-white shadow-[0_24px_70px_rgba(27,45,68,0.10)] lg:min-h-[690px] lg:grid-cols-[1fr_0.88fr]">
          <section className="flex flex-col justify-center px-6 py-9 sm:px-10 sm:py-12 lg:px-14">
            <div className="mx-auto w-full max-w-md">
              <div className="mb-7 inline-flex items-center gap-2 rounded-full bg-[#edf3fb] px-3 py-1.5 text-xs font-semibold text-[#315b8e]">
                <Sparkles aria-hidden="true" size={14} />
                EWU ResearchHub
              </div>
              <h1 className="text-3xl font-semibold tracking-[-0.035em] text-[#171717] sm:text-4xl">
                {title}
              </h1>
              <p className="mt-3 text-sm leading-6 text-[#687383]">
                {description}
              </p>

              <div className="mt-8">{children}</div>

              <p className="mt-7 border-t border-[#edf0f4] pt-6 text-center text-sm text-[#687383]">
                {alternatePrompt}{" "}
                <Link
                  className="font-semibold text-[#173b70] hover:underline"
                  href={alternateHref}
                >
                  {alternateLinkText}
                </Link>
              </p>
            </div>
          </section>

          <aside className="relative hidden min-h-[690px] overflow-hidden bg-[#102c54] lg:block">
            <Image
              alt=""
              className="object-cover opacity-50"
              fill
              priority
              sizes="(max-width: 1280px) 42vw, 520px"
              src="/assets/ewu.jpg"
            />
            <div className="absolute inset-0 bg-gradient-to-br from-[#102c54]/85 via-[#173b70]/65 to-[#071b35]/85" />
            <div className="relative flex h-full flex-col justify-between p-10 text-white xl:p-12">
              <div className="inline-flex w-fit items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-2 text-xs font-medium text-white/90 backdrop-blur">
                <span className="h-2 w-2 rounded-full bg-[#8fc9ae]" />
                Research starts with a connection
              </div>

              <div className="max-w-md pb-3">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/65">
                  Discover · Connect · Create
                </p>
                <h2 className="mt-5 text-4xl font-semibold leading-tight tracking-[-0.035em] xl:text-5xl">
                  Make room for ideas that matter.
                </h2>
                <p className="mt-5 text-base leading-7 text-white/75">
                  Find the expertise, perspectives, and collaborators that
                  help research move forward.
                </p>
                <div className="mt-8 flex items-center gap-2 text-sm font-medium text-white/85">
                  Explore the EWU research community
                  <ArrowUpRight aria-hidden="true" size={16} />
                </div>
              </div>
            </div>
          </aside>
        </div>

        <p className="mt-6 text-center text-xs text-[#8a939e]">
          East West University · Dhaka, Bangladesh
        </p>
      </div>
    </main>
  );
}
