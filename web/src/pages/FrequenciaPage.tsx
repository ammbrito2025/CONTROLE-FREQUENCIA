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

  const [selecionadoPplId, setSelecionadoPplId] = useState<number | null>(null);
  const [modalEditarAberto, setModalEditarAberto] = useState(false);
  const [editStatus, setEditStatus] = useState<StatusFrequencia>("Presente");
  const [editObs, setEditObs] = useState("");
  const [confirmouAlteracao, setConfirmouAlteracao] = useState(false);

  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [salvandoEdicao, setSalvandoEdicao] = useState(false);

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
      setSelecionadoPplId(null);
      setModalEditarAberto(false);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao carregar frequência.");
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    if (setorId && dataRef) carregarPPLs();
  }, [setorId, dataRef]);

  function atualizarLinhaPendente(pplId: number, patch: Partial<FrequenciaPPLRow>) {
    setLinhas((prev) =>
      prev.map((l) => {
        if (l.ppl_id !== pplId || l.ja_registrado) return l;
        return { ...l, ...patch };
      })
    );
  }

  function marcarTodosPendentes(status: StatusFrequencia) {
    setLinhas((prev) =>
      prev.map((l) => (l.ja_registrado ? l : { ...l, status }))
    );
  }

  async function handleSalvar() {
    const pendentes = linhas.filter((l) => !l.ja_registrado);
    if (pendentes.length === 0) {
      setErro("Não existem frequências pendentes para salvar.");
      return;
    }
    setErro("");
    setSucesso("");
    setSalvando(true);
    try {
      await api.registrarFrequenciasLote({
        data: dataRef,
        registros: pendentes.map((l) => ({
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

  function abrirModalEditar() {
    setErro("");
    setSucesso("");
    const alvo = linhas.find((l) => l.ppl_id === selecionadoPplId);
    if (!alvo) {
      setErro("Selecione um PPL na tabela para editar a frequência.");
      return;
    }
    if (!alvo.ja_registrado) {
      setErro("Este PPL ainda não possui frequência salva. Altere diretamente na tabela e clique em Salvar Frequências.");
      return;
    }
    setEditStatus(alvo.status ?? "Presente");
    setEditObs(alvo.observacao ?? "");
    setConfirmouAlteracao(false);
    setModalEditarAberto(true);
  }

  async function handleConfirmarEdicao(e: React.FormEvent) {
    e.preventDefault();
    const alvo = linhas.find((l) => l.ppl_id === selecionadoPplId);
    if (!alvo || !confirmouAlteracao) return;

    setErro("");
    setSucesso("");
    setSalvandoEdicao(true);
    try {
      await api.corrigirFrequencia({
        pplId: alvo.ppl_id,
        data: dataRef,
        status: editStatus,
        observacao: editObs,
      });
      await carregarPPLs();
      setSucesso(`Frequência de ${alvo.nome} alterada com sucesso!`);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao editar frequência.");
    } finally {
      setSalvandoEdicao(false);
    }
  }

  const pendentesCount = linhas.filter((l) => !l.ja_registrado).length;
  const registradosCount = linhas.filter((l) => l.ja_registrado).length;
  const pplSelecionado = linhas.find((l) => l.ppl_id === selecionadoPplId) ?? null;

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
          {linhas.length > 0 && pendentesCount > 0 && (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => marcarTodosPendentes("Presente")}
              >
                Marcar pendentes como Presente
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => marcarTodosPendentes("DSR")}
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
                    <th style={{ width: 38 }}>Sel.</th>
                    <th>Prontuário</th>
                    <th>Nome do PPL</th>
                    <th>Status</th>
                    <th>Observação</th>
                    <th>Situação</th>
                  </tr>
                </thead>
                <tbody>
                  {linhas.map((l) => {
                    const selecionado = l.ppl_id === selecionadoPplId;
                    return (
                      <tr
                        key={l.ppl_id}
                        onClick={() => setSelecionadoPplId(l.ppl_id)}
                        style={{
                          cursor: "pointer",
                          background: selecionado ? "#eff6ff" : undefined,
                        }}
                      >
                        <td>
                          <input
                            type="radio"
                            name="pplSelecionadoFreq"
                            checked={selecionado}
                            onChange={() => setSelecionadoPplId(l.ppl_id)}
                          />
                        </td>
                        <td>{l.prontuario}</td>
                        <td>{l.nome}</td>
                        <td>
                          <select
                            value={l.status ?? "Presente"}
                            disabled={l.ja_registrado}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) =>
                              atualizarLinhaPendente(l.ppl_id, {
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
                            disabled={l.ja_registrado}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) =>
                              atualizarLinhaPendente(l.ppl_id, {
                                observacao: e.target.value,
                              })
                            }
                            placeholder="Opcional"
                            style={{ width: "100%" }}
                          />
                        </td>
                        <td>
                          {l.ja_registrado ? (
                            <span className="badge badge-green">
                              <Lock
                                size={11}
                                style={{ marginRight: 4, verticalAlign: "middle" }}
                              />
                              Registrado
                            </span>
                          ) : (
                            <span className="badge badge-amber">Pendente</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div
              style={{
                marginTop: 16,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 12,
              }}
            >
              <button
                type="button"
                className="btn btn-secondary"
                onClick={abrirModalEditar}
                disabled={registradosCount === 0}
                title="Selecione um PPL com frequência já registrada para editar"
              >
                <Pencil size={16} />
                Editar Frequência
              </button>

              <button
                type="button"
                className="btn btn-primary"
                onClick={handleSalvar}
                disabled={salvando || pendentesCount === 0}
              >
                {salvando ? (
                  <>
                    <Loader2 size={16} className="spin" />
                    Salvando...
                  </>
                ) : (
                  `Salvar Frequências (${pendentesCount} pendente${
                    pendentesCount === 1 ? "" : "s"
                  })`
                )}
              </button>
            </div>
          </>
        )}
      </div>

      {modalEditarAberto && pplSelecionado && (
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
          <div className="card" style={{ maxWidth: 480, width: "100%", marginBottom: 0 }}>
            <h3 className="card-title">Editar Frequência Salva</h3>
            <p style={{ fontSize: 13, color: "var(--muted)", marginTop: 0 }}>
              PPL: <strong>{pplSelecionado.nome}</strong> (Prontuário:{" "}
              <strong>{pplSelecionado.prontuario}</strong>)
              <br />
              Data: <strong>{dataRef}</strong> | Status atual:{" "}
              <strong>{pplSelecionado.status}</strong>
            </p>

            <form
              onSubmit={handleConfirmarEdicao}
              style={{ display: "flex", flexDirection: "column", gap: 12 }}
            >
              <div className="field">
                <label>Novo Status</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as StatusFrequencia)}
                >
                  {STATUS_OPCOES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label>Observação</label>
                <input
                  value={editObs}
                  onChange={(e) => setEditObs(e.target.value)}
                  placeholder="Informe o motivo ou observação"
                />
              </div>

              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  fontSize: 13,
                  background: "#fffbeb",
                  border: "1px solid #fde68a",
                  padding: "8px 10px",
                  borderRadius: 6,
                  cursor: "pointer",
                }}
              >
                <input
                  type="checkbox"
                  checked={confirmouAlteracao}
                  onChange={(e) => setConfirmouAlteracao(e.target.checked)}
                />
                Confirmo que desejo alterar a frequência já registrada deste PPL.
              </label>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 6 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setModalEditarAberto(false)}
                  disabled={salvandoEdicao}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={!confirmouAlteracao || salvandoEdicao}
                >
                  {salvandoEdicao ? (
                    <>
                      <Loader2 size={16} className="spin" />
                      Salvando...
                    </>
                  ) : (
                    "Salvar Alteração"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
