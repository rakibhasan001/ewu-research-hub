"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  BookOpen,
  BriefcaseBusiness,
  Check,
  ClipboardList,
  GraduationCap,
  LayoutDashboard,
  Plus,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import AdminOverview from "../admin/admin-overview";
import AdminResourcePage from "../admin/admin-resource-page";
import SiteFooter from "../site-footer";
import SiteHeader from "../site-header";
import {
  guestDemoFacultyApplications,
  guestDemoFacultyProjects,
  guestDemoResearchInterests,
  guestDemoStudentApplications,
  guestDemoStudentProjects,
} from "../../data/guest-demo";

const roleDetails = {
  student: {
    label: "Student / User",
    title: "Student demo workspace",
    icon: UsersRound,
    sections: [
      { key: "overview", label: "Overview", icon: LayoutDashboard },
      { key: "projects", label: "Research projects", icon: BookOpen },
      { key: "applications", label: "My applications", icon: ClipboardList },
      { key: "interests", label: "Research interests", icon: BadgeCheck },
    ],
  },
  faculty: {
    label: "Faculty",
    title: "Faculty demo workspace",
    icon: GraduationCap,
    sections: [
      { key: "overview", label: "Overview", icon: LayoutDashboard },
      { key: "projects", label: "My projects", icon: BriefcaseBusiness },
      { key: "applications", label: "Student applications", icon: ClipboardList },
    ],
  },
  admin: {
    label: "Admin",
    title: "Admin demo workspace",
    icon: ShieldCheck,
    sections: [
      { key: "overview", label: "Overview", icon: LayoutDashboard },
      { key: "students", label: "Students", icon: UsersRound },
      { key: "faculty", label: "Faculty", icon: GraduationCap },
      { key: "domains", label: "Research domains", icon: BadgeCheck },
      { key: "projects", label: "Research projects", icon: BriefcaseBusiness },
      { key: "applications", label: "Applications", icon: ClipboardList },
      { key: "audit-logs", label: "Audit logs", icon: ShieldCheck },
    ],
  },
};

function DemoStat({ label, value }) {
  return (
    <article className="rounded-2xl border border-[#e4e9ef] bg-white p-5 shadow-sm">
      <p className="text-2xl font-semibold tracking-tight text-[#202833]">
        {value}
      </p>
      <p className="mt-1 text-xs font-medium text-[#7b8490]">{label}</p>
      <p className="mt-3 text-[10px] font-medium uppercase tracking-[0.12em] text-[#9aa3ae]">
        Demo data
      </p>
    </article>
  );
}

