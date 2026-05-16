"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { createClient } from "@/lib/supabase/client"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import type { Post, CopyOutput, PostStatus } from "@/lib/types"

const STATUS_LABELS: Record<PostStatus, string> = {
  aguardando_aprovacao: "Aguardando aprovação",
  aprovado: "Aprovado",
  publicado: "Publicado",
  rascunho: "Rascunho",
  bloqueado: "Bloqueado",
}

const STATUS_COLORS: Record<PostStatus, string> = {
  aguardando_aprovacao: "bg-amber-50 text-amber-700 border-amber-200",
  aprovado: "bg-emerald-50 text-emerald-700 border-emerald-200",
  publicado: "bg-sky-50 text-sky-700 border-sky-200",
  rascunho: "bg-gray-50 text-gray-500 border-gray-200",
  bloqueado: "bg-red-50 text-red-600 border-red-200",
}

interface Props {
  post: Post
}

export default function PostPageClient({ post }: Props) {
  const router = useRouter()
  const supabase = createClient()

  const [status, setStatus] = useState<PostStatus>(post.status)
  const [copy, setCopy] = useState<CopyOutput | null>(post.copy_output)
  const [entendimento] = useState(post.entendimento ?? "")
  const [imagemUrl, setImagemUrl] = useState(post.imagem_url)

  const [isEditing, setIsEditing] = useState(false)
  const [editHook, setEditHook] = useState(copy?.hook_principal ?? "")
  const [editCaption, setEditCaption] = useState(copy?.caption ?? "")
  const [editCta, setEditCta] = useState(copy?.cta ?? "")
  const [editHashtags, setEditHashtags] = useState(
    copy?.hashtags?.join(" ") ?? ""
  )

  const [isRefazendoOpen, setIsRefazendoOpen] = useState(false)
  const [feedback, setFeedback] = useState("")
  const [isRefazendo, setIsRefazendo] = useState(false)
  const [isAprovando, setIsAprovando] = useState(false)

  function startEdit() {
    setEditHook(copy?.hook_principal ?? "")
    setEditCaption(copy?.caption ?? "")
    setEditCta(copy?.cta ?? "")
    setEditHashtags(copy?.hashtags?.join(" ") ?? "")
    setIsEditing(true)
  }

  async function saveEdit() {
    if (!copy) return
    const newCopy: CopyOutput = {
      ...copy,
      hook_principal: editHook,
      caption: editCaption,
      cta: editCta,
      hashtags: editHashtags.split(/\s+/).filter(Boolean),
    }

    const { error } = await supabase
      .from("posts")
      .update({ copy_output: newCopy, updated_at: new Date().toISOString() })
      .eq("id", post.id)

    if (error) {
      toast.error("Erro ao salvar")
      return
    }

    setCopy(newCopy)
    setIsEditing(false)
    toast.success("Copy atualizado")
  }

  async function handleAprovar() {
    setIsAprovando(true)
    const res = await fetch(`/api/posts/${post.id}/aprovar`, {
      method: "POST",
    })
    setIsAprovando(false)

    if (!res.ok) {
      toast.error("Erro ao aprovar")
      return
    }

    setStatus("aprovado")
    toast.success("Post aprovado!")
  }

  async function handleRefazer() {
    if (!feedback.trim()) return
    setIsRefazendo(true)

    const res = await fetch(`/api/posts/${post.id}/refazer`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ feedback }),
    })

    const data = await res.json()
    setIsRefazendo(false)

    if (!res.ok) {
      toast.error("Erro ao refazer: " + (data.error ?? ""))
      return
    }

    setIsRefazendoOpen(false)
    setFeedback("")
    toast.success("Nova versão gerada!")
    router.refresh()
  }

  function copyToClipboard(text: string, label: string) {
    navigator.clipboard.writeText(text)
    toast.success(`${label} copiado!`)
  }

  function copyAll() {
    if (!copy) return
    const text = `${copy.hook_principal}\n\n${copy.caption}\n\n${copy.cta}\n\n${copy.hashtags?.join(" ") ?? ""}`
    navigator.clipboard.writeText(text)
    toast.success("Pacote completo copiado!")
  }

  const isAprovado = status === "aprovado" || status === "publicado"

  return (
    <div className="max-w-6xl mx-auto px-6 py-10">
      {/* Header row */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push("/")}
            className="text-sm text-[#737373] hover:text-[#0A0A0A] transition-colors"
          >
            ← Posts
          </button>
          <Badge
            className={`border ${STATUS_COLORS[status]} font-normal text-xs`}
            variant="outline"
          >
            {STATUS_LABELS[status]}
          </Badge>
          {status === "bloqueado" && (
            <span className="text-xs text-red-500">
              Copy bloqueado por compliance
            </span>
          )}
        </div>

        {isAprovado && (
          <Button
            onClick={copyAll}
            variant="outline"
            className="border-[#E5E5E2] text-sm h-9 rounded-xl hover:border-[#D4A5A5]"
          >
            Copiar pacote completo
          </Button>
        )}
      </div>

      {/* Main grid */}
      <div className="grid lg:grid-cols-2 gap-8">
        {/* LEFT: Image */}
        <div>
          <div className="aspect-square rounded-2xl overflow-hidden bg-[#F5F0EF] mb-4">
            {imagemUrl ? (
              <img
                src={imagemUrl}
                alt="Imagem gerada"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-8">
                <span className="text-4xl text-[#D4A5A5]">✦</span>
                <p className="text-sm text-[#737373] text-center">
                  Nenhuma imagem gerada
                </p>
                {post.estrategia_visual && (
                  <div className="mt-4 text-left w-full">
                    <p className="text-xs uppercase tracking-wider text-[#737373] mb-2">
                      {post.estrategia_visual.abordagem === "dalle"
                        ? "Imagem gerada por IA"
                        : post.estrategia_visual.abordagem === "humano"
                        ? "Briefing para designer"
                        : "Foto própria da clínica"}
                    </p>
                    <p className="text-xs text-[#737373] leading-relaxed">
                      {post.estrategia_visual.briefing_humano ??
                        post.estrategia_visual.justificativa}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {imagemUrl && (
            <div className="flex gap-2">
              <a
                href={imagemUrl}
                download
                className="flex-1 text-center text-sm py-2.5 rounded-xl border border-[#E5E5E2] text-[#737373] hover:border-[#D4A5A5] transition-colors"
              >
                Baixar imagem
              </a>
              <button
                onClick={() => toast.info("Regenerar imagem: em breve")}
                className="flex-1 text-sm py-2.5 rounded-xl border border-[#E5E5E2] text-[#737373] hover:border-[#D4A5A5] transition-colors"
              >
                Regenerar imagem
              </button>
            </div>
          )}
        </div>

        {/* RIGHT: Copy */}
        <div className="space-y-5">
          {/* Marketing analysis */}
          {entendimento && (
            <div className="bg-[#FAFAF8] border border-[#E5E5E2] rounded-2xl p-5">
              <p className="text-xs uppercase tracking-wider text-[#737373] mb-3">
                Análise — Head de Marketing
              </p>
              <p className="text-sm text-[#737373] leading-relaxed whitespace-pre-wrap">
                {entendimento}
              </p>
            </div>
          )}

          {copy && (
            <>
              {/* Hook principal */}
              <div>
                <p className="text-xs uppercase tracking-wider text-[#737373] mb-2">
                  Hook principal
                </p>
                {isEditing ? (
                  <Textarea
                    value={editHook}
                    onChange={(e) => setEditHook(e.target.value)}
                    className="border-[#D4A5A5] rounded-xl text-xl font-heading resize-none focus-visible:ring-[#D4A5A5]"
                    rows={2}
                  />
                ) : (
                  <p className="font-heading text-2xl text-[#0A0A0A] leading-snug">
                    {copy.hook_principal}
                  </p>
                )}
              </div>

              {/* Hooks alternativos */}
              {copy.hooks_alternativos?.length > 0 && (
                <Accordion multiple={false}>
                  <AccordionItem value="hooks" className="border-[#E5E5E2]">
                    <AccordionTrigger className="text-xs uppercase tracking-wider text-[#737373] py-2 hover:no-underline">
                      Ver outras opções de hook
                    </AccordionTrigger>
                    <AccordionContent>
                      <div className="space-y-2 pt-2">
                        {copy.hooks_alternativos.map((h, i) => (
                          <div
                            key={i}
                            className="flex items-start gap-2 text-sm text-[#737373] p-3 rounded-xl bg-[#FAFAF8] border border-[#E5E5E2]"
                          >
                            <span className="text-[#D4A5A5] flex-shrink-0">
                              {i + 1}.
                            </span>
                            <span>{h}</span>
                          </div>
                        ))}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              )}

              {/* Caption */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs uppercase tracking-wider text-[#737373]">
                    Caption
                  </p>
                  {!isEditing && (
                    <button
                      onClick={() => copyToClipboard(copy.caption, "Caption")}
                      className="text-xs text-[#737373] hover:text-[#D4A5A5] transition-colors"
                    >
                      Copiar
                    </button>
                  )}
                </div>
                {isEditing ? (
                  <Textarea
                    value={editCaption}
                    onChange={(e) => setEditCaption(e.target.value)}
                    className="border-[#D4A5A5] rounded-xl text-sm resize-none focus-visible:ring-[#D4A5A5]"
                    rows={8}
                  />
                ) : (
                  <div className="bg-white border border-[#E5E5E2] rounded-xl p-4 text-sm text-[#0A0A0A] leading-relaxed whitespace-pre-wrap">
                    {copy.caption}
                  </div>
                )}
              </div>

              {/* CTA */}
              <div>
                <p className="text-xs uppercase tracking-wider text-[#737373] mb-2">
                  Call to action
                </p>
                {isEditing ? (
                  <Textarea
                    value={editCta}
                    onChange={(e) => setEditCta(e.target.value)}
                    className="border-[#D4A5A5] rounded-xl text-sm resize-none focus-visible:ring-[#D4A5A5]"
                    rows={2}
                  />
                ) : (
                  <div className="bg-[#F5F0EF] border border-[#EDD5D5] rounded-xl p-4 text-sm text-[#0A0A0A] font-medium">
                    {copy.cta}
                  </div>
                )}
              </div>

              {/* Hashtags */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs uppercase tracking-wider text-[#737373]">
                    Hashtags
                  </p>
                  {!isEditing && (
                    <button
                      onClick={() =>
                        copyToClipboard(copy.hashtags?.join(" ") ?? "", "Hashtags")
                      }
                      className="text-xs text-[#737373] hover:text-[#D4A5A5] transition-colors"
                    >
                      Copiar
                    </button>
                  )}
                </div>
                {isEditing ? (
                  <Textarea
                    value={editHashtags}
                    onChange={(e) => setEditHashtags(e.target.value)}
                    placeholder="#hashtag1 #hashtag2"
                    className="border-[#D4A5A5] rounded-xl text-sm resize-none focus-visible:ring-[#D4A5A5]"
                    rows={2}
                  />
                ) : (
                  <div className="bg-white border border-[#E5E5E2] rounded-xl p-4 text-sm text-[#737373] leading-relaxed">
                    {copy.hashtags?.join(" ") ?? ""}
                  </div>
                )}
              </div>

              {/* Slides (carrossel) */}
              {copy.slides && copy.slides.length > 0 && (
                <div>
                  <p className="text-xs uppercase tracking-wider text-[#737373] mb-3">
                    Slides do carrossel
                  </p>
                  <div className="space-y-2">
                    {copy.slides.map((slide) => (
                      <div
                        key={slide.numero}
                        className="flex gap-3 bg-white border border-[#E5E5E2] rounded-xl p-4"
                      >
                        <span className="text-xs font-medium text-[#D4A5A5] flex-shrink-0 w-5">
                          {slide.numero}.
                        </span>
                        <p className="text-sm text-[#0A0A0A]">{slide.texto}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {/* Actions */}
          <div className="pt-2 border-t border-[#E5E5E2] space-y-2">
            {isEditing ? (
              <div className="flex gap-2">
                <Button
                  onClick={saveEdit}
                  className="flex-1 h-10 rounded-xl bg-[#0A0A0A] hover:bg-[#1a1a1a] text-white font-normal text-sm"
                >
                  Salvar edições
                </Button>
                <Button
                  onClick={() => setIsEditing(false)}
                  variant="outline"
                  className="flex-1 h-10 rounded-xl border-[#E5E5E2] text-sm"
                >
                  Cancelar
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {!isAprovado && (
                  <Button
                    onClick={handleAprovar}
                    disabled={isAprovando || status === "bloqueado"}
                    className="h-10 rounded-xl bg-[#0A0A0A] hover:bg-[#1a1a1a] text-white font-normal text-sm"
                  >
                    {isAprovando ? "Aprovando..." : "Aprovar"}
                  </Button>
                )}
                <Button
                  onClick={startEdit}
                  variant="outline"
                  className="h-10 rounded-xl border-[#E5E5E2] text-sm hover:border-[#D4A5A5]"
                >
                  Editar manualmente
                </Button>
                <Button
                  onClick={() => setIsRefazendoOpen(true)}
                  variant="outline"
                  className="h-10 rounded-xl border-[#E5E5E2] text-sm hover:border-[#D4A5A5] col-span-2"
                >
                  Pedir nova versão
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Refazer modal */}
      <Dialog open={isRefazendoOpen} onOpenChange={setIsRefazendoOpen}>
        <DialogContent className="rounded-2xl border-[#E5E5E2] max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading font-normal text-xl text-[#0A0A0A]">
              O que você quer mudar?
            </DialogTitle>
          </DialogHeader>
          <Textarea
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="Ex: O hook ficou muito genérico. Quero algo mais específico para noivas com medo de resultados artificiais..."
            rows={5}
            className="border-[#E5E5E2] focus-visible:ring-[#D4A5A5] rounded-xl resize-none text-sm mt-2"
          />
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsRefazendoOpen(false)}
              className="rounded-xl border-[#E5E5E2] text-sm"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleRefazer}
              disabled={!feedback.trim() || isRefazendo}
              className="rounded-xl bg-[#0A0A0A] hover:bg-[#1a1a1a] text-white font-normal text-sm"
            >
              {isRefazendo ? "Gerando nova versão..." : "Refazer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
