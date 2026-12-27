import { useEffect, useState } from "react";
import { Briefcase, ListPlus, Loader2, Pencil, Plus, Search, X, XCircle } from "lucide-react";
import { api } from "../api";
import { Modal } from "../components/Modal";
import type { DesignacaoInterna, PPL, SetorInterno } from "../types";
import { formatDateBR, todayISO } from "../utils/date";
import {
  extrairProntuariosTexto,
  MAX_PRONTUARIOS_LOTE,
  processarLoteProntuarios,
} from "../utils/prontuarios";

type Aba = "designacoes" | "setores";

export function SetoresInternosPage() {
  const [aba, setAba] = useState<Aba>("designacoes");

  const [setores, setSetores] = useState<SetorInterno[]>([]);
  const [designacoes, setDesignacoes] = useState<DesignacaoInterna[]>([]);
  const [pplsAtivos, setPplsAtivos] = useState<PPL[]>([]);

  const [filtroSetorId, setFiltroSetorId] = useState<number>(0);
  const [filtroSituacao, setFiltroSituacao] = useState<string>("Ativa");
  const [filtroBuscaPpl, setFiltroBuscaPpl] = useState<string>("");

  // Modal Setor Interno
  const [modalSetorAberto, setModalSetorAberto] = useState(false);
  const [editSetorId, setEditSetorId] = useState<number | null>(null);
  const [nomeSetor, setNomeSetor] = useState("");
  const [salvandoSetor, setSalvandoSetor] = useState(false);

  // Modal Designação Interna
  const [modalDesigAberto, setModalDesigAberto] = useState(false);
  const [editDesig, setEditDesig] = useState<DesignacaoInterna | null>(null);
  const [buscaPplModal, setBuscaPplModal] = useState("");
  const [pplIdsSelecionados, setPplIdsSelecionados] = useState<number[]>([]);
  const [mostrarLoteModal, setMostrarLoteModal] = useState(false);
  const [textoLoteModal, setTextoLoteModal] = useState("");
  const [erroModalDesig, setErroModalDesig] = useState("");
  const [setorDesigId, setSetorDesigId] = useState<number>(0);
  const [dataInicio, setDataInicio] = useState<string>(todayISO());
  const [dataFim, setDataFim] = useState<string>("");
  const [situacaoEdit, setSituacaoEdit] = useState<"Ativa" | "Encerrada">("Ativa");
  const [observacaoDesig, setObservacaoDesig] = useState("");
  const [salvandoDesig, setSalvandoDesig] = useState(false);
  const [progressoLote, setProgressoLote] = useState("");

  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");

  async function carregarTudo() {
    setCarregando(true);
    try {
      const [s, d, p] = await Promise.all([
        api.listarSetoresInternos(false),
        api.listarDesignacoesInternas({
          setorInternoId: filtroSetorId || undefined,
          situacao: filtroSituacao || undefined,
        }),
        api.listarPPLs("", true),
      ]);
      setSetores(s);
      setDesignacoes(d);
      setPplsAtivos(p);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao carregar setores internos.");
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarTudo();
  }, [filtroSetorId, filtroSituacao]);

  function abrirNovoSetor() {
    setErro("");
    setEditSetorId(null);
    setNomeSetor("");
    setModalSetorAberto(true);
  }

  function abrirEditarSetor(s: SetorInterno) {
    setErro("");
    setEditSetorId(s.id);
    setNomeSetor(s.nome);
    setModalSetorAberto(true);
  }

  async function handleSalvarSetor(e: React.FormEvent) {
    e.preventDefault();
    if (salvandoSetor) return;
    setErro("");
    setSucesso("");
    setSalvandoSetor(true);
    try {
      if (editSetorId) {
        await api.editarSetorInterno(editSetorId, nomeSetor);
        setSucesso("Setor interno atualizado com sucesso.");
      } else {
        await api.adicionarSetorInterno(nomeSetor);
        setSucesso("Setor interno cadastrado com sucesso.");
      }
      setModalSetorAberto(false);
      await carregarTudo();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao salvar setor interno.");
    } finally {
      setSalvandoSetor(false);
    }
  }

  async function handleStatusSetor(s: SetorInterno) {
    setErro("");
    setSucesso("");
    try {
      await api.alterarStatusSetorInterno(s.id, !s.ativo);
      setSucesso(`Setor interno "${s.nome}" ${s.ativo ? "inativado" : "ativado"}.`);
      await carregarTudo();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao alterar status.");
    }
  }

  function abrirNovaDesignacao() {
    setErro("");
    setErroModalDesig("");
    setEditDesig(null);
    setBuscaPplModal("");
    setPplIdsSelecionados([]);
    setMostrarLoteModal(false);
    setTextoLoteModal("");
    setProgressoLote("");
    setSetorDesigId(0);
    setDataInicio(todayISO());
    setDataFim("");
    setSituacaoEdit("Ativa");
    setObservacaoDesig("");
    setModalDesigAberto(true);
  }

  function abrirEditarDesignacao(d: DesignacaoInterna) {
    setErro("");
    setErroModalDesig("");
    setEditDesig(d);
    setBuscaPplModal(`${d.prontuario} — ${d.ppl_nome}`);
    setPplIdsSelecionados([d.ppl_id]);
    setMostrarLoteModal(false);
    setTextoLoteModal("");
    setProgressoLote("");
    setSetorDesigId(d.setor_interno_id);
    setDataInicio(d.data_inicio);
    setDataFim(d.data_fim ?? "");
    setSituacaoEdit(d.situacao);
    setObservacaoDesig(d.observacao ?? "");
    setModalDesigAberto(true);
  }

  function togglePplSelecionado(pplId: number) {
    setPplIdsSelecionados((prev) => {
      if (prev.includes(pplId)) {
        setErroModalDesig("");
        return prev.filter((id) => id !== pplId);
      }
      if (prev.length >= MAX_PRONTUARIOS_LOTE) {
        setErroModalDesig(
          `O limite máximo por vinculação em lote é de ${MAX_PRONTUARIOS_LOTE} prontuários.`
        );
        return prev;
      }
      setErroModalDesig("");
      return [...prev, pplId];
    });
  }

  function handleAplicarLoteInterno() {
    const baseLista = pplsAtivos.map((p) => ({
      ppl_id: p.id,
      prontuario: p.prontuario,
    }));
    const res = processarLoteProntuarios(
      textoLoteModal,
      baseLista,
      pplIdsSelecionados,
      MAX_PRONTUARIOS_LOTE
    );
    if (res.totalInformados === 0) {
      setErroModalDesig("Informe ao menos um prontuário para adicionar em lote.");
      return;
    }

    setPplIdsSelecionados(res.novosSelecionados);
    setMostrarLoteModal(false);
    setTextoLoteModal("");

    const avisos: string[] = [];
    if (res.naoEncontrados.length > 0) {
      avisos.push(`não encontrados/inativos: ${res.naoEncontrados.join(", ")}`);
    }
    if (res.excedentes.length > 0) {
      avisos.push(
        `limite de ${MAX_PRONTUARIOS_LOTE} atingido (não adicionados: ${res.excedentes.join(", ")})`
      );
    }
    setErroModalDesig(avisos.length > 0 ? `Atenção — ${avisos.join("; ")}.` : "");
  }

  async function handleSalvarDesignacao(e: React.FormEvent) {
    e.preventDefault();
    if (salvandoDesig) return;
    if (!editDesig && pplIdsSelecionados.length === 0) {
      setErroModalDesig("Selecione ao menos um PPL pelo prontuário ou nome.");
      return;
    }
    if (!setorDesigId) {
      setErroModalDesig("Selecione o setor interno.");
      return;
    }
    setErro("");
    setErroModalDesig("");
    setSucesso("");
    setSalvandoDesig(true);
    try {
      if (editDesig) {
        await api.atualizarDesignacaoInterna(editDesig.id, {
          setorInternoId: setorDesigId,
          dataInicio,
          dataFim: dataFim || null,
          situacao: situacaoEdit,
          observacao: observacaoDesig,
        });
        setSucesso("Designação interna atualizada com sucesso.");
      } else {
        let sucessos = 0;
        const falhas: string[] = [];
        for (let i = 0; i < pplIdsSelecionados.length; i++) {
          const pplId = pplIdsSelecionados[i];
          const pplObj = pplsAtivos.find((p) => p.id === pplId);
          setProgressoLote(`${i + 1}/${pplIdsSelecionados.length}`);
          try {
            await api.criarDesignacaoInterna({
              pplId,
              setorInternoId: setorDesigId,
              dataInicio,
              dataFim: dataFim || null,
              observacao: observacaoDesig,
            });
            sucessos++;
          } catch (err) {
            const msg = err instanceof Error ? err.message : "Erro ao vincular";
            falhas.push(`${pplObj?.prontuario ?? pplId} (${msg})`);
          }
        }
        if (falhas.length > 0 && sucessos === 0) {
          setErroModalDesig(`Não foi possível vincular: ${falhas.join("; ")}`);
          return;
        }
        if (falhas.length > 0) {
          setSucesso(`${sucessos} PPL(s) vinculado(s) ao setor interno.`);
          setErro(`Falha em ${falhas.length} prontuário(s): ${falhas.join("; ")}`);
        } else {
          setSucesso(
            sucessos === 1
              ? "PPL vinculado ao setor interno com sucesso."
              : `${sucessos} PPLs vinculados ao setor interno com sucesso.`
          );
        }
      }
      setModalDesigAberto(false);
      await carregarTudo();
    } catch (err) {
      setErroModalDesig(err instanceof Error ? err.message : "Erro ao salvar designação interna.");
    } finally {
      setSalvandoDesig(false);
      setProgressoLote("");
    }
  }

  async function handleEncerrarDesignacao(d: DesignacaoInterna) {
    setErro("");
    setSucesso("");
    try {
      await api.encerrarDesignacaoInterna(d.id);
      setSucesso(`Designação de ${d.ppl_nome} em "${d.setor_interno_nome}" encerrada.`);
      await carregarTudo();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao encerrar designação.");
    }
  }

  const setoresAtivos = setores.filter((s) => s.ativo);

  const termoLista = filtroBuscaPpl.trim().toLowerCase();
  const designacoesFiltradas = termoLista
    ? designacoes.filter(
        (d) =>
          d.prontuario.toLowerCase().includes(termoLista) ||
          d.ppl_nome.toLowerCase().includes(termoLista) ||
          d.setor_interno_nome.toLowerCase().includes(termoLista)
      )
    : designacoes;

  const termoModal = buscaPplModal.trim().toLowerCase();
  const pplsModalFiltrados = termoModal
    ? pplsAtivos.filter(
        (p) =>
          p.prontuario.toLowerCase().includes(termoModal) ||
          p.nome.toLowerCase().includes(termoModal)
      )
    : pplsAtivos;

  const pplsSelecionadosObjs = pplIdsSelecionados
    .map((id) => pplsAtivos.find((p) => p.id === id))
    .filter((p): p is PPL => Boolean(p));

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
            className={`tab-btn ${aba === "designacoes" ? "active" : ""}`}
            onClick={() => setAba("designacoes")}
          >
            Designações Internas ({designacoes.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${aba === "setores" ? "active" : ""}`}
            onClick={() => setAba("setores")}
          >
            Setores Internos ({setores.length})
          </button>
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={abrirNovoSetor}
          >
            <Plus size={15} />
            Novo Setor Interno
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={abrirNovaDesignacao}
            disabled={setoresAtivos.length === 0}
          >
            <Briefcase size={15} />
            Vincular PPL a Setor Interno
          </button>
        </div>
      </div>

      {aba === "designacoes" && (
        <div className="card">
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 12,
              justifyContent: "space-between",
              alignItems: "flex-end",
              marginBottom: 16,
            }}
          >
            <h3 className="card-title" style={{ margin: 0 }}>
              PPLs Designados para Trabalho Interno ({designacoesFiltradas.length})
            </h3>

            <div className="form-row" style={{ alignItems: "flex-end" }}>
              <div className="field" style={{ minWidth: 210 }}>
                <label>Localizar Prontuário / Nome</label>
                <div style={{ position: "relative" }}>
                  <Search
                    size={15}
                    style={{
                      position: "absolute",
                      left: 10,
                      top: "50%",
                      transform: "translateY(-50%)",
                      color: "var(--muted)",
                      pointerEvents: "none",
                    }}
                  />
                  <input
                    value={filtroBuscaPpl}
                    onChange={(e) => setFiltroBuscaPpl(e.target.value)}
                    placeholder="Prontuário ou nome..."
                    style={{ paddingLeft: 32 }}
                  />
                </div>
              </div>

              <div className="field" style={{ minWidth: 180 }}>
                <label>Setor Interno</label>
                <select
                  value={filtroSetorId || ""}
                  onChange={(e) => setFiltroSetorId(Number(e.target.value))}
                >
                  <option value="">Todos os setores</option>
                  {setores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nome}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field" style={{ minWidth: 150 }}>
                <label>Situação</label>
                <select
                  value={filtroSituacao}
                  onChange={(e) => setFiltroSituacao(e.target.value)}
                >
                  <option value="Ativa">Ativas</option>
                  <option value="Encerrada">Encerradas</option>
                  <option value="">Todas</option>
                </select>
              </div>
            </div>
          </div>

          {carregando ? (
            <p>Carregando...</p>
          ) : designacoesFiltradas.length === 0 ? (
            <p style={{ color: "var(--muted)" }}>
              Nenhuma designação interna encontrada para os filtros selecionados.
            </p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Prontuário</th>
                    <th>Nome do PPL</th>
                    <th>Aloj.</th>
                    <th>Setor Interno</th>
                    <th>Implantação Externa</th>
                    <th>Período</th>
                    <th>Situação</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {designacoesFiltradas.map((d) => (
                    <tr key={d.id}>
                      <td>{d.prontuario}</td>
                      <td>{d.ppl_nome}</td>
                      <td style={{ textAlign: "center" }}>{d.alojamento || "-"}</td>
                      <td>
                        <strong>{d.setor_interno_nome}</strong>
                        {!d.setor_interno_ativo && (
                          <span
                            className="badge badge-red"
                            style={{ marginLeft: 6, fontSize: 10 }}
                          >
                            Setor inativo
                          </span>
                        )}
                      </td>
                      <td>{d.empresa_externa || "-"}</td>
                      <td>
                        {formatDateBR(d.data_inicio)} até{" "}
                        {d.data_fim ? formatDateBR(d.data_fim) : "Permanente"}
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            d.situacao === "Ativa" ? "badge-green" : "badge-red"
                          }`}
                        >
                          {d.situacao}
                        </span>
                      </td>
                      <td style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => abrirEditarDesignacao(d)}
                        >
                          <Pencil size={13} />
                          Alterar
                        </button>
                        {d.situacao === "Ativa" && (
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleEncerrarDesignacao(d)}
                          >
                            <XCircle size={13} />
                            Encerrar
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {aba === "setores" && (
        <div className="card">
          <h3 className="card-title">
            Setores Internos Cadastrados ({setores.length})
          </h3>
          {carregando ? (
            <p>Carregando...</p>
          ) : setores.length === 0 ? (
            <p style={{ color: "var(--muted)" }}>
              Nenhum setor interno cadastrado. Clique em "Novo Setor Interno" para começar.
            </p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Nome do Setor Interno</th>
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
                          onClick={() => abrirEditarSetor(s)}
                        >
                          <Pencil size={13} />
                          Editar
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm ${s.ativo ? "btn-danger" : "btn-success"}`}
                          onClick={() => handleStatusSetor(s)}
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
      )}

      {modalSetorAberto && (
        <Modal
          title={editSetorId ? "Editar Setor Interno" : "Novo Setor Interno"}
          onClose={() => !salvandoSetor && setModalSetorAberto(false)}
          maxWidth={460}
        >
          <form onSubmit={handleSalvarSetor}>
            <div className="field">
              <label>Nome do Setor Interno</label>
              <input
                value={nomeSetor}
                onChange={(e) => setNomeSetor(e.target.value)}
                placeholder="Ex.: Cozinha, Limpeza, Manutenção..."
                autoFocus
                required
              />
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setModalSetorAberto(false)}
                disabled={salvandoSetor}
              >
                Cancelar
              </button>
              <button type="submit" className="btn btn-primary" disabled={salvandoSetor}>
                {salvandoSetor ? (
                  <>
                    <Loader2 size={16} className="spin" />
                    Salvando...
                  </>
                ) : editSetorId ? (
                  "Salvar Alteração"
                ) : (
                  "Cadastrar"
                )}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {modalDesigAberto && (
        <Modal
          title={
            editDesig
              ? "Alterar Designação Interna"
              : "Vincular PPLs a Setor Interno"
          }
          onClose={() => !salvandoDesig && setModalDesigAberto(false)}
          maxWidth={680}
          closeOnBackdrop={false}
        >
          <form
            onSubmit={handleSalvarDesignacao}
            style={{ display: "flex", flexDirection: "column", gap: 12 }}
          >
            {erroModalDesig && <div className="alert alert-error">{erroModalDesig}</div>}
            {!editDesig ? (
              <div className="field">
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 8,
                    marginBottom: 4,
                  }}
                >
                  <label style={{ margin: 0 }}>
                    Localizar PPLs por Prontuário ou Nome (até {MAX_PRONTUARIOS_LOTE} por vez)
                  </label>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setMostrarLoteModal((v) => !v)}
                  >
                    <ListPlus size={14} />
                    {mostrarLoteModal ? "Fechar Lote" : "Inserir Prontuários em Lote"}
                  </button>
                </div>

                {mostrarLoteModal && (
                  <div
                    style={{
                      marginBottom: 8,
                      padding: 10,
                      borderRadius: 8,
                      border: "1px solid var(--border)",
                      background: "#f8fafc",
                      display: "flex",
                      flexDirection: "column",
                      gap: 8,
                    }}
                  >
                    <div style={{ fontSize: 12.5, color: "var(--muted)" }}>
                      Cole os prontuários separados por vírgula, espaço ou quebra de linha (
                      {extrairProntuariosTexto(textoLoteModal).length} detectado
                      {extrairProntuariosTexto(textoLoteModal).length === 1 ? "" : "s"}).
                    </div>
                    <textarea
                      rows={3}
                      value={textoLoteModal}
                      onChange={(e) => setTextoLoteModal(e.target.value)}
                      placeholder="Ex.: 703220, 685451, 697384..."
                      style={{
                        width: "100%",
                        fontFamily: "monospace",
                        fontSize: 13,
                        padding: "8px 10px",
                        borderRadius: 6,
                        border: "1px solid var(--border)",
                      }}
                    />
                    <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={handleAplicarLoteInterno}
                      >
                        Adicionar à Seleção
                      </button>
                    </div>
                  </div>
                )}

                <div style={{ position: "relative" }}>
                  <Search
                    size={15}
                    style={{
                      position: "absolute",
                      left: 10,
                      top: "50%",
                      transform: "translateY(-50%)",
                      color: "var(--muted)",
                      pointerEvents: "none",
                    }}
                  />
                  <input
                    value={buscaPplModal}
                    onChange={(e) => setBuscaPplModal(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        const termo = buscaPplModal.trim().toLowerCase();
                        if (!termo) return;
                        const exato = pplsAtivos.find(
                          (p) => p.prontuario.toLowerCase() === termo
                        );
                        const alvo =
                          exato ??
                          (pplsModalFiltrados.length === 1 ? pplsModalFiltrados[0] : null);
                        if (alvo) {
                          if (!pplIdsSelecionados.includes(alvo.id)) {
                            togglePplSelecionado(alvo.id);
                          }
                          setBuscaPplModal("");
                        }
                      }
                    }}
                    placeholder="Digite o prontuário (Enter para adicionar) ou nome..."
                    style={{ paddingLeft: 32 }}
                    autoFocus
                  />
                </div>

                <div
                  style={{
                    marginTop: 8,
                    padding: "8px 10px",
                    borderRadius: 8,
                    border: "1px solid var(--border)",
                    background: "#f8fafc",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: pplsSelecionadosObjs.length > 0 ? 6 : 0,
                    }}
                  >
                    <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--navy-900)" }}>
                      PPLs selecionados ({pplsSelecionadosObjs.length}/{MAX_PRONTUARIOS_LOTE})
                    </span>
                    {pplsSelecionadosObjs.length > 0 && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        style={{ padding: "2px 8px", fontSize: 12 }}
                        onClick={() => {
                          setPplIdsSelecionados([]);
                          setErroModalDesig("");
                        }}
                      >
                        Limpar
                      </button>
                    )}
                  </div>
                  {pplsSelecionadosObjs.length === 0 ? (
                    <div style={{ fontSize: 12, color: "var(--muted)" }}>
                      Nenhum PPL selecionado. Marque na lista abaixo ou use "Inserir Prontuários em Lote".
                    </div>
                  ) : (
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: 6,
                        maxHeight: 96,
                        overflowY: "auto",
                      }}
                    >
                      {pplsSelecionadosObjs.map((p) => (
                        <span
                          key={p.id}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 5,
                            padding: "3px 8px",
                            borderRadius: 999,
                            background: "#e0f2fe",
                            color: "#0c4a6e",
                            fontSize: 12,
                            fontWeight: 500,
                          }}
                        >
                          <strong>{p.prontuario}</strong> — {p.nome}
                          <button
                            type="button"
                            onClick={() => togglePplSelecionado(p.id)}
                            title="Remover"
                            style={{
                              background: "none",
                              border: "none",
                              padding: 0,
                              cursor: "pointer",
                              color: "#0369a1",
                              display: "inline-flex",
                              alignItems: "center",
                            }}
                          >
                            <X size={13} />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div
                  className="table-wrap"
                  style={{ maxHeight: 185, overflowY: "auto", marginTop: 8 }}
                >
                  <table>
                    <thead>
                      <tr>
                        <th style={{ width: 38 }}>Sel.</th>
                        <th style={{ width: 95 }}>Prontuário</th>
                        <th>Nome</th>
                        <th style={{ width: 60 }}>Aloj.</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pplsModalFiltrados.slice(0, 80).map((p) => {
                        const sel = pplIdsSelecionados.includes(p.id);
                        return (
                          <tr
                            key={p.id}
                            onClick={() => togglePplSelecionado(p.id)}
                            style={{
                              cursor: "pointer",
                              background: sel ? "#eff6ff" : undefined,
                              fontWeight: sel ? 600 : undefined,
                            }}
                          >
                            <td>
                              <input
                                type="checkbox"
                                checked={sel}
                                onChange={() => togglePplSelecionado(p.id)}
                                onClick={(e) => e.stopPropagation()}
                              />
                            </td>
                            <td>{p.prontuario}</td>
                            <td>{p.nome}</td>
                            <td style={{ textAlign: "center" }}>
                              {p.alojamento || "-"}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div
                style={{
                  padding: "8px 12px",
                  borderRadius: 8,
                  background: "#f8fafc",
                  border: "1px solid var(--border)",
                  fontSize: 13.5,
                }}
              >
                PPL:{" "}
                <strong>
                  {editDesig.prontuario} — {editDesig.ppl_nome}
                </strong>
                {editDesig.empresa_externa && (
                  <span style={{ color: "var(--muted)", marginLeft: 8 }}>
                    (Externo: {editDesig.empresa_externa})
                  </span>
                )}
              </div>
            )}

            <div className="form-row">
              <div className="field">
                <label>Setor Interno</label>
                <select
                  value={setorDesigId || ""}
                  onChange={(e) => setSetorDesigId(Number(e.target.value))}
                  required
                >
                  <option value="">Selecione o setor interno...</option>
                  {setoresAtivos.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nome}
                    </option>
                  ))}
                </select>
              </div>

              {editDesig && (
                <div className="field" style={{ maxWidth: 160 }}>
                  <label>Situação</label>
                  <select
                    value={situacaoEdit}
                    onChange={(e) =>
                      setSituacaoEdit(e.target.value as "Ativa" | "Encerrada")
                    }
                  >
                    <option value="Ativa">Ativa</option>
                    <option value="Encerrada">Encerrada</option>
                  </select>
                </div>
              )}
            </div>

            <div className="form-row">
              <div className="field">
                <label>Data de Início</label>
                <input
                  type="date"
                  value={dataInicio}
                  onChange={(e) => setDataInicio(e.target.value)}
                  required
                />
              </div>

              <div className="field">
                <label>Data de Término (vazio = permanente)</label>
                <input
                  type="date"
                  value={dataFim}
                  min={dataInicio}
                  onChange={(e) => setDataFim(e.target.value)}
                />
              </div>
            </div>

            <div className="field">
              <label>Observação (opcional)</label>
              <input
                value={observacaoDesig}
                onChange={(e) => setObservacaoDesig(e.target.value)}
                placeholder="Ex.: Escala de domingo, apoio temporário..."
              />
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setModalDesigAberto(false)}
                disabled={salvandoDesig}
              >
                Cancelar
              </button>
              <button type="submit" className="btn btn-primary" disabled={salvandoDesig}>
                {salvandoDesig ? (
                  <>
                    <Loader2 size={16} className="spin" />
                    {progressoLote ? `Vinculando ${progressoLote}...` : "Salvando..."}
                  </>
                ) : editDesig ? (
                  "Salvar Alterações"
                ) : (
                  `Confirmar Vinculação (${pplIdsSelecionados.length})`
                )}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
