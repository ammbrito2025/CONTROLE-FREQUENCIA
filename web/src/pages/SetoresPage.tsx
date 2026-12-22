import { useEffect, useState } from "react";
import { api } from "../api";
import type { Setor } from "../types";

export function SetoresPage() {
  const [setores, setSetores] = useState<Setor[]>([]);
  const [nome, setNome] = useState("");
  const [editId, setEditId] = useState<number | null>(null);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function carregar() {
    setCarregando(true);
    try {
      const lista = await api.listarSetores(false);
      setSetores(lista);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao carregar setores.");
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  async function handleSalvar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setSucesso("");
    try {
      if (editId) {
        await api.editarSetor(editId, nome);
        setSucesso("Empresa/canteiro atualizado com sucesso.");
      } else {
        await api.adicionarSetor(nome);
        setSucesso("Empresa/canteiro cadastrado com sucesso.");
      }
      setNome("");
      setEditId(null);
      await carregar();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao salvar.");
    }
  }

  async function handleStatus(setor: Setor) {
    setErro("");
    setSucesso("");
    try {
      await api.alterarStatusSetor(setor.id, !setor.ativo);
      setSucesso(
        `Empresa/canteiro "${setor.nome}" ${setor.ativo ? "inativado" : "ativado"}.`
      );
      await carregar();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao alterar status.");
    }
  }

  return (
    <div>
      {erro && <div className="alert alert-error">{erro}</div>}
      {sucesso && <div className="alert alert-success">{sucesso}</div>}

      <div className="card">
        <h3 className="card-title">
          {editId ? "Editar Empresa / Canteiro" : "Nova Empresa / Canteiro"}
        </h3>
        <form onSubmit={handleSalvar} className="form-row">
          <div className="field">
            <label>Nome da Empresa / Canteiro</label>
            <input
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex.: Haiar Transportes"
              required
            />
          </div>
          <button type="submit" className="btn btn-primary">
            {editId ? "Salvar Alteração" : "Cadastrar"}
          </button>
          {editId && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setEditId(null);
                setNome("");
              }}
            >
              Cancelar
            </button>
          )}
        </form>
      </div>

      <div className="card">
        <h3 className="card-title">Empresas / Canteiros Cadastrados ({setores.length})</h3>
        {carregando ? (
          <p>Carregando...</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nome</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {setores.map((s) => (
                  <tr key={s.id}>
                    <td>{s.id}</td>
                    <td>{s.nome}</td>
                    <td>
                      <span className={`badge ${s.ativo ? "badge-green" : "badge-red"}`}>
                        {s.ativo ? "Ativo" : "Inativo"}
                      </span>
                    </td>
                    <td style={{ display: "flex", gap: 8 }}>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          setEditId(s.id);
                          setNome(s.nome);
                        }}
                      >
                        Editar
                      </button>
                      <button
                        className={`btn btn-sm ${s.ativo ? "btn-danger" : "btn-success"}`}
                        onClick={() => handleStatus(s)}
                      >
                        {s.ativo ? "Inativar" : "Ativar"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
