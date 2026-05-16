"use client"

import { useState } from "react"
import ReactMarkdown from "react-markdown"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import { createClient } from "@/lib/supabase/client"

interface Props {
  initialContent: string
  userId: string
}

export default function BrandEditor({ initialContent, userId }: Props) {
  const [content, setContent] = useState(initialContent)
  const [saving, setSaving] = useState(false)

  const supabase = createClient()

  async function handleSave() {
    setSaving(true)

    const { error } = await supabase.from("brand_context").upsert(
      {
        user_id: userId,
        content_md: content,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    )

    setSaving(false)

    if (error) {
      toast.error("Erro ao salvar")
      return
    }

    toast.success("Contexto de marca salvo")
  }

  return (
    <div className="flex flex-col" style={{ height: "calc(100vh - 57px)" }}>
      {/* Sticky bar */}
      <div className="sticky top-0 bg-white border-b border-[#E5E5E2] z-10 flex-shrink-0">
        <div className="px-6 py-3 flex items-center justify-between">
          <div>
            <h1 className="font-heading text-xl text-[#0A0A0A]">
              Contexto de marca
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <p className="text-xs text-[#737373] hidden sm:block">
              ⚠ Alterações afetam todos os próximos posts. Posts anteriores não
              são alterados.
            </p>
            <Button
              onClick={handleSave}
              disabled={saving}
              className="h-8 px-4 rounded-lg bg-[#0A0A0A] hover:bg-[#1a1a1a] text-white font-normal text-sm"
            >
              {saving ? "Salvando..." : "Salvar"}
            </Button>
          </div>
        </div>
      </div>

      {/* Mobile warning */}
      <p className="text-xs text-[#737373] sm:hidden px-6 py-2 border-b border-[#E5E5E2] bg-amber-50">
        ⚠ Alterações afetam todos os próximos posts.
      </p>

      {/* Editor + Preview */}
      <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#E5E5E2] overflow-hidden">
        <div className="p-6 flex flex-col overflow-hidden">
          <p className="text-xs uppercase tracking-wider text-[#737373] mb-3 flex-shrink-0">
            Editor (Markdown)
          </p>
          <Textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={`# Nome da Clínica\n\n## Sobre nós\nDescreva a clínica, história, diferenciais\n\n## Público-alvo\nQuem são as pacientes ideais\n\n## Tom de voz\nComo a clínica fala (sofisticado, acolhedor, técnico...)\n\n## Procedimentos principais\nListar os serviços com contexto\n\n## O que evitar\nCoisas que não combinam com a marca`}
            className="flex-1 border-[#E5E5E2] focus-visible:ring-[#D4A5A5] rounded-xl resize-none font-mono text-xs leading-relaxed"
          />
        </div>

        <div className="p-6 overflow-y-auto">
          <p className="text-xs uppercase tracking-wider text-[#737373] mb-3">
            Preview
          </p>
          <div className="prose prose-sm max-w-none [&_h1]:font-heading [&_h1]:font-normal [&_h2]:font-heading [&_h2]:font-normal [&_h3]:font-heading [&_h3]:font-normal [&_h1]:text-[#0A0A0A] [&_h2]:text-[#0A0A0A] [&_p]:text-[#737373] [&_li]:text-[#737373] [&_a]:text-[#D4A5A5]">
            {content ? (
              <ReactMarkdown>{content}</ReactMarkdown>
            ) : (
              <p className="text-[#737373] text-sm italic">
                O preview aparece aqui enquanto você escreve...
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
