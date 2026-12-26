import { useEffect, useState } from "react";
import { Loader2, Lock, Pencil, Users } from "lucide-react";
import { api } from "../api";
import type { FrequenciaPPLRow, Setor, StatusFrequencia } from "../types";
import { formatDateBR, getFeriadoNacional, isWeekendISO, todayISO } from "../utils/date";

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

  const hoje = todayISO();
  const dataFutura = Boolean(dataRef && dataRef > hoje);
  const feriadoNacional = getFeriadoNacional(dataRef);
  const statusPadrao: StatusFrequencia =
    isWeekendISO(dataRef) || Boolean(feriadoNacional) ? "DSR" : "Presente";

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

  const [resumoHome, setResumoHome] = useState<{
    totalAtivos: number;
    totalImplantados: number;
  } | null>(null);

  useEffect(() => {
    Promise.all([api.listarPPLs("", true), api.listarImplantacoesAtivas()])
      .then(([pplsAtivos, implantados]) => {
        setResumoHome({
          totalAtivos: pplsAtivos.length,
          totalImplantados: implantados.length,
        });
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    api
      .listarSetores(true)
      .then((s) => {
        setSetores(s);
      })
      .catch((err) => setErro(err instanceof Error ? err.message : "Erro ao carregar setores."));
  }, []);

  async function carregarPPLs() {
    if (!setorId || !dataRef) return;
    if (dataRef > todayISO()) {
      setLinhas([]);
      setSelecionadoPplId(null);
      setModalEditarAberto(false);
      setSucesso("");
      setErro("Não é permitido atribuir frequência para data futura.");
      return;
    }
    setErro("");
    setSucesso("");
    setCarregando(true);
    try {
      const data = await api.listarFrequenciasSetor(setorId, dataRef);
      setLinhas(
        data.map((r) => ({
          ...r,
          status: r.status ?? statusPadrao,
          observacao:
            !r.ja_registrado && !r.observacao && feriadoNacional
              ? "Feriado"
              : r.observacao ?? "",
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
    if (dataRef > todayISO()) {
      setErro("Não é permitido atribuir frequência para data futura.");
      return;
    }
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
          status: l.status ?? statusPadrao,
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
    setEditStatus(alvo.status ?? statusPadrao);
    setEditObs(alvo.observacao ?? "");
    setConfirmouAlteracao(false);
    setModalEditarAberto(true);
  }

  async function handleConfirmarEdicao(e: React.FormEvent) {
    e.preventDefault();
    if (dataRef > todayISO()) {
      setErro("Não é permitido alterar frequência para data futura.");
      return;
    }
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

  const totalAtivos = resumoHome?.totalAtivos ?? 0;
  const totalImplantados = resumoHome?.totalImplantados ?? 0;
  const totalDisponiveis = Math.max(0, totalAtivos - totalImplantados);
  const pctImplantados = totalAtivos > 0 ? (totalImplantados * 100) / totalAtivos : 0;
  const raio = 52;
  const circunferencia = 2 * Math.PI * raio;
  const dashImplantados = (pctImplantados / 100) * circunferencia;

  return (
    <div>
      {erro && <div className="alert alert-error">{erro}</div>}
      {sucesso && <div className="alert alert-success">{sucesso}</div>}

      {resumoHome && (
        <div className="card">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              marginBottom: 14,
            }}
          >
            <Users size={18} color="var(--navy-800)" />
            <h3 className="card-title" style={{ margin: 0 }}>
              Visão Geral — PPLs Implantados vs. Total Ativo
            </h3>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 28,
              flexWrap: "wrap",
            }}
          >
            <div style={{ position: "relative", width: 136, height: 136, flexShrink: 0 }}>
              <svg width="136" height="136" viewBox="0 0 136 136">
                <circle
                  cx="68"
                  cy="68"
                  r={raio}
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth="16"
                />
                <circle
                  cx="68"
                  cy="68"
                  r={raio}
                  fill="none"
                  stroke="#16a34a"
                  strokeWidth="16"
                  strokeDasharray={`${dashImplantados} ${circunferencia}`}
                  strokeLinecap={pctImplantados > 0 ? "round" : "butt"}
                  transform="rotate(-90 68 68)"
                />
              </svg>
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <strong style={{ fontSize: 20, color: "var(--navy-900)" }}>
                  {pctImplantados.toFixed(1).replace(".", ",")}%
                </strong>
                <span style={{ fontSize: 11, color: "var(--muted)" }}>Implantados</span>
              </div>
            </div>

            <div className="grid-4" style={{ flex: 1, minWidth: 240 }}>
              <div className="stat-card">
                <div className="stat-label">Total PPLs Ativos</div>
                <div className="stat-value">{totalAtivos}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label" style={{ color: "#15803d" }}>
                  Implantados
                </div>
                <div className="stat-value" style={{ color: "#15803d" }}>
                  {totalImplantados}
                </div>
                <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>
                  {pctImplantados.toFixed(1).replace(".", ",")}% do total ativo
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Não Implantados</div>
                <div className="stat-value" style={{ color: "#475569" }}>
                  {totalDisponiveis}
                </div>
                <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>
                  {(100 - pctImplantados).toFixed(1).replace(".", ",")}% disponíveis
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <h3 className="card-title">Lançamento de Frequência Diária</h3>
        <div className="form-row">
          <div className="field">
            <label>Empresa / Canteiro</label>
            <select
              value={setorId || ""}
              onChange={(e) => {
                const novoId = Number(e.target.value);
                setSetorId(novoId);
                if (!novoId) {
                  setLinhas([]);
                  setSelecionadoPplId(null);
                  setModalEditarAberto(false);
                }
              }}
            >
              <option value="">Escolher empresa...</option>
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
              max={hoje}
              onChange={(e) => {
                const novaData = e.target.value;
                if (novaData && novaData > todayISO()) {
                  setErro("Não é permitido atribuir frequência para data futura.");
                  setSucesso("");
                  return;
                }
                setDataRef(novaData);
              }}
            />
          </div>
          <button
            className="btn btn-secondary"
            onClick={carregarPPLs}
            disabled={!setorId || carregando}
          >
            Atualizar Lista
          </button>
        </div>

        {feriadoNacional && (
          <div
            style={{
              marginTop: 12,
              padding: "9px 12px",
              borderRadius: 8,
              background: "#fef3c7",
              border: "1px solid #f59e0b",
              color: "#92400e",
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            Feriado Nacional identificado nesta data: {feriadoNacional} — pendentes
            definidos automaticamente como DSR (Feriado).
          </div>
        )}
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
        ) : !setorId ? (
          <p style={{ color: "var(--muted)" }}>
            Escolha uma empresa / canteiro acima para listar os PPLs e atribuir frequência.
          </p>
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
                            value={l.status ?? statusPadrao}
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
                disabled={salvando || pendentesCount === 0 || dataFutura}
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
              Data: <strong>{formatDateBR(dataRef)}</strong> | Status atual:{" "}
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
