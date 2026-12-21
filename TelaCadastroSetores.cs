
using System;
using System.Drawing;
using System.Windows.Forms;

namespace ControleFrequencia
{
    public class TelaCadastroSetores : Form
    {
        private TextBox txtNome;
        private ListBox lstEmpresas;
        private Button btnAdicionar;
        private Button btnEditar;
        private Button btnExcluir;
        private Button btnLimpar;

        public TelaCadastroSetores()
        {
            ConfigurarTela();
            CarregarEmpresas();
        }

        private void ConfigurarTela()
        {
            Text = "CADASTRO DE EMPRESAS";
            Size = new Size(900, 500);
            StartPosition = FormStartPosition.CenterScreen;
            BackColor = Color.White;
            Font = new Font("Segoe UI", 10);
            FormBorderStyle = FormBorderStyle.FixedDialog;
            MaximizeBox = false;

            Label titulo = new Label
            {
                Text = "CADASTRO DE EMPRESAS / CANTEIROS",
                Location = new Point(25, 20),
                Size = new Size(580, 40),
                Font = new Font("Segoe UI", 16, FontStyle.Bold),
                ForeColor = Color.FromArgb(20, 55, 95)
            };

            Label lblNome = new Label
            {
                Text = "NOME DA EMPRESA:",
                Location = new Point(30, 85),
                AutoSize = true,
                Font = new Font("Segoe UI", 10, FontStyle.Bold)
            };

            txtNome = new TextBox
            {
                Location = new Point(30, 115),
                Size = new Size(560, 35),
                CharacterCasing = CharacterCasing.Upper,
                Font = new Font("Segoe UI", 11)
            };

            Label lblLista = new Label
            {
                Text = "EMPRESAS CADASTRADAS:",
                Location = new Point(30, 175),
                AutoSize = true,
                Font = new Font("Segoe UI", 10, FontStyle.Bold)
            };

            lstEmpresas = new ListBox
            {
                Location = new Point(30, 205),
                Size = new Size(560, 170),
                Font = new Font("Segoe UI", 10),
                IntegralHeight = false
            };

            btnAdicionar = CriarBotao("ADICIONAR", 30, 400);
            btnEditar = CriarBotao("EDITAR", 210, 400);
            btnExcluir = CriarBotao("EXCLUIR", 390, 400);
            btnLimpar = CriarBotao("LIMPAR", 570, 400);

            btnAdicionar.Click += AdicionarEmpresa;
            btnEditar.Click += EditarEmpresa;
            btnExcluir.Click += ExcluirEmpresa;
            btnLimpar.Click += (s, e) => LimparCampos();

            lstEmpresas.SelectedIndexChanged += (s, e) =>
            {
                if (lstEmpresas.SelectedItem != null)
                    txtNome.Text = lstEmpresas.SelectedItem.ToString();
            };

            Controls.AddRange(new Control[]
            {
                titulo,
                lblNome,
                txtNome,
                lblLista,
                lstEmpresas,
                btnAdicionar,
                btnEditar,
                btnExcluir,
                btnLimpar
            });
        }

        private Button CriarBotao(string texto, int x, int y)
        {
            return new Button
            {
                Text = texto,
                Location = new Point(x, y),
                Size = new Size(170, 42),
                BackColor = Color.FromArgb(20, 65, 110),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat,
                Font = new Font("Segoe UI", 10, FontStyle.Bold),
                Cursor = Cursors.Hand
            };
        }

        private void CarregarEmpresas()
        {
            lstEmpresas.Items.Clear();

            foreach (string empresa in CadastroSetores.Listar())
                lstEmpresas.Items.Add(empresa);
        }

        private void AdicionarEmpresa(object sender, EventArgs e)
        {
            try
            {
                CadastroSetores.Adicionar(txtNome.Text);
                CarregarEmpresas();
                LimparCampos();

                MessageBox.Show(
                    "Empresa cadastrada com sucesso!",
                    "Cadastro",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Information
                );
            }
            catch (Exception ex)
            {
                MessageBox.Show(ex.Message, "Atenção",
                    MessageBoxButtons.OK, MessageBoxIcon.Warning);
            }
        }

        private void EditarEmpresa(object sender, EventArgs e)
        {
            try
            {
                if (lstEmpresas.SelectedIndex < 0)
                {
                    MessageBox.Show("Selecione uma empresa na lista.");
                    return;
                }

                CadastroSetores.Editar(
                    lstEmpresas.SelectedIndex,
                    txtNome.Text
                );

                CarregarEmpresas();
                LimparCampos();

                MessageBox.Show(
                    "Empresa alterada com sucesso!",
                    "Cadastro",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Information
                );
            }
            catch (Exception ex)
            {
                MessageBox.Show(ex.Message, "Atenção",
                    MessageBoxButtons.OK, MessageBoxIcon.Warning);
            }
        }

        private void LimparCampos()
        {
            txtNome.Clear();
            lstEmpresas.ClearSelected();
            txtNome.Focus();
        }
            private void ExcluirEmpresa(object sender, EventArgs e)
        
{
    try
    {
        if (lstEmpresas.SelectedIndex < 0)
        {
            MessageBox.Show("Selecione uma empresa na lista.");
            return;
        }

        string empresa = lstEmpresas.SelectedItem.ToString();

        DialogResult resposta = MessageBox.Show(
            "Deseja realmente excluir a empresa:\n\n" + empresa + "?",
            "Confirmar exclusão",
            MessageBoxButtons.YesNo,
            MessageBoxIcon.Question
        );

        if (resposta != DialogResult.Yes)
            return;

        CadastroSetores.Excluir(lstEmpresas.SelectedIndex);

        CarregarEmpresas();
        LimparCampos();

        MessageBox.Show("Empresa excluída com sucesso!");
    }
    catch (Exception ex)
    {
        MessageBox.Show(ex.Message, "Atenção",
            MessageBoxButtons.OK, MessageBoxIcon.Warning);
    }
}
        }
    }

