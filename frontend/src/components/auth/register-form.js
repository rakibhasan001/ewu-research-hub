"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Info } from "lucide-react";
import { ApiError, isApiConfigured, registerStudent } from "../../lib/api";
import { AuthField } from "./form-field";
import PasswordField from "./password-field";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RegisterForm() {
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    studentId: "",
    department: "",
    password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState("");
  const [isRegistered, setIsRegistered] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: "" }));
    setNotice("");
    setIsRegistered(false);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const nextErrors = {};
    if (!form.fullName.trim() || form.fullName.length > 150) {
      nextErrors.fullName = "Enter your name (up to 150 characters).";
    }
    if (
      !emailPattern.test(form.email.trim())
      || form.email.trim().length > 255
    ) {
      nextErrors.email = "Enter a valid email address.";
    }
    if (!form.studentId.trim() || form.studentId.trim().length > 30) {
      nextErrors.studentId = "Enter your student ID (up to 30 characters).";
    }
    if (!form.department.trim() || form.department.trim().length > 100) {
      nextErrors.department = "Enter your department (up to 100 characters).";
    }
    if (form.password.length < 8) {
      nextErrors.password = "Use at least 8 characters.";
    }
    if (form.password !== form.confirmPassword) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setNotice("");
      return;
    }

    if (!isApiConfigured()) {
      setNotice(
        "Set NEXT_PUBLIC_API_BASE_URL in frontend/.env.local before registering.",
      );
      return;
    }

    setIsSubmitting(true);
    setNotice("");

    try {
      const result = await registerStudent({
        full_name: form.fullName.trim(),
        email: form.email.trim(),
        student_no: form.studentId.trim(),
        department: form.department.trim(),
        password: form.password,
        password_confirmation: form.confirmPassword,
      });

      setIsRegistered(true);
      setNotice(result.message || "Student account created. You can now log in.");
      setForm((current) => ({
        ...current,
        password: "",
        confirmPassword: "",
      }));
    } catch (error) {
      if (error instanceof ApiError) {
        setNotice(error.message);
      } else {
        setNotice("An unexpected error occurred. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="space-y-4" noValidate onSubmit={handleSubmit}>
      <AuthField
        autoComplete="name"
        error={errors.fullName}
        id="register-name"
        label="Full name"
        maxLength={150}
        name="fullName"
        onChange={(event) => updateField("fullName", event.target.value)}
        placeholder="Enter your full name"
        required
        value={form.fullName}
      />
      <AuthField
        autoComplete="email"
        error={errors.email}
        id="register-email"
        label="Email address"
        maxLength={255}
        name="email"
        onChange={(event) => updateField("email", event.target.value)}
        placeholder="you@ewubd.edu"
        required
        type="email"
        value={form.email}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="form-control">
          <label className="label pb-2" htmlFor="register-role">
            <span className="label-text text-sm font-medium text-[#344054]">
              Account type
            </span>
          </label>
          <input
            className="input input-bordered h-12 w-full rounded-xl border-[#dce2e9] bg-[#f8fafc] text-sm text-[#536071]"
            id="register-role"
            readOnly
            value="Student"
          />
        </div>
        <AuthField
          autoComplete="organization-title"
          error={errors.department}
          id="register-department"
          label="Department"
          maxLength={100}
          name="department"
          onChange={(event) => updateField("department", event.target.value)}
          placeholder="Your department"
          required
          value={form.department}
        />
      </div>

      <AuthField
        autoComplete="off"
        error={errors.studentId}
        id="register-student-id"
        label="Student ID"
        maxLength={30}
        name="studentId"
        onChange={(event) => updateField("studentId", event.target.value)}
        placeholder="Enter your student ID"
        required
        value={form.studentId}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <PasswordField
          autoComplete="new-password"
          error={errors.password}
          id="register-password"
          label="Password"
          maxLength={128}
          minLength={8}
          name="password"
          onChange={(event) => updateField("password", event.target.value)}
          placeholder="At least 8 characters"
          required
          value={form.password}
        />
        <PasswordField
          autoComplete="new-password"
          error={errors.confirmPassword}
          id="register-confirm-password"
          label="Confirm password"
          maxLength={128}
          minLength={8}
          name="confirmPassword"
          onChange={(event) =>
            updateField("confirmPassword", event.target.value)
          }
          placeholder="Re-enter your password"
          required
          value={form.confirmPassword}
        />
      </div>

      <div className="rounded-xl border border-[#e5eaf0] bg-[#f8fafc] px-3.5 py-3 text-xs leading-5 text-[#697381]">
        Public registration is limited to students. Faculty access requires an
        approved process; Admin accounts cannot be self-registered.
      </div>

      <button
        className="btn btn-primary mt-2 h-12 w-full rounded-xl border-0 text-sm font-semibold"
        disabled={isSubmitting}
        type="submit"
      >
        {isSubmitting ? "Creating account…" : "Create student account"}
        {!isSubmitting && <ArrowRight aria-hidden="true" size={17} />}
      </button>

      {!isApiConfigured() && (
        <div
          className="alert border-[#d8e5f4] bg-[#f4f8fd] px-4 py-3 text-sm text-[#315b8e]"
          role="note"
        >
          <Info aria-hidden="true" size={18} />
          <span>
            Set NEXT_PUBLIC_API_BASE_URL in frontend/.env.local to enable
            registration.
          </span>
        </div>
      )}

      {notice && (
        <div
          className={`alert px-4 py-3 text-sm ${
            isRegistered
              ? "border-[#d8e5f4] bg-[#f4f8fd] text-[#315b8e]"
              : "border-[#f1d6b8] bg-[#fff9f1] text-[#805a2b]"
          }`}
          role={isRegistered ? "status" : "alert"}
        >
          <Info aria-hidden="true" size={18} />
          <span>{notice}</span>
          {isRegistered && (
            <Link
              className="font-semibold underline underline-offset-2"
              href="/login"
            >
              Log in
            </Link>
          )}
        </div>
      )}
    </form>
  );
}
