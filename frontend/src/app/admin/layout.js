import AdminShell from "../../components/admin/admin-shell";
import RoleGuard from "../../components/auth/role-guard";

export const metadata = {
  title: {
    default: "Admin Dashboard | EWU ResearchHub",
    template: "%s | EWU ResearchHub Admin",
  },
};

export default function AdminLayout({ children }) {
  return (
    <RoleGuard requiredRole="ADMIN">
      <AdminShell>{children}</AdminShell>
    </RoleGuard>
  );
}
