import { useEffect, useState } from "react";
import { ArrowLeftRight, Loader2 } from "lucide-react";
import { api } from "../api";
import { Modal } from "../components/Modal";
import type { ImplantacaoAtiva, PPLDisponivel, Setor } from "../types";
import { formatDateBR, todayISO } from "../utils/date";

type Modo = "implantar" | "desimplantar";
const MAX_PRONTUARIOS = 20;

export function ImplantacoesPage() {
  const [modo, setModo] = useState<Modo>("implantar");
  const [ativas, setAtivas] = useState<ImplantacaoAtiva[]>([]);
  const [disponiveis, setDisponiveis] = useState<PPLDisponivel[]>([]);
  const [setores, setSetores] = useState<Setor[]>([]);

  const [selecionados, setSelecionados] = useState<number[]>([]);
  const [setorId, setSetorId] = useState<number>(0);
  const [dataRef, setDataRef] = useState<string>(todayISO());
  const [motivo, setMotivo] = useState("");
  const [filtroEmpresa, setFiltroEmpresa] = useState("");

  // Modal de Transferência em Lote
  const [modalTransfAberto, setModalTransfAberto] = useState(false);
  const [empresaOrigem, setEmpresaOrigem] = useState("");
  const [novoSetorId, setNovoSetorId] = useState<number>(0);
  const [dataTransf, setDataTransf] = useState<string>(todayISO());
  const [motivoTransf, setMotivoTransf] = useState("");
  const [selecionadosTransf, setSelecionadosTransf] = useState<number[]>([]);
  const [erroTransf, setErroTransf] = useState("");
  const [processandoTransf, setProcessandoTransf] = useState(false);

  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [processando, setProcessando] = useState(false);

  async function carregar() {
    setCarregando(true);
    try {
      const [a, d, s] = await Promise.all([
        api.listarImplantacoesAtivas(),
        api.listarPPLsDisponiveis(),
        api.listarSetores(true),
      ]);
      setAtivas(a);
      setDisponiveis(d);
      setSetores(s);
      if (s.length > 0 && setorId === 0) setSetorId(s[0].id);
      if (s.length > 0 && novoSetorId === 0) setNovoSetorId(s[0].id);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao carregar dados.");
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  function trocarModo(novo: Modo) {
    setModo(novo);
    setSelecionados([]);
    setMotivo("");
    setErro("");
    setSucesso("");
  }

  function toggleSelecionado(pplId: number) {
    setSelecionados((prev) => {
      if (prev.includes(pplId)) {
        return prev.filter((id) => id !== pplId);
      }
      if (prev.length >= MAX_PRONTUARIOS) {
        setErro(`O limite máximo por operação é de ${MAX_PRONTUARIOS} prontuários.`);
        return prev;
      }
      setErro("");
      return [...prev, pplId];
    });
  }

  async function handleExecutar(e: React.FormEvent) {
    e.preventDefault();
    if (processando) return;
    if (selecionados.length > MAX_PRONTUARIOS) {
      setErro(`O limite máximo por operação é de ${MAX_PRONTUARIOS} prontuários.`);
      return;
    }
    setErro("");
    setSucesso("");
    setProcessando(true);
    try {
      if (modo === "implantar") {
        await api.implantarLote({
          pplIds: selecionados,
          setorId,
          dataInicio: dataRef,
          motivo,
        });
        setSucesso("PPL(s) implantado(s) com sucesso.");
      } else {
        await api.desimplantarLote({
          pplIds: selecionados,
          dataFim: dataRef,
          motivo,
        });
        setSucesso("PPL(s) desimplantado(s) com sucesso.");
      }
      setSelecionados([]);
      setMotivo("");
      await carregar();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro na operação.");
    } finally {
      setProcessando(false);
    }
  }

  function abrirModalTransferencia() {
    setErro("");
    setSucesso("");
    setErroTransf("");
    setSelecionadosTransf([]);
    setMotivoTransf("");
    setDataTransf(todayISO());
    const empresasComAtivos = Array.from(new Set(ativas.map((a) => a.empresa))).sort();
    setEmpresaOrigem(empresasComAtivos[0] ?? "");
    if (setores.length > 0) {
      const destinoDiferente = setores.find((s) => s.nome !== empresasComAtivos[0]);
      setNovoSetorId(destinoDiferente?.id ?? setores[0].id);
    }
    setModalTransfAberto(true);
  }

  function toggleSelecionadoTransf(pplId: number) {
    setSelecionadosTransf((prev) => {
      if (prev.includes(pplId)) {
        return prev.filter((id) => id !== pplId);
      }
      if (prev.length >= MAX_PRONTUARIOS) {
        setErroTransf(`O limite máximo por operação é de ${MAX_PRONTUARIOS} prontuários.`);
        return prev;
      }
      setErroTransf("");
      return [...prev, pplId];
    });
  }

  async function handleConfirmarTransferencia(e: React.FormEvent) {
    e.preventDefault();
    if (processandoTransf) return;
    if (selecionadosTransf.length === 0) {
      setErroTransf("Selecione pelo menos um PPL.");
      return;
    }
    if (selecionadosTransf.length > MAX_PRONTUARIOS) {
      setErroTransf(`O limite máximo por operação é de ${MAX_PRONTUARIOS} prontuários.`);
      return;
    }
    setErroTransf("");
    setProcessandoTransf(true);
    try {
      await api.transferirLote({
        pplIds: selecionadosTransf,
        novoSetorId,
        dataTransferencia: dataTransf,
        motivo: motivoTransf,
      });
      setModalTransfAberto(false);
      setSelecionadosTransf([]);
      setSucesso("PPL(s) transferido(s) com sucesso.");
      await carregar();
    } catch (err) {
      setErroTransf(err instanceof Error ? err.message : "Erro ao transferir PPLs.");
    } finally {
      setProcessandoTransf(false);
    }
  }

  const ativasFiltradas = filtroEmpresa
    ? ativas.filter((a) => a.empresa === filtroEmpresa)
    : ativas;

  const listaSelecao =
    modo === "implantar"
      ? disponiveis.map((d) => ({
          ppl_id: d.id,
          prontuario: d.prontuario,
          nome: d.nome,
          info: "Disponível",
        }))
      : ativasFiltradas.map((a) => ({
          ppl_id: a.ppl_id,
          prontuario: a.prontuario,
          nome: a.ppl_nome,
          info: `${a.empresa} (desde ${formatDateBR(a.data_inicio)})`,
        }));

  const empresasOrigemDisponiveis = Array.from(new Set(ativas.map((a) => a.empresa))).sort();
  const contagemPorEmpresa = ativas.reduce<Record<string, number>>((acc, a) => {
    acc[a.empresa] = (acc[a.empresa] ?? 0) + 1;
    return acc;
  }, {});
  const pplsEmpresaOrigem = empresaOrigem
    ? ativas.filter((a) => a.empresa === empresaOrigem)
    : ativas;
  const destinosDisponiveis = empresaOrigem
    ? setores.filter((s) => s.nome !== empresaOrigem)
    : setores;

  return (
    <div>
      {erro && <div className="alert alert-error">{erro}</div>}
      {sucesso && <div className="alert alert-success">{sucesso}</div>}

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 10,
          marginBottom: 16,
        }}
      >
        <div className="tabs" style={{ marginBottom: 0 }}>
          <button
            type="button"
            className={`tab-btn ${modo === "implantar" ? "active" : ""}`}
            onClick={() => trocarModo("implantar")}
          >
            Implantar PPLs
          </button>
          <button
            type="button"
            className={`tab-btn ${modo === "desimplantar" ? "active" : ""}`}
            onClick={() => trocarModo("desimplantar")}
          >
            Desimplantar PPLs
          </button>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={abrirModalTransferencia}
          disabled={ativas.length === 0}
        >
          <ArrowLeftRight size={16} />
          Transferências
        </button>
      </div>

      <div className="card">
        <h3 className="card-title">
          {modo === "implantar"
            ? "Nova Implantação em Lote"
            : "Desimplantação em Lote"}
        </h3>

        <form onSubmit={handleExecutar}>
          <div className="form-row">
            {modo === "implantar" && (
              <div className="field">
                <label>Empresa / Canteiro</label>
                <select
                  value={setorId}
                  onChange={(e) => setSetorId(Number(e.target.value))}
                  required
                >
                  {setores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nome}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="field" style={{ maxWidth: 200 }}>
              <label>
                {modo === "implantar" ? "Data de Início" : "Data da Desimplantação"}
              </label>
              <input
                type="date"
                value={dataRef}
                onChange={(e) => setDataRef(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label>
                {modo === "desimplantar" ? "Motivo (obrigatório)" : "Motivo / Observação"}
              </label>
              <input
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                required={modo === "desimplantar"}
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={selecionados.length === 0 || processando}
            >
              {processando ? (
                <>
                  <Loader2 size={16} className="spin" />
                  {modo === "implantar" ? "Implantando..." : "Desimplantando..."}
                </>
              ) : (
                `Confirmar (${selecionados.length} selecionado${
                  selecionados.length === 1 ? "" : "s"
                })`
              )}
            </button>
          </div>
        </form>

        <div style={{ marginTop: 18 }}>
          {modo === "desimplantar" && (
            <div style={{ marginBottom: 10, display: "flex", gap: 10, alignItems: "center" }}>
              <label style={{ fontSize: 13, fontWeight: 600 }}>Filtrar empresa atual:</label>
              <select
                value={filtroEmpresa}
                onChange={(e) => {
                  setFiltroEmpresa(e.target.value);
                  setSelecionados([]);
                }}
                style={{ maxWidth: 260 }}
              >
                <option value="">Todas</option>
                {empresasOrigemDisponiveis.map((emp) => (
                  <option key={emp} value={emp}>
                    {emp}
                  </option>
                ))}
              </select>
            </div>
          )}

          {carregando ? (
            <p>Carregando...</p>
          ) : listaSelecao.length === 0 ? (
            <p style={{ color: "var(--muted)" }}>
              Nenhum PPL disponível para esta operação.
            </p>
          ) : (
            <div className="table-wrap" style={{ maxHeight: 340, overflowY: "auto" }}>
              <table>
                <thead>
                  <tr>
                    <th style={{ width: 42 }}>
                      <input
                        type="checkbox"
                        checked={
                          listaSelecao.length > 0 &&
                          selecionados.length === Math.min(listaSelecao.length, MAX_PRONTUARIOS)
                        }
                        onChange={(e) => {
                          if (!e.target.checked) {
                            setSelecionados([]);
                            setErro("");
                            return;
                          }
                          if (listaSelecao.length > MAX_PRONTUARIOS) {
                            setErro(
                              `O limite máximo por operação é de ${MAX_PRONTUARIOS} prontuários. Foram selecionados os 20 primeiros.`
                            );
                            setSelecionados(
                              listaSelecao.slice(0, MAX_PRONTUARIOS).map((i) => i.ppl_id)
                            );
                          } else {
                            setErro("");
                            setSelecionados(listaSelecao.map((i) => i.ppl_id));
                          }
                        }}
                      />
                    </th>
                    <th>Prontuário</th>
                    <th>Nome</th>
                    <th>Situação</th>
                  </tr>
                </thead>
                <tbody>
                  {listaSelecao.map((item) => (
                    <tr key={item.ppl_id}>
                      <td>
                        <input
                          type="checkbox"
                          checked={selecionados.includes(item.ppl_id)}
                          onChange={() => toggleSelecionado(item.ppl_id)}
                        />
                      </td>
                      <td>{item.prontuario}</td>
                      <td>{item.nome}</td>
                      <td>{item.info}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <h3 className="card-title">Implantações Ativas ({ativas.length})</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Prontuário</th>
                <th>PPL</th>
                <th>Empresa / Canteiro</th>
                <th>Data Início</th>
                <th>Motivo</th>
              </tr>
            </thead>
            <tbody>
              {ativas.map((a) => (
                <tr key={a.implantacao_id}>
                  <td>{a.prontuario}</td>
                  <td>{a.ppl_nome}</td>
                  <td>{a.empresa}</td>
                  <td>{formatDateBR(a.data_inicio)}</td>
                  <td>{a.motivo || "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalTransfAberto && (
        <Modal
          title="Transferência de Empresa / Canteiro em Lote"
          onClose={() => !processandoTransf && setModalTransfAberto(false)}
          maxWidth={780}
          closeOnBackdrop={false}
        >
          {erroTransf && <div className="alert alert-error">{erroTransf}</div>}

          <form onSubmit={handleConfirmarTransferencia}>
            <div className="form-row">
              <div className="field">
                <label>Empresa Origem</label>
                <select
                  value={empresaOrigem}
                  onChange={(e) => {
                    const novaOrigem = e.target.value;
                    setEmpresaOrigem(novaOrigem);
                    setSelecionadosTransf([]);
                    setErroTransf("");
                    const possiveisDestinos = novaOrigem
                      ? setores.filter((s) => s.nome !== novaOrigem)
                      : setores;
                    if (
                      possiveisDestinos.length > 0 &&
                      !possiveisDestinos.some((d) => d.id === novoSetorId)
                    ) {
                      setNovoSetorId(possiveisDestinos[0].id);
                    }
                  }}
                >
                  <option value="">
                    Todas as empresas com implantados ({ativas.length})
                  </option>
                  {empresasOrigemDisponiveis.map((emp) => (
                    <option key={emp} value={emp}>
                      {emp} ({contagemPorEmpresa[emp] ?? 0})
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label>Nova Empresa / Canteiro (Destino)</label>
                <select
                  value={novoSetorId}
                  onChange={(e) => setNovoSetorId(Number(e.target.value))}
                  required
                >
                  {destinosDisponiveis.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nome}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-row" style={{ marginTop: 12 }}>
              <div className="field" style={{ maxWidth: 200 }}>
                <label>Data da Transferência</label>
                <input
                  type="date"
                  value={dataTransf}
                  onChange={(e) => setDataTransf(e.target.value)}
                  required
                />
              </div>

              <div className="field">
                <label>Motivo / Observação</label>
                <input
                  value={motivoTransf}
                  onChange={(e) => setMotivoTransf(e.target.value)}
                  placeholder="Opcional"
                />
              </div>
            </div>

            <div style={{ marginTop: 16 }}>
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 600,
                  marginBottom: 8,
                  color: "var(--navy-900)",
                }}
              >
                PPLs da Empresa Origem ({pplsEmpresaOrigem.length}) — máximo{" "}
                {MAX_PRONTUARIOS} por transferência
              </div>

              {pplsEmpresaOrigem.length === 0 ? (
                <p style={{ color: "var(--muted)", margin: 0 }}>
                  Nenhum PPL ativo nesta empresa origem.
                </p>
              ) : (
                <div className="table-wrap" style={{ maxHeight: 280, overflowY: "auto" }}>
                  <table>
                    <thead>
                      <tr>
                        <th style={{ width: 42 }}>
                          <input
                            type="checkbox"
                            checked={
                              pplsEmpresaOrigem.length > 0 &&
                              selecionadosTransf.length ===
                                Math.min(pplsEmpresaOrigem.length, MAX_PRONTUARIOS)
                            }
                            onChange={(e) => {
                              if (!e.target.checked) {
                                setSelecionadosTransf([]);
                                setErroTransf("");
                                return;
                              }
                              if (pplsEmpresaOrigem.length > MAX_PRONTUARIOS) {
                                setErroTransf(
                                  `O limite máximo por operação é de ${MAX_PRONTUARIOS} prontuários. Foram selecionados os 20 primeiros.`
                                );
                                setSelecionadosTransf(
                                  pplsEmpresaOrigem
                                    .slice(0, MAX_PRONTUARIOS)
                                    .map((i) => i.ppl_id)
                                );
                              } else {
                                setErroTransf("");
                                setSelecionadosTransf(
                                  pplsEmpresaOrigem.map((i) => i.ppl_id)
                                );
                              }
                            }}
                          />
                        </th>
                        <th>Prontuário</th>
                        <th>Nome do PPL</th>
                        <th>Empresa Origem</th>
                        <th>Desde</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pplsEmpresaOrigem.map((a) => (
                        <tr key={a.ppl_id}>
                          <td>
                            <input
                              type="checkbox"
                              checked={selecionadosTransf.includes(a.ppl_id)}
                              onChange={() => toggleSelecionadoTransf(a.ppl_id)}
                            />
                          </td>
                          <td>{a.prontuario}</td>
                          <td>{a.ppl_nome}</td>
                          <td>{a.empresa}</td>
                          <td>{formatDateBR(a.data_inicio)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setModalTransfAberto(false)}
                disabled={processandoTransf}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={selecionadosTransf.length === 0 || processandoTransf}
              >
                {processandoTransf ? (
                  <>
                    <Loader2 size={16} className="spin" />
                    Transferindo...
                  </>
                ) : (
                  `Confirmar Transferência (${selecionadosTransf.length})`
                )}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
