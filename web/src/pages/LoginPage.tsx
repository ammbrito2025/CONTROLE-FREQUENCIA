import { useState } from "react";
import { Loader2, Lock, ShieldCheck, User } from "lucide-react";
import { api, setToken } from "../api";
import type { UsuarioSessao } from "../types";
import { sanitizarTextoSeguro, validarLoginSeguro } from "../utils/security";

interface Props {
  existeUsuario: boolean;
  avisoInatividade?: string | null;
  onSuccess: (user: UsuarioSessao) => void;
}

export function LoginPage({ existeUsuario, avisoInatividade, onSuccess }: Props) {
  const [nome, setNome] = useState("");
  const [login, setLogin] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErro("");

    const checkLogin = validarLoginSeguro(login);
    if (!checkLogin.valido) {
      setErro(checkLogin.erro ?? "Login inválido.");
      return;
    }

    if (!senha || senha.length > 128) {
      setErro("Senha inválida.");
      return;
    }

    setCarregando(true);
    try {
      if (!existeUsuario) {
        const nomeLimpo = sanitizarTextoSeguro(nome);
        if (nomeLimpo.length < 3) {
          throw new Error("Informe um nome válido (mínimo 3 caracteres).");
        }
        if (senha !== confirmarSenha) {
          throw new Error("As senhas não conferem.");
        }
        const res = await api.primeiroAcesso({
          nome: nomeLimpo,
          login: checkLogin.limpo,
          senha,
        });
        setToken(res.token);
        onSuccess(res.user);
      } else {
        const res = await api.login({ login: checkLogin.limpo, senha });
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
      <main className="login-main">
        <div className="login-shell">
          <section className="login-brand-panel">
            <img
              src="/logo-policia-penal-pr.png"
              alt="Brasão Polícia Penal do Paraná"
              className="login-logo"
            />
            <span className="login-brand-badge">Polícia Penal · PR</span>
            <h1 style={{ margin: 0, fontSize: 21, letterSpacing: 0.5, lineHeight: 1.3 }}>
              CONTROLE DE FREQUÊNCIA
            </h1>
            <p
              style={{
                margin: "8px 0 0",
                fontSize: 13.5,
                color: "#cbd5e1",
                lineHeight: 1.5,
              }}
            >
              Unidade de Progressão de Ponta Grossa
              <br />
              <span style={{ fontSize: 12, color: "#94a3b8" }}>PEPG-UP · Gestão de Canteiros</span>
            </p>
          </section>

          <section className="login-card">
            <div style={{ marginBottom: 20 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  color: "var(--navy-800)",
                  fontSize: 12,
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: 0.6,
                  marginBottom: 6,
                }}
              >
                <ShieldCheck size={16} />
                Acesso Institucional
              </div>
              <h2 style={{ margin: 0, fontSize: 20, color: "#0f172a" }}>
                {existeUsuario ? "Entrar no Sistema" : "Primeiro Acesso"}
              </h2>
              <p style={{ margin: "4px 0 0", color: "var(--muted)", fontSize: 13.5 }}>
                {existeUsuario
                  ? "Informe seu login e senha de servidor."
                  : "Cadastre o primeiro administrador do sistema."}
              </p>
            </div>

            {avisoInatividade && !erro && (
              <div
                className="alert"
                style={{
                  background: "#fef3c7",
                  color: "#92400e",
                  border: "1px solid #fde68a",
                }}
              >
                {avisoInatividade}
              </div>
            )}
            {erro && <div className="alert alert-error">{erro}</div>}

            <form
              onSubmit={handleSubmit}
              style={{ display: "flex", flexDirection: "column", gap: 14 }}
            >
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
                <label style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <User size={14} />
                  Login
                </label>
                <input
                  value={login}
                  onChange={(e) => setLogin(e.target.value)}
                  placeholder="Digite seu login"
                  maxLength={50}
                  autoComplete="username"
                  autoFocus
                  required
                />
              </div>

              <div className="field">
                <label style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <Lock size={14} />
                  Senha
                </label>
                <input
                  type="password"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="Digite sua senha"
                  maxLength={128}
                  autoComplete={existeUsuario ? "current-password" : "new-password"}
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
                style={{
                  width: "100%",
                  marginTop: 6,
                  padding: "11px 16px",
                  background: "#0f2942",
                }}
              >
                {carregando ? (
                  <>
                    <Loader2 size={16} className="spin" />
                    Autenticando...
                  </>
                ) : existeUsuario ? (
                  "Entrar"
                ) : (
                  "Cadastrar Administrador e Entrar"
                )}
              </button>
            </form>
          </section>
        </div>
      </main>
    </div>
  );
}
