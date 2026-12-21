
using System;
using System.Drawing;
using System.Windows.Forms;
using ControleFrequencia.Dados;

namespace ControleFrequencia
{
    public class TelaGerenciarUsuarios : Form
    {
        private TextBox txtNome;
        private TextBox txtLogin;
        private TextBox txtSenha;
        private TextBox txtConfirmarSenha;
        private ComboBox cmbPerfil;
        private DataGridView gradeUsuarios;
        private int? usuarioEmEdicaoId = null;
        private Button btnCadastrar;
        private Button btnLimpar;

        private readonly int usuarioLogadoId;

        public TelaGerenciarUsuarios(int usuarioId)
        {
            usuarioLogadoId = usuarioId;

            Text = "Gerenciamento de Usuários";
            Size = new Size(1000, 700);
            StartPosition = FormStartPosition.CenterParent;
            BackColor = Color.FromArgb(240, 243, 247);

            CriarInterface();
            ListarUsuarios();
        }

       
private void CriarInterface()
{
    Label titulo = new Label
    {
        Text = "GERENCIAMENTO DE USUÁRIOS",
        Font = new Font("Arial", 18, FontStyle.Bold),
        ForeColor = Color.White,
        BackColor = Color.FromArgb(25, 45, 70),
        Dock = DockStyle.Top,
        Height = 65,
        TextAlign = ContentAlignment.MiddleCenter
    };

    Controls.Add(titulo);

    // PRIMEIRA LINHA
    Label lblNome = CriarLabel("NOME DO SERVIDOR", 25, 85);
    txtNome = CriarTexto(25, 110, 430);

    Label lblLogin = CriarLabel("LOGIN", 490, 85);
    txtLogin = CriarTexto(490, 110, 470);

    // SEGUNDA LINHA
    Label lblSenha = CriarLabel("SENHA", 25, 165);
    txtSenha = CriarTexto(25, 190, 430);
    txtSenha.UseSystemPasswordChar = true;

    Label lblConfirmar = CriarLabel("CONFIRMAR SENHA", 490, 165);
    txtConfirmarSenha = CriarTexto(490, 190, 470);
    txtConfirmarSenha.UseSystemPasswordChar = true;

    // PERFIL
    Label lblPerfil = CriarLabel("PERFIL", 25, 245);

    cmbPerfil = new ComboBox
    {
        Location = new Point(25, 270),
        Size = new Size(200, 30),
        Font = new Font("Arial", 11),
        DropDownStyle = ComboBoxStyle.DropDownList
    };

    cmbPerfil.Items.Add("Servidor");
    cmbPerfil.Items.Add("Administrador");
    cmbPerfil.SelectedIndex = 0;

   

// BOTÕES DE AÇÃO - SEIS BOTÕES NA MESMA LINHA

btnCadastrar = CriarBotao(
    "CADASTRAR", 25, 330, 145);

Button btnEditar = CriarBotao(
    "EDITAR", 180, 330, 145);

Button btnInativar = CriarBotao(
    "INATIVAR", 335, 330, 145);

Button btnReativar = CriarBotao(
    "REATIVAR", 490, 330, 145);

Button btnRedefinirSenha = CriarBotao(
    "REDEFINIR SENHA", 645, 330, 180);

btnLimpar = CriarBotao(
    "LIMPAR", 835, 330, 145);


// EVENTOS DOS BOTÕES

btnCadastrar.Click += BtnCadastrar_Click;
// btnEditar.Click += BtnEditar_Click;
btnInativar.Click += BtnInativar_Click;
btnReativar.Click += BtnReativar_Click;
btnRedefinirSenha.Click += BtnRedefinirSenha_Click;

btnLimpar.Click += (sender, e) =>
{
    LimparCampos();
};


    // GRADE DE USUÁRIOS
    gradeUsuarios = new DataGridView
    {
        Location = new Point(25, 375),
        Size = new Size(935, 270),
        ReadOnly = true,
        AllowUserToAddRows = false,
        AllowUserToDeleteRows = false,
        SelectionMode = DataGridViewSelectionMode.FullRowSelect,
        MultiSelect = false,
        AutoSizeColumnsMode = DataGridViewAutoSizeColumnsMode.Fill,
        BackgroundColor = Color.White,
        RowHeadersVisible = false
        
    };

    gradeUsuarios.Columns.Add("Id", "ID");
    gradeUsuarios.Columns.Add("Nome", "NOME");
    gradeUsuarios.Columns.Add("Login", "LOGIN");
    gradeUsuarios.Columns.Add("Perfil", "PERFIL");
    gradeUsuarios.Columns.Add("Ativo", "STATUS");

    gradeUsuarios.Columns["Id"].Visible = false;

    // Distribuição das colunas
    gradeUsuarios.Columns["Nome"].FillWeight = 150;
    gradeUsuarios.Columns["Login"].FillWeight = 90;
    gradeUsuarios.Columns["Perfil"].FillWeight = 90;
    gradeUsuarios.Columns["Ativo"].FillWeight = 70;

    // ADICIONAR CONTROLES À TELA
    Controls.Add(lblNome);
    Controls.Add(txtNome);
    Controls.Add(lblLogin);
    Controls.Add(txtLogin);
    Controls.Add(lblSenha);
    Controls.Add(txtSenha);
    Controls.Add(lblConfirmar);
    Controls.Add(txtConfirmarSenha);
    Controls.Add(lblPerfil);
    Controls.Add(cmbPerfil);
    Controls.Add(btnCadastrar);
    Controls.Add(btnEditar);
    Controls.Add(btnInativar);
    Controls.Add(btnReativar);
    Controls.Add(gradeUsuarios);
    Controls.Add(btnLimpar);
    Controls.Add(btnRedefinirSenha);
}

