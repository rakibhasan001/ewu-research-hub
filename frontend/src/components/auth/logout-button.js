"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { ApiError, logout } from "../../lib/api";

export default function LogoutButton({ className = "" }) {
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [error, setError] = useState("");

  async function handleLogout() {
    setIsLoggingOut(true);
    setError("");

    try {
      await logout();
      router.replace("/login");
    } catch (logoutError) {
      setError(
        logoutError instanceof ApiError
          ? logoutError.message
          : "Unable to log out right now.",
      );
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <div>
      <button
        className={className || "btn btn-ghost btn-sm rounded-lg"}
        disabled={isLoggingOut}
        onClick={handleLogout}
        type="button"
      >
        <LogOut aria-hidden="true" size={15} />
        {isLoggingOut ? "Logging out…" : "Log out"}
      </button>
      {error && (
        <p className="mt-2 text-xs text-[#b42318]" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
