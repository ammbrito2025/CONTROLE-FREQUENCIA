export type PerfilUsuario = "Administrador" | "Servidor";

export interface UsuarioSessao {
  id: number;
  nome: string;
  login: string;
  perfil: PerfilUsuario;
  trocar_senha?: boolean;
}

export interface Setor {
  id: number;
  nome: string;
  ativo: boolean;
}

export interface SetorInterno {
  id: number;
  nome: string;
  ativo: boolean;
  criado_em?: string;
}

export interface DesignacaoInterna {
  id: number;
  ppl_id: number;
  prontuario: string;
  ppl_nome: string;
  alojamento: string;
  ppl_ativo: boolean;
  setor_interno_id: number;
  setor_interno_nome: string;
  setor_interno_ativo: boolean;
  data_inicio: string;
  data_fim: string | null;
  situacao: "Ativa" | "Encerrada";
  observacao: string;
  empresa_externa: string | null;
}

export interface PPL {
  id: number;
  prontuario: string;
  nome: string;
  alojamento: string | null;
  informacao?: string | null;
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
  trocar_senha?: boolean;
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
  tipo?: "externo" | "interno";
  empresa: string;
  ppl_id: number;
  prontuario: string;
  nome: string;
  alojamento: string;
  saida: string;
  retorno: string;
  informacao: string;
  observacoes: string;
}

export interface RelatorioMensalRow {
  empresa: string;
  ppl_id: number;
  prontuario: string;
  nome: string;
  periodo_implantacao?: string;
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

export interface StatusSincronizacao {
  sincronizadoHoje: boolean;
  dataHoje: string;
  ultimaSincronizacao: {
    id: number;
    data_referencia: string;
    arquivo_nome: string | null;
    total_arquivo: number;
    inseridos: number;
    atualizados: number;
    inativados: number;
    criado_em: string;
    usuario_nome: string;
  } | null;
}

export interface ResultadoSincronizacao {
  ok: boolean;
  totalArquivo: number;
  inseridos: number;
  atualizados: number;
  inativados: number;
}

export interface AnaliseLayoutSigep {
  arquivoNome: string;
  valido: boolean;
  motivoRejeicao: string | null;
  totalExtraido: number;
  totalCalculadoPdf: number | null;
  temDivergencias: boolean;
  divergencias: string[];
  detalhes: Record<string, unknown>;
}

export interface TabelaUsoMetric {
  tabela: string;
  linhas_estimadas: number;
  tamanho_dados_bytes: number;
  tamanho_indices_bytes: number;
  tamanho_total_bytes: number;
  tamanho_total_pretty: string;
  leituras_seq: number;
  leituras_idx: number;
  insercoes: number;
  atualizacoes: number;
  exclusoes: number;
}

export interface RecursosSistemaResponse {
  banco: {
    database_size_bytes: number;
    database_size_pretty: string;
    limite_plano_bytes: number;
    postgres_version: string;
    conexoes_ativas: number;
    top_tabelas: TabelaUsoMetric[];
  };
  resumo: {
    ppls_ativos: number;
    ppls_inativos: number;
    setores_ativos: number;
    implantacoes_ativas: number;
    frequencias_total: number;
    usuarios_ativos: number;
  };
  acessos: {
    auditoria_total: number;
    eventos_24h: number;
    ultimos_eventos: {
      id: number;
      tabela: string;
      acao: string;
      data_hora: string;
      usuario_nome: string;
      usuario_login: string;
    }[];
  };
  sigep_analises: {
    total_divergencias: number;
    ultimas: {
      id: number;
      arquivo_nome: string | null;
      valido: boolean;
      motivo_rejeicao: string | null;
      total_extraido: number;
      tem_divergencias: boolean;
      divergencias: string[];
      criado_em: string;
    }[];
  };
}

export interface AuditoriaItem {
  id: number;
  usuario_id: number | null;
  usuario_nome: string;
  usuario_login: string;
  tabela: string;
  registro_id: number;
  acao: string;
  dados_anteriores: string | null;
  dados_novos: string | null;
  data_hora: string;
}
