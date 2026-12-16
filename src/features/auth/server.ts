import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

const workspaceRoleLabels: Record<string, string> = {
  owner: "Workspace owner",
  member: "Workspace member",
  client: "Client",
};

export async function requireWorkspaceUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data, error } = await supabase.rpc("ensure_user_workspace");
  const workspaceProfile = data?.[0];

  if (error || !workspaceProfile) {
    throw new Error(
      "Could not load the signed-in user's workspace. Check that the latest Supabase migrations are applied.",
    );
  }

  return {
    userId: user.id,
    userName:
      workspaceProfile.full_name || user.email?.split("@")[0] || "Frame Studio user",
    userRole: workspaceRoleLabels[workspaceProfile.workspace_role] ?? "Workspace member",
  };
}
