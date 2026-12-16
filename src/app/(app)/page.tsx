import { Dashboard } from "@/features/dashboard/components";
import { getProjects } from "@/features/projects/data";
import { getDashboardData } from "@/features/dashboard/data";

export default async function Home() {
  const [projects, dashboard] = await Promise.all([getProjects(), getDashboardData()]);
  return (
    <Dashboard
      activeProjects={projects.filter((project) => project.status === "active")}
      overview={dashboard.overview}
      periodLabel={dashboard.periodLabel}
      attentionAssets={dashboard.attentionAssets}
      recentActivity={dashboard.recentActivity}
    />
  );
}
