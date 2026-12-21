
using System;
using System.Drawing;
using System.Windows.Forms;

namespace ControleFrequencia
{
    public partial class Form1 : Form
    {
        public int UsuarioId { get; private set; }
        public string NomeUsuario { get; private set; }
        public string PerfilUsuario { get; private set; }
        private Button btnPresenca;

        public Form1(int usuarioId, string nomeUsuario, string perfilUsuario)
        {
            InitializeComponent();

            UsuarioId = usuarioId;
            NomeUsuario = nomeUsuario;
            PerfilUsuario = perfilUsuario;

            CriarTela();
            btnPresenca.Click += (s, e) =>
    {
         using (var tela = new TelaFrequencia(UsuarioId))
       {
              tela.ShowDialog();
        }
    };
        }

        private void CriarTela()
        {
            this.Text = "CONTROLE DE FREQUÊNCIA";
            this.Size = new Size(1100, 700);
            this.StartPosition = FormStartPosition.CenterScreen;
            this.BackColor = Color.FromArgb(240, 243, 247);

            Label titulo = new Label();
            titulo.Text = "CONTROLE DE FREQUÊNCIA";
            titulo.Font = new Font("Arial", 22, FontStyle.Bold);
            titulo.ForeColor = Color.White;
            titulo.BackColor = Color.FromArgb(25, 45, 70);
            titulo.Location = new Point(0, 0);
            titulo.Size = new Size(1100, 90);
            titulo.TextAlign = ContentAlignment.MiddleCenter;

            this.Controls.Add(titulo);

            Label lblUsuario = new Label();
            lblUsuario.Text = "USUÁRIO: " + NomeUsuario +
                              "  |  PERFIL: " + PerfilUsuario;
            lblUsuario.Font = new Font("Arial", 10, FontStyle.Bold);
            lblUsuario.ForeColor = Color.FromArgb(40, 60, 80);
            lblUsuario.Location = new Point(0, 100);
            lblUsuario.Size = new Size(1100, 30);
            lblUsuario.TextAlign = ContentAlignment.MiddleCenter;

            this.Controls.Add(lblUsuario);

            Button btnPPLs = CriarBotao("CADASTRO DE PPLs", 150);
            Button btnSetores = CriarBotao("CADASTRO DE EMPRESAS / CANTEIROS", 230);
            btnPresenca = CriarBotao("REGISTRAR FREQUÊNCIA", 310);
            Button btnRelatorios = CriarBotao("RELATÓRIOS", 390);
btnRelatorios.Click += (sender, e) =>
{
    using (TelaRelatorios tela = new TelaRelatorios())
    {
        tela.ShowDialog(this);
    }
};

            Button btnUsuarios = CriarBotao("GERENCIAR USUÁRIOS", 470);
            Button btnImplantacao = CriarBotao("IMPLANTAÇÃO / TRANSFERÊNCIA DE PPLs", 550);
            btnImplantacao.Click += (sender, e) =>
{
    using (TelaImplantacao tela =
        new TelaImplantacao(UsuarioId))
    {
        tela.ShowDialog(this);
    }
};


btnUsuarios.Click += (sender, e) =>
{
    using (TelaGerenciarUsuarios tela =
        new TelaGerenciarUsuarios(UsuarioId))
    {
        tela.ShowDialog(this);
    }
};

// Somente administradores podem acessar o gerenciamento.
btnUsuarios.Visible = PerfilUsuario == "Administrador";

            btnPPLs.Click += (sender, e) =>
            {
                using (TelaCadastroPPLs tela = new TelaCadastroPPLs())
                {
                    tela.ShowDialog(this);
                }
            };

            btnSetores.Click += (sender, e) =>
            {
                using (TelaCadastroSetores tela = new TelaCadastroSetores())
                {
                    tela.ShowDialog(this);
                }
            };

            this.Controls.Add(btnPPLs);
            this.Controls.Add(btnSetores);
            this.Controls.Add(btnPresenca);
            this.Controls.Add(btnRelatorios);
            this.Controls.Add(btnUsuarios);
            this.Controls.Add(btnImplantacao);
            btnImplantacao.Visible = true;
            btnImplantacao.BringToFront();
      
            // Gerenciamento de usuários exclusivo do administrador.
            
        }

      
private Button CriarBotao(string texto, int posicaoY)
{
    Button botao = new Button();

    botao.Text = texto;

    // Tipografia
    botao.Font = new Font("Arial", 12, FontStyle.Bold);
    botao.ForeColor = Color.White;
    botao.TextAlign = ContentAlignment.MiddleCenter;

    // Dimensões e posição
    botao.Size = new Size(450, 55);
    botao.Location = new Point(325, posicaoY);

    // Cores institucionais
    botao.BackColor = Color.FromArgb(35, 75, 115);

    // Aparência
    botao.FlatStyle = FlatStyle.Flat;
    botao.FlatAppearance.BorderSize = 0;
    botao.FlatAppearance.MouseOverBackColor =
        Color.FromArgb(48, 100, 145);
    botao.FlatAppearance.MouseDownBackColor =
        Color.FromArgb(25, 55, 85);

    // Interação
    botao.Cursor = Cursors.Hand;
    botao.UseVisualStyleBackColor = false;

    return botao;
}

    }
}
