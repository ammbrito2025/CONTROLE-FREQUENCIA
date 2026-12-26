import { useEffect, useState } from "react";
import { Loader2, Pencil, Plus, Search } from "lucide-react";
import { api } from "../api";
import { Modal } from "../components/Modal";
import type { PPL } from "../types";

export function PPLsPage() {
  const [ppls, setPpls] = useState<PPL[]>([]);
  const [busca, setBusca] = useState("");
  const [somenteAtivos, setSomenteAtivos] = useState(false);

  const [modalAberto, setModalAberto] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [prontuario, setProntuario] = useState("");
  const [nome, setNome] = useState("");
  const [alojamento, setAlojamento] = useState("");
  const [informacao, setInformacao] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [salvando, setSalvando] = useState(false);

  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function carregar() {
    setCarregando(true);
    try {
      const lista = await api.listarPPLs(busca, somenteAtivos);
      setPpls(lista);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao carregar PPLs.");
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, [somenteAtivos]);

  function abrirNovo() {
    setErro("");
    setEditId(null);
    setProntuario("");
    setNome("");
    setAlojamento("");
    setInformacao("");
    setObservacoes("");
    setModalAberto(true);
  }

  function abrirEditar(p: PPL) {
    setErro("");
    setEditId(p.id);
    setProntuario(p.prontuario);
    setNome(p.nome);
    setAlojamento(p.alojamento ?? "");
    setInformacao(p.informacao ?? "");
    setObservacoes(p.observacoes ?? "");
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
        await api.editarPPL(editId, { prontuario, nome, alojamento, informacao, observacoes });
        setSucesso("PPL atualizado com sucesso.");
      } else {
        await api.cadastrarPPL({ prontuario, nome, alojamento, informacao, observacoes });
        setSucesso("PPL cadastrado com sucesso.");
      }
      setModalAberto(false);
      await carregar();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao salvar PPL.");
    } finally {
      setSalvando(false);
    }
  }

  async function handleStatus(ppl: PPL) {
    setErro("");
    setSucesso("");
    try {
      await api.alterarStatusPPL(ppl.id, !ppl.ativo);
      setSucesso(`PPL "${ppl.nome}" ${ppl.ativo ? "inativado" : "ativado"}.`);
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
            PPLs Cadastrados ({ppls.length})
          </h3>
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <input
              placeholder="Buscar por nome ou prontuário..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && carregar()}
              style={{ minWidth: 230 }}
            />
            <button type="button" className="btn btn-secondary" onClick={carregar}>
              <Search size={15} />
              Buscar
            </button>
            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 14 }}>
              <input
                type="checkbox"
                checked={somenteAtivos}
                onChange={(e) => setSomenteAtivos(e.target.checked)}
              />
              Somente ativos
            </label>
            <button type="button" className="btn btn-primary" onClick={abrirNovo}>
              <Plus size={16} />
              Novo PPL
            </button>
          </div>
        </div>

        {carregando ? (
          <p>Carregando...</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Prontuário</th>
                  <th>Nome</th>
                  <th>Alojamento</th>
                  <th>Observações</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {ppls.map((p) => (
                  <tr key={p.id}>
                    <td>{p.prontuario}</td>
                    <td>{p.nome}</td>
                    <td>{p.alojamento || "-"}</td>
                    <td>{p.observacoes || "-"}</td>
                    <td>
                      <span className={`badge ${p.ativo ? "badge-green" : "badge-red"}`}>
                        {p.ativo ? "Ativo" : "Inativo"}
                      </span>
                    </td>
                    <td style={{ display: "flex", gap: 8 }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => abrirEditar(p)}
                      >
                        <Pencil size={13} />
                        Editar
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm ${p.ativo ? "btn-danger" : "btn-success"}`}
                        onClick={() => handleStatus(p)}
                      >
                        {p.ativo ? "Inativar" : "Ativar"}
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
          title={editId ? "Editar PPL" : "Cadastrar Novo PPL"}
          onClose={() => !salvando && setModalAberto(false)}
          maxWidth={520}
        >
          <form
            onSubmit={handleSalvar}
            style={{ display: "flex", flexDirection: "column", gap: 12 }}
          >
            <div className="form-row">
              <div className="field" style={{ maxWidth: 170 }}>
                <label>Prontuário</label>
                <input
                  value={prontuario}
                  onChange={(e) => setProntuario(e.target.value)}
                  autoFocus
                  required
                />
              </div>
              <div className="field" style={{ maxWidth: 160 }}>
                <label>Alojamento</label>
                <input
                  value={alojamento}
                  onChange={(e) => setAlojamento(e.target.value)}
                  placeholder="Ex.: A, B, C..."
                />
              </div>
            </div>

            <div className="field">
              <label>Nome completo</label>
              <input value={nome} onChange={(e) => setNome(e.target.value)} required />
            </div>

            <div className="field">
              <label>Informação (Folha Diária)</label>
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  value={informacao}
                  onChange={(e) => setInformacao(e.target.value)}
                  placeholder="Opcional — exibido na coluna Informação"
                />
                {informacao && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setInformacao("")}
                  >
                    Remover
                  </button>
                )}
              </div>
            </div>

            <div className="field">
              <label>Observações</label>
              <input
                value={observacoes}
                onChange={(e) => setObservacoes(e.target.value)}
                placeholder="Opcional"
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
                  "Salvar Alterações"
                ) : (
                  "Cadastrar PPL"
                )}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
