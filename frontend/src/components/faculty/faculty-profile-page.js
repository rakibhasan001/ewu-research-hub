"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import SiteFooter from "../site-footer";
import SiteHeader from "../site-header";
import FacultyProfileDetails from "./faculty-profile-details";
import { getFacultyBySlug } from "../../lib/api";

export default function FacultyProfilePage({ slug }) {
  const [faculty, setFaculty] = useState(null);
  const [status, setStatus] = useState("loading");
  const [message, setMessage] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let isMounted = true;

    async function loadFaculty() {
      setStatus("loading");
      setMessage("");

      try {
        const result = await getFacultyBySlug(slug);
        if (!result.faculty) {
          throw new Error("The faculty API returned an invalid profile.");
        }

        if (isMounted) {
          setFaculty(result.faculty);
          setStatus("ready");
        }
      } catch (error) {
        if (isMounted) {
          setMessage(
            error instanceof Error
              ? error.message
              : "Unable to load this faculty profile.",
          );
          setStatus(error?.status === 404 ? "not-found" : "error");
        }
      }
    }

    loadFaculty();
    return () => {
      isMounted = false;
    };
  }, [attempt, slug]);

  return (
    <>
      <SiteHeader />
      {status === "ready" ? (
        <FacultyProfileDetails faculty={faculty} />
      ) : (
        <main className="flex min-h-[65vh] items-center justify-center bg-[#f8fafc] px-5 py-12">
          <section
            aria-live="polite"
            className="w-full max-w-xl rounded-2xl border border-[#e4e9ef] bg-white p-7 text-center shadow-sm"
          >
            <h1 className="text-lg font-semibold text-[#202833]">
              {status === "loading"
                ? "Loading faculty profile"
                : status === "not-found"
                  ? "Faculty profile not found"
                  : "Unable to load faculty profile"}
            </h1>
            <p className="mt-2 text-sm leading-6 text-[#687383]">
              {status === "loading"
                ? "Please wait while the official faculty profile is loaded."
                : message}
            </p>
            {status === "error" && (
              <button
                className="btn btn-primary btn-sm mt-5 rounded-lg border-0 px-5"
                onClick={() => setAttempt((current) => current + 1)}
                type="button"
              >
                Retry
              </button>
            )}
            {status === "not-found" && (
              <Link
                className="btn btn-primary btn-sm mt-5 rounded-lg border-0 px-5"
                href="/faculty"
              >
                Back to directory
              </Link>
            )}
          </section>
        </main>
      )}
      <SiteFooter />
    </>
  );
}
