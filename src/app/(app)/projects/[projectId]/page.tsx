import { ProjectDetails } from "@/features/projects/components/project-details";
import { getProject } from "@/features/projects/data";
import { notFound } from "next/navigation";
import { requireWorkspaceUser } from "@/features/auth/server";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const [{ projectId }, user] = await Promise.all([params, requireWorkspaceUser()]);
  const detail = await getProject(projectId);
  if (!detail) notFound();
  return <ProjectDetails detail={detail} currentUserId={user.userId} />;
}
