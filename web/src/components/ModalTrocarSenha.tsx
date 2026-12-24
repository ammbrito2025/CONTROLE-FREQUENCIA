import { useState } from "react";
import { KeyRound, Loader2, ShieldAlert } from "lucide-react";
import { api, setToken } from "../api";
import type { UsuarioSessao } from "../types";
import { validarSenhaForte } from "../utils/security";

interface Props {
  obrigatoria: boolean;
  onConcluido: (user: UsuarioSessao) => void;
  onCancelar?: () => void;
}

export function ModalTrocarSenha({ obrigatoria, onConcluido, onCancelar }: Props) {
  const [senhaAtual, setSenhaAtual] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (salvando) return;
    setErro("");

    const erroForca = validarSenhaForte(novaSenha);
    if (erroForca) {
      setErro(erroForca);
      return;
    }

    if (novaSenha !== confirmar) {
      setErro("As senhas não conferem.");
      return;
    }

    setSalvando(true);
    try {
      const res = await api.trocarSenha({
        senhaAtual: obrigatoria ? undefined : senhaAtual,
        novaSenha,
      });
      setToken(res.token);
      onConcluido(res.user);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao alterar senha.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="modal-backdrop">
      <div className="modal-card" style={{ maxWidth: 460 }}>
        <div className="modal-header">
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <KeyRound size={19} color="var(--navy-800)" />
            <h3 className="modal-title">
              {obrigatoria ? "Criar Senha Pessoal" : "Alterar Minha Senha"}
            </h3>
          </div>
        </div>

        {obrigatoria && (
          <div
            style={{
              background: "#eff6ff",
              border: "1px solid #bfdbfe",
              color: "#1e3a8a",
              borderRadius: 8,
              padding: "10px 12px",
              fontSize: 13,
              lineHeight: 1.45,
              marginBottom: 14,
              display: "flex",
              gap: 8,
              alignItems: "flex-start",
            }}
          >
            <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              Este é seu <strong>primeiro acesso</strong> (ou sua senha foi redefinida).
              Crie uma <strong>senha própria</strong> com no mínimo{" "}
              <strong>8 caracteres</strong>, contendo <strong>letras e números</strong>.
            </span>
          </div>
        )}

        {erro && <div className="alert alert-error">{erro}</div>}

        <form
          onSubmit={handleSubmit}
          style={{ display: "flex", flexDirection: "column", gap: 12 }}
        >
          {!obrigatoria && (
            <div className="field">
              <label>Senha atual</label>
              <input
                type="password"
                value={senhaAtual}
                onChange={(e) => setSenhaAtual(e.target.value)}
                required
              />
            </div>
          )}

          <div className="field">
            <label>Nova senha (mín. 8 caracteres, letras e números)</label>
            <input
              type="password"
              value={novaSenha}
              onChange={(e) => setNovaSenha(e.target.value)}
              maxLength={128}
              autoFocus
              required
            />
          </div>

          <div className="field">
            <label>Confirmar nova senha</label>
            <input
              type="password"
              value={confirmar}
              onChange={(e) => setConfirmar(e.target.value)}
              maxLength={128}
              required
            />
          </div>

          <div className="modal-actions">
            {!obrigatoria && onCancelar && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={onCancelar}
                disabled={salvando}
              >
                Cancelar
              </button>
            )}
            <button type="submit" className="btn btn-primary" disabled={salvando}>
              {salvando ? (
                <>
                  <Loader2 size={16} className="spin" />
                  Salvando...
                </>
              ) : (
                "Salvar Nova Senha"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
