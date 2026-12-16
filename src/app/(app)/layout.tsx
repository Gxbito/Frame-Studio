import { AppShell } from "@/components/layout";
import { requireWorkspaceUser } from "@/features/auth/server";
import { ProjectWorkspaceProvider } from "@/features/projects/project-workspace-provider";
import { getWorkspaceMemberOptions } from "@/features/projects/data";

export default async function ProtectedAppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await requireWorkspaceUser();
  const workspaceMembers = await getWorkspaceMemberOptions();

  return (
    <ProjectWorkspaceProvider currentUserId={user.userId} workspaceMembers={workspaceMembers}>
      <AppShell userName={user.userName} userRole={user.userRole}>
        {children}
      </AppShell>
    </ProjectWorkspaceProvider>
  );
}