        private Label CriarLabel(string texto, int x, int y)
        {
            return new Label
            {
                Text = texto,
                Location = new Point(x, y),
                Size = new Size(250, 22),
                Font = new Font("Arial", 9, FontStyle.Bold)
            };
        }

        private TextBox CriarTexto(int x, int y, int largura)
        {
            return new TextBox
            {
                Location = new Point(x, y),
                Size = new Size(largura, 30),
                Font = new Font("Arial", 11)
            };
        }

        private Button CriarBotao(
            string texto, int x, int y, int largura)
        {
            return new Button
            {
                Text = texto,
                Location = new Point(x, y),
                Size = new Size(largura, 38),
                BackColor = Color.FromArgb(35, 75, 115),
                ForeColor = Color.White,
                Font = new Font("Arial", 9, FontStyle.Bold),
                FlatStyle = FlatStyle.Flat,
                Cursor = Cursors.Hand
            };
        }

        private void ListarUsuarios()
        {
            gradeUsuarios.Rows.Clear();

            foreach (var usuario in BancoDados.ListarUsuarios())
            {
                gradeUsuarios.Rows.Add(
                    usuario.Id,
                    usuario.Nome,
                    usuario.Login,
                    usuario.Perfil,
                    usuario.Ativo ? "ATIVO" : "INATIVO"
                );
            }
        }

