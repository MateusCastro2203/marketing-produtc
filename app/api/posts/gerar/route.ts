import { createClient } from "@/lib/supabase/server"
import { executarOrquestrador } from "@/lib/agents/orquestrador"
import { executarCopywriter } from "@/lib/agents/copywriter"
import { executarValidador } from "@/lib/agents/validador"
import { gerarEPersistirImagem } from "@/lib/agents/imagem"
import type { BriefingInput } from "@/lib/types"

export const maxDuration = 120

const MAX_RETRIES = 2

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return Response.json({ error: "unauthorized" }, { status: 401 })
  }

  const briefing: BriefingInput = await request.json()

  // 1. Carrega contexto da marca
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

  // 2. Cria post em rascunho
  const { data: post } = await supabase
    .from("posts")
    .insert({ user_id: user.id, status: "rascunho", briefing_input: briefing })
    .select()
    .single()

  if (!post) {
    return Response.json({ error: "failed_to_create_post" }, { status: 500 })
  }

  try {
    // 3. Orquestrador
    const orqOutput = await executarOrquestrador(briefing, brand.content_md)

    if (orqOutput.bloqueio) {
      await supabase
        .from("posts")
        .update({ status: "bloqueado", entendimento: orqOutput.bloqueio })
        .eq("id", post.id)
      return Response.json({ postId: post.id, bloqueio: orqOutput.bloqueio })
    }

    // 4. Copy + validação com retry — em paralelo com imagem
    const copyPromise = (async () => {
      let copyOutput
      let validacao
      let feedbackParaRefazer: string | undefined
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
        ? gerarEPersistirImagem(orqOutput.estrategia_visual.prompt_dalle, post.id)
        : Promise.resolve(null)

    const [{ copyOutput, validacao }, imagemUrl] = await Promise.all([
      copyPromise,
      imagemPromise,
    ])

    // 5. Salva resultado
    const status = copyOutput?.bloqueio ? "bloqueado" : "aguardando_aprovacao"

    await supabase
      .from("posts")
      .update({
        status,
        entendimento: orqOutput.analise_briefing,
        copy_output: copyOutput,
        estrategia_visual: orqOutput.estrategia_visual,
        imagem_url: imagemUrl,
        updated_at: new Date().toISOString(),
      })
      .eq("id", post.id)

    return Response.json({ postId: post.id })
  } catch (error) {
    console.error("Generation error:", error)
    await supabase
      .from("posts")
      .update({ status: "rascunho", updated_at: new Date().toISOString() })
      .eq("id", post.id)
    return Response.json({ error: "generation_failed" }, { status: 500 })
  }
}
