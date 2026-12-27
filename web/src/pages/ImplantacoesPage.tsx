import { useEffect, useState } from "react";
import { ArrowLeftRight, ListPlus, Loader2, Search, X } from "lucide-react";
import { api } from "../api";
import { Modal } from "../components/Modal";
import type { ImplantacaoAtiva, PPLDisponivel, Setor } from "../types";
import { formatDateBR, todayISO } from "../utils/date";

type Modo = "implantar" | "desimplantar";
const MAX_PRONTUARIOS = 20;

function extrairProntuariosTexto(texto: string): string[] {
  const vistos = new Set<string>();
  const resultado: string[] = [];
  for (const parte of texto.split(/[\s,;]+/)) {
    const limpo = parte.trim();
    if (!limpo) continue;
    const chave = limpo.toLowerCase();
    if (!vistos.has(chave)) {
      vistos.add(chave);
      resultado.push(limpo);
    }
  }
  return resultado;
}

function processarLoteProntuarios(
  texto: string,
  listaDisponivel: { ppl_id: number; prontuario: string }[],
  jaSelecionados: number[]
) {
  const tokens = extrairProntuariosTexto(texto);
  const mapa = new Map<string, number>();
  for (const item of listaDisponivel) {
    mapa.set(item.prontuario.trim().toLowerCase(), item.ppl_id);
  }

  const novosSelecionados = [...jaSelecionados];
  const jaNaListaSet = new Set<number>(jaSelecionados);
  let adicionadosCount = 0;
  const jaNaLista: string[] = [];
  const naoEncontrados: string[] = [];
  const excedentes: string[] = [];

  for (const token of tokens) {
    const pplId = mapa.get(token.toLowerCase());
    if (pplId === undefined) {
      naoEncontrados.push(token);
      continue;
    }
    if (jaNaListaSet.has(pplId)) {
      jaNaLista.push(token);
      continue;
    }
    if (novosSelecionados.length >= MAX_PRONTUARIOS) {
      excedentes.push(token);
      continue;
    }
    novosSelecionados.push(pplId);
    jaNaListaSet.add(pplId);
    adicionadosCount++;
  }

  return {
    totalInformados: tokens.length,
    novosSelecionados,
    adicionadosCount,
    jaNaLista,
    naoEncontrados,
    excedentes,
  };
}

