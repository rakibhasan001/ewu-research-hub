"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Info } from "lucide-react";
import { ApiError, getCurrentSession, isApiConfigured, login } from "../../lib/api";
import { getDashboardRoute } from "../../lib/auth-routes";
import { AuthField } from "./form-field";
import PasswordField from "./password-field";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginForm() {
  const router = useRouter();
  const [form, setForm] = useState({
    email: "",
    password: "",
    remember: false,
  });
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState("");
  const [isCheckingSession, setIsCheckingSession] = useState(isApiConfigured());
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isApiConfigured()) {
      return undefined;
    }

    let isMounted = true;

    async function checkSession() {
      try {
        const result = await getCurrentSession();

        if (!isMounted || !result.authenticated || !result.user) {
          return;
        }

        const destination = getDashboardRoute(result.user.role);
        if (destination) {
          router.replace(destination);
        } else {
          setNotice("Your account does not have a supported dashboard role.");
        }
      } catch (error) {
        if (
          isMounted
          && !(error instanceof ApiError && error.status === 401)
        ) {
          setNotice(
            error instanceof Error
              ? error.message
              : "Unable to check the current session.",
          );
        }
      } finally {
        if (isMounted) {
          setIsCheckingSession(false);
        }
      }
    }

    checkSession();
    return () => {
      isMounted = false;
    };
  }, [router]);

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: "" }));
    setNotice("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const nextErrors = {};
    if (!emailPattern.test(form.email.trim())) {
      nextErrors.email = "Enter a valid email address.";
    }
    if (!form.password) {
      nextErrors.password = "Enter your password.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setNotice("");
      return;
    }

    if (!isApiConfigured()) {
      setNotice(
        "Set NEXT_PUBLIC_API_BASE_URL in frontend/.env.local before logging in.",
      );
      return;
    }

    setIsSubmitting(true);
    setNotice("");

    try {
      const loginResult = await login({
        email: form.email.trim(),
        password: form.password,
        remember: form.remember,
      });

      if (!loginResult.authenticated) {
        throw new ApiError("The login response was incomplete.", 502);
      }

      const session = await getCurrentSession();
      if (!session.authenticated || !session.user) {
        throw new ApiError("Unable to verify the authenticated session.", 502);
      }

      const destination = getDashboardRoute(session.user.role);
      if (!destination) {
        throw new ApiError("Your account does not have a supported dashboard role.", 403);
      }

      setForm((current) => ({ ...current, password: "" }));
      router.replace(destination);
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "Unable to log in. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div>
      {isCheckingSession ? (
        <p className="rounded-xl bg-[#f4f8fd] px-4 py-3 text-sm text-[#536b89]">
          Checking your session…
        </p>
      ) : (
        <form className="space-y-5" noValidate onSubmit={handleSubmit}>
          <AuthField
            autoComplete="email"
            error={errors.email}
            id="login-email"
            label="Email address"
            name="email"
            onChange={(event) => updateField("email", event.target.value)}
            placeholder="you@ewubd.edu"
            required
            type="email"
            value={form.email}
          />

          <div>
            <PasswordField
              autoComplete="current-password"
              error={errors.password}
              id="login-password"
              label="Password"
              name="password"
              onChange={(event) => updateField("password", event.target.value)}
              required
              value={form.password}
            />
            <div className="mt-3 flex items-center justify-between gap-3">
              <label className="flex cursor-pointer items-center gap-2 text-sm text-[#536071]">
                <input
                  checked={form.remember}
                  className="checkbox checkbox-sm rounded border-[#cbd3dd] [--chkbg:#173b70] [--chkfg:white]"
                  name="remember"
                  onChange={(event) =>
                    updateField("remember", event.target.checked)
                  }
                  type="checkbox"
                />
                Remember me
              </label>
              <Link
                className="text-sm font-semibold text-[#173b70] hover:underline"
                href="/login#forgot-password"
              >
                Forgot password?
              </Link>
            </div>
            <p className="mt-3 text-xs leading-5 text-[#89929e]" id="forgot-password">
              Password recovery is not available yet.
            </p>
          </div>

          <button
            className="btn btn-primary h-12 w-full rounded-xl border-0 text-sm font-semibold"
            disabled={isSubmitting}
            type="submit"
          >
            {isSubmitting ? "Signing in…" : "Log in"}
            {!isSubmitting && <ArrowRight aria-hidden="true" size={17} />}
          </button>

          <p className="text-center text-xs leading-5 text-[#7b8490]">
            Credentials are sent only to the configured EWU ResearchHub backend.
          </p>

          <p className="text-center text-sm">
            <Link
              className="font-semibold text-[#173b70] hover:underline"
              href="/demo"
            >
              Explore guest demo without signing in
            </Link>
          </p>

          {!isApiConfigured() && (
            <div
              className="alert border-[#d8e5f4] bg-[#f4f8fd] px-4 py-3 text-sm text-[#315b8e]"
              role="note"
            >
              <Info aria-hidden="true" size={18} />
              <span>
                Set NEXT_PUBLIC_API_BASE_URL in frontend/.env.local to enable
                login.
              </span>
            </div>
          )}
        </form>
      )}

      {notice && (
        <div
          className="alert mt-5 border-[#f1d6b8] bg-[#fff9f1] px-4 py-3 text-sm text-[#805a2b]"
          role="alert"
        >
          <Info aria-hidden="true" size={18} />
          <span>{notice}</span>
        </div>
      )}
    </div>
  );
}
