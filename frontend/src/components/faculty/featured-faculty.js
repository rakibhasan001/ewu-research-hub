"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import FacultyProfileCard from "./faculty-profile-card";
import { getFacultyDirectory } from "../../lib/api";

export default function FeaturedFaculty() {
  const [faculty, setFaculty] = useState([]);
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    getFacultyDirectory()
      .then((result) => {
        if (!Array.isArray(result.faculties)) {
          throw new Error("The faculty API returned an invalid directory.");
        }

        if (isMounted) {
          setFaculty(result.faculties.slice(0, 3));
          setIsLoading(false);
        }
      })
      .catch((error) => {
        if (isMounted) {
          setMessage(
            error instanceof Error
              ? error.message
              : "Unable to load featured faculty.",
          );
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  if (message) {
    return (
      <p className="mt-12 rounded-xl border border-[#f1d6b8] bg-[#fff9f1] px-4 py-3 text-sm text-[#805a2b]">
        {message}{" "}
        <Link className="font-semibold underline" href="/faculty">
          Open the directory
        </Link>
      </p>
    );
  }

  if (isLoading) {
    return (
      <p className="mt-12 text-center text-sm text-[#687383]">
        Loading faculty profiles…
      </p>
    );
  }

  if (faculty.length === 0) {
    return (
      <p className="mt-12 text-center text-sm text-[#687383]">
        No faculty profiles are currently available.
      </p>
    );
  }

  return (
    <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {faculty.map((member) => (
        <FacultyProfileCard key={member.slug} {...member} />
      ))}
    </div>
  );
}
