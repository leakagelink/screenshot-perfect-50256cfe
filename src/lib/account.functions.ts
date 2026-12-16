import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// Deletes the signed-in member's own account: uploaded files, profile (which cascades to their
// videos, posts, likes, comments and follows) and finally the sign-in record.
export const deleteMyAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const userId = context.userId;

    for (const folder of ["videos", "thumbnails", "images", "avatars", "covers"]) {
      const { data: files } = await supabaseAdmin.storage.from("media").list(`${userId}/${folder}`, { limit: 1000 });
      const paths = (files ?? []).map((file) => `${userId}/${folder}/${file.name}`);
      if (paths.length > 0) await supabaseAdmin.storage.from("media").remove(paths);
    }

    const profile = await supabaseAdmin.from("profiles").delete().eq("id", userId);
    if (profile.error) {
      console.error("deleteMyAccount: profile", profile.error.message);
      return { ok: false as const, error: "We couldn't delete your account. Please try again." };
    }
    const auth = await supabaseAdmin.auth.admin.deleteUser(userId);
    if (auth.error) {
      console.error("deleteMyAccount: auth", auth.error.message);
      return { ok: false as const, error: "Your content was removed, but the sign-in record could not be deleted." };
    }
    return { ok: true as const };
  });
