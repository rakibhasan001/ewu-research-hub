"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import SiteFooter from "../site-footer";
import SiteHeader from "../site-header";
import FacultyProfileCard from "./faculty-profile-card";
import { getFacultyDirectory } from "../../lib/api";

export default function FacultyDirectory() {
  const [facultyMembers, setFacultyMembers] = useState([]);
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("");
  const [researchInterest, setResearchInterest] = useState("");
  const [requestState, setRequestState] = useState("loading");
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let isMounted = true;

    async function loadFaculty() {
      setRequestState("loading");
      setError("");

      try {
        const result = await getFacultyDirectory();
        if (!Array.isArray(result.faculties)) {
          throw new Error("The faculty API returned an invalid directory.");
        }

        if (isMounted) {
          setFacultyMembers(result.faculties);
          setRequestState("ready");
        }
      } catch (loadError) {
        if (isMounted) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Unable to load the faculty directory.",
          );
          setRequestState("error");
        }
      }
    }

    loadFaculty();
    return () => {
      isMounted = false;
    };
  }, [attempt]);

  const departments = useMemo(
    () =>
      [...new Set(facultyMembers.map((member) => member.department).filter(Boolean))]
        .sort((first, second) => first.localeCompare(second)),
    [facultyMembers],
  );
  const researchInterests = useMemo(
    () =>
      [
        ...new Set(
          facultyMembers.flatMap((member) => member.researchInterest || []),
        ),
      ].sort((first, second) => first.localeCompare(second)),
    [facultyMembers],
  );
  const filteredFaculty = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();

    return facultyMembers.filter((member) => {
      const matchesName = member.name.toLocaleLowerCase().includes(query);
      const matchesDepartment =
        !department || member.department === department;
      const matchesInterest =
        !researchInterest
        || (member.researchInterest || []).includes(researchInterest);

      return matchesName && matchesDepartment && matchesInterest;
    });
  }, [department, facultyMembers, researchInterest, search]);

  const hasActiveFilters = Boolean(search || department || researchInterest);

  function clearFilters() {
    setSearch("");
    setDepartment("");
    setResearchInterest("");
  }

  return (
    <>
      <SiteHeader />
      <main className="min-h-[65vh] bg-[#f8fafc]">
        <section className="border-b border-[#e7ebf0] bg-white">
          <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16 lg:px-10">
            <div className="max-w-3xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-[#edf3fb] px-3 py-1.5 text-xs font-semibold text-[#315b8e]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#173b70]" />
                East West University
              </div>
              <h1 className="text-3xl font-semibold tracking-[-0.04em] text-[#171717] sm:text-4xl lg:text-5xl">
                Faculty directory
              </h1>
              <p className="mt-4 max-w-2xl text-sm leading-6 text-[#687383] sm:text-base sm:leading-7">
                Discover researchers, explore areas of expertise, and find
                perspectives that could connect with your next idea.
              </p>
            </div>
          </div>
        </section>

        <section
          aria-label="Search and filter faculty"
          className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10 lg:px-10"
        >
          <div className="rounded-2xl border border-[#e4e9ef] bg-white p-4 shadow-sm sm:p-5">
            <div className="grid gap-4 lg:grid-cols-[minmax(240px,1.3fr)_minmax(200px,1fr)_minmax(200px,1fr)_auto] lg:items-end">
              <label className="form-control">
                <span className="label pb-2">
                  <span className="label-text text-xs font-semibold text-[#536071]">
                    Search by faculty name
                  </span>
                </span>
                <span className="relative">
                  <Search
                    aria-hidden="true"
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8993a0]"
                    size={17}
                  />
                  <input
                    aria-label="Search by faculty name"
                    className="input input-bordered h-12 w-full rounded-xl border-[#dce2e9] bg-white pl-10 text-sm text-[#171717] placeholder:text-[#9aa3ae] focus:border-[#173b70] focus:outline-none focus:ring-4 focus:ring-[#173b70]/10"
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Type a name..."
                    type="search"
                    value={search}
                  />
                </span>
              </label>

              <label className="form-control">
                <span className="label pb-2">
                  <span className="label-text text-xs font-semibold text-[#536071]">
                    Department
                  </span>
                </span>
                <select
                  aria-label="Filter by department"
                  className="select select-bordered h-12 min-h-12 w-full rounded-xl border-[#dce2e9] bg-white text-sm text-[#354153] focus:border-[#173b70] focus:outline-none focus:ring-4 focus:ring-[#173b70]/10"
                  onChange={(event) => setDepartment(event.target.value)}
                  value={department}
                >
                  <option value="">All departments</option>
                  {departments.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>

              <label className="form-control">
                <span className="label pb-2">
                  <span className="label-text text-xs font-semibold text-[#536071]">
                    Research interest
                  </span>
                </span>
                <select
                  aria-label="Filter by research interest"
                  className="select select-bordered h-12 min-h-12 w-full rounded-xl border-[#dce2e9] bg-white text-sm text-[#354153] focus:border-[#173b70] focus:outline-none focus:ring-4 focus:ring-[#173b70]/10"
                  onChange={(event) => setResearchInterest(event.target.value)}
                  value={researchInterest}
                >
                  <option value="">All research interests</option>
                  {researchInterests.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>

              <button
                className="btn h-12 rounded-xl border-[#dce2e9] bg-white text-sm font-medium text-[#536071] hover:border-[#b8c8dc] hover:bg-[#f8fafc]"
                disabled={!hasActiveFilters}
                onClick={clearFilters}
                type="button"
              >
                <X aria-hidden="true" size={16} />
                Clear
              </button>
            </div>
          </div>

          {requestState === "loading" ? (
            <p
              aria-live="polite"
              className="mt-8 rounded-xl bg-white px-4 py-4 text-sm text-[#687383]"
            >
              Loading EWU faculty…
            </p>
          ) : requestState === "error" ? (
            <div
              className="mt-8 flex flex-col gap-3 rounded-xl border border-[#f1d6b8] bg-[#fff9f1] p-4 sm:flex-row sm:items-center sm:justify-between"
              role="alert"
            >
              <p className="text-sm text-[#805a2b]">{error}</p>
              <button
                className="btn btn-outline btn-sm rounded-lg border-[#d6c3a9] text-[#805a2b]"
                onClick={() => setAttempt((current) => current + 1)}
                type="button"
              >
                Retry
              </button>
            </div>
          ) : facultyMembers.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-dashed border-[#cfd8e3] bg-white px-6 py-16 text-center">
              <h2 className="text-lg font-semibold text-[#202833]">
                No faculty profiles available
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#687383]">
                The faculty data source currently contains no profiles.
              </p>
            </div>
          ) : (
            <>
              <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-[#647080]" aria-live="polite">
                  Showing{" "}
                  <span className="font-semibold text-[#202833]">
                    {filteredFaculty.length}
                  </span>{" "}
                  of{" "}
                  <span className="font-semibold text-[#202833]">
                    {facultyMembers.length}
                  </span>{" "}
                  faculty profiles
                </p>
                <span className="inline-flex items-center gap-2 text-xs text-[#7b8490]">
                  <SlidersHorizontal aria-hidden="true" size={14} />
                  Filter by expertise and department
                </span>
              </div>

              {filteredFaculty.length === 0 ? (
                <div className="mt-5 rounded-2xl border border-dashed border-[#cfd8e3] bg-white px-6 py-16 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#edf3fb] text-[#173b70]">
                    <Search aria-hidden="true" size={21} />
                  </div>
                  <h2 className="mt-4 text-lg font-semibold text-[#202833]">
                    No matching faculty found
                  </h2>
                  <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#687383]">
                    Try another name, department, or research interest.
                  </p>
                  <button
                    className="btn btn-primary btn-sm mt-5 rounded-lg border-0 px-4"
                    onClick={clearFilters}
                    type="button"
                  >
                    Clear filters
                  </button>
                </div>
              ) : (
                <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {filteredFaculty.map((member) => (
                    <FacultyProfileCard key={member.slug} {...member} />
                  ))}
                </div>
              )}
            </>
          )}
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
