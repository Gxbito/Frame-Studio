import { ProjectsPage } from "@/features/projects/components";
import { getProjects } from "@/features/projects/data";

export default async function Page() {
  const projects = await getProjects();
  return <ProjectsPage projects={projects} />;
}
