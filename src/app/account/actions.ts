"use server";

import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type SignUpResult = { ok: true } | { ok: false; error: string };

/**
 * Creates a client account on the server, already confirmed, so signing up does not
 * depend on Supabase sending a confirmation email (its built-in mailer refuses many
 * addresses and sends only a few emails an hour). The browser signs in right after.
 */
export async function createAccount(input: { name: string; email: string; password: string; website?: string }): Promise<SignUpResult> {
  // Honeypot: a hidden field people never fill in, but bots do.
  if (input.website) return { ok: false, error: "Something went wrong. Please try again." };

  const name = input.name.trim().slice(0, 120);
  const email = input.email.trim().toLowerCase();
  if (!name) return { ok: false, error: "Enter your full name." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 254) return { ok: false, error: "Enter a valid email address." };
  if (input.password.length < 8) return { ok: false, error: "Choose a password of at least 8 characters." };
  if (input.password.length > 72) return { ok: false, error: "Choose a password of at most 72 characters." };

  const admin = createAdminClient();
  if (!admin) {
    return { ok: false, error: "Sign-up is not set up yet: add SUPABASE_SECRET_KEY to .env and restart the server." };
  }

  const { error } = await admin.auth.admin.createUser({
    email,
    password: input.password,
    email_confirm: true,
    user_metadata: { full_name: name },
  });
  if (error) {
    if (error.code === "email_exists" || error.code === "user_already_exists" || /already/i.test(error.message)) {
      return { ok: false, error: "There's already an account with this email. Sign in instead." };
    }
    if (error.code === "weak_password") return { ok: false, error: "Choose a stronger password." };
    console.error("[sign-up]", error.code, error.message);
    return { ok: false, error: "We could not create the account. Please try again." };
  }
  return { ok: true };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase?.auth.signOut();
  redirect("/");
}
