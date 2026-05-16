"use client"

import { useState, useRef } from "react"
import { useRouter } from "next/navigation"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { createClient } from "@/lib/supabase/client"
import type { PostFormato, PostObjetivo } from "@/lib/types"

const STAGES = [
  "Head de marketing analisando briefing...",
  "Copywriter escrevendo...",
  "Gerando imagem e validando compliance...",
]

export default function NovoPostPage() {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [tema, setTema] = useState("")
  const [formato, setFormato] = useState<PostFormato>("feed_unico")
  const [objetivo, setObjetivo] = useState<PostObjetivo>("conexao_emocional")
  const [oferta, setOferta] = useState("")
  const [notas, setNotas] = useState("")
  const [referenceFile, setReferenceFile] = useState<File | null>(null)

  const [loading, setLoading] = useState(false)
  const [stage, setStage] = useState(0)
  const [error, setError] = useState("")

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError("")
    setStage(0)

    const t1 = setTimeout(() => setStage(1), 8000)
    const t2 = setTimeout(() => setStage(2), 20000)

    try {
      let imagemReferenciaUrl: string | undefined

      if (referenceFile) {
        const supabase = createClient()
        const ext = referenceFile.name.split(".").pop()
        const filename = `references/${Date.now()}.${ext}`
        const { data, error: uploadErr } = await supabase.storage
          .from("post-images")
          .upload(filename, referenceFile, { upsert: true })

        if (!uploadErr && data) {
          const { data: { publicUrl } } = supabase.storage
            .from("post-images")
            .getPublicUrl(filename)
          imagemReferenciaUrl = publicUrl
        }
      }

      const res = await fetch("/api/posts/gerar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tema,
          formato,
          objetivo,
          oferta: oferta || undefined,
          notas: notas || undefined,
          imagem_referencia_url: imagemReferenciaUrl,
        }),
      })

      clearTimeout(t1)
      clearTimeout(t2)

      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? "Erro ao gerar post")

      router.push(`/posts/${data.postId}`)
    } catch (err) {
      clearTimeout(t1)
      clearTimeout(t2)
      setError(err instanceof Error ? err.message : "Erro desconhecido")
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-57px)] flex flex-col items-center justify-center px-4">
        <div className="text-center max-w-sm">
          <div className="w-10 h-10 mx-auto mb-8 relative">
            <div className="w-10 h-10 rounded-full border-2 border-[#E5E5E2] border-t-[#D4A5A5] animate-spin" />
          </div>
          <div className="space-y-3">
            {STAGES.map((s, i) => (
              <div
                key={s}
                className={`text-sm transition-all duration-700 flex items-start gap-2 ${
                  i < stage
                    ? "text-[#D4A5A5]"
                    : i === stage
                    ? "text-[#0A0A0A]"
                    : "text-[#E5E5E2]"
                }`}
              >
                <span className="flex-shrink-0 mt-0.5 w-4 text-right">
                  {i < stage ? "✓" : i === stage ? "→" : "·"}
                </span>
                <span className={i < stage ? "line-through" : ""}>{s}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto px-6 py-10">
      <div className="mb-8">
        <h1 className="font-heading text-3xl text-[#0A0A0A]">Novo post</h1>
        <p className="text-sm text-[#737373] mt-1">
          Preencha o briefing — os agentes cuidam do resto
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="space-y-2">
          <Label className="text-xs uppercase tracking-wider text-[#737373]">
            Tema <span className="text-[#D4A5A5]">*</span>
          </Label>
          <Textarea
            value={tema}
            onChange={(e) => setTema(e.target.value)}
            placeholder="Ex: Harmonização facial para noivas — abordando o medo de ficar 'artificial' e como o resultado pode ser natural e sofisticado"
            required
            rows={3}
            className="border-[#E5E5E2] focus-visible:ring-[#D4A5A5] rounded-xl resize-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label className="text-xs uppercase tracking-wider text-[#737373]">
              Formato
            </Label>
            <Select
              value={formato}
              onValueChange={(v) => setFormato(v as PostFormato)}
            >
              <SelectTrigger className="border-[#E5E5E2] rounded-xl h-10 focus:ring-[#D4A5A5]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="feed_unico">Feed único</SelectItem>
                <SelectItem value="carrossel">Carrossel</SelectItem>
                <SelectItem value="reels_caption">Reels caption</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label className="text-xs uppercase tracking-wider text-[#737373]">
              Objetivo
            </Label>
            <Select
              value={objetivo}
              onValueChange={(v) => setObjetivo(v as PostObjetivo)}
            >
              <SelectTrigger className="border-[#E5E5E2] rounded-xl h-10 focus:ring-[#D4A5A5]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="conexao_emocional">Conexão emocional</SelectItem>
                <SelectItem value="educacao">Educação</SelectItem>
                <SelectItem value="autoridade">Autoridade</SelectItem>
                <SelectItem value="conversao">Conversão</SelectItem>
                <SelectItem value="bastidores">Bastidores</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label className="text-xs uppercase tracking-wider text-[#737373]">
            Oferta{" "}
            <span className="normal-case font-normal text-[#737373]">
              (opcional)
            </span>
          </Label>
          <Input
            value={oferta}
            onChange={(e) => setOferta(e.target.value)}
            placeholder="Ex: Consulta de avaliação gratuita — vagas limitadas"
            className="border-[#E5E5E2] focus-visible:ring-[#D4A5A5] rounded-xl"
          />
        </div>

        <div className="space-y-2">
          <Label className="text-xs uppercase tracking-wider text-[#737373]">
            Notas livres{" "}
            <span className="normal-case font-normal text-[#737373]">
              (opcional)
            </span>
          </Label>
          <Textarea
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            placeholder="Tom desejado, referências, coisas a evitar..."
            rows={2}
            className="border-[#E5E5E2] focus-visible:ring-[#D4A5A5] rounded-xl resize-none"
          />
        </div>

        <div className="space-y-2">
          <Label className="text-xs uppercase tracking-wider text-[#737373]">
            Imagem de referência{" "}
            <span className="normal-case font-normal text-[#737373]">
              (opcional)
            </span>
          </Label>
          <div
            className="border border-dashed border-[#E5E5E2] rounded-xl p-6 text-center cursor-pointer hover:border-[#D4A5A5] transition-colors"
            onClick={() => fileInputRef.current?.click()}
          >
            {referenceFile ? (
              <div className="flex items-center justify-center gap-2">
                <span className="text-sm text-[#0A0A0A]">
                  {referenceFile.name}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    setReferenceFile(null)
                  }}
                  className="text-xs text-[#737373] hover:text-destructive"
                >
                  ✕
                </button>
              </div>
            ) : (
              <>
                <p className="text-sm text-[#737373]">
                  Clique para selecionar uma imagem
                </p>
                <p className="text-xs text-[#737373] mt-1">PNG, JPG até 5MB</p>
              </>
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => setReferenceFile(e.target.files?.[0] ?? null)}
          />
        </div>

        {error && <p className="text-sm text-destructive">{error}</p>}

        <div className="pt-2">
          <Button
            type="submit"
            disabled={!tema.trim()}
            className="w-full h-11 rounded-xl bg-[#0A0A0A] hover:bg-[#1a1a1a] text-white font-normal text-sm"
          >
            Gerar copy
          </Button>
          <p className="text-center text-xs text-[#737373] mt-3">
            Processo leva ~30 segundos
          </p>
        </div>
      </form>
    </div>
  )
}
