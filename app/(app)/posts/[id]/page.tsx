import { createClient } from "@/lib/supabase/server"
import { notFound, redirect } from "next/navigation"
import PostPageClient from "./PostPageClient"
import type { Post } from "@/lib/types"

export const dynamic = "force-dynamic"

export default async function PostPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect("/login")

  const { data: post } = await supabase
    .from("posts")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .single()

  if (!post) notFound()

  return <PostPageClient key={post.updated_at} post={post as Post} />
}
