type SupabaseEnvironment = {
  url: string;
  publishableKey: string;
};

export function getSupabaseEnvironment(): SupabaseEnvironment {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const missingVariables = [
    !url && "NEXT_PUBLIC_SUPABASE_URL",
    !publishableKey && "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  ].filter(Boolean);

  if (missingVariables.length > 0) {
    throw new Error(
      `Faltan variables de entorno de Supabase: ${missingVariables.join(", ")}. ` +
        "Copiá .env.example como .env.local, completá los valores y reiniciá el servidor de desarrollo.",
    );
  }

  return { url: url!, publishableKey: publishableKey! };
}
