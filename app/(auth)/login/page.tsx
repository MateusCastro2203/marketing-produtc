"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

type Mode = "login" | "signup"

export default function LoginPage() {
  const router = useRouter()
  const [mode, setMode] = useState<Mode>("login")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError("")

    const supabase = createClient()

    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) {
        setError(error.message)
        setLoading(false)
        return
      }
      router.push("/")
      router.refresh()
    } else {
      const { error } = await supabase.auth.signUp({ email, password })
      if (error) {
        setError(error.message)
        setLoading(false)
        return
      }
      setError("")
      setMode("login")
      setPassword("")
      setLoading(false)
      // Show success hint — user can now log in (if email confirmation is off)
      setError("Conta criada! Faça login agora.")
    }
  }

  function toggleMode() {
    setMode(mode === "login" ? "signup" : "login")
    setError("")
    setPassword("")
  }

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4"
      style={{ background: "#FAFAF8" }}
    >
      <div className="w-full max-w-sm">
        <div className="text-center mb-10">
          <div className="flex items-center justify-center gap-1.5 mb-4">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#D4A5A5]" />
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#D4A5A5]" />
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#D4A5A5]" />
          </div>
          <h1 className="font-heading text-4xl text-[#0A0A0A]">Harmonizy</h1>
          <p className="text-sm text-[#737373] mt-2">
            Copies premium para harmonização facial
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label className="text-xs uppercase tracking-wider text-[#737373]">
              Email
            </Label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="sua@clinica.com"
              required
              className="h-11 border-[#E5E5E2] focus-visible:ring-[#D4A5A5] rounded-xl"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-xs uppercase tracking-wider text-[#737373]">
              Senha
            </Label>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              minLength={6}
              className="h-11 border-[#E5E5E2] focus-visible:ring-[#D4A5A5] rounded-xl"
            />
          </div>

          {error && (
            <p
              className={`text-sm ${
                error.startsWith("Conta criada")
                  ? "text-emerald-600"
                  : "text-destructive"
              }`}
            >
              {error}
            </p>
          )}

          <Button
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-xl bg-[#0A0A0A] hover:bg-[#1a1a1a] text-white font-normal text-sm"
          >
            {loading
              ? "Aguarde..."
              : mode === "login"
              ? "Entrar"
              : "Criar conta"}
          </Button>

          <p className="text-center text-xs text-[#737373]">
            {mode === "login" ? "Não tem conta?" : "Já tem conta?"}{" "}
            <button
              type="button"
              onClick={toggleMode}
              className="underline underline-offset-4 hover:text-[#0A0A0A] transition-colors"
            >
              {mode === "login" ? "Criar conta" : "Entrar"}
            </button>
          </p>
        </form>
      </div>
    </div>
  )
}
