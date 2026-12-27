export const MAX_PRONTUARIOS_LOTE = 20;

export function extrairProntuariosTexto(texto: string): string[] {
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

export function processarLoteProntuarios(
  texto: string,
  listaDisponivel: { ppl_id: number; prontuario: string }[],
  jaSelecionados: number[],
  limite = MAX_PRONTUARIOS_LOTE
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
    if (novosSelecionados.length >= limite) {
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
