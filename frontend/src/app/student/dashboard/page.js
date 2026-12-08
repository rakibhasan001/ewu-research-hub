import RoleDashboardHome from "../../../components/auth/role-dashboard-home";
import RoleGuard from "../../../components/auth/role-guard";
import ResearchPapersPanel from "../../../components/research-papers/research-papers-panel";
import ResearchRequestsPanel from "../../../components/research-requests/research-requests-panel";

export const metadata = {
  title: "Student Dashboard | EWU ResearchHub",
};

export default function StudentDashboardPage() {
  return (
    <RoleGuard requiredRole="STUDENT">
      <RoleDashboardHome
        description="Access your student workspace and explore research opportunities across East West University."
        roleLabel="Student"
        title="Student Dashboard"
      >
        <ResearchRequestsPanel role="STUDENT" />
        <ResearchPapersPanel />
      </RoleDashboardHome>
    </RoleGuard>
  );
}