function PainelArmazenados({
  titulo,
  itens,
  onRemover,
  onLimpar,
}: {
  titulo: string;
  itens: { ppl_id: number; prontuario: string; nome: string }[];
  onRemover: (pplId: number) => void;
  onLimpar: () => void;
}) {
  return (
    <div
      style={{
        marginTop: 12,
        padding: "10px 12px",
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
          marginBottom: itens.length > 0 ? 8 : 0,
        }}
      >
        <span style={{ fontSize: 13, fontWeight: 600, color: "var(--navy-900)" }}>
          {titulo} ({itens.length}/{MAX_PRONTUARIOS})
        </span>
        {itens.length > 0 && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onLimpar}
            style={{ padding: "2px 8px", fontSize: 12 }}
          >
            Limpar
          </button>
        )}
      </div>
      {itens.length === 0 ? (
        <div style={{ fontSize: 12.5, color: "var(--muted)", marginTop: 4 }}>
          Nenhum PPL armazenado ainda. Localize pelo prontuário ou selecione na lista abaixo.
        </div>
      ) : (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 6,
            maxHeight: 110,
            overflowY: "auto",
          }}
        >
          {itens.map((item) => (
            <span
              key={item.ppl_id}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "4px 8px",
                borderRadius: 999,
                background: "#e0f2fe",
                color: "#0c4a6e",
                fontSize: 12,
                fontWeight: 500,
              }}
            >
              <strong>{item.prontuario}</strong> — {item.nome}
              <button
                type="button"
                onClick={() => onRemover(item.ppl_id)}
                title="Remover da lista"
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
  );
}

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
  const [buscaProntuario, setBuscaProntuario] = useState("");

  // Modal de Transferência em Lote
  const [modalTransfAberto, setModalTransfAberto] = useState(false);
  const [empresaOrigem, setEmpresaOrigem] = useState("");
  const [novoSetorId, setNovoSetorId] = useState<number>(0);
  const [dataTransf, setDataTransf] = useState<string>(todayISO());
  const [motivoTransf, setMotivoTransf] = useState("");
  const [selecionadosTransf, setSelecionadosTransf] = useState<number[]>([]);
  const [buscaProntuarioTransf, setBuscaProntuarioTransf] = useState("");
  const [erroTransf, setErroTransf] = useState("");
  const [processandoTransf, setProcessandoTransf] = useState(false);

  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [processando, setProcessando] = useState(false);

  // Modal de inserção de prontuários em lote
  const [modalLoteAlvo, setModalLoteAlvo] = useState<null | "principal" | "transferencia">(null);
  const [textoLote, setTextoLote] = useState("");
  const [avisoLote, setAvisoLote] = useState("");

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
    setSetorId(0);
    setBuscaProntuario("");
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
    if (modo === "implantar" && !setorId) {
      setErro("Selecione uma empresa / canteiro.");
      return;
    }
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
      setSetorId(0);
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
    setBuscaProntuarioTransf("");
    setMotivoTransf("");
    setDataTransf(todayISO());
    const empresasComAtivos = Array.from(new Set(ativas.map((a) => a.empresa))).sort();
    setEmpresaOrigem(empresasComAtivos[0] ?? "");
    setNovoSetorId(0);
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
    if (!novoSetorId) {
      setErroTransf("Selecione a empresa / canteiro de destino.");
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

  function abrirModalLote(alvo: "principal" | "transferencia") {
    setTextoLote("");
    setAvisoLote("");
    setModalLoteAlvo(alvo);
  }

  function handleAplicarLote(e: React.FormEvent) {
    e.preventDefault();
    if (!modalLoteAlvo) return;

    const baseLista =
      modalLoteAlvo === "principal"
        ? listaSelecao
        : pplsEmpresaOrigem.map((a) => ({ ppl_id: a.ppl_id, prontuario: a.prontuario }));
    const atuais = modalLoteAlvo === "principal" ? selecionados : selecionadosTransf;

    const res = processarLoteProntuarios(textoLote, baseLista, atuais);
    if (res.totalInformados === 0) {
      setAvisoLote("Informe ao menos um prontuário.");
      return;
    }

    if (modalLoteAlvo === "principal") {
      setSelecionados(res.novosSelecionados);
    } else {
      setSelecionadosTransf(res.novosSelecionados);
    }

    const detalhes: string[] = [];
    if (res.adicionadosCount > 0) {
      detalhes.push(`${res.adicionadosCount} prontuário(s) adicionado(s)`);
    }
    if (res.jaNaLista.length > 0) {
      detalhes.push(`já selecionados: ${res.jaNaLista.join(", ")}`);
    }
    if (res.naoEncontrados.length > 0) {
      detalhes.push(`não encontrados ou indisponíveis: ${res.naoEncontrados.join(", ")}`);
    }
    if (res.excedentes.length > 0) {
      detalhes.push(
        `limite de ${MAX_PRONTUARIOS} atingido (não adicionados: ${res.excedentes.join(", ")})`
      );
    }

    const mensagem = detalhes.join(". ") + ".";
    if (res.naoEncontrados.length > 0 || res.excedentes.length > 0) {
      if (modalLoteAlvo === "principal") {
        setErro(mensagem);
        setSucesso("");
      } else {
        setErroTransf(mensagem);
      }
    } else {
      if (modalLoteAlvo === "principal") {
        setErro("");
        setSucesso(mensagem);
      } else {
        setErroTransf("");
      }
    }

    setModalLoteAlvo(null);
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

  const termoBusca = buscaProntuario.trim().toLowerCase();
  const listaSelecaoFiltrada = termoBusca
    ? listaSelecao.filter(
        (item) =>
          item.prontuario.toLowerCase().includes(termoBusca) ||
          item.nome.toLowerCase().includes(termoBusca)
      )
    : listaSelecao;

  const itensArmazenados = selecionados
    .map((id) => listaSelecao.find((item) => item.ppl_id === id))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  const empresasOrigemDisponiveis = Array.from(new Set(ativas.map((a) => a.empresa))).sort();
  const contagemPorEmpresa = ativas.reduce<Record<string, number>>((acc, a) => {
    acc[a.empresa] = (acc[a.empresa] ?? 0) + 1;
    return acc;
  }, {});
  const pplsEmpresaOrigem = empresaOrigem
    ? ativas.filter((a) => a.empresa === empresaOrigem)
    : ativas;
  const termoBuscaTransf = buscaProntuarioTransf.trim().toLowerCase();
  const pplsEmpresaOrigemFiltrados = termoBuscaTransf
    ? pplsEmpresaOrigem.filter(
        (a) =>
          a.prontuario.toLowerCase().includes(termoBuscaTransf) ||
          a.ppl_nome.toLowerCase().includes(termoBuscaTransf)
      )
    : pplsEmpresaOrigem;
  const itensArmazenadosTransf = selecionadosTransf
    .map((id) => {
      const a = ativas.find((item) => item.ppl_id === id);
      return a ? { ppl_id: a.ppl_id, prontuario: a.prontuario, nome: a.ppl_nome } : null;
    })
    .filter((item): item is NonNullable<typeof item> => Boolean(item));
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
                  value={setorId || ""}
                  onChange={(e) => setSetorId(Number(e.target.value))}
                  required
                >
                  <option value="">Selecione uma empresa / canteiro...</option>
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
          <div className="form-row" style={{ alignItems: "flex-end", marginBottom: 10 }}>
            <div className="field" style={{ maxWidth: 320 }}>
              <label>Localizar PPL por Prontuário</label>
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
                  value={buscaProntuario}
                  onChange={(e) => setBuscaProntuario(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      const termo = buscaProntuario.trim().toLowerCase();
                      if (!termo) return;
                      const exato = listaSelecao.find(
                        (i) => i.prontuario.toLowerCase() === termo
                      );
                      const alvo =
                        exato ??
                        (listaSelecaoFiltrada.length === 1
                          ? listaSelecaoFiltrada[0]
                          : null);
                      if (alvo) {
                        if (!selecionados.includes(alvo.ppl_id)) {
                          toggleSelecionado(alvo.ppl_id);
                        }
                        setBuscaProntuario("");
                      }
                    }
                  }}
                  placeholder="Digite o prontuário (Enter para adicionar)..."
                  style={{ paddingLeft: 32 }}
                />
              </div>
            </div>

            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => abrirModalLote("principal")}
              disabled={listaSelecao.length === 0}
              title="Colar ou digitar vários prontuários de uma vez"
            >
              <ListPlus size={16} />
              Inserir Prontuários em Lote
            </button>

            {modo === "desimplantar" && (
              <div className="field" style={{ maxWidth: 260 }}>
                <label>Filtrar empresa atual</label>
                <select
                  value={filtroEmpresa}
                  onChange={(e) => {
                    setFiltroEmpresa(e.target.value);
                    setSelecionados([]);
                  }}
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
          </div>

          <PainelArmazenados
            titulo={
              modo === "implantar"
                ? "PPLs selecionados para implantação"
                : "PPLs selecionados para desimplantação"
            }
            itens={itensArmazenados}
            onRemover={(pplId) => toggleSelecionado(pplId)}
            onLimpar={() => {
              setSelecionados([]);
              setErro("");
            }}
          />

          {carregando ? (
            <p style={{ marginTop: 12 }}>Carregando...</p>
          ) : listaSelecaoFiltrada.length === 0 ? (
            <p style={{ color: "var(--muted)", marginTop: 12 }}>
              {termoBusca
                ? "Nenhum PPL encontrado para o prontuário informado."
                : "Nenhum PPL disponível para esta operação."}
            </p>
          ) : (
            <div
              className="table-wrap"
              style={{ maxHeight: 340, overflowY: "auto", marginTop: 12 }}
            >
              <table>
                <thead>
                  <tr>
                    <th style={{ width: 42 }}>
                      <input
                        type="checkbox"
                        checked={
                          listaSelecaoFiltrada.length > 0 &&
                          listaSelecaoFiltrada.every((i) =>
                            selecionados.includes(i.ppl_id)
                          )
                        }
                        onChange={(e) => {
                          const visiveisIds = listaSelecaoFiltrada.map(
                            (i) => i.ppl_id
                          );
                          if (!e.target.checked) {
                            setSelecionados((prev) =>
                              prev.filter((id) => !visiveisIds.includes(id))
                            );
                            setErro("");
                            return;
                          }
                          const combinados = Array.from(
                            new Set([...selecionados, ...visiveisIds])
                          );
                          if (combinados.length > MAX_PRONTUARIOS) {
                            setErro(
                              `O limite máximo por operação é de ${MAX_PRONTUARIOS} prontuários.`
                            );
                            setSelecionados(combinados.slice(0, MAX_PRONTUARIOS));
                          } else {
                            setErro("");
                            setSelecionados(combinados);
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
                  {listaSelecaoFiltrada.map((item) => {
                    const marcado = selecionados.includes(item.ppl_id);
                    return (
                      <tr
                        key={item.ppl_id}
                        onClick={() => toggleSelecionado(item.ppl_id)}
                        style={{
                          cursor: "pointer",
                          background: marcado ? "#eff6ff" : undefined,
                          userSelect: "none",
                        }}
                      >
                        <td>
                          <input
                            type="checkbox"
                            checked={marcado}
                            onClick={(e) => e.stopPropagation()}
                            onChange={() => toggleSelecionado(item.ppl_id)}
                          />
                        </td>
                        <td>{item.prontuario}</td>
                        <td>{item.nome}</td>
                        <td>{item.info}</td>
                      </tr>
                    );
                  })}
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
                      novoSetorId &&
                      !possiveisDestinos.some((d) => d.id === novoSetorId)
                    ) {
                      setNovoSetorId(0);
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
                  value={novoSetorId || ""}
                  onChange={(e) => setNovoSetorId(Number(e.target.value))}
                  required
                >
                  <option value="">Selecione uma empresa / canteiro...</option>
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
              <div className="form-row" style={{ alignItems: "flex-end", marginBottom: 8 }}>
                <div className="field" style={{ maxWidth: 320 }}>
                  <label>Localizar PPL por Prontuário</label>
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
                      value={buscaProntuarioTransf}
                      onChange={(e) => setBuscaProntuarioTransf(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          const termo = buscaProntuarioTransf.trim().toLowerCase();
                          if (!termo) return;
                          const exato = pplsEmpresaOrigem.find(
                            (i) => i.prontuario.toLowerCase() === termo
                          );
                          const alvo =
                            exato ??
                            (pplsEmpresaOrigemFiltrados.length === 1
                              ? pplsEmpresaOrigemFiltrados[0]
                              : null);
                          if (alvo) {
                            if (!selecionadosTransf.includes(alvo.ppl_id)) {
                              toggleSelecionadoTransf(alvo.ppl_id);
                            }
                            setBuscaProntuarioTransf("");
                          }
                        }
                      }}
                      placeholder="Digite o prontuário (Enter para adicionar)..."
                      style={{ paddingLeft: 32 }}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => abrirModalLote("transferencia")}
                  disabled={pplsEmpresaOrigem.length === 0}
                  title="Colar ou digitar vários prontuários de uma vez"
                >
                  <ListPlus size={16} />
                  Inserir em Lote
                </button>
                <div
                  style={{
                    fontSize: 13,
                    fontWeight: 600,
                    color: "var(--navy-900)",
                    paddingBottom: 8,
                  }}
                >
                  PPLs da Empresa Origem ({pplsEmpresaOrigemFiltrados.length}) — máximo{" "}
                  {MAX_PRONTUARIOS}
                </div>
              </div>

              <PainelArmazenados
                titulo="PPLs selecionados para transferência"
                itens={itensArmazenadosTransf}
                onRemover={(pplId) => toggleSelecionadoTransf(pplId)}
                onLimpar={() => {
                  setSelecionadosTransf([]);
                  setErroTransf("");
                }}
              />

              {pplsEmpresaOrigemFiltrados.length === 0 ? (
                <p style={{ color: "var(--muted)", margin: "12px 0 0" }}>
                  {termoBuscaTransf
                    ? "Nenhum PPL encontrado para o prontuário informado."
                    : "Nenhum PPL ativo nesta empresa origem."}
                </p>
              ) : (
                <div
                  className="table-wrap"
                  style={{ maxHeight: 260, overflowY: "auto", marginTop: 12 }}
                >
                  <table>
                    <thead>
                      <tr>
                        <th style={{ width: 42 }}>
                          <input
                            type="checkbox"
                            checked={
                              pplsEmpresaOrigemFiltrados.length > 0 &&
                              pplsEmpresaOrigemFiltrados.every((i) =>
                                selecionadosTransf.includes(i.ppl_id)
                              )
                            }
                            onChange={(e) => {
                              const visiveisIds = pplsEmpresaOrigemFiltrados.map(
                                (i) => i.ppl_id
                              );
                              if (!e.target.checked) {
                                setSelecionadosTransf((prev) =>
                                  prev.filter((id) => !visiveisIds.includes(id))
                                );
                                setErroTransf("");
                                return;
                              }
                              const combinados = Array.from(
                                new Set([...selecionadosTransf, ...visiveisIds])
                              );
                              if (combinados.length > MAX_PRONTUARIOS) {
                                setErroTransf(
                                  `O limite máximo por operação é de ${MAX_PRONTUARIOS} prontuários.`
                                );
                                setSelecionadosTransf(
                                  combinados.slice(0, MAX_PRONTUARIOS)
                                );
                              } else {
                                setErroTransf("");
                                setSelecionadosTransf(combinados);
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
                      {pplsEmpresaOrigemFiltrados.map((a) => {
                        const marcado = selecionadosTransf.includes(a.ppl_id);
                        return (
                          <tr
                            key={a.ppl_id}
                            onClick={() => toggleSelecionadoTransf(a.ppl_id)}
                            style={{
                              cursor: "pointer",
                              background: marcado ? "#eff6ff" : undefined,
                              userSelect: "none",
                            }}
                          >
                            <td>
                              <input
                                type="checkbox"
                                checked={marcado}
                                onClick={(e) => e.stopPropagation()}
                                onChange={() => toggleSelecionadoTransf(a.ppl_id)}
                              />
                            </td>
                            <td>{a.prontuario}</td>
                            <td>{a.ppl_nome}</td>
                            <td>{a.empresa}</td>
                            <td>{formatDateBR(a.data_inicio)}</td>
                          </tr>
                        );
                      })}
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

      {modalLoteAlvo && (
        <Modal
          title="Inserir Prontuários em Lote"
          onClose={() => setModalLoteAlvo(null)}
          maxWidth={520}
          closeOnBackdrop={false}
        >
          <form
            onSubmit={handleAplicarLote}
            style={{ display: "flex", flexDirection: "column", gap: 12 }}
          >
            {avisoLote && <div className="alert alert-error">{avisoLote}</div>}
            <p style={{ margin: 0, fontSize: 13.5, color: "var(--muted)" }}>
              Cole ou digite os números de prontuário separados por{" "}
              <strong>vírgula, espaço ou quebra de linha</strong> (limite de{" "}
              {MAX_PRONTUARIOS} por operação).
            </p>
            <div className="field">
              <label>
                Prontuários ({extrairProntuariosTexto(textoLote).length} detectado
                {extrairProntuariosTexto(textoLote).length === 1 ? "" : "s"})
              </label>
              <textarea
                rows={6}
                value={textoLote}
                onChange={(e) => {
                  setTextoLote(e.target.value);
                  setAvisoLote("");
                }}
                placeholder={"Exemplo:\n703220\n565226, 533817 697955"}
                autoFocus
                style={{
                  width: "100%",
                  fontFamily: "monospace",
                  fontSize: 13.5,
                  padding: "10px 12px",
                  borderRadius: 8,
                  border: "1px solid var(--border)",
                  resize: "vertical",
                }}
              />
            </div>
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setModalLoteAlvo(null)}
              >
                Cancelar
              </button>
              <button type="submit" className="btn btn-primary">
                <ListPlus size={16} />
                Adicionar à Seleção
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
