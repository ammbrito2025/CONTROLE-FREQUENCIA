import { useEffect, useState } from "react";
import { api } from "../api";
import type { PerfilUsuario, UsuarioItem, UsuarioSessao } from "../types";

interface Props {
  usuarioLogado: UsuarioSessao;
}

export function UsuariosPage({ usuarioLogado }: Props) {
  const [usuarios, setUsuarios] = useState<UsuarioItem[]>([]);
  const [editId, setEditId] = useState<number | null>(null);
  const [nome, setNome] = useState("");
  const [login, setLogin] = useState("");
  const [senha, setSenha] = useState("");
  const [perfil, setPerfil] = useState<PerfilUsuario>("Servidor");

  const [resetId, setResetId] = useState<number | null>(null);
  const [novaSenha, setNovaSenha] = useState("");

  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");

  async function carregar() {
    try {
      const lista = await api.listarUsuarios();
      setUsuarios(lista);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao carregar usuários.");
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  function limpar() {
    setEditId(null);
    setNome("");
    setLogin("");
    setSenha("");
    setPerfil("Servidor");
  }

  async function handleSalvar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setSucesso("");
    try {
      if (editId) {
        await api.atualizarUsuario(editId, { nome, login, perfil });
        setSucesso("Usuário atualizado com sucesso.");
      } else {
        await api.cadastrarUsuario({ nome, login, senha, perfil });
        setSucesso("Usuário cadastrado com sucesso.");
      }
      limpar();
      await carregar();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao salvar usuário.");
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
    if (!resetId) return;
    setErro("");
    setSucesso("");
    try {
      await api.redefinirSenhaUsuario(resetId, novaSenha);
      setSucesso("Senha redefinida com sucesso.");
      setResetId(null);
      setNovaSenha("");
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao redefinir senha.");
    }
  }

  return (
    <div>
      {erro && <div className="alert alert-error">{erro}</div>}
      {sucesso && <div className="alert alert-success">{sucesso}</div>}

      <div className="card">
        <h3 className="card-title">{editId ? "Editar Usuário" : "Cadastrar Usuário"}</h3>
        <form onSubmit={handleSalvar} className="form-row">
          <div className="field">
            <label>Nome</label>
            <input value={nome} onChange={(e) => setNome(e.target.value)} required />
          </div>
          <div className="field">
            <label>Login</label>
            <input value={login} onChange={(e) => setLogin(e.target.value)} required />
          </div>
          {!editId && (
            <div className="field">
              <label>Senha inicial</label>
              <input
                type="password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                required
              />
            </div>
          )}
          <div className="field" style={{ maxWidth: 180 }}>
            <label>Perfil</label>
            <select
              value={perfil}
              onChange={(e) => setPerfil(e.target.value as PerfilUsuario)}
            >
              <option value="Servidor">Servidor</option>
              <option value="Administrador">Administrador</option>
            </select>
          </div>
          <button type="submit" className="btn btn-primary">
            {editId ? "Salvar" : "Cadastrar"}
          </button>
          {editId && (
            <button type="button" className="btn btn-secondary" onClick={limpar}>
              Cancelar
            </button>
          )}
        </form>
      </div>

      {resetId && (
        <div className="card">
          <h3 className="card-title">Redefinir Senha (Usuário #{resetId})</h3>
          <form onSubmit={handleResetSenha} className="form-row">
            <div className="field">
              <label>Nova senha</label>
              <input
                type="password"
                value={novaSenha}
                onChange={(e) => setNovaSenha(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary">
              Confirmar Nova Senha
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setResetId(null);
                setNovaSenha("");
              }}
            >
              Cancelar
            </button>
          </form>
        </div>
      )}

      <div className="card">
        <h3 className="card-title">Usuários do Sistema</h3>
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
                  </td>
                  <td style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        setEditId(u.id);
                        setNome(u.nome);
                        setLogin(u.login);
                        setPerfil(u.perfil);
                      }}
                    >
                      Editar
                    </button>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        setResetId(u.id);
                        setNovaSenha("");
                      }}
                    >
                      Redefinir Senha
                    </button>
                    {u.id !== usuarioLogado.id && (
                      <button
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
      </div>
    </div>
  );
}
