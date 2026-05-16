import { createClient } from "@/lib/supabase/server"
import Link from "next/link"
import AppHeader from "@/components/AppHeader"
import { redirect } from "next/navigation"
import type { Post, PostStatus } from "@/lib/types"

const STATUS_ORDER: Record<PostStatus, number> = {
  aguardando_aprovacao: 0,
  aprovado: 1,
  publicado: 2,
  rascunho: 3,
  bloqueado: 4,
}

const STATUS_LABELS: Record<PostStatus, string> = {
  aguardando_aprovacao: "Aguardando aprovação",
  aprovado: "Aprovado",
  publicado: "Publicado",
  rascunho: "Rascunho",
  bloqueado: "Bloqueado",
}

const STATUS_COLORS: Record<PostStatus, string> = {
  aguardando_aprovacao: "bg-amber-50 text-amber-700 border border-amber-200",
  aprovado: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  publicado: "bg-sky-50 text-sky-700 border border-sky-200",
  rascunho: "bg-gray-50 text-gray-500 border border-gray-200",
  bloqueado: "bg-red-50 text-red-600 border border-red-200",
}

const FORMATO_LABELS = {
  feed_unico: "Feed",
  carrossel: "Carrossel",
  reels_caption: "Reels",
} as const

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
  })
}

export default async function DashboardPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect("/login")

  const { data: posts } = await supabase
    .from("posts")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })

  const sortedPosts = ((posts ?? []) as Post[]).sort(
    (a, b) => (STATUS_ORDER[a.status] ?? 99) - (STATUS_ORDER[b.status] ?? 99)
  )

  return (
    <div className="flex flex-col min-h-screen">
      <AppHeader />
      <main className="flex-1 max-w-4xl mx-auto w-full px-6 py-10">
        <div className="flex items-end justify-between mb-10">
          <div>
            <h1 className="font-heading text-3xl text-[#0A0A0A]">Posts</h1>
            <p className="text-sm text-[#737373] mt-1">
              {sortedPosts.length}{" "}
              {sortedPosts.length === 1 ? "post gerado" : "posts gerados"}
            </p>
          </div>
          <Link
            href="/posts/novo"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0A0A0A] text-white text-sm hover:bg-[#1a1a1a] transition-colors"
          >
            <span className="text-[#D4A5A5] text-base leading-none">+</span>
            Novo post
          </Link>
        </div>

        {sortedPosts.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="space-y-2">
            {sortedPosts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

function PostCard({ post }: { post: Post }) {
  const hook = post.copy_output?.hook_principal ?? "Gerando conteúdo..."
  const formato = post.briefing_input?.formato

  return (
    <Link
      href={`/posts/${post.id}`}
      className="flex items-start gap-4 bg-white border border-[#E5E5E2] rounded-2xl p-5 hover:border-[#D4A5A5] hover:shadow-sm transition-all group"
    >
      <div className="w-14 h-14 rounded-xl bg-[#F5F0EF] flex-shrink-0 overflow-hidden">
        {post.imagem_url ? (
          <img src={post.imagem_url} alt="" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <span className="text-[#D4A5A5] text-lg select-none">✦</span>
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-sm text-[#0A0A0A] font-medium line-clamp-2 mb-2.5">
          {hook}
        </p>
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs ${STATUS_COLORS[post.status]}`}>
            {STATUS_LABELS[post.status]}
          </span>
          {formato && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs bg-[#F5F0EF] text-[#737373]">
              {FORMATO_LABELS[formato as keyof typeof FORMATO_LABELS]}
            </span>
          )}
          <span className="text-xs text-[#737373] ml-auto">
            {formatDate(post.created_at)}
          </span>
        </div>
      </div>
    </Link>
  )
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <div className="w-20 h-20 rounded-full bg-[#F5F0EF] flex items-center justify-center mb-6">
        <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
          <path
            d="M14 3L17 9.5H24L18.5 13.5L21 20L14 16L7 20L9.5 13.5L4 9.5H11L14 3Z"
            stroke="#D4A5A5"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <h2 className="font-heading text-2xl text-[#0A0A0A] mb-2">
        Nenhum post ainda
      </h2>
      <p className="text-sm text-[#737373] mb-8 max-w-xs leading-relaxed">
        Crie seu primeiro copy de Instagram. O processo leva cerca de 30
        segundos.
      </p>
      <Link
        href="/posts/novo"
        className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0A0A0A] text-white text-sm hover:bg-[#1a1a1a] transition-colors"
      >
        <span className="text-[#D4A5A5]">+</span>
        Criar primeiro post
      </Link>
    </div>
  )
}
