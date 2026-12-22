import type {
  FolhaDiariaRow,
  FrequenciaPPLRow,
  ImplantacaoAtiva,
  PerfilUsuario,
  PPL,
  PPLDisponivel,
  RelatorioIndividualRow,
  RelatorioMensalRow,
  Setor,
  StatusFrequencia,
  UsuarioItem,
  UsuarioSessao,
} from "./types";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;
const BASE_URL = `${SUPABASE_URL}/functions/v1/app-api`;
const TOKEN_KEY = "cf_session_token";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    apikey: SUPABASE_KEY,
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Erro HTTP ${res.status}`);
  }
  return data as T;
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

  listarSetores: (somenteAtivos = false) =>
    request<Setor[]>(`/setores?somenteAtivos=${somenteAtivos}`),
  adicionarSetor: (nome: string) =>
    request<Setor>("/setores", { method: "POST", body: JSON.stringify({ nome }) }),
  editarSetor: (id: number, nome: string) =>
    request<Setor>(`/setores/${id}`, { method: "PUT", body: JSON.stringify({ nome }) }),
  alterarStatusSetor: (id: number, ativo: boolean) =>
    request<Setor>(`/setores/${id}/status`, { method: "PATCH", body: JSON.stringify({ ativo }) }),

  listarPPLs: (busca = "", somenteAtivos = false) =>
    request<PPL[]>(
      `/ppls?busca=${encodeURIComponent(busca)}&somenteAtivos=${somenteAtivos}`
    ),
  cadastrarPPL: (body: {
    prontuario: string;
    nome: string;
    alojamento: string;
    observacoes: string;
  }) => request<PPL>("/ppls", { method: "POST", body: JSON.stringify(body) }),
  editarPPL: (
    id: number,
    body: { prontuario: string; nome: string; alojamento: string; observacoes: string }
  ) => request<PPL>(`/ppls/${id}`, { method: "PUT", body: JSON.stringify(body) }),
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

  folhaDiaria: (data: string) =>
    request<FolhaDiariaRow[]>(`/relatorios/folha-diaria?data=${encodeURIComponent(data)}`),
  relatorioMensal: (mes: string) =>
    request<RelatorioMensalRow[]>(`/relatorios/mensal?mes=${encodeURIComponent(mes)}`),
  relatorioIndividual: (pplId: number, dataInicial: string, dataFinal: string) =>
    request<RelatorioIndividualRow[]>(
      `/relatorios/individual?pplId=${pplId}&dataInicial=${encodeURIComponent(dataInicial)}&dataFinal=${encodeURIComponent(dataFinal)}`
    ),
};
