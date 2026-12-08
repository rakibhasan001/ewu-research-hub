"use client";

import { useEffect, useState } from "react";
import { Building2, ContactRound, GraduationCap, Mail } from "lucide-react";
import { getFacultyProfile } from "../../lib/api";

function ProfileDetail({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-[#e7ebf0] bg-white p-4">
      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#edf3fb] text-[#315b8e]">
        <Icon aria-hidden="true" size={17} />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-medium text-[#8993a0]">{label}</p>
        <p className="mt-1 break-words text-sm font-medium text-[#202833]">
          {value || "Not provided"}
        </p>
      </div>
    </div>
  );
}

export default function FacultyProfilePanel() {
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let isMounted = true;

    async function loadProfile() {
      setIsLoading(true);
      setError("");

      try {
        const result = await getFacultyProfile();
        if (isMounted) {
          setProfile(result.profile);
        }
      } catch (loadError) {
        if (isMounted) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Unable to load your faculty profile.",
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadProfile();
    return () => {
      isMounted = false;
    };
  }, [attempt]);

  return (
    <section className="mt-8 rounded-2xl border border-[#e4e9ef] bg-white p-5 sm:p-6">
      <div>
        <h2 className="text-base font-semibold text-[#202833]">My profile</h2>
        <p className="mt-1 text-sm text-[#687383]">
          Faculty details associated with your authenticated account.
        </p>
      </div>

      {isLoading ? (
        <p className="mt-5 rounded-xl bg-[#f8fafc] px-4 py-3 text-sm text-[#687383]">
          Loading your profile…
        </p>
      ) : error ? (
        <div
          className="mt-5 flex flex-col gap-3 rounded-xl border border-[#f1d6b8] bg-[#fff9f1] p-4 sm:flex-row sm:items-center sm:justify-between"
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
      ) : profile ? (
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <ProfileDetail
            icon={ContactRound}
            label="Full name"
            value={profile.full_name}
          />
          <ProfileDetail
            icon={Mail}
            label="Email"
            value={profile.email}
          />
          <ProfileDetail
            icon={GraduationCap}
            label="Faculty number"
            value={profile.faculty_no}
          />
          <ProfileDetail
            icon={Building2}
            label="Department"
            value={profile.department}
          />
          <div className="sm:col-span-2">
            <ProfileDetail
              icon={GraduationCap}
              label="Designation"
              value={profile.designation}
            />
          </div>
        </div>
      ) : (
        <p className="mt-5 rounded-xl bg-[#f8fafc] px-4 py-3 text-sm text-[#687383]">
          No faculty profile is associated with this account.
        </p>
      )}
    </section>
  );
}