        private void BtnCadastrar_Click(object sender, EventArgs e)
        {
            if (txtSenha.Text != txtConfirmarSenha.Text)
            {
                MessageBox.Show("As senhas não coincidem.");
                return;
            }

            if (txtSenha.Text.Length < 8)
            {
                MessageBox.Show("A senha deve ter pelo menos 8 caracteres.");
                return;
            }

            try
            {
                BancoDados.CadastrarUsuario(
                    txtNome.Text,
                    txtLogin.Text,
                    txtSenha.Text,
                    cmbPerfil.SelectedItem.ToString()
                );

                MessageBox.Show(
                    "Usuário cadastrado com sucesso!",
                    "Cadastro",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Information
                );

                LimparCampos();
                ListarUsuarios();
            }
            catch (Exception ex)
            {
                MessageBox.Show(
                    ex.Message,
                    "Erro",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
            }
        }

        private int ObterUsuarioSelecionado()
        {
            if (gradeUsuarios.SelectedRows.Count == 0)
                throw new Exception("Selecione um usuário na lista.");

            return Convert.ToInt32(
                gradeUsuarios.SelectedRows[0].Cells["Id"].Value
            );
        }

        private void BtnInativar_Click(object sender, EventArgs e)
        {
            try
            {
                int id = ObterUsuarioSelecionado();

                if (MessageBox.Show(
                    "Deseja realmente inativar este usuário?",
                    "Confirmar",
                    MessageBoxButtons.YesNo,
                    MessageBoxIcon.Question) != DialogResult.Yes)
                    return;

                BancoDados.AlterarStatusUsuario(
                    id, false, usuarioLogadoId);

                MessageBox.Show("Usuário inativado com sucesso!");

                ListarUsuarios();
            }
            catch (Exception ex)
            {
                MessageBox.Show(ex.Message, "Atenção");
            }
        }

        private void BtnReativar_Click(object sender, EventArgs e)
        {
            try
            {
                int id = ObterUsuarioSelecionado();

                BancoDados.AlterarStatusUsuario(
                    id, true, usuarioLogadoId);

                MessageBox.Show("Usuário reativado com sucesso!");

                ListarUsuarios();
            }
            catch (Exception ex)
            {
                MessageBox.Show(ex.Message, "Atenção");
            }
        }


private void BtnRedefinirSenha_Click(object sender, EventArgs e)
{
    try
    {
        int id = ObterUsuarioSelecionado();

        string nome = gradeUsuarios.SelectedRows[0]
            .Cells["Nome"].Value.ToString();

        string login = gradeUsuarios.SelectedRows[0]
            .Cells["Login"].Value.ToString();

        using Form janela = new Form
        {
            Text = "Redefinir senha",
            Size = new Size(420, 270),
            StartPosition = FormStartPosition.CenterParent,
            FormBorderStyle = FormBorderStyle.FixedDialog,
            MaximizeBox = false,
            MinimizeBox = false,
            BackColor = Color.White
        };

        Label lblUsuario = new Label
        {
            Text = $"Usuário: {nome} ({login})",
            Location = new Point(20, 20),
            Size = new Size(360, 25),
            Font = new Font("Arial", 10, FontStyle.Bold)
        };

        Label lblNova = new Label
        {
            Text = "Nova senha:",
            Location = new Point(20, 65),
            Size = new Size(150, 22)
        };

        TextBox txtNova = new TextBox
        {
            Location = new Point(20, 88),
            Size = new Size(360, 28),
            UseSystemPasswordChar = true
        };

        Label lblConfirmar = new Label
        {
            Text = "Confirmar nova senha:",
            Location = new Point(20, 125),
            Size = new Size(200, 22)
        };

        TextBox txtConfirmar = new TextBox
        {
            Location = new Point(20, 148),
            Size = new Size(360, 28),
            UseSystemPasswordChar = true
        };

        Button btnConfirmar = new Button
        {
            Text = "CONFIRMAR",
            Location = new Point(110, 190),
            Size = new Size(130, 35),
            BackColor = Color.FromArgb(35, 75, 115),
            ForeColor = Color.White,
            FlatStyle = FlatStyle.Flat
        };

        Button btnCancelar = new Button
        {
            Text = "CANCELAR",
            Location = new Point(250, 190),
            Size = new Size(130, 35),
            DialogResult = DialogResult.Cancel
        };

        btnConfirmar.Click += (s, ev) =>
        {
            if (txtNova.Text.Length < 8)
            {
                MessageBox.Show(
                    "A senha deve ter pelo menos 8 caracteres.",
                    "Atenção",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Warning);

                txtNova.Focus();
                return;
            }

            if (txtNova.Text != txtConfirmar.Text)
            {
                MessageBox.Show(
                    "As senhas não coincidem.",
                    "Atenção",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Warning);

                txtConfirmar.Clear();
                txtConfirmar.Focus();
                return;
            }

            janela.DialogResult = DialogResult.OK;
            janela.Close();
        };

        janela.Controls.Add(lblUsuario);
        janela.Controls.Add(lblNova);
        janela.Controls.Add(txtNova);
        janela.Controls.Add(lblConfirmar);
        janela.Controls.Add(txtConfirmar);
        janela.Controls.Add(btnConfirmar);
        janela.Controls.Add(btnCancelar);

        janela.AcceptButton = btnConfirmar;
        janela.CancelButton = btnCancelar;

        if (janela.ShowDialog(this) != DialogResult.OK)
            return;

        BancoDados.RedefinirSenhaUsuario(id, txtNova.Text);

        MessageBox.Show(
            "Senha redefinida com sucesso!",
            "Sucesso",
            MessageBoxButtons.OK,
            MessageBoxIcon.Information);
    }
    catch (Exception ex)
    {
        MessageBox.Show(
            ex.Message,
            "Atenção",
            MessageBoxButtons.OK,
            MessageBoxIcon.Warning);
    }
}


        private void LimparCampos()
        {
            txtNome.Clear();
            txtLogin.Clear();
            txtSenha.Clear();
            txtConfirmarSenha.Clear();
            cmbPerfil.SelectedIndex = 0;
            txtNome.Focus();
        }
    }
}
