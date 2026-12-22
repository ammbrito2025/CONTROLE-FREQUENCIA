export type PerfilUsuario = "Administrador" | "Servidor";

export interface UsuarioSessao {
  id: number;
  nome: string;
  login: string;
  perfil: PerfilUsuario;
}

export interface Setor {
  id: number;
  nome: string;
  ativo: boolean;
}

export interface PPL {
  id: number;
  prontuario: string;
  nome: string;
  alojamento: string | null;
  observacoes: string | null;
  ativo: boolean;
  criado_em?: string;
}

export interface UsuarioItem {
  id: number;
  nome: string;
  login: string;
  perfil: PerfilUsuario;
  ativo: boolean;
  criado_em?: string;
}

export interface ImplantacaoAtiva {
  implantacao_id: number;
  ppl_id: number;
  prontuario: string;
  ppl_nome: string;
  setor_id: number;
  empresa: string;
  data_inicio: string;
  motivo: string;
}

export interface PPLDisponivel {
  id: number;
  prontuario: string;
  nome: string;
}

export type StatusFrequencia =
  | "Presente"
  | "Falta justificada"
  | "Falta injustificada"
  | "DSR";

export interface FrequenciaPPLRow {
  ppl_id: number;
  implantacao_id: number;
  prontuario: string;
  nome: string;
  status: StatusFrequencia | null;
  observacao: string;
  ja_registrado: boolean;
}

export interface FolhaDiariaRow {
  empresa: string;
  ppl_id: number;
  prontuario: string;
  nome: string;
  alojamento: string;
  observacoes: string;
}

export interface RelatorioMensalRow {
  empresa: string;
  ppl_id: number;
  prontuario: string;
  nome: string;
  dias_trabalhados: number;
  faltas_justificadas: number;
  faltas_injustificadas: number;
  dsr: number;
}

export interface RelatorioIndividualRow {
  data: string;
  empresa: string;
  status: StatusFrequencia;
  observacao: string;
}
