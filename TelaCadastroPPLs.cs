
using System;
using System.Drawing;
using System.Windows.Forms;
using ControleFrequencia.Dados;
using System.Collections.Generic;

namespace ControleFrequencia
{
    public class TelaCadastroPPLs : Form
    {
        private TextBox txtProntuario;
        private TextBox txtNome;
        private TextBox txtObservacoes;
        private ComboBox cmbAlojamento;
        private DataGridView grade;
        private int idSelecionado = 0;
        private bool pplSelecionadoAtivo = true;

   public TelaCadastroPPLs()
{
    CriarTela();
    CarregarPPLs();

    Button btnReativar = CriarBotao("REATIVAR PPL", 240);
    btnReativar.Location = new Point(240, 590);
    btnReativar.Click += ReativarPPL;
    Controls.Add(btnReativar);

    Load += (s, e) =>
    {
        tamanhoOriginal = ClientSize;
        GuardarMedidas(this);
    };

    Resize += (s, e) =>
    {
        RedimensionarControles(this);
    };
}
     
private void CriarTela()
{
    Text = "Cadastro de PPLs";
    Size = new Size(1000, 700);
    StartPosition = FormStartPosition.CenterScreen;
    BackColor = Color.FromArgb(240, 243, 247);

    Label titulo = new Label
    {
        Text = "CADASTRO DE PPLs",
        Dock = DockStyle.Top,
        Height = 65,
        BackColor = Color.FromArgb(25, 45, 70),
        ForeColor = Color.White,
        Font = new Font("Arial", 18, FontStyle.Bold),
        TextAlign = ContentAlignment.MiddleCenter
    };
    Controls.Add(titulo);

    Label lblProntuario = new Label
    {
        Text = "Prontuário:",
        Location = new Point(30, 90),
        AutoSize = true
    };
    Controls.Add(lblProntuario);

    txtProntuario = new TextBox
    {
        Location = new Point(30, 115),
        Width = 200,
        CharacterCasing = CharacterCasing.Upper
    };
    Controls.Add(txtProntuario);

    Label lblNome = new Label
    {
        Text = "Nome completo:",
        Location = new Point(260, 90),
        AutoSize = true
    };
    Controls.Add(lblNome);

    txtNome = new TextBox
    {
        Location = new Point(260, 115),
        Width = 650,
        CharacterCasing = CharacterCasing.Upper
    };
    Controls.Add(txtNome);

    Label lblAlojamento = new Label
    {
        Text = "Alojamento:",
        Location = new Point(30, 155),
        AutoSize = true
    };
    Controls.Add(lblAlojamento);

    cmbAlojamento = new ComboBox
    {
        Location = new Point(30, 180),
        Width = 200,
        DropDownStyle = ComboBoxStyle.DropDownList
    };

    cmbAlojamento.Items.AddRange(new object[]
    {
        "A", "B", "C", "D", "E"
    });

    Controls.Add(cmbAlojamento);

    Label lblObservacoes = new Label
    {
        Text = "Observações:",
        Location = new Point(260, 155),
        AutoSize = true
    };
    Controls.Add(lblObservacoes);

    txtObservacoes = new TextBox
    {
        Location = new Point(260, 180),
        Width = 650,
        Height = 55,
        Multiline = true,
        CharacterCasing = CharacterCasing.Upper
    };
    Controls.Add(txtObservacoes);

    Button btnNovo = CriarBotao("NOVO / LIMPAR", 30);
    btnNovo.Click += (s, e) => LimparCampos();
    Controls.Add(btnNovo);

    Button btnSalvar = CriarBotao("SALVAR CADASTRO", 260);
    btnSalvar.Click += SalvarPPL;
    Controls.Add(btnSalvar);

    Button btnEditar = CriarBotao("EDITAR", 490);
    btnEditar.Click += EditarPPL;
    Controls.Add(btnEditar);

    Button btnInativar = CriarBotao("INATIVAR", 720);
    btnInativar.Click += InativarPPL;
    Controls.Add(btnInativar);

    grade = new DataGridView
    {
        Location = new Point(30, 310),
        Size = new Size(880, 270),
        ReadOnly = true,
        AllowUserToAddRows = false,
        SelectionMode = DataGridViewSelectionMode.FullRowSelect,
        MultiSelect = false,
        AutoSizeColumnsMode = DataGridViewAutoSizeColumnsMode.Fill,
        BackgroundColor = Color.White
    };

    grade.Columns.Add("Id", "Id");
    grade.Columns.Add("Prontuario", "Prontuário");
    grade.Columns.Add("Nome", "Nome completo");
    grade.Columns.Add("Alojamento", "Alojamento");
    grade.Columns.Add("Ativo", "Ativo");

    grade.Columns["Id"].Visible = false;

    grade.CellClick += SelecionarPPL;
    Controls.Add(grade);

    Button btnAtualizar = CriarBotao("ATUALIZAR LISTA", 30);
    btnAtualizar.Location = new Point(30, 590);
    btnAtualizar.Click += (s, e) => CarregarPPLs();
    Controls.Add(btnAtualizar);
}


      
private Button CriarBotao(string texto, int posicaoX)
{
    Color corFundo;
    Color corMouse;
    Color corClique;

    switch (texto)
    {
        case "INATIVAR":
            corFundo = Color.FromArgb(180, 55, 55);
            corMouse = Color.FromArgb(205, 70, 70);
            corClique = Color.FromArgb(145, 40, 40);
            break;

        case "REATIVAR PPL":
            corFundo = Color.FromArgb(45, 125, 75);
            corMouse = Color.FromArgb(60, 150, 90);
            corClique = Color.FromArgb(30, 100, 60);
            break;

        case "EDITAR":
            corFundo = Color.FromArgb(40, 105, 155);
            corMouse = Color.FromArgb(55, 125, 180);
            corClique = Color.FromArgb(30, 80, 120);
            break;

        case "NOVO / LIMPAR":
            corFundo = Color.FromArgb(95, 110, 125);
            corMouse = Color.FromArgb(115, 130, 145);
            corClique = Color.FromArgb(75, 90, 105);
            break;

        default:
            corFundo = Color.FromArgb(35, 75, 115);
            corMouse = Color.FromArgb(48, 100, 145);
            corClique = Color.FromArgb(25, 55, 85);
            break;
    }

    Button botao = new Button();

    botao.Text = texto;
    botao.Location = new Point(posicaoX, 250);
    botao.Size = new Size(190, 42);
    botao.BackColor = corFundo;
    botao.ForeColor = Color.White;
    botao.Font = new Font("Arial", 10, FontStyle.Bold);
    botao.TextAlign = ContentAlignment.MiddleCenter;
    botao.FlatStyle = FlatStyle.Flat;
    botao.FlatAppearance.BorderSize = 0;
    botao.FlatAppearance.MouseOverBackColor = corMouse;
    botao.FlatAppearance.MouseDownBackColor = corClique;
    botao.Cursor = Cursors.Hand;
    botao.UseVisualStyleBackColor = false;

    return botao;
}

