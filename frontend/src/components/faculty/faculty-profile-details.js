import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  Mail,
  MapPin,
} from "lucide-react";
import FacultyPhoto from "./faculty-photo";

function DetailList({ emptyMessage, items }) {
  if (!items.length) {
    return <p className="text-sm text-[#7b8490]">{emptyMessage}</p>;
  }

  return (
    <ul className="space-y-3">
      {items.map((item, index) => (
        <li
          className="flex gap-3 text-sm leading-6 text-[#536071]"
          key={`${index}-${item}`}
        >
          <span
            aria-hidden="true"
            className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#315b8e]"
          />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function DetailSection({ children, title }) {
  return (
    <section className="rounded-2xl border border-[#e4e9ef] bg-white p-5 shadow-sm sm:p-6">
      <h2 className="mb-5 text-base font-semibold text-[#202833]">{title}</h2>
      {children}
    </section>
  );
}

export default function FacultyProfileDetails({ faculty }) {
  return (
    <main className="min-h-[65vh] bg-[#f8fafc]">
      <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-12 lg:px-10">
        <Link
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-[#536071] hover:text-[#173b70]"
          href="/faculty"
        >
          <ArrowLeft aria-hidden="true" size={16} />
          Back to faculty directory
        </Link>

        <section className="overflow-hidden rounded-3xl border border-[#e3e8ef] bg-white shadow-sm">
          <div className="h-2 bg-[#173b70]" />
          <div className="flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:p-8 lg:p-10">
            <FacultyPhoto
              alt={`Photo of ${faculty.name}`}
              className="h-24 w-24 rounded-3xl sm:h-32 sm:w-32"
              imageUrl={faculty.imageUrl}
              sizes="(max-width: 640px) 96px, 128px"
            />
            <div className="min-w-0 flex-1">
              <h1 className="text-2xl font-semibold tracking-tight text-[#171717] sm:text-3xl">
                {faculty.name}
              </h1>
              {faculty.designation && (
                <p className="mt-2 text-sm font-medium text-[#536071]">
                  {faculty.designation}
                </p>
              )}
              {faculty.department && (
                <p className="mt-1 text-sm text-[#7b8490]">
                  {faculty.department}
                </p>
              )}
            </div>
            <div className="flex flex-col gap-3 sm:items-end">
              <span className="inline-flex items-center gap-2 text-sm text-[#536071]">
                <MapPin
                  aria-hidden="true"
                  className="text-[#173b70]"
                  size={16}
                />
                East West University
              </span>
              {faculty.email && (
                <a
                  className="inline-flex items-center gap-2 break-all text-sm text-[#536071] hover:text-[#173b70]"
                  href={`mailto:${faculty.email}`}
                >
                  <Mail
                    aria-hidden="true"
                    className="shrink-0 text-[#173b70]"
                    size={16}
                  />
                  {faculty.email}
                </a>
              )}
              {faculty.sourceProfileUrl && (
                <a
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#173b70] hover:underline"
                  href={faculty.sourceProfileUrl}
                  rel="noreferrer"
                  target="_blank"
                >
                  Official EWU profile
                  <ArrowUpRight aria-hidden="true" size={15} />
                </a>
              )}
            </div>
          </div>
        </section>

        <div className="mt-6 grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="space-y-5">
            <DetailSection title="Biography">
              <p className="whitespace-pre-line text-sm leading-7 text-[#536071]">
                {faculty.biography || "No biography is listed."}
              </p>
            </DetailSection>

            <DetailSection title="Research interests">
              {faculty.researchInterest.length === 0 ? (
                <p className="text-sm text-[#7b8490]">
                  No research interests listed.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {faculty.researchInterest.map((interest) => (
                    <span
                      className="badge border-0 bg-[#edf3fb] px-3 py-3 text-xs font-medium text-[#315b8e]"
                      key={interest}
                    >
                      {interest}
                    </span>
                  ))}
                </div>
              )}
            </DetailSection>

            <DetailSection title="Professional experience">
              <DetailList
                emptyMessage="No professional experience listed."
                items={faculty.professionalExperience}
              />
            </DetailSection>
          </div>

          <div className="space-y-5">
            <DetailSection title="Academic background">
              <DetailList
                emptyMessage="No academic background listed."
                items={faculty.academicBackground}
              />
            </DetailSection>

            <DetailSection title="Awards and recognition">
              <DetailList
                emptyMessage="No awards listed."
                items={faculty.awards}
              />
            </DetailSection>

            <DetailSection title="Selected publications">
              <DetailList
                emptyMessage="No selected publications listed."
                items={faculty.selectedPublications}
              />
            </DetailSection>
          </div>
        </div>
      </div>
    </main>
  );
}
