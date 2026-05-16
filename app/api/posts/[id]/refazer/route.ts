import { NextRequest } from "next/server"
import { z } from "zod"
import { createClient } from "@/lib/supabase/server"
import { executarOrquestrador } from "@/lib/agents/orquestrador"
import { executarCopywriter } from "@/lib/agents/copywriter"
import { executarValidador } from "@/lib/agents/validador"
import { gerarEPersistirImagem } from "@/lib/agents/imagem"

export const maxDuration = 120

const MAX_RETRIES = 2

const bodySchema = z.object({
  feedback: z.string().min(1),
})

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 })

  const body = await request.json()
  const parsed = bodySchema.safeParse(body)
  if (!parsed.success) {
    return Response.json({ error: "bad_request" }, { status: 400 })
  }

  const { data: post } = await supabase
    .from("posts")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .single()

  if (!post) return Response.json({ error: "not_found" }, { status: 404 })

  const { data: brand } = await supabase
    .from("brand_context")
    .select("content_md")
    .eq("user_id", user.id)
    .single()

  if (!brand) {
    return Response.json(
      { error: "contexto_marca_nao_configurado" },
      { status: 400 }
    )
  }

  // Salva iteração atual
  const { count } = await supabase
    .from("post_iterations")
    .select("*", { count: "exact", head: true })
    .eq("post_id", id)

  await supabase.from("post_iterations").insert({
    post_id: id,
    iteration_number: (count ?? 0) + 1,
    copy_output: post.copy_output,
    feedback: parsed.data.feedback,
  })

  try {
    // Re-roda orquestrador com mesmo briefing
    const orqOutput = await executarOrquestrador(post.briefing_input, brand.content_md)

    if (orqOutput.bloqueio) {
      await supabase
        .from("posts")
        .update({
          status: "bloqueado",
          entendimento: orqOutput.bloqueio,
          user_feedback: parsed.data.feedback,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id)
      return Response.json({ postId: id, bloqueio: orqOutput.bloqueio })
    }

    // Copywriter com feedback do usuário + retry do validador
    const copyPromise = (async () => {
      let copyOutput
      let validacao
      let feedbackParaRefazer: string | undefined = parsed.data.feedback
      let tentativas = 0

      while (tentativas <= MAX_RETRIES) {
        copyOutput = await executarCopywriter(
          brand.content_md,
          orqOutput.instrucao_copywriter,
          feedbackParaRefazer
        )

        if (copyOutput.bloqueio) break

        validacao = await executarValidador(copyOutput)

        if (validacao.aprovado) break

        const bloqueantes = validacao.violacoes.filter(
          (v) => v.severidade === "bloqueante"
        )
        if (bloqueantes.length === 0) break

        feedbackParaRefazer = bloqueantes
          .map((v) => `- ${v.regra}: "${v.trecho}" → ${v.sugestao}`)
          .join("\n")
        tentativas++
      }

      return { copyOutput, validacao }
    })()

    const imagemPromise =
      orqOutput.estrategia_visual?.abordagem === "dalle" &&
      orqOutput.estrategia_visual.prompt_dalle
        ? gerarEPersistirImagem(orqOutput.estrategia_visual.prompt_dalle, id)
        : Promise.resolve(post.imagem_url as string | null)

    const [{ copyOutput }, imagemUrl] = await Promise.all([
      copyPromise,
      imagemPromise,
    ])

    const status = copyOutput?.bloqueio ? "bloqueado" : "aguardando_aprovacao"

    await supabase
      .from("posts")
      .update({
        status,
        entendimento: orqOutput.analise_briefing,
        copy_output: copyOutput,
        estrategia_visual: orqOutput.estrategia_visual,
        imagem_url: imagemUrl,
        user_feedback: parsed.data.feedback,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)

    return Response.json({ postId: id })
  } catch (error) {
    console.error("Refazer error:", error)
    return Response.json({ error: "generation_failed" }, { status: 500 })
  }
}
