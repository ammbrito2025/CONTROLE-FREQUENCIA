
using System;
using System.Drawing;
using System.Windows.Forms;
using ControleFrequencia.Dados;

namespace ControleFrequencia
{
    public class TelaLogin : Form
    {
        private TextBox txtLogin;
        private TextBox txtSenha;
        private Button btnEntrar;

        public int UsuarioId { get; private set; }
        public string NomeUsuario { get; private set; }
        public string PerfilUsuario { get; private set; }

        public TelaLogin()
        {
            Text = "Login - Controle de Frequência";
            Size = new Size(460, 390);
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
                Text = "CONTROLE DE FREQUÊNCIA",
                Font = new Font("Arial", 16, FontStyle.Bold),
                ForeColor = Color.White,
                BackColor = Color.FromArgb(25, 50, 75),
                TextAlign = ContentAlignment.MiddleCenter,
                Dock = DockStyle.Top,
                Height = 75
            };

            Controls.Add(titulo);

            Label lblLogin = new Label
            {
                Text = "LOGIN",
                Location = new Point(55, 105),
                Size = new Size(340, 22),
                Font = new Font("Arial", 10, FontStyle.Bold)
            };

            txtLogin = new TextBox
            {
                Location = new Point(55, 130),
                Size = new Size(340, 32),
                Font = new Font("Arial", 12),
                CharacterCasing = CharacterCasing.Lower
            };

            Label lblSenha = new Label
            {
                Text = "SENHA",
                Location = new Point(55, 180),
                Size = new Size(340, 22),
                Font = new Font("Arial", 10, FontStyle.Bold)
            };

            txtSenha = new TextBox
            {
                Location = new Point(55, 205),
                Size = new Size(340, 32),
                Font = new Font("Arial", 12),
                UseSystemPasswordChar = true
            };

            btnEntrar = new Button
            {
                Text = "ENTRAR",
                Location = new Point(55, 265),
                Size = new Size(340, 45),
                BackColor = Color.FromArgb(35, 80, 120),
                ForeColor = Color.White,
                Font = new Font("Arial", 11, FontStyle.Bold),
                FlatStyle = FlatStyle.Flat,
                Cursor = Cursors.Hand
            };

            btnEntrar.Click += BtnEntrar_Click;

            txtSenha.KeyDown += (s, e) =>
            {
                if (e.KeyCode == Keys.Enter)
                {
                    e.SuppressKeyPress = true;
                    BtnEntrar_Click(s, e);
                }
            };

            Controls.Add(lblLogin);
            Controls.Add(txtLogin);
            Controls.Add(lblSenha);
            Controls.Add(txtSenha);
            Controls.Add(btnEntrar);

            AcceptButton = btnEntrar;
        }

        private void BtnEntrar_Click(object sender, EventArgs e)
        {
            try
            {
                var usuario = BancoDados.AutenticarUsuario(
                    txtLogin.Text,
                    txtSenha.Text);

                if (usuario == null)
                {
                    MessageBox.Show(
                        "Login ou senha inválidos.",
                        "Acesso negado",
                        MessageBoxButtons.OK,
                        MessageBoxIcon.Warning);

                    txtSenha.Clear();
                    txtSenha.Focus();
                    return;
                }

                UsuarioId = usuario.Value.Id;
                NomeUsuario = usuario.Value.Nome;
                PerfilUsuario = usuario.Value.Perfil;

                DialogResult = DialogResult.OK;
                Close();
            }
            catch (Exception ex)
            {
                MessageBox.Show(
                    "Não foi possível realizar o acesso.\n\n" + ex.Message,
                    "Erro",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error);
            }
        }
    }
}