        private void SelecionarPPL(object sender, DataGridViewCellEventArgs e)
        {
            if (e.RowIndex < 0) return;

            var linha = grade.Rows[e.RowIndex];

            idSelecionado = Convert.ToInt32(linha.Cells["Id"].Value);
            txtProntuario.Text = linha.Cells["Prontuario"].Value.ToString();
            txtNome.Text = linha.Cells["Nome"].Value.ToString();

           var lista = BancoDados.ListarPPLsComAlojamento(true);

            foreach (var ppl in lista)
            {
                if (ppl.Id == idSelecionado)
                {
                   txtObservacoes.Text = ppl.Observacoes;
                   cmbAlojamento.Text = ppl.Alojamento;
                    break;
                }
            }
        }

        private void EditarPPL(object sender, EventArgs e)
        {
            if (idSelecionado == 0)
            {
                MessageBox.Show("Selecione um PPL na lista.");
                return;
            }

            try
            {
                BancoDados.EditarPPL(
                idSelecionado,
                txtProntuario.Text,
                txtNome.Text,
                txtObservacoes.Text,
                cmbAlojamento.Text
                );

                MessageBox.Show("Cadastro atualizado com sucesso!");
                LimparCampos();
                CarregarPPLs();
            }
            catch (Exception ex)
            {
                MessageBox.Show("Erro ao editar: " + ex.Message);
            }
        }

