import { useEffect, useState } from "react";
import { api } from "../api";
import type { PPL } from "../types";

export function PPLsPage() {
  const [ppls, setPpls] = useState<PPL[]>([]);
  const [busca, setBusca] = useState("");
  const [somenteAtivos, setSomenteAtivos] = useState(false);

  const [editId, setEditId] = useState<number | null>(null);
  const [prontuario, setProntuario] = useState("");
  const [nome, setNome] = useState("");
  const [alojamento, setAlojamento] = useState("");
  const [observacoes, setObservacoes] = useState("");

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

  function limparForm() {
    setEditId(null);
    setProntuario("");
    setNome("");
    setAlojamento("");
    setObservacoes("");
  }

  async function handleSalvar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setSucesso("");
    try {
      if (editId) {
        await api.editarPPL(editId, { prontuario, nome, alojamento, observacoes });
        setSucesso("PPL atualizado com sucesso.");
      } else {
        await api.cadastrarPPL({ prontuario, nome, alojamento, observacoes });
        setSucesso("PPL cadastrado com sucesso.");
      }
      limparForm();
      await carregar();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao salvar PPL.");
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
        <h3 className="card-title">{editId ? "Editar PPL" : "Cadastrar Novo PPL"}</h3>
        <form onSubmit={handleSalvar}>
          <div className="form-row">
            <div className="field" style={{ maxWidth: 180 }}>
              <label>Prontuário</label>
              <input
                value={prontuario}
                onChange={(e) => setProntuario(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label>Nome completo</label>
              <input
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                required
              />
            </div>
            <div className="field" style={{ maxWidth: 150 }}>
              <label>Alojamento</label>
              <input
                value={alojamento}
                onChange={(e) => setAlojamento(e.target.value)}
              />
            </div>
          </div>
          <div className="form-row" style={{ marginTop: 12 }}>
            <div className="field">
              <label>Observações</label>
              <input
                value={observacoes}
                onChange={(e) => setObservacoes(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary">
              {editId ? "Salvar Alterações" : "Cadastrar PPL"}
            </button>
            {editId && (
              <button type="button" className="btn btn-secondary" onClick={limparForm}>
                Cancelar
              </button>
            )}
          </div>
        </form>
      </div>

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
              style={{ minWidth: 240 }}
            />
            <button className="btn btn-secondary" onClick={carregar}>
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
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          setEditId(p.id);
                          setProntuario(p.prontuario);
                          setNome(p.nome);
                          setAlojamento(p.alojamento ?? "");
                          setObservacoes(p.observacoes ?? "");
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                      >
                        Editar
                      </button>
                      <button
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
    </div>
  );
}
