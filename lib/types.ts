export type PostStatus =
  | "rascunho"
  | "aguardando_aprovacao"
  | "aprovado"
  | "publicado"
  | "bloqueado"

export type PostFormato = "feed_unico" | "carrossel" | "reels_caption"

export type PostObjetivo =
  | "conexao_emocional"
  | "educacao"
  | "autoridade"
  | "conversao"
  | "bastidores"

export interface BriefingInput {
  tema: string
  formato: PostFormato
  objetivo: PostObjetivo
  oferta?: string
  notas?: string
  imagem_referencia_url?: string
}

export interface Slide {
  numero: number
  texto: string
}

export interface CopyOutput {
  entendimento?: string
  hook_principal: string
  hooks_alternativos: string[]
  caption: string
  cta: string
  hashtags: string[]
  slides?: Slide[]
  observacoes?: string
  bloqueio?: string
}

export type EstrategiaVisualAbordagem = "dalle" | "humano" | "foto_propria"

export interface EstrategiaVisual {
  abordagem: EstrategiaVisualAbordagem
  justificativa: string
  prompt_dalle?: string
  briefing_humano?: string
}

export interface Post {
  id: string
  user_id: string
  status: PostStatus
  briefing_input: BriefingInput | null
  entendimento: string | null
  copy_output: CopyOutput | null
  estrategia_visual: EstrategiaVisual | null
  imagem_url: string | null
  user_feedback: string | null
  created_at: string
  updated_at: string
}
