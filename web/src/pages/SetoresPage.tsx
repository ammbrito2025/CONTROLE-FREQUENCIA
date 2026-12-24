import { useEffect, useState } from "react";
import { Building2, Loader2, Pencil } from "lucide-react";
import { api } from "../api";
import { Modal } from "../components/Modal";
import type { Setor } from "../types";

export function SetoresPage() {
  const [setores, setSetores] = useState<Setor[]>([]);
  const [modalAberto, setModalAberto] = useState(false);
  const [nome, setNome] = useState("");
  const [editId, setEditId] = useState<number | null>(null);
  const [salvando, setSalvando] = useState(false);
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

  function abrirNovo() {
    setErro("");
    setEditId(null);
    setNome("");
    setModalAberto(true);
  }

  function abrirEditar(s: Setor) {
    setErro("");
    setEditId(s.id);
    setNome(s.nome);
    setModalAberto(true);
  }

  async function handleSalvar(e: React.FormEvent) {
    e.preventDefault();
    if (salvando) return;
    setErro("");
    setSucesso("");
    setSalvando(true);
    try {
      if (editId) {
        await api.editarSetor(editId, nome);
        setSucesso("Empresa/canteiro atualizado com sucesso.");
      } else {
        await api.adicionarSetor(nome);
        setSucesso("Empresa/canteiro cadastrado com sucesso.");
      }
      setModalAberto(false);
      await carregar();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao salvar.");
    } finally {
      setSalvando(false);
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
            Empresas / Canteiros Cadastrados ({setores.length})
          </h3>
          <button type="button" className="btn btn-primary" onClick={abrirNovo}>
            <Building2 size={16} />
            Nova Empresa / Canteiro
          </button>
        </div>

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
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => abrirEditar(s)}
                      >
                        <Pencil size={13} />
                        Editar
                      </button>
                      <button
                        type="button"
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

      {modalAberto && (
        <Modal
          title={editId ? "Editar Empresa / Canteiro" : "Nova Empresa / Canteiro"}
          onClose={() => !salvando && setModalAberto(false)}
          maxWidth={460}
        >
          <form onSubmit={handleSalvar}>
            <div className="field">
              <label>Nome da Empresa / Canteiro</label>
              <input
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex.: Haiar Transportes"
                autoFocus
                required
              />
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setModalAberto(false)}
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
                  "Salvar Alteração"
                ) : (
                  "Cadastrar"
                )}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
