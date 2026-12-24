const LOGIN_REGEX = /^[a-zA-Z0-9._-]{3,50}$/;
const SCRIPT_OR_SQL_PATTERN =
  /(<|>|<\/|script|javascript:|onerror=|onload=|--|\/\*|\*\/|;|'|\\|"|\b(union|select|insert|update|delete|drop|alter|exec|xp_)\b)/i;

export function validarLoginSeguro(loginRaw: string): { valido: boolean; limpo: string; erro?: string } {
  const limpo = loginRaw.trim();
  if (!limpo) {
    return { valido: false, limpo, erro: "Informe o login." };
  }
  if (SCRIPT_OR_SQL_PATTERN.test(limpo) || !LOGIN_REGEX.test(limpo)) {
    return {
      valido: false,
      limpo,
      erro: "Login inválido. Use apenas letras, números, ponto (.), traço (-) ou sublinhado (_), sem espaços ou caracteres especiais.",
    };
  }
  return { valido: true, limpo };
}

export function sanitizarTextoSeguro(textoRaw: string): string {
  return textoRaw
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .trim();
}

export function validarSenhaForte(senha: string): string | null {
  if (!senha || senha.length < 8 || senha.length > 128) {
    return "A senha deve ter entre 8 e 128 caracteres.";
  }
  if (!/[a-zA-Z]/.test(senha) || !/[0-9]/.test(senha)) {
    return "A senha deve conter pelo menos uma letra e um número.";
  }
  return null;
}
