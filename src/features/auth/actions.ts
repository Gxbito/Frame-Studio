"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { getSafeRedirectPath } from "./redirects";

export interface LoginState {
  error?: string;
}

const invalidCredentialsMessage = "Email or password is incorrect. Check both and try again.";

export async function signInAction(
  _previousState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const nextPath = String(formData.get("next") ?? "");

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length === 0) {
    return { error: invalidCredentialsMessage };
  }

  const supabase = await createClient();
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (signInError) {
    return { error: invalidCredentialsMessage };
  }

  const { error: workspaceError } = await supabase.rpc("ensure_user_workspace");

  if (workspaceError) {
    await supabase.auth.signOut();
    return {
      error:
        "Your account could not be connected to a workspace. Confirm the database migrations are applied, then try again.",
    };
  }

  revalidatePath("/", "layout");
  redirect(getSafeRedirectPath(nextPath));
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login");
}
