import type {
  AnaliseLayoutSigep,
  AuditoriaItem,
  DesignacaoInterna,
  FolhaDiariaRow,
  FrequenciaPPLRow,
  ImplantacaoAtiva,
  PerfilUsuario,
  PPL,
  PPLDisponivel,
  RecursosSistemaResponse,
  RelatorioIndividualRow,
  RelatorioMensalRow,
  ResultadoSincronizacao,
  Setor,
  SetorInterno,
  StatusFrequencia,
  StatusSincronizacao,
  UsuarioItem,
  UsuarioSessao,
} from "./types";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;
const BASE_URL = `${SUPABASE_URL}/functions/v1/app-api`;
const TOKEN_KEY = "cf_session_token";

export interface MutationProgressState {
  active: boolean;
  label: string;
}

type ProgressListener = (state: MutationProgressState) => void;
const progressListeners = new Set<ProgressListener>();
let activeMutations = 0;

export function onMutationProgress(listener: ProgressListener): () => void {
  progressListeners.add(listener);
  return () => progressListeners.delete(listener);
}

function notifyProgress(state: MutationProgressState) {
  progressListeners.forEach((fn) => fn(state));
}

function getActionLabel(method: string, path: string): string {
  if (path.startsWith("/implantacoes/lote")) return "Implantando PPLs em lote...";
  if (path.startsWith("/implantacoes/transferir-lote")) return "Transferindo PPLs em lote...";
  if (path.startsWith("/implantacoes/desimplantar-lote")) return "Desimplantando PPLs em lote...";
  if (path.startsWith("/frequencias/lote")) return "Salvando frequências...";
  if (path.startsWith("/frequencias/corrigir")) return "Salvando alteração de frequência...";
  if (path.startsWith("/sincronizacao/sigep")) return "Sincronizando base de PPLs (SIGEP)...";
  if (path.startsWith("/sincronizacao/pular")) return "Registrando salto de sincronia...";
  if (path.startsWith("/ppls")) return "Salvando dados do PPL...";
  if (method === "DELETE" && path.startsWith("/setores")) return "Excluindo empresa / canteiro...";
  if (path.startsWith("/setores-internos")) return "Salvando setor interno...";
  if (path.startsWith("/designacoes-internas")) return "Salvando designação interna...";
  if (path.startsWith("/setores")) return "Salvando empresa / canteiro...";
  if (path.startsWith("/usuarios")) return "Atualizando usuário...";
  if (path.startsWith("/auth/trocar-senha")) return "Atualizando senha...";
  if (path.startsWith("/auth/login")) return "Autenticando...";
  return method === "DELETE" ? "Excluindo registro..." : "Processando operação no banco...";
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

function sanitizeBody(body?: BodyInit | null): unknown {
  if (typeof body !== "string") return undefined;
  try {
    const parsed = JSON.parse(body);
    if (parsed && typeof parsed === "object") {
      const clone = { ...parsed } as Record<string, unknown>;
      if ("senha" in clone) clone.senha = "***";
      if ("novaSenha" in clone) clone.novaSenha = "***";
      return clone;
    }
    return parsed;
  } catch {
    return body;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method ?? "GET").toUpperCase();
  const isMutation = method !== "GET";
  const startedAt = performance.now();

  if (isMutation) {
    console.log(`[DB ->] ${method} ${path}`, sanitizeBody(options.body));
    activeMutations++;
    notifyProgress({ active: true, label: getActionLabel(method, path) });
  }

  try {
    const token = getToken();
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      apikey: SUPABASE_KEY,
      ...(options.headers as Record<string, string> | undefined),
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    let res: Response;
    try {
      res = await fetch(`${BASE_URL}${path}`, {
        ...options,
        headers,
      });
    } catch (netErr) {
      const elapsedMs = Math.round(performance.now() - startedAt);
      console.error(`[DB ERRO REDE] ${method} ${path} (${elapsedMs}ms):`, netErr);
      throw new Error(
        "Sem conexão com a internet ou falha ao acessar o servidor. Verifique sua rede e tente novamente."
      );
    }

    const data = await res.json().catch(() => ({}));
    const elapsedMs = Math.round(performance.now() - startedAt);

    if (!res.ok) {
      const msg = data?.error || `Erro HTTP ${res.status}`;
      console.error(`[DB ERRO] ${method} ${path} (${elapsedMs}ms):`, msg, data);
      throw new Error(msg);
    }

    if (isMutation) {
      console.log(`[DB OK] ${method} ${path} (${elapsedMs}ms)`, data);
    }

    return data as T;
  } finally {
    if (isMutation) {
      activeMutations = Math.max(0, activeMutations - 1);
      if (activeMutations === 0) {
        notifyProgress({ active: false, label: "" });
      }
    }
  }
}

export const api = {
  authStatus: () => request<{ existeUsuario: boolean }>("/auth/status"),
  primeiroAcesso: (body: { nome: string; login: string; senha: string }) =>
    request<{ token: string; user: UsuarioSessao }>("/auth/primeiro-acesso", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  login: (body: { login: string; senha: string }) =>
    request<{ token: string; user: UsuarioSessao }>("/auth/login", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  me: () => request<{ user: UsuarioSessao }>("/auth/me"),
  trocarSenha: (body: { senhaAtual?: string; novaSenha: string }) =>
    request<{ ok: boolean; token: string; user: UsuarioSessao }>("/auth/trocar-senha", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  statusSincronizacao: () => request<StatusSincronizacao>("/sincronizacao/status"),
  sincronizarSigep: (body: {
    arquivoNome: string;
    ppls: { prontuario: string; nome: string; alojamento: string | null }[];
    analise?: AnaliseLayoutSigep;
  }) =>
    request<ResultadoSincronizacao>("/sincronizacao/sigep", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  registrarAnaliseSigep: (analise: AnaliseLayoutSigep) =>
    request<{ ok: boolean }>("/sincronizacao/analise", {
      method: "POST",
      body: JSON.stringify({ analise }),
    }),
  pularSincronizacao: () =>
    request<{ ok: boolean }>("/sincronizacao/pular", { method: "POST" }),
  obterRecursosSistema: () => request<RecursosSistemaResponse>("/sistema/recursos"),
  listarAuditoria: (params?: {
    usuarioId?: number;
    tabela?: string;
    acao?: string;
    dataInicial?: string;
    dataFinal?: string;
    limite?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.usuarioId) qs.set("usuarioId", String(params.usuarioId));
    if (params?.tabela) qs.set("tabela", params.tabela);
    if (params?.acao) qs.set("acao", params.acao);
    if (params?.dataInicial) qs.set("dataInicial", params.dataInicial);
    if (params?.dataFinal) qs.set("dataFinal", params.dataFinal);
    if (params?.limite) qs.set("limite", String(params.limite));
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return request<AuditoriaItem[]>(`/auditoria${suffix}`);
  },

  listarSetores: (somenteAtivos = false) =>
    request<Setor[]>(`/setores?somenteAtivos=${somenteAtivos}`),
  adicionarSetor: (nome: string) =>
    request<Setor>("/setores", { method: "POST", body: JSON.stringify({ nome }) }),
  editarSetor: (id: number, nome: string) =>
    request<Setor>(`/setores/${id}`, { method: "PUT", body: JSON.stringify({ nome }) }),
  alterarStatusSetor: (id: number, ativo: boolean) =>
    request<Setor>(`/setores/${id}/status`, { method: "PATCH", body: JSON.stringify({ ativo }) }),
  excluirSetor: (id: number, confirmacaoNome: string) =>
    request<{ ok: boolean }>(`/setores/${id}`, {
      method: "DELETE",
      body: JSON.stringify({ confirmacaoNome }),
    }),

  listarSetoresInternos: (somenteAtivos = false) =>
    request<SetorInterno[]>(`/setores-internos?somenteAtivos=${somenteAtivos}`),
  adicionarSetorInterno: (nome: string) =>
    request<SetorInterno>("/setores-internos", {
      method: "POST",
      body: JSON.stringify({ nome }),
    }),
  editarSetorInterno: (id: number, nome: string) =>
    request<SetorInterno>(`/setores-internos/${id}`, {
      method: "PUT",
      body: JSON.stringify({ nome }),
    }),
  alterarStatusSetorInterno: (id: number, ativo: boolean) =>
    request<SetorInterno>(`/setores-internos/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ ativo }),
    }),

  listarDesignacoesInternas: (params?: {
    setorInternoId?: number;
    situacao?: string;
    data?: string;
  }) => {
    const qs = new URLSearchParams();
    if (params?.setorInternoId) qs.set("setorInternoId", String(params.setorInternoId));
    if (params?.situacao) qs.set("situacao", params.situacao);
    if (params?.data) qs.set("data", params.data);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return request<DesignacaoInterna[]>(`/designacoes-internas${suffix}`);
  },
  criarDesignacaoInterna: (body: {
    pplId: number;
    setorInternoId: number;
    dataInicio: string;
    dataFim: string | null;
    observacao: string;
  }) =>
    request<DesignacaoInterna>("/designacoes-internas", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  atualizarDesignacaoInterna: (
    id: number,
    body: {
      setorInternoId: number;
      dataInicio: string;
      dataFim: string | null;
      situacao: "Ativa" | "Encerrada";
      observacao: string;
    }
  ) =>
    request<DesignacaoInterna>(`/designacoes-internas/${id}`, {
      method: "PUT",
      body: JSON.stringify(body),
    }),
  encerrarDesignacaoInterna: (id: number, dataFim?: string) =>
    request<DesignacaoInterna>(`/designacoes-internas/${id}/encerrar`, {
      method: "PATCH",
      body: JSON.stringify({ dataFim }),
    }),

  listarPPLs: (busca = "", somenteAtivos = false) =>
    request<PPL[]>(
      `/ppls?busca=${encodeURIComponent(busca)}&somenteAtivos=${somenteAtivos}`
    ),
  cadastrarPPL: (body: {
    prontuario: string;
    nome: string;
    alojamento: string;
    informacao?: string;
    observacoes: string;
  }) => request<PPL>("/ppls", { method: "POST", body: JSON.stringify(body) }),
  editarPPL: (
    id: number,
    body: {
      prontuario: string;
      nome: string;
      alojamento: string;
      informacao?: string;
      observacoes: string;
    }
  ) => request<PPL>(`/ppls/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  atualizarInfoFolhaPPL: (
    id: number,
    body: {
      data: string;
      informacao: string;
      observacoes: string;
      saida: string;
      retorno: string;
    }
  ) =>
    request<{
      id: number;
      informacao: string | null;
      observacoes: string | null;
      saida: string | null;
      retorno: string | null;
    }>(
      `/ppls/${id}/folha-info`,
      { method: "PATCH", body: JSON.stringify(body) }
    ),
  alterarStatusPPL: (id: number, ativo: boolean) =>
    request<PPL>(`/ppls/${id}/status`, { method: "PATCH", body: JSON.stringify({ ativo }) }),

  listarUsuarios: () => request<UsuarioItem[]>("/usuarios"),
  cadastrarUsuario: (body: {
    nome: string;
    login: string;
    senha: string;
    perfil: PerfilUsuario;
  }) => request<UsuarioItem>("/usuarios", { method: "POST", body: JSON.stringify(body) }),
  atualizarUsuario: (
    id: number,
    body: { nome: string; login: string; perfil: PerfilUsuario }
  ) => request<UsuarioItem>(`/usuarios/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  alterarStatusUsuario: (id: number, ativo: boolean) =>
    request<UsuarioItem>(`/usuarios/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ ativo }),
    }),
  redefinirSenhaUsuario: (id: number, novaSenha: string) =>
    request<{ ok: boolean }>(`/usuarios/${id}/senha`, {
      method: "PATCH",
      body: JSON.stringify({ novaSenha }),
    }),

  listarImplantacoesAtivas: () => request<ImplantacaoAtiva[]>("/implantacoes/ativas"),
  listarPPLsDisponiveis: () => request<PPLDisponivel[]>("/implantacoes/disponiveis"),
  implantarLote: (body: {
    pplIds: number[];
    setorId: number;
    dataInicio: string;
    motivo: string;
  }) => request("/implantacoes/lote", { method: "POST", body: JSON.stringify(body) }),
  transferirLote: (body: {
    pplIds: number[];
    novoSetorId: number;
    dataTransferencia: string;
    motivo: string;
  }) => request("/implantacoes/transferir-lote", { method: "POST", body: JSON.stringify(body) }),
  desimplantarLote: (body: { pplIds: number[]; dataFim: string; motivo: string }) =>
    request("/implantacoes/desimplantar-lote", { method: "POST", body: JSON.stringify(body) }),

  listarFrequenciasSetor: (setorId: number, data: string) =>
    request<FrequenciaPPLRow[]>(
      `/frequencias/ppls-setor?setorId=${setorId}&data=${encodeURIComponent(data)}`
    ),
  registrarFrequenciasLote: (body: {
    data: string;
    registros: {
      pplId: number;
      implantacaoId: number;
      status: StatusFrequencia;
      observacao: string;
    }[];
  }) => request("/frequencias/lote", { method: "POST", body: JSON.stringify(body) }),
  corrigirFrequencia: (body: {
    pplId: number;
    data: string;
    status: StatusFrequencia;
    observacao: string;
  }) => request("/frequencias/corrigir", { method: "PUT", body: JSON.stringify(body) }),

  folhaDiaria: (data: string) =>
    request<FolhaDiariaRow[]>(`/relatorios/folha-diaria?data=${encodeURIComponent(data)}`),
  relatorioMensal: (mes: string, dataInicial?: string, dataFinal?: string) => {
    const qs = new URLSearchParams();
    if (dataInicial && dataFinal) {
      qs.set("dataInicial", dataInicial);
      qs.set("dataFinal", dataFinal);
    } else {
      qs.set("mes", mes);
    }
    return request<RelatorioMensalRow[]>(`/relatorios/mensal?${qs.toString()}`);
  },
  relatorioIndividual: (pplId: number, dataInicial: string, dataFinal: string) =>
    request<RelatorioIndividualRow[]>(
      `/relatorios/individual?pplId=${pplId}&dataInicial=${encodeURIComponent(dataInicial)}&dataFinal=${encodeURIComponent(dataFinal)}`
    ),
};
