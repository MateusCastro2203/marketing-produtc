import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import BrandEditor from "./BrandEditor"

export default async function MarcaPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect("/login")

  const { data } = await supabase
    .from("brand_context")
    .select("content_md")
    .eq("user_id", user.id)
    .single()

  return (
    <BrandEditor
      initialContent={data?.content_md ?? ""}
      userId={user.id}
    />
  )
}