function StudentDemoContent({
  applications,
  appliedProjectIds,
  interests,
  onApply,
  onToggleInterest,
  section,
}) {
  if (section === "projects") {
    return (
      <section aria-label="Sample research projects" className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-[#202833]">
            Available research projects
          </h2>
          <p className="mt-1 text-sm text-[#687383]">
            Try an application action; it only changes this demo view.
          </p>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          {guestDemoStudentProjects.map((project) => {
            const applied = appliedProjectIds.has(project.id);

            return (
              <article
                className="rounded-2xl border border-[#e4e9ef] bg-white p-5 shadow-sm"
                key={project.id}
              >
                <span className="badge border-0 bg-[#edf3fb] text-[#315b8e]">
                  {project.domain}
                </span>
                <h3 className="mt-4 text-base font-semibold text-[#202833]">
                  {project.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-[#687383]">
                  {project.description}
                </p>
                <p className="mt-4 text-xs text-[#687383]">
                  {project.mentor} · {project.openings} demo openings
                </p>
                <button
                  className={`btn btn-sm mt-5 rounded-lg border-0 ${
                    applied
                      ? "bg-[#edf7f0] text-[#357353] hover:bg-[#edf7f0]"
                      : "btn-primary"
                  }`}
                  disabled={applied}
                  onClick={() => onApply(project)}
                  type="button"
                >
                  {applied ? (
                    <>
                      <Check aria-hidden="true" size={15} />
                      Applied in demo
                    </>
                  ) : (
                    <>
                      Apply in demo
                      <ArrowRight aria-hidden="true" size={15} />
                    </>
                  )}
                </button>
              </article>
            );
          })}
        </div>
      </section>
    );
  }

  if (section === "applications") {
    return (
      <section className="overflow-hidden rounded-2xl border border-[#e4e9ef] bg-white shadow-sm">
        <div className="border-b border-[#edf0f4] p-5">
          <h2 className="text-lg font-semibold text-[#202833]">
            My demo applications
          </h2>
          <p className="mt-1 text-sm text-[#687383]">
            Sample statuses; your demo submissions reset when you leave.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="table min-w-[560px]">
            <thead>
              <tr className="bg-[#f8fafc] text-xs uppercase text-[#7b8490]">
                <th>Project</th>
                <th>Submitted</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {applications.map((application) => (
                <tr key={application.id}>
                  <td className="font-medium text-[#354153]">
                    {application.project}
                  </td>
                  <td className="text-[#687383]">{application.submittedAt}</td>
                  <td>
                    <span className="badge badge-sm border-0 bg-[#fff7e8] text-[#946b1d]">
                      {application.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  if (section === "interests") {
    return (
      <section className="rounded-2xl border border-[#e4e9ef] bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-semibold text-[#202833]">
          Research interests
        </h2>
        <p className="mt-2 text-sm leading-6 text-[#687383]">
          Select or clear interests to try the interface. These preferences
          stay in this page only.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          {guestDemoResearchInterests.map((interest) => {
            const selected = interests.includes(interest);

            return (
              <button
                aria-pressed={selected}
                className={`btn btn-sm rounded-full ${
                  selected
                    ? "border-[#173b70] bg-[#173b70] text-white hover:bg-[#102c54]"
                    : "border-[#dce2e9] bg-white text-[#536071] hover:bg-[#f8fafc]"
                }`}
                key={interest}
                onClick={() => onToggleInterest(interest)}
                type="button"
              >
                {selected && <Check aria-hidden="true" size={14} />}
                {interest}
              </button>
            );
          })}
        </div>
        <p aria-live="polite" className="mt-5 text-xs text-[#687383]">
          {interests.length} demo interests selected
        </p>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-[#202833]">
          Welcome to your student workspace
        </h2>
        <p className="mt-1 text-sm text-[#687383]">
          This preview uses sample information and does not access your account.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <DemoStat label="Available projects" value={guestDemoStudentProjects.length} />
        <DemoStat label="Applications" value={applications.length} />
        <DemoStat label="Research interests" value={interests.length} />
      </div>
      <section className="rounded-2xl border border-[#e4e9ef] bg-white p-5 shadow-sm">
        <h3 className="text-base font-semibold text-[#202833]">
          Get started
        </h3>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#687383]">
          Browse sample opportunities, submit an application in demo mode, or
          choose the research interests you want to explore.
        </p>
      </section>
    </div>
  );
}

function FacultyDemoContent({
  applications,
  onAddProject,
  onReview,
  projects,
  section,
}) {
  if (section === "projects") {
    return (
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[#202833]">
              Faculty demo projects
            </h2>
            <p className="mt-1 text-sm text-[#687383]">
              Add a sample project to try the interaction.
            </p>
          </div>
          <form className="flex w-full gap-2 sm:max-w-md" onSubmit={onAddProject}>
            <input
              aria-label="New demo project title"
              className="input input-bordered h-11 min-w-0 flex-1 rounded-xl border-[#dce2e9] bg-white text-sm"
              name="projectTitle"
              placeholder="New project title"
              required
            />
            <button
              className="btn btn-primary h-11 rounded-xl border-0 px-4"
              type="submit"
            >
              <Plus aria-hidden="true" size={16} />
              Add demo
            </button>
          </form>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          {projects.map((project) => (
            <article
              className="rounded-2xl border border-[#e4e9ef] bg-white p-5 shadow-sm"
              key={project.id}
            >
              <span className="badge border-0 bg-[#edf3fb] text-[#315b8e]">
                {project.status}
              </span>
              <h3 className="mt-4 text-base font-semibold text-[#202833]">
                {project.title}
              </h3>
              <p className="mt-2 text-sm text-[#687383]">{project.domain}</p>
              <p className="mt-4 text-xs text-[#7b8490]">
                {project.team} demo team members
              </p>
            </article>
          ))}
        </div>
      </section>
    );
  }

  if (section === "applications") {
    return (
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-[#202833]">
            Student demo applications
          </h2>
          <p className="mt-1 text-sm text-[#687383]">
            Accept or request changes to simulate reviewing an application.
          </p>
        </div>
        {applications.map((application) => (
          <article
            className="flex flex-col gap-4 rounded-2xl border border-[#e4e9ef] bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between"
            key={application.id}
          >
            <div>
              <span className="badge badge-sm border-0 bg-[#fff7e8] text-[#946b1d]">
                {application.status}
              </span>
              <h3 className="mt-3 text-sm font-semibold text-[#202833]">
                {application.applicant} · {application.project}
              </h3>
              <p className="mt-1 text-xs text-[#687383]">
                {application.department} · {application.submittedAt}
              </p>
            </div>
            {application.status === "Pending" ? (
              <div className="flex gap-2">
                <button
                  className="btn btn-outline btn-sm rounded-lg border-[#cbd8e8] text-[#173b70]"
                  onClick={() => onReview(application.id, "Changes requested")}
                  type="button"
                >
                  Request changes
                </button>
                <button
                  className="btn btn-primary btn-sm rounded-lg border-0"
                  onClick={() => onReview(application.id, "Accepted (demo)")}
                  type="button"
                >
                  Accept in demo
                </button>
              </div>
            ) : null}
          </article>
        ))}
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-[#202833]">
          Welcome to your faculty workspace
        </h2>
        <p className="mt-1 text-sm text-[#687383]">
          Preview projects and application review tools using sample data.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <DemoStat label="Demo projects" value={projects.length} />
        <DemoStat
          label="Pending applications"
          value={applications.filter((application) => application.status === "Pending").length}
        />
        <DemoStat
          label="Demo team members"
          value={projects.reduce((total, project) => total + project.team, 0)}
        />
      </div>
      <section className="rounded-2xl border border-[#e4e9ef] bg-white p-5 shadow-sm">
        <h3 className="text-base font-semibold text-[#202833]">
          Faculty demo actions
        </h3>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#687383]">
          Add a sample project or review an application. Every change exists
          only in your current browser session.
        </p>
      </section>
    </div>
  );
}

export default function GuestDemoDashboard({ role }) {
  const details = roleDetails[role];
  const [section, setSection] = useState("overview");
  const [notice, setNotice] = useState("");
  const [appliedProjectIds, setAppliedProjectIds] = useState(new Set());
  const [applications, setApplications] = useState(
    role === "student"
      ? guestDemoStudentApplications
      : guestDemoFacultyApplications,
  );
  const [interests, setInterests] = useState([
    "Artificial Intelligence",
    "Data Science",
  ]);
  const [projects, setProjects] = useState(guestDemoFacultyProjects);
  const RoleIcon = details.icon;

  function applyToProject(project) {
    setAppliedProjectIds((current) => new Set(current).add(project.id));
    setApplications((current) => [
      {
        id: `demo-application-${Date.now()}`,
        project: project.title,
        submittedAt: "Just now",
        status: "Submitted (demo)",
      },
      ...current,
    ]);
    setNotice("Demo application submitted locally. Nothing was sent to the server.");
  }

  function toggleInterest(interest) {
    setInterests((current) =>
      current.includes(interest)
        ? current.filter((item) => item !== interest)
        : [...current, interest],
    );
    setNotice("Demo interest selection updated locally.");
  }

  function addProject(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const title = String(formData.get("projectTitle") || "").trim();

    if (!title) {
      return;
    }

    setProjects((current) => [
      {
        id: `faculty-demo-project-${Date.now()}`,
        title,
        domain: "Demo research domain",
        team: 0,
        status: "Draft (demo)",
      },
      ...current,
    ]);
    event.currentTarget.reset();
    setNotice("Sample project added to this demo session only.");
  }

  function reviewApplication(applicationId, status) {
    setApplications((current) =>
      current.map((application) =>
        application.id === applicationId
          ? { ...application, status }
          : application,
      ),
    );
    setNotice(`Application marked "${status}". This demo change is not saved.`);
  }

  return (
    <>
      <SiteHeader />
      <main className="min-h-[65vh] bg-white">
        <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10 lg:px-10">
          <div
            className="alert border-[#eadfcb] bg-[#fffaf0] text-sm text-[#80683e]"
            role="note"
          >
            <ShieldCheck aria-hidden="true" size={18} />
            <span>
              Guest demo: sample content only. Actions do not access or modify
              the database and reset when you leave.
            </span>
          </div>

          <div className="mt-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <Link
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#536071] hover:text-[#173b70]"
                href="/demo"
              >
                <ArrowLeft aria-hidden="true" size={14} />
                Switch demo role
              </Link>
              <div className="mt-4 flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#edf3fb] text-[#173b70]">
                  <RoleIcon aria-hidden="true" size={21} />
                </span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#52749e]">
                    {details.label} · Guest
                  </p>
                  <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#171717] sm:text-3xl">
                    {details.title}
                  </h1>
                </div>
              </div>
            </div>
            <Link
              className="btn btn-outline btn-sm w-fit rounded-lg border-[#cbd8e8] text-[#173b70]"
              href="/login"
            >
              Sign in to your account
            </Link>
          </div>

          <nav
            aria-label={`${details.label} demo sections`}
            className="mt-7 flex gap-2 overflow-x-auto border-b border-[#e9edf2] pb-2"
          >
            {details.sections.map((item) => {
              const Icon = item.icon;
              const active = section === item.key;

              return (
                <button
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
                    active
                      ? "bg-[#173b70] text-white"
                      : "text-[#536071] hover:bg-[#f3f6fa] hover:text-[#173b70]"
                  }`}
                  key={item.key}
                  onClick={() => {
                    setSection(item.key);
                    setNotice("");
                  }}
                  type="button"
                >
                  <Icon aria-hidden="true" size={16} />
                  {item.label}
                </button>
              );
            })}
          </nav>

          {notice && (
            <p
              aria-live="polite"
              className="mt-5 rounded-xl border border-[#d8e5f4] bg-[#f4f8fd] px-4 py-3 text-sm text-[#315b8e]"
              role="status"
            >
              {notice}
            </p>
          )}

          <div className="mt-6">
            {role === "admin" ? (
              section === "overview" ? (
                <AdminOverview />
              ) : (
                <AdminResourcePage key={section} resourceKey={section} />
              )
            ) : role === "student" ? (
              <StudentDemoContent
                applications={applications}
                appliedProjectIds={appliedProjectIds}
                interests={interests}
                onApply={applyToProject}
                onToggleInterest={toggleInterest}
                section={section}
              />
            ) : (
              <FacultyDemoContent
                applications={applications}
                onAddProject={addProject}
                onReview={reviewApplication}
                projects={projects}
                section={section}
              />
            )}
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
