
using System;
using System.Drawing;
using System.Windows.Forms;
using ControleFrequencia.Dados;

namespace ControleFrequencia
{
    public class TelaPrimeiroAcesso : Form
    {
        private TextBox txtNome;
        private TextBox txtLogin;
        private TextBox txtSenha;
        private TextBox txtConfirmarSenha;
        private Button btnCadastrar;

        public TelaPrimeiroAcesso()
        {
            Text = "Primeiro acesso - Controle de Frequência";
            Size = new Size(520, 500);
            StartPosition = FormStartPosition.CenterScreen;
            FormBorderStyle = FormBorderStyle.FixedDialog;
            MaximizeBox = false;
            BackColor = Color.FromArgb(240, 244, 248);

            CriarInterface();
        }

        private void CriarInterface()
        {
            Label titulo = new Label
            {
                Text = "CADASTRO DO ADMINISTRADOR",
                Font = new Font("Arial", 17, FontStyle.Bold),
                ForeColor = Color.White,
                BackColor = Color.FromArgb(25, 50, 75),
                TextAlign = ContentAlignment.MiddleCenter,
                Dock = DockStyle.Top,
                Height = 75
            };

            Controls.Add(titulo);

            int largura = 390;
            int esquerda = 55;
            int topo = 105;

            txtNome = CriarCampo("Nome completo", esquerda, topo, largura);
            txtLogin = CriarCampo("Login", esquerda, topo + 75, largura);
            txtSenha = CriarCampo("Senha (mínimo 8 caracteres)", esquerda, topo + 150, largura, true);
            txtConfirmarSenha = CriarCampo("Confirme a senha", esquerda, topo + 225, largura, true);

            btnCadastrar = new Button
            {
                Text = "CADASTRAR ADMINISTRADOR",
                Location = new Point(esquerda, topo + 300),
                Size = new Size(largura, 45),
                BackColor = Color.FromArgb(35, 80, 120),
                ForeColor = Color.White,
                Font = new Font("Arial", 11, FontStyle.Bold),
                FlatStyle = FlatStyle.Flat,
                Cursor = Cursors.Hand
            };

            btnCadastrar.Click += BtnCadastrar_Click;

            Controls.Add(btnCadastrar);
        }

        private TextBox CriarCampo(
            string legenda,
            int esquerda,
            int topo,
            int largura,
            bool senha = false)
        {
            Label label = new Label
            {
                Text = legenda,
                Location = new Point(esquerda, topo),
                Size = new Size(largura, 22),
                Font = new Font("Arial", 10, FontStyle.Bold)
            };

            TextBox campo = new TextBox
            {
                Location = new Point(esquerda, topo + 25),
                Size = new Size(largura, 30),
                Font = new Font("Arial", 11),
                CharacterCasing = CharacterCasing.Normal,
                UseSystemPasswordChar = senha
            };

            Controls.Add(label);
            Controls.Add(campo);

            return campo;
        }

        private void BtnCadastrar_Click(object sender, EventArgs e)
        {
            if (txtSenha.Text != txtConfirmarSenha.Text)
            {
                MessageBox.Show(
                    "As senhas não coincidem.",
                    "Atenção",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Warning);
                return;
            }

            try
            {
                BancoDados.CadastrarPrimeiroAdministrador(
                    txtNome.Text,
                    txtLogin.Text,
                    txtSenha.Text);

                MessageBox.Show(
                    "Administrador cadastrado com sucesso!",
                    "Primeiro acesso",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Information);

                DialogResult = DialogResult.OK;
                Close();
            }
            catch (Exception ex)
            {
                MessageBox.Show(
                    ex.Message,
                    "Erro no cadastro",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error);
            }
        }
    }
}
