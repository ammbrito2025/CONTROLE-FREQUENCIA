
using System;
using System.Windows.Forms;
using ControleFrequencia.Dados;

namespace ControleFrequencia
{
    static class Program
    {
        [STAThread]
        static void Main()
        {
            ApplicationConfiguration.Initialize();

            try
            {
                ConexaoBanco.CriarBanco();

                if (!BancoDados.ExisteUsuario())
                {
                    using (TelaPrimeiroAcesso telaInicial = new TelaPrimeiroAcesso())
                    {
                        if (telaInicial.ShowDialog() != DialogResult.OK)
                            return;
                    }
                }

                int usuarioId;
                string nomeUsuario;
                string perfilUsuario;

                using (TelaLogin login = new TelaLogin())
                {
                    if (login.ShowDialog() != DialogResult.OK)
                        return;

                    usuarioId = login.UsuarioId;
                    nomeUsuario = login.NomeUsuario;
                    perfilUsuario = login.PerfilUsuario;
                }

                Application.Run(new Form1(
                    usuarioId,
                    nomeUsuario,
                    perfilUsuario));
            }
            catch (Exception ex)
            {
                MessageBox.Show(
                    "Erro ao abrir o sistema:\n\n" + ex.ToString(),
                    "Erro",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error);
            }
        }
    }
}
