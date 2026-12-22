import { useEffect, useState } from "react";
import { api } from "../api";
import type { FrequenciaPPLRow, Setor, StatusFrequencia } from "../types";

function todayISO() {
  const now = new Date(Date.now() - 3 * 60 * 60 * 1000);
  return now.toISOString().slice(0, 10);
}

const STATUS_OPCOES: StatusFrequencia[] = [
  "Presente",
  "Falta justificada",
  "Falta injustificada",
  "DSR",
];

export function FrequenciaPage() {
  const [setores, setSetores] = useState<Setor[]>([]);
  const [setorId, setSetorId] = useState<number>(0);
  const [dataRef, setDataRef] = useState<string>(todayISO());
  const [linhas, setLinhas] = useState<FrequenciaPPLRow[]>([]);

  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    api
      .listarSetores(true)
      .then((s) => {
        setSetores(s);
        if (s.length > 0) setSetorId(s[0].id);
      })
      .catch((err) => setErro(err instanceof Error ? err.message : "Erro ao carregar setores."));
  }, []);

  async function carregarPPLs() {
    if (!setorId || !dataRef) return;
    setErro("");
    setSucesso("");
    setCarregando(true);
    try {
      const data = await api.listarFrequenciasSetor(setorId, dataRef);
      setLinhas(
        data.map((r) => ({
          ...r,
          status: r.status ?? "Presente",
        }))
      );
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao carregar frequência.");
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    if (setorId && dataRef) carregarPPLs();
  }, [setorId, dataRef]);

  function atualizarLinha(pplId: number, patch: Partial<FrequenciaPPLRow>) {
    setLinhas((prev) =>
      prev.map((l) => (l.ppl_id === pplId ? { ...l, ...patch } : l))
    );
  }

  function marcarTodos(status: StatusFrequencia) {
    setLinhas((prev) => prev.map((l) => ({ ...l, status })));
  }

  async function handleSalvar() {
    if (linhas.length === 0) return;
    setErro("");
    setSucesso("");
    setSalvando(true);
    try {
      await api.registrarFrequenciasLote({
        data: dataRef,
        registros: linhas.map((l) => ({
          pplId: l.ppl_id,
          implantacaoId: l.implantacao_id,
          status: l.status ?? "Presente",
          observacao: l.observacao ?? "",
        })),
      });
      setSucesso("Frequências salvas com sucesso!");
      await carregarPPLs();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao salvar frequências.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div>
      {erro && <div className="alert alert-error">{erro}</div>}
      {sucesso && <div className="alert alert-success">{sucesso}</div>}

      <div className="card">
        <h3 className="card-title">Lançamento de Frequência Diária</h3>
        <div className="form-row">
          <div className="field">
            <label>Empresa / Canteiro</label>
            <select
              value={setorId}
              onChange={(e) => setSetorId(Number(e.target.value))}
            >
              {setores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nome}
                </option>
              ))}
            </select>
          </div>
          <div className="field" style={{ maxWidth: 200 }}>
            <label>Data</label>
            <input
              type="date"
              value={dataRef}
              onChange={(e) => setDataRef(e.target.value)}
            />
          </div>
          <button className="btn btn-secondary" onClick={carregarPPLs}>
            Atualizar Lista
          </button>
        </div>
      </div>

      <div className="card">
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 10,
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 14,
          }}
        >
          <h3 className="card-title" style={{ margin: 0 }}>
            PPLs Implantados na Data ({linhas.length})
          </h3>
          {linhas.length > 0 && (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => marcarTodos("Presente")}
              >
                Marcar todos Presente
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => marcarTodos("DSR")}
              >
                Marcar todos DSR
              </button>
            </div>
          )}
        </div>

        {carregando ? (
          <p>Carregando...</p>
        ) : linhas.length === 0 ? (
          <p style={{ color: "var(--muted)" }}>
            Nenhum PPL implantado nesta empresa/canteiro para a data selecionada.
          </p>
        ) : (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Prontuário</th>
                    <th>Nome do PPL</th>
                    <th>Status</th>
                    <th>Observação</th>
                    <th>Situação</th>
                  </tr>
                </thead>
                <tbody>
                  {linhas.map((l) => (
                    <tr key={l.ppl_id}>
                      <td>{l.prontuario}</td>
                      <td>{l.nome}</td>
                      <td>
                        <select
                          value={l.status ?? "Presente"}
                          onChange={(e) =>
                            atualizarLinha(l.ppl_id, {
                              status: e.target.value as StatusFrequencia,
                            })
                          }
                        >
                          {STATUS_OPCOES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <input
                          value={l.observacao}
                          onChange={(e) =>
                            atualizarLinha(l.ppl_id, { observacao: e.target.value })
                          }
                          placeholder="Opcional"
                          style={{ width: "100%" }}
                        />
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            l.ja_registrado ? "badge-green" : "badge-amber"
                          }`}
                        >
                          {l.ja_registrado ? "Registrado" : "Pendente"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ marginTop: 16, display: "flex", justifyContent: "flex-end" }}>
              <button
                className="btn btn-primary"
                onClick={handleSalvar}
                disabled={salvando}
              >
                {salvando ? "Salvando..." : "Salvar Frequências"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
