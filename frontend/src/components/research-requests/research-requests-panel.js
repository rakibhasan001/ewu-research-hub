"use client";

import { useEffect, useState } from "react";
import { Check, Clock3, Send, UserRound, X } from "lucide-react";
import {
  createResearchRequest,
  getResearchRequests,
  reviewResearchRequest,
  withdrawResearchRequest,
} from "../../lib/api";

const statusStyles = {
  PENDING: "bg-[#fff4df] text-[#805a2b]",
  ACCEPTED: "bg-[#eaf7ef] text-[#24633a]",
  REJECTED: "bg-[#fff0ef] text-[#9b3d36]",
  WITHDRAWN: "bg-[#f1f3f5] text-[#687383]",
};

function RequestStatus({ status }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[status] || statusStyles.WITHDRAWN}`}
    >
      {status === "PENDING" && <Clock3 aria-hidden="true" size={13} />}
      {status === "ACCEPTED" && <Check aria-hidden="true" size={13} />}
      {status || "Unknown"}
    </span>
  );
}

export default function ResearchRequestsPanel({ role }) {
  const isFaculty = role === "FACULTY";
  const [facultyOptions, setFacultyOptions] = useState([]);
  const [requests, setRequests] = useState([]);
  const [team, setTeam] = useState([]);
  const [selection, setSelection] = useState("");
  const [loadState, setLoadState] = useState("loading");
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [busyAction, setBusyAction] = useState("");
  const [attempt, setAttempt] = useState(0);
  const availableFacultyOptions = facultyOptions.filter(
    (option) =>
      !requests.some(
        (request) =>
          request.status === "PENDING"
          && request.faculty_id === option.faculty_id
          && request.domain_id === option.domain_id,
      )
      && !team.some(
        (member) =>
          member.faculty_id === option.faculty_id
          && member.domain_id === option.domain_id,
      ),
  );
  const visibleRequests = requests.filter((request) => request.status !== "ACCEPTED");

  useEffect(() => {
    let isMounted = true;

    async function loadRequests() {
      setLoadState("loading");
      setError("");
      try {
        const result = await getResearchRequests();
        if (
          !Array.isArray(result.requests)
          || !Array.isArray(result.facultyOptions)
          || !Array.isArray(result.team)
        ) {
          throw new Error("The research request API returned invalid data.");
        }
        if (isMounted) {
          setRequests(result.requests);
          setFacultyOptions(result.facultyOptions);
          setTeam(result.team);
          setLoadState("ready");
        }
      } catch (loadError) {
        if (isMounted) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Unable to load research requests.",
          );
          setLoadState("error");
        }
      }
    }

    loadRequests();
    return () => {
      isMounted = false;
    };
  }, [attempt]);

  async function sendRequest(event) {
    event.preventDefault();
    const [facultyId, domainId] = selection.split(":").map(Number);
    if (!facultyId || !domainId) {
      setActionError("Choose a faculty member and research domain.");
      return;
    }

    setBusyAction("send");
    setActionError("");
    setFeedback("");
    try {
      await createResearchRequest({ faculty_id: facultyId, domain_id: domainId });
      setSelection("");
      setFeedback("Your research request has been sent.");
      setAttempt((current) => current + 1);
    } catch (requestError) {
      setActionError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to send the research request.",
      );
    } finally {
      setBusyAction("");
    }
  }

  async function updateRequest(requestId, action, decision) {
    setBusyAction(`${requestId}:${action}`);
    setActionError("");
    setFeedback("");
    try {
      if (decision) {
        await reviewResearchRequest(requestId, decision);
      } else {
        await withdrawResearchRequest(requestId);
      }
      setFeedback(
        decision === "ACCEPTED"
          ? "The student request has been accepted."
          : decision === "REJECTED"
            ? "The student request has been declined."
            : "Your request has been withdrawn.",
      );
      setAttempt((current) => current + 1);
    } catch (requestError) {
      setActionError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to update the research request.",
      );
    } finally {
      setBusyAction("");
    }
  }

  return (
    <section className="mt-8 rounded-2xl border border-[#e4e9ef] bg-white p-5 sm:p-6">
      <div>
        <h2 className="text-base font-semibold text-[#202833]">
          {isFaculty ? "Student research requests" : "Research requests"}
        </h2>
        <p className="mt-1 text-sm text-[#687383]">
          {isFaculty
            ? "Review incoming student research requests."
            : "Choose an active faculty member and research domain. Your connection is confirmed only after acceptance."}
        </p>
      </div>

      {!isFaculty && (
        <form
          className="mt-5 flex flex-col gap-3 sm:flex-row"
          onSubmit={sendRequest}
        >
          <label className="form-control min-w-0 flex-1">
            <span className="label pb-2">
              <span className="label-text text-xs font-semibold text-[#536071]">
                Faculty member and research domain
              </span>
            </span>
            <select
              className="select select-bordered h-12 min-h-12 w-full rounded-xl border-[#dce2e9] bg-white text-sm text-[#354153]"
              disabled={loadState !== "ready" || availableFacultyOptions.length === 0 || busyAction !== ""}
              onChange={(event) => setSelection(event.target.value)}
              required
              value={selection}
            >
              <option value="">Choose a faculty member and domain</option>
              {availableFacultyOptions.map((option) => (
                <option
                  key={`${option.faculty_id}:${option.domain_id}`}
                  value={`${option.faculty_id}:${option.domain_id}`}
                >
                  {option.faculty_name} — {option.domain_name}
                  {option.department ? ` · ${option.department}` : ""}
                </option>
              ))}
            </select>
          </label>
          <button
            className="btn btn-primary h-12 self-end rounded-xl border-0 px-5"
            disabled={loadState !== "ready" || busyAction !== ""}
            type="submit"
          >
            <Send aria-hidden="true" size={16} />
            {busyAction === "send" ? "Sending…" : "Send request"}
          </button>
        </form>
      )}

      {feedback && (
        <p className="mt-4 text-sm text-[#24633a]" role="status">
          {feedback}
        </p>
      )}
      {actionError && (
        <p className="mt-4 text-sm text-[#9b3d36]" role="alert">
          {actionError}
        </p>
      )}

      {loadState === "ready" && (
        <div className="mt-5">
          <h3 className="text-sm font-semibold text-[#354153]">
            Research team
          </h3>
          <p className="mt-1 text-sm text-[#687383]">
            {isFaculty
              ? "Students you accepted appear here."
              : "Faculty connections appear here after your request is accepted."}
          </p>
          <div className="mt-3 overflow-x-auto rounded-xl border border-[#d9eadf]">
            <table className="table table-sm">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Faculty</th>
                  <th>Research domain</th>
                  <th>Accepted</th>
                </tr>
              </thead>
              <tbody>
                {team.length === 0 ? (
                  <tr>
                    <td className="py-4 text-sm text-[#687383]" colSpan={4}>
                      No accepted research team members yet.
                    </td>
                  </tr>
                ) : (
                  team.map((member) => (
                    <tr key={member.request_id}>
                      <td className="font-medium">{member.student_name}</td>
                      <td className="font-medium">{member.faculty_name}</td>
                      <td>{member.domain_name}</td>
                      <td>{member.responded_at?.slice(0, 10) || "—"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {loadState === "loading" ? (
        <p aria-live="polite" className="mt-5 rounded-xl bg-[#f8fafc] px-4 py-3 text-sm text-[#687383]">
          Loading research requests…
        </p>
      ) : loadState === "error" ? (
        <div className="mt-5 flex flex-col gap-3 rounded-xl border border-[#f1d6b8] bg-[#fff9f1] p-4 sm:flex-row sm:items-center sm:justify-between" role="alert">
          <p className="text-sm text-[#805a2b]">{error}</p>
          <button
            className="btn btn-outline btn-sm rounded-lg border-[#d6c3a9] text-[#805a2b]"
            onClick={() => setAttempt((current) => current + 1)}
            type="button"
          >
            Retry
          </button>
        </div>
      ) : visibleRequests.length === 0 ? (
        <p className="mt-5 rounded-xl bg-[#f8fafc] px-4 py-4 text-sm text-[#687383]">
          {isFaculty
            ? team.length > 0
              ? "There are no other student requests yet."
              : "You have no student research requests yet."
            : team.length > 0
              ? "Your accepted connections are listed above; there are no other requests."
              : facultyOptions.length === 0
                ? "There are no active faculty research domains available right now."
                : "You have not sent a research request yet."}
        </p>
      ) : (
        <ul className="mt-5 space-y-3">
          {visibleRequests.map((request) => (
            <li
              className="rounded-xl border border-[#e7ebf0] bg-white p-4"
              key={request.request_id}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#edf3fb] text-[#315b8e]">
                    <UserRound aria-hidden="true" size={17} />
                  </span>
                  <div className="min-w-0">
                    <p className="font-medium text-[#202833]">
                      {isFaculty ? request.student_name : request.faculty_name}
                    </p>
                    <p className="mt-1 text-sm text-[#687383]">
                      {request.domain_name}
                      {request.department ? ` · ${request.department}` : ""}
                    </p>
                    {isFaculty && request.student_no && (
                      <p className="mt-1 text-xs text-[#8993a0]">
                        Student ID: {request.student_no}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <RequestStatus status={request.status} />
                  {isFaculty && request.status === "PENDING" && (
                    <>
                      <button
                        className="btn btn-sm rounded-lg border-0 bg-[#eaf7ef] text-[#24633a] hover:bg-[#d9efdf]"
                        disabled={busyAction !== ""}
                        onClick={() => updateRequest(request.request_id, "accept", "ACCEPTED")}
                        type="button"
                      >
                        <Check aria-hidden="true" size={15} />
                        {busyAction === `${request.request_id}:accept` ? "Accepting…" : "Accept"}
                      </button>
                      <button
                        className="btn btn-sm rounded-lg border-[#ead4d2] bg-white text-[#9b3d36] hover:bg-[#fff0ef]"
                        disabled={busyAction !== ""}
                        onClick={() => updateRequest(request.request_id, "reject", "REJECTED")}
                        type="button"
                      >
                        <X aria-hidden="true" size={15} />
                        {busyAction === `${request.request_id}:reject` ? "Declining…" : "Decline"}
                      </button>
                    </>
                  )}
                  {!isFaculty && request.status === "PENDING" && (
                    <button
                      className="btn btn-sm rounded-lg border-[#dce2e9] bg-white text-[#536071]"
                      disabled={busyAction !== ""}
                      onClick={() => updateRequest(request.request_id, "withdraw")}
                      type="button"
                    >
                      {busyAction === `${request.request_id}:withdraw` ? "Withdrawing…" : "Withdraw"}
                    </button>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