        private void InativarPPL(object sender, EventArgs e)
        {
            if (idSelecionado == 0)
            {
                MessageBox.Show("Selecione um PPL na lista.");
                return;
            }

            var resposta = MessageBox.Show(
                "Deseja realmente inativar este PPL?",
                "Confirmação",
                MessageBoxButtons.YesNo,
                MessageBoxIcon.Question
            );

            if (resposta != DialogResult.Yes) return;

            try
            {
                BancoDados.AlterarStatusPPL(idSelecionado, false);
                MessageBox.Show("PPL inativado com sucesso!");
                LimparCampos();
                CarregarPPLs();
            }
            catch (Exception ex)
            {
                MessageBox.Show("Erro ao inativar: " + ex.Message);
            }
        }


private void SalvarPPL(object sender, EventArgs e)
{
    if (string.IsNullOrWhiteSpace(txtProntuario.Text) ||
        string.IsNullOrWhiteSpace(txtNome.Text))
    {
        MessageBox.Show("Informe o prontuário e o nome completo.");
        return;
    }

    try
    {
        BancoDados.CadastrarPPL(
            txtProntuario.Text,
            txtNome.Text,
            txtObservacoes.Text,
            cmbAlojamento.Text
        );

        MessageBox.Show("PPL cadastrado com sucesso!");

        LimparCampos();
        CarregarPPLs();
    }
    catch (Exception ex)
    {
        MessageBox.Show("Não foi possível cadastrar: " + ex.Message);
    }
}

private readonly Dictionary<Control, (Rectangle Bounds, float Fonte)>
    medidasOriginais = new Dictionary<Control, (Rectangle, float)>();

private Size tamanhoOriginal;


        private void ReativarPPL(object sender, EventArgs e)
{
    if (idSelecionado == 0)
    {
        MessageBox.Show("Selecione um PPL na lista.");
        return;
    }

    var resposta = MessageBox.Show(
        "Deseja realmente reativar este PPL?",
        "Confirmação",
        MessageBoxButtons.YesNo,
        MessageBoxIcon.Question
    );

    if (resposta != DialogResult.Yes) return;

    try
    {
        BancoDados.AlterarStatusPPL(idSelecionado, true);

        MessageBox.Show("PPL reativado com sucesso!");

        LimparCampos();
        CarregarPPLs();
    }
    catch (Exception ex)
    {
        MessageBox.Show("Erro ao reativar: " + ex.Message);
    }
}


private void CarregarPPLs()
{
    grade.Rows.Clear();

    var lista = BancoDados.ListarPPLsComAlojamento(true);

    foreach (var ppl in lista)
    {
        grade.Rows.Add(
            ppl.Id,
            ppl.Prontuario,
            ppl.Nome,
            ppl.Alojamento,
            ppl.Ativo ? "Sim" : "Não"
        );
    }
}


        private void LimparCampos()
        {
            idSelecionado = 0;
            txtProntuario.Clear();
            txtNome.Clear();
            txtObservacoes.Clear();
            cmbAlojamento.SelectedIndex = -1;
            grade.ClearSelection();
            txtProntuario.Focus();
        }

private void GuardarMedidas(Control controle)
{
    foreach (Control filho in controle.Controls)
    {
        medidasOriginais[filho] = (filho.Bounds, filho.Font.Size);

        GuardarMedidas(filho);
    }
}

private void RedimensionarControles(Control controle)
{
    if (tamanhoOriginal.Width == 0 || tamanhoOriginal.Height == 0)
        return;

    float escalaX = (float)ClientSize.Width / tamanhoOriginal.Width;
    float escalaY = (float)ClientSize.Height / tamanhoOriginal.Height;

    float escalaFonte = Math.Min(escalaX, escalaY);

    foreach (Control filho in controle.Controls)
    {
        if (!medidasOriginais.ContainsKey(filho))
            continue;

        var medida = medidasOriginais[filho];

        filho.Bounds = new Rectangle(
            (int)(medida.Bounds.X * escalaX),
            (int)(medida.Bounds.Y * escalaY),
            (int)(medida.Bounds.Width * escalaX),
            (int)(medida.Bounds.Height * escalaY)
        );

        filho.Font = new Font(
            filho.Font.FontFamily,
            Math.Max(7, medida.Fonte * escalaFonte),
            filho.Font.Style
        );

        RedimensionarControles(filho);
    }
}

    }
}
