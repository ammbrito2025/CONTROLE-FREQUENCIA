import { useEffect, useState } from "react";
import { Loader2, Lock, Pencil } from "lucide-react";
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
  const [editandoIds, setEditandoIds] = useState<number[]>([]);
  const [confirmarEdicaoPpl, setConfirmarEdicaoPpl] = useState<FrequenciaPPLRow | null>(null);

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
      setEditandoIds([]);
      setConfirmarEdicaoPpl(null);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao carregar frequência.");
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    if (setorId && dataRef) carregarPPLs();
  }, [setorId, dataRef]);

  function estaBloqueado(linha: FrequenciaPPLRow) {
    return linha.ja_registrado && !editandoIds.includes(linha.ppl_id);
  }

  function atualizarLinha(pplId: number, patch: Partial<FrequenciaPPLRow>) {
    setLinhas((prev) =>
      prev.map((l) => {
        if (l.ppl_id !== pplId) return l;
        if (estaBloqueado(l)) return l;
        return { ...l, ...patch };
      })
    );
  }

  function marcarTodos(status: StatusFrequencia) {
    setLinhas((prev) =>
      prev.map((l) => (estaBloqueado(l) ? l : { ...l, status }))
    );
  }

  function confirmarDesbloqueio() {
    if (!confirmarEdicaoPpl) return;
    const id = confirmarEdicaoPpl.ppl_id;
    setEditandoIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setConfirmarEdicaoPpl(null);
  }

  function cancelarEdicaoLinha(pplId: number) {
    setEditandoIds((prev) => prev.filter((id) => id !== pplId));
    carregarPPLs();
  }

  async function handleSalvar() {
    const linhasParaSalvar = linhas.filter((l) => !estaBloqueado(l));
    if (linhasParaSalvar.length === 0) {
      setErro("Nenhuma frequência pendente ou liberada para edição.");
      return;
    }
    setErro("");
    setSucesso("");
    setSalvando(true);
    try {
      await api.registrarFrequenciasLote({
        data: dataRef,
        registros: linhasParaSalvar.map((l) => ({
          pplId: l.ppl_id,
          implantacaoId: l.implantacao_id,
          status: l.status ?? "Presente",
          observacao: l.observacao ?? "",
        })),
      });
      await carregarPPLs();
      setSucesso("Frequências salvas com sucesso!");
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao salvar frequências.");
    } finally {
      setSalvando(false);
    }
  }

  const temPendenteOuEditando = linhas.some((l) => !estaBloqueado(l));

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
          {linhas.length > 0 && temPendenteOuEditando && (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => marcarTodos("Presente")}
              >
                Marcar pendentes como Presente
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => marcarTodos("DSR")}
              >
                Marcar pendentes como DSR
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
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {linhas.map((l) => {
                    const bloqueado = estaBloqueado(l);
                    const emEdicao = l.ja_registrado && !bloqueado;
                    return (
                      <tr
                        key={l.ppl_id}
                        style={emEdicao ? { background: "#fffbeb" } : undefined}
                      >
                        <td>{l.prontuario}</td>
                        <td>{l.nome}</td>
                        <td>
                          <select
                            value={l.status ?? "Presente"}
                            disabled={bloqueado}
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
                            disabled={bloqueado}
                            onChange={(e) =>
                              atualizarLinha(l.ppl_id, { observacao: e.target.value })
                            }
                            placeholder="Opcional"
                            style={{ width: "100%" }}
                          />
                        </td>
                        <td>
                          {bloqueado ? (
                            <span className="badge badge-green">
                              <Lock size={11} style={{ marginRight: 4, verticalAlign: "middle" }} />
                              Registrado
                            </span>
                          ) : emEdicao ? (
                            <span className="badge badge-blue">Em edição</span>
                          ) : (
                            <span className="badge badge-amber">Pendente</span>
                          )}
                        </td>
                        <td>
                          {bloqueado ? (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => setConfirmarEdicaoPpl(l)}
                            >
                              <Pencil size={13} />
                              Editar Frequência
                            </button>
                          ) : emEdicao ? (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => cancelarEdicaoLinha(l.ppl_id)}
                            >
                              Cancelar
                            </button>
                          ) : (
                            <span style={{ fontSize: 12, color: "var(--muted)" }}>—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div style={{ marginTop: 16, display: "flex", justifyContent: "flex-end" }}>
              <button
                className="btn btn-primary"
                onClick={handleSalvar}
                disabled={salvando || !temPendenteOuEditando}
              >
                {salvando ? (
                  <>
                    <Loader2 size={16} className="spin" />
                    Salvando...
                  </>
                ) : (
                  "Salvar Frequências"
                )}
              </button>
            </div>
          </>
        )}
      </div>

      {confirmarEdicaoPpl && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
            zIndex: 1000,
          }}
        >
          <div className="card" style={{ maxWidth: 460, width: "100%", marginBottom: 0 }}>
            <h3 className="card-title">Confirmar Edição de Frequência</h3>
            <p style={{ fontSize: 14, lineHeight: 1.5, margin: "0 0 16px" }}>
              A frequência de <strong>{confirmarEdicaoPpl.nome}</strong> (Prontuário:{" "}
              <strong>{confirmarEdicaoPpl.prontuario}</strong>) já foi salva como{" "}
              <strong>{confirmarEdicaoPpl.status}</strong>.
              <br />
              <br />
              Deseja liberar este registro para alteração?
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setConfirmarEdicaoPpl(null)}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={confirmarDesbloqueio}
              >
                Confirmar Edição
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
