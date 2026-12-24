import { useEffect, useState } from "react";
import { KeyRound, Loader2, Pencil, UserPlus } from "lucide-react";
import { api } from "../api";
import { Modal } from "../components/Modal";
import type { PerfilUsuario, UsuarioItem, UsuarioSessao } from "../types";
import { validarSenhaForte } from "../utils/security";

interface Props {
  usuarioLogado: UsuarioSessao;
}

export function UsuariosPage({ usuarioLogado }: Props) {
  const [usuarios, setUsuarios] = useState<UsuarioItem[]>([]);
  const [carregando, setCarregando] = useState(false);

  const [modalFormAberto, setModalFormAberto] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [nome, setNome] = useState("");
  const [login, setLogin] = useState("");
  const [senha, setSenha] = useState("");
  const [perfil, setPerfil] = useState<PerfilUsuario>("Servidor");
  const [salvando, setSalvando] = useState(false);

  const [resetUsuario, setResetUsuario] = useState<UsuarioItem | null>(null);
  const [novaSenha, setNovaSenha] = useState("");
  const [salvandoSenha, setSalvandoSenha] = useState(false);

  const [erro, setErro] = useState("");
  const [erroModal, setErroModal] = useState("");
  const [sucesso, setSucesso] = useState("");

  async function carregar() {
    setCarregando(true);
    try {
      const lista = await api.listarUsuarios();
      setUsuarios(lista);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao carregar usuários.");
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  function abrirNovo() {
    setErro("");
    setErroModal("");
    setEditId(null);
    setNome("");
    setLogin("");
    setSenha("");
    setPerfil("Servidor");
    setModalFormAberto(true);
  }

  function abrirEditar(u: UsuarioItem) {
    setErro("");
    setErroModal("");
    setEditId(u.id);
    setNome(u.nome);
    setLogin(u.login);
    setSenha("");
    setPerfil(u.perfil);
    setModalFormAberto(true);
  }

  async function handleSalvar(e: React.FormEvent) {
    e.preventDefault();
    if (salvando) return;
    setErro("");
    setErroModal("");
    setSucesso("");
    if (!editId) {
      const erroSenha = validarSenhaForte(senha);
      if (erroSenha) {
        setErroModal(erroSenha);
        return;
      }
    }
    setSalvando(true);
    try {
      if (editId) {
        await api.atualizarUsuario(editId, { nome, login, perfil });
        setSucesso("Usuário atualizado com sucesso.");
      } else {
        await api.cadastrarUsuario({ nome, login, senha, perfil });
        setSucesso("Usuário cadastrado com sucesso.");
      }
      setModalFormAberto(false);
      await carregar();
    } catch (err) {
      setErroModal(err instanceof Error ? err.message : "Erro ao salvar usuário.");
    } finally {
      setSalvando(false);
    }
  }

  async function handleStatus(u: UsuarioItem) {
    setErro("");
    setSucesso("");
    try {
      await api.alterarStatusUsuario(u.id, !u.ativo);
      setSucesso(`Usuário "${u.nome}" ${u.ativo ? "inativado" : "ativado"}.`);
      await carregar();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao alterar status.");
    }
  }

  async function handleResetSenha(e: React.FormEvent) {
    e.preventDefault();
    if (!resetUsuario || salvandoSenha) return;
    setErro("");
    setErroModal("");
    setSucesso("");
    const erroSenha = validarSenhaForte(novaSenha);
    if (erroSenha) {
      setErroModal(erroSenha);
      return;
    }
    setSalvandoSenha(true);
    try {
      await api.redefinirSenhaUsuario(resetUsuario.id, novaSenha);
      setSucesso(`Senha de "${resetUsuario.nome}" redefinida com sucesso.`);
      setResetUsuario(null);
      setNovaSenha("");
    } catch (err) {
      setErroModal(err instanceof Error ? err.message : "Erro ao redefinir senha.");
    } finally {
      setSalvandoSenha(false);
    }
  }

  return (
    <div>
      {erro && <div className="alert alert-error">{erro}</div>}
      {sucesso && <div className="alert alert-success">{sucesso}</div>}

      <div className="card">
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 12,
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 16,
          }}
        >
          <h3 className="card-title" style={{ margin: 0 }}>
            Usuários do Sistema ({usuarios.length})
          </h3>
          <button type="button" className="btn btn-primary" onClick={abrirNovo}>
            <UserPlus size={16} />
            Novo Usuário
          </button>
        </div>

        {carregando ? (
          <p>Carregando...</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Login</th>
                  <th>Perfil</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {usuarios.map((u) => (
                  <tr key={u.id}>
                    <td>{u.nome}</td>
                    <td>{u.login}</td>
                    <td>
                      <span
                        className={`badge ${
                          u.perfil === "Administrador" ? "badge-blue" : "badge-amber"
                        }`}
                      >
                        {u.perfil}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${u.ativo ? "badge-green" : "badge-red"}`}>
                        {u.ativo ? "Ativo" : "Inativo"}
                      </span>
                      {u.trocar_senha && (
                        <span
                          className="badge badge-amber"
                          style={{ marginLeft: 6 }}
                          title="Usuário precisará criar senha própria ao entrar"
                        >
                          1º Acesso
                        </span>
                      )}
                    </td>
                    <td style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => abrirEditar(u)}
                      >
                        <Pencil size={13} />
                        Editar
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          setErro("");
                          setErroModal("");
                          setResetUsuario(u);
                          setNovaSenha("");
                        }}
                      >
                        <KeyRound size={13} />
                        Redefinir Senha
                      </button>
                      {u.id !== usuarioLogado.id && (
                        <button
                          type="button"
                          className={`btn btn-sm ${u.ativo ? "btn-danger" : "btn-success"}`}
                          onClick={() => handleStatus(u)}
                        >
                          {u.ativo ? "Inativar" : "Ativar"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalFormAberto && (
        <Modal
          title={editId ? "Editar Usuário" : "Novo Usuário"}
          onClose={() => !salvando && setModalFormAberto(false)}
          maxWidth={480}
          closeOnBackdrop={false}
        >
          {erroModal && <div className="alert alert-error">{erroModal}</div>}
          <form
            onSubmit={handleSalvar}
            style={{ display: "flex", flexDirection: "column", gap: 12 }}
          >
            <div className="field">
              <label>Nome completo</label>
              <input
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                autoFocus
                required
              />
            </div>

            <div className="field">
              <label>Login</label>
              <input value={login} onChange={(e) => setLogin(e.target.value)} required />
            </div>

            {!editId && (
              <div className="field">
                <label>Senha inicial (mín. 8 caracteres, letras e números)</label>
                <input
                  type="password"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  maxLength={128}
                  required
                />
              </div>
            )}

            <div className="field">
              <label>Perfil</label>
              <select
                value={perfil}
                onChange={(e) => setPerfil(e.target.value as PerfilUsuario)}
              >
                <option value="Servidor">Servidor</option>
                <option value="Administrador">Administrador</option>
              </select>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setModalFormAberto(false)}
                disabled={salvando}
              >
                Cancelar
              </button>
              <button type="submit" className="btn btn-primary" disabled={salvando}>
                {salvando ? (
                  <>
                    <Loader2 size={16} className="spin" />
                    Salvando...
                  </>
                ) : editId ? (
                  "Salvar Alterações"
                ) : (
                  "Cadastrar Usuário"
                )}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {resetUsuario && (
        <Modal
          title="Redefinir Senha"
          onClose={() => !salvandoSenha && setResetUsuario(null)}
          maxWidth={440}
          closeOnBackdrop={false}
        >
          {erroModal && <div className="alert alert-error">{erroModal}</div>}
          <p style={{ fontSize: 13.5, color: "var(--muted)", marginTop: 0 }}>
            Usuário: <strong>{resetUsuario.nome}</strong> ({resetUsuario.login})
          </p>
          <form onSubmit={handleResetSenha}>
            <div className="field">
              <label>Nova senha temporária (mín. 8 caracteres, letras e números)</label>
              <input
                type="password"
                value={novaSenha}
                onChange={(e) => setNovaSenha(e.target.value)}
                maxLength={128}
                autoFocus
                required
              />
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setResetUsuario(null);
                  setNovaSenha("");
                }}
                disabled={salvandoSenha}
              >
                Cancelar
              </button>
              <button type="submit" className="btn btn-primary" disabled={salvandoSenha}>
                {salvandoSenha ? (
                  <>
                    <Loader2 size={16} className="spin" />
                    Salvando...
                  </>
                ) : (
                  "Confirmar Nova Senha"
                )}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
