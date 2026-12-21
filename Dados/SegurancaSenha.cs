
using System;
using System.Security.Cryptography;

namespace ControleFrequencia.Dados
{
    public static class SegurancaSenha
    {
        private const int Iteracoes = 600000;
        private const int TamanhoSal = 16;
        private const int TamanhoHash = 32;

        public static string GerarHash(string senha)
        {
            if (string.IsNullOrWhiteSpace(senha))
                throw new Exception("Informe uma senha.");

            byte[] sal = RandomNumberGenerator.GetBytes(TamanhoSal);

            byte[] hash = Rfc2898DeriveBytes.Pbkdf2(
                senha,
                sal,
                Iteracoes,
                HashAlgorithmName.SHA256,
                TamanhoHash
            );

            return $"{Iteracoes}.{Convert.ToBase64String(sal)}.{Convert.ToBase64String(hash)}";
        }

        public static bool VerificarSenha(string senha, string senhaArmazenada)
        {
            if (string.IsNullOrWhiteSpace(senha) ||
                string.IsNullOrWhiteSpace(senhaArmazenada))
                return false;

            try
            {
                string[] partes = senhaArmazenada.Split('.');

                if (partes.Length != 3)
                    return false;

                int iteracoes = int.Parse(partes[0]);

                if (iteracoes < 100000 || iteracoes > 1000000)
                    return false;

                byte[] sal = Convert.FromBase64String(partes[1]);
                byte[] hashOriginal = Convert.FromBase64String(partes[2]);

                if (sal.Length != TamanhoSal ||
                    hashOriginal.Length != TamanhoHash)
                    return false;

                byte[] hashCalculado = Rfc2898DeriveBytes.Pbkdf2(
                    senha,
                    sal,
                    iteracoes,
                    HashAlgorithmName.SHA256,
                    TamanhoHash
                );

                return CryptographicOperations.FixedTimeEquals(
                    hashOriginal,
                    hashCalculado
                );
            }
            catch
            {
                return false;
            }
        }
    }
}
