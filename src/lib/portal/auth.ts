import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
export const authConfigured = () =>
  Boolean(
    process.env.PORTAL_ENABLED === "true" &&
    process.env.SUPABASE_URL &&
    process.env.SUPABASE_PUBLISHABLE_KEY,
  );
export async function portalClient() {
  const jar = await cookies();
  if (!authConfigured())
    throw new Error(
      "Login er endnu ikke tilsluttet. Kontakt info@dingaardbutik.dk.",
    );
  return createServerClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_PUBLISHABLE_KEY!,
    {
      cookieOptions: {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
      },
      cookies: {
        getAll: () => jar.getAll(),
        setAll(values) {
          try {
            values.forEach(({ name, value, options }) =>
              jar.set(name, value, options),
            );
          } catch {
            /* Proxy refreshes cookies during server rendering. */
          }
        },
      },
    },
  );
}
export async function requireUser() {
  if (!authConfigured()) redirect("/login");
  const client = await portalClient();
  const {
    data: { user },
    error,
  } = await client.auth.getUser();
  if (error || !user || !user.email_confirmed_at) redirect("/login");
  return { client, user };
}
export async function requireAdmin() {
  const result = await requireUser();
  const { data, error } = await result.client.rpc("is_portal_admin");
  if (error || data !== true) redirect("/min-gaard?notice=admin");
  return result;
}
export async function requireFarm(id: string) {
  const result = await requireUser();
  const { data, error } = await result.client.rpc("can_manage_farm", {
    p_farm_id: id,
  });
  if (error || data !== true) redirect("/min-gaard?notice=access");
  return result;
}
