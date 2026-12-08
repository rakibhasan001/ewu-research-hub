export const dashboardRoutesByRole = {
  ADMIN: "/admin",
  FACULTY: "/faculty/dashboard",
  STUDENT: "/student/dashboard",
};

export function getDashboardRoute(role) {
  return dashboardRoutesByRole[role] ?? null;
}
