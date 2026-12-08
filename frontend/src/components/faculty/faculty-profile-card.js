import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import FacultyPhoto from "./faculty-photo";

export default function FacultyProfileCard({
  department,
  designation,
  email,
  imageUrl,
  name,
  profileUrl,
  researchInterest = [],
}) {
  return (
    <article className="card h-full border border-[#e3e8ef] bg-white shadow-sm transition duration-200 hover:-translate-y-1 hover:border-[#cbd8e8] hover:shadow-lg hover:shadow-[#173b70]/[0.06]">
      <div className="card-body p-5 sm:p-6">
        <div className="flex items-start gap-4">
          <FacultyPhoto
            alt={`Photo of ${name}`}
            className="h-16 w-16"
            imageUrl={imageUrl}
            sizes="64px"
          />
          <div className="min-w-0 flex-1">
            <h2 className="mt-1 text-base font-semibold text-[#202833]">
              {name}
            </h2>
            <p className="mt-1 text-xs leading-5 text-[#737e8c]">
              {designation || "Designation not listed"}
            </p>
          </div>
        </div>

        <div className="mt-4 border-t border-[#edf0f4] pt-4">
          <p className="text-xs font-medium text-[#526277]">
            {department || "Department not listed"}
          </p>
          {email && (
            <a
              className="mt-2 inline-block break-all text-xs text-[#687383] hover:text-[#173b70]"
              href={`mailto:${email}`}
            >
              {email}
            </a>
          )}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {researchInterest.slice(0, 3).map((interest) => (
              <span
                className="badge badge-sm border-0 bg-[#f2f5f9] text-[10px] font-medium text-[#536071]"
                key={interest}
              >
                {interest}
              </span>
            ))}
          </div>
        </div>

        <div className="card-actions mt-auto pt-5">
          <Link
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#173b70] hover:underline"
            href={profileUrl}
          >
            View profile
            <ArrowUpRight aria-hidden="true" size={16} />
          </Link>
        </div>
      </div>
    </article>
  );
}
