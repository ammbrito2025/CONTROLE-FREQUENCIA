import { useState } from "react";
import { api, setToken } from "../api";
import type { UsuarioSessao } from "../types";

interface Props {
  existeUsuario: boolean;
  onSuccess: (user: UsuarioSessao) => void;
}

export function LoginPage({ existeUsuario, onSuccess }: Props) {
  const [nome, setNome] = useState("");
  const [login, setLogin] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setCarregando(true);
    try {
      if (!existeUsuario) {
        if (senha !== confirmarSenha) {
          throw new Error("As senhas não conferem.");
        }
        const res = await api.primeiroAcesso({ nome, login, senha });
        setToken(res.token);
        onSuccess(res.user);
      } else {
        const res = await api.login({ login, senha });
        setToken(res.token);
        onSuccess(res.user);
      }
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao autenticar.");
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="login-wrapper">
      <div className="login-card">
        <div style={{ textAlign: "center", marginBottom: 20 }}>
          <h1 style={{ margin: 0, fontSize: 22, color: "var(--navy-900)" }}>
            CONTROLE DE FREQUÊNCIA
          </h1>
          <p style={{ margin: "6px 0 0", color: "var(--muted)", fontSize: 14 }}>
            {existeUsuario
              ? "Acesse com suas credenciais"
              : "Primeiro Acesso — Cadastre o Administrador"}
          </p>
        </div>

        {erro && <div className="alert alert-error">{erro}</div>}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {!existeUsuario && (
            <div className="field">
              <label>Nome completo</label>
              <input
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Nome do administrador"
                required
              />
            </div>
          )}

          <div className="field">
            <label>Login</label>
            <input
              value={login}
              onChange={(e) => setLogin(e.target.value)}
              placeholder="Seu login"
              autoFocus
              required
            />
          </div>

          <div className="field">
            <label>Senha</label>
            <input
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="Sua senha"
              required
            />
          </div>

          {!existeUsuario && (
            <div className="field">
              <label>Confirmar senha</label>
              <input
                type="password"
                value={confirmarSenha}
                onChange={(e) => setConfirmarSenha(e.target.value)}
                placeholder="Repita a senha"
                required
              />
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            disabled={carregando}
            style={{ width: "100%", marginTop: 6, padding: "11px 16px" }}
          >
            {carregando
              ? "Processando..."
              : existeUsuario
              ? "Entrar"
              : "Cadastrar Administrador e Entrar"}
          </button>
        </form>
      </div>
    </div>
  );
}
