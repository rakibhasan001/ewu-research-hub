"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError, getCurrentSession } from "../../lib/api";
import { getDashboardRoute } from "../../lib/auth-routes";

export default function RoleGuard({ children, requiredRole }) {
  const router = useRouter();
  const [state, setState] = useState("checking");
  const [message, setMessage] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let isMounted = true;

    async function verifySession() {
      setState("checking");
      setMessage("");

      try {
        const result = await getCurrentSession();

        if (!isMounted) {
          return;
        }

        if (!result.authenticated || !result.user) {
          router.replace("/login");
          return;
        }

        if (result.user.role !== requiredRole) {
          router.replace(getDashboardRoute(result.user.role) || "/login");
          return;
        }

        setState("allowed");
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          router.replace("/login");
          return;
        }

        if (isMounted) {
          setMessage(
            error instanceof Error
              ? error.message
              : "Unable to verify your session.",
          );
          setState("error");
        }
      }
    }

    verifySession();
    return () => {
      isMounted = false;
    };
  }, [attempt, requiredRole, router]);

  if (state === "allowed") {
    return children;
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-white px-5">
      <section
        aria-live="polite"
        className="w-full max-w-md rounded-2xl border border-[#e4e9ef] bg-white p-7 text-center shadow-sm"
      >
        <h1 className="text-lg font-semibold text-[#202833]">
          {state === "checking" ? "Verifying your session" : "Session check failed"}
        </h1>
        <p className="mt-2 text-sm leading-6 text-[#687383]">
          {state === "checking"
            ? "Please wait while EWU ResearchHub confirms your access."
            : message}
        </p>
        {state === "error" && (
          <button
            className="btn btn-primary btn-sm mt-5 rounded-lg border-0 px-5"
            onClick={() => setAttempt((current) => current + 1)}
            type="button"
          >
            Try again
          </button>
        )}
      </section>
    </main>
  );
}
