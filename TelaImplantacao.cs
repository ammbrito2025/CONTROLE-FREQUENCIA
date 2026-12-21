using System;
using System.Drawing;
using System.Linq;
using System.Collections.Generic;
using System.Windows.Forms;
using ControleFrequencia.Dados;

namespace ControleFrequencia
{
    public class TelaImplantacao : Form
    {
        private TextBox txtProntuario;
        private ListBox lstPPLSelecionados;
        private ComboBox cmbEmpresa;
        private DateTimePicker dtpDataInicio;
        private TextBox txtMotivo;
        private DataGridView grade;
        private int usuarioLogadoId;
        private readonly Dictionary<Control, (Rectangle Bounds, float Fonte)>
    medidasOriginais = new Dictionary<Control, (Rectangle, float)>();

private Size tamanhoOriginal;

        private class PPLSelecionado
        {
            public int Id { get; set; }
            public string Texto { get; set; }

            public override string ToString() => Texto;
        }

       public TelaImplantacao(int usuarioId)
{
    usuarioLogadoId = usuarioId;

    CriarTela();
    CarregarListas();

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
            Text = "Implantação e Transferência ";
            WindowState = FormWindowState.Maximized;
            StartPosition = FormStartPosition.CenterScreen;
            BackColor = Color.FromArgb(240, 243, 247);

            var titulo = new Label
            {
                Text = "IMPLANTAÇÃO E TRANSFERÊNCIA DE PPLs",
                Dock = DockStyle.Top,
                Height = 65,
                BackColor = Color.FromArgb(25, 45, 70),
                ForeColor = Color.White,
                Font = new Font("Arial", 17, FontStyle.Bold),
                TextAlign = ContentAlignment.MiddleCenter
            };
            Controls.Add(titulo);

            Controls.Add(new Label { Text = "Digite o prontuário:", Location = new Point(30, 85), AutoSize = true });

            txtProntuario = new TextBox { Location = new Point(30, 110), Width = 250 };
            txtProntuario.KeyDown += (s, e) =>
            {
                if (e.KeyCode == Keys.Enter)
                {
                    AdicionarPPLLista();
                    e.SuppressKeyPress = true;
                }
            };
            Controls.Add(txtProntuario);

            var btnAdicionar = CriarBotao("ADICIONAR PPL", 300, 108, 180);

            btnAdicionar.Click += (s, e) => AdicionarPPLLista();

            Controls.Add(btnAdicionar);

            Controls.Add(new Label { Text = "PPLs selecionados (máximo 10):", Location = new Point(30, 150), AutoSize = true });

            lstPPLSelecionados = new ListBox
            {
                Location = new Point(30, 175),
                Size = new Size(450, 105)
            };
            Controls.Add(lstPPLSelecionados);

            var btnRemover = CriarBotao("REMOVER SELECIONADO", 30, 285, 250);

            EstilizarBotao(btnRemover, Color.FromArgb(100, 110, 125));

            btnRemover.Click += (s, e) => RemoverPPLLista();
            Controls.Add(btnRemover);

            Controls.Add(new Label { Text = "Empresa / Canteiro:", Location = new Point(520, 85), AutoSize = true });
            cmbEmpresa = new ComboBox
            {
                Location = new Point(520, 110),
                Width = 450,
                DropDownStyle = ComboBoxStyle.DropDownList
            };
            Controls.Add(cmbEmpresa);

            Controls.Add(new Label { Text = "Data da operação:", Location = new Point(30, 335), AutoSize = true });
            dtpDataInicio = new DateTimePicker
            {
                Location = new Point(30, 360),
                Width = 200,
                Format = DateTimePickerFormat.Short
            };
            Controls.Add(dtpDataInicio);

            Controls.Add(new Label { Text = "Motivo / Observação:", Location = new Point(270, 335), AutoSize = true });
            txtMotivo = new TextBox
            {
                Location = new Point(270, 360),
                Width = 700,
                CharacterCasing = CharacterCasing.Upper
            };
            Controls.Add(txtMotivo);

            var btnImplantar = CriarBotao("REGISTRAR IMPLANTAÇÃO", 30, 415, 220);

            EstilizarBotao(btnImplantar, Color.FromArgb(100, 110, 125));

            btnImplantar.Click += (s, e) => RegistrarImplantacao();
            Controls.Add(btnImplantar);

            var btnAtualizar = CriarBotao("ATUALIZAR LISTA", 265, 415, 180);

            EstilizarBotao(btnAtualizar, Color.FromArgb(100, 110, 125));

            btnAtualizar.Click += (s, e) => CarregarListas();
            Controls.Add(btnAtualizar);

            var btnTransferir = CriarBotao("TRANSFERIR PPLs", 460, 415, 200);

            EstilizarBotao(btnTransferir, Color.FromArgb(100, 110, 125));

            btnTransferir.Click += (s, e) => TransferirPPLTela();
            Controls.Add(btnTransferir);

          var btnDesimplantar = CriarBotao("DESIMPLANTAR PPLs", 675, 415, 200);

              EstilizarBotao(btnDesimplantar, Color.FromArgb(190, 105, 45));

              btnDesimplantar.Click += (s, e) => DesimplantarPPLTela();
              Controls.Add(btnDesimplantar);

            grade = new DataGridView
            {
                Location = new Point(30, 475),
                Size = new Size(940, 195),
                ReadOnly = true,
                AllowUserToAddRows = false,
                SelectionMode = DataGridViewSelectionMode.FullRowSelect,
                MultiSelect = false,
                AutoSizeColumnsMode = DataGridViewAutoSizeColumnsMode.Fill,
                BackgroundColor = Color.White,
                RowTemplate = { Height = 36 },

AutoSizeRowsMode = DataGridViewAutoSizeRowsMode.AllCells,

ColumnHeadersHeight = 38,
ColumnHeadersHeightSizeMode =
    DataGridViewColumnHeadersHeightSizeMode.DisableResizing,

DefaultCellStyle =
{
    Font = new Font("Segoe UI", 11F),
    WrapMode = DataGridViewTriState.False
},
            };
            grade.Columns.Add("PPLId", "PPLId");
            grade.Columns["PPLId"].Visible = false;
            grade.Columns.Add("PPL", "PPL");
            grade.Columns.Add("Empresa", "Empresa / Canteiro");
            grade.Columns.Add("DataInicio", "Data de início");
            Controls.Add(grade);

   
         Load += (s, e) =>
       {
         tamanhoOriginal = new Size(1020, 700);
         GuardarMedidas(this);
         RedimensionarControles(this);
        };

          Resize += (s, e) =>
        {
           RedimensionarControles(this);
        };
}

private void EstilizarBotao(Button botao, Color cor)
{
    botao.BackColor = cor;
    botao.ForeColor = Color.White;
    botao.FlatStyle = FlatStyle.Flat;
    botao.FlatAppearance.BorderSize = 0;
    botao.Font = new Font("Segoe UI", 10, FontStyle.Bold);
    botao.Cursor = Cursors.Hand;
    botao.Height = 40;

    botao.FlatAppearance.MouseOverBackColor =
        ControlPaint.Light(cor, 0.18f);

    botao.FlatAppearance.MouseDownBackColor =
        ControlPaint.Dark(cor, 0.15f);
}

        private Button CriarBotao(string texto, int x, int y, int largura)
        {
            return new Button
            {
                Text = texto,
                Location = new Point(x, y),
                Size = new Size(largura, 42),
                BackColor = Color.FromArgb(35, 75, 115),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat,
                Font = new Font("Arial", 9, FontStyle.Bold)
            };
        }

        private List<int> ObterIdsSelecionados()
        {
            return lstPPLSelecionados.Items
                .Cast<PPLSelecionado>()
                .Select(p => p.Id)
                .ToList();
        }

        private void AdicionarPPLLista()
        {
            string prontuario = txtProntuario.Text.Trim();
            if (string.IsNullOrWhiteSpace(prontuario))
            {
                MessageBox.Show("Digite o prontuário do PPL.");
                txtProntuario.Focus();
                return;
            }

            if (lstPPLSelecionados.Items.Count >= 10)
            {
                MessageBox.Show("O limite é de 10 PPLs por operação.");
                return;
            }

            var ppl = BancoDados.ListarPPLs()
                .FirstOrDefault(p => p.Prontuario.Trim().Equals(
                    prontuario, StringComparison.OrdinalIgnoreCase));

            if (ppl.Id == 0)
            {
                MessageBox.Show("PPL não encontrado ou inativo.");
                txtProntuario.Clear();
                txtProntuario.Focus();
                return;
            }

            if (lstPPLSelecionados.Items.Cast<PPLSelecionado>().Any(p => p.Id == ppl.Id))
            {
                MessageBox.Show("Este PPL já está na lista.");
                txtProntuario.Clear();
                txtProntuario.Focus();
                return;
            }

            lstPPLSelecionados.Items.Add(new PPLSelecionado
            {
                Id = ppl.Id,
                Texto = ppl.Prontuario + " - " + ppl.Nome
            });

            txtProntuario.Clear();
            txtProntuario.Focus();
        }

        private void RemoverPPLLista()
        {
            if (lstPPLSelecionados.SelectedIndex < 0)
            {
                MessageBox.Show("Selecione um PPL para remover.");
                return;
            }
            lstPPLSelecionados.Items.RemoveAt(lstPPLSelecionados.SelectedIndex);
        }

        private bool ValidarLista()
        {
            if (lstPPLSelecionados.Items.Count == 0)
            {
                MessageBox.Show("Adicione pelo menos um PPL à lista.");
                txtProntuario.Focus();
                return false;
            }
            return true;
        }

        private bool ValidarEmpresa()
        {
            if (cmbEmpresa.SelectedIndex < 0)
            {
                MessageBox.Show("Selecione a empresa ou canteiro.");
                cmbEmpresa.Focus();
                return false;
            }
            return true;
        }

        private bool ValidarMotivo()
        {
            if (string.IsNullOrWhiteSpace(txtMotivo.Text))
            {
                MessageBox.Show("Informe o motivo / observação da operação.");
                txtMotivo.Focus();
                return false;
            }
            return true;
        }

        private void LimparOperacao()
        {
            lstPPLSelecionados.Items.Clear();
            txtProntuario.Clear();
            cmbEmpresa.SelectedIndex = -1;
            txtMotivo.Clear();
            CarregarImplantacoes();
            txtProntuario.Focus();
        }

        private void RegistrarImplantacao()
        {
            try
            {
                if (!ValidarLista() || !ValidarEmpresa() || !ValidarMotivo())
                    return;

                var ids = ObterIdsSelecionados();
                int setorId = Convert.ToInt32(cmbEmpresa.SelectedValue);
                DateTime data = dtpDataInicio.Value.Date;
                string motivo = txtMotivo.Text.Trim();

                var confirmacao = MessageBox.Show(
                    $"Confirma a implantação de {ids.Count} PPL(s) na empresa selecionada?",
                    "Confirmar implantação", MessageBoxButtons.YesNo, MessageBoxIcon.Question);

                if (confirmacao != DialogResult.Yes)
                    return;

                BancoDados.ImplantarPPLsEmLote(ids, setorId, data, usuarioLogadoId, motivo);
                MessageBox.Show("Implantações registradas com sucesso.", "Sucesso",
                    MessageBoxButtons.OK, MessageBoxIcon.Information);
                LimparOperacao();
            }
            catch (Exception ex)
            {
                MessageBox.Show("Não foi possível registrar as implantações:\n\n" + ex.Message,
                    "Erro", MessageBoxButtons.OK, MessageBoxIcon.Error);
            }
        }

        private void TransferirPPLTela()
        {
            try
            {
                if (!ValidarLista() || !ValidarEmpresa() || !ValidarMotivo())
                    return;

                DateTime data = dtpDataInicio.Value.Date;
                if (data > DateTime.Today)
                {
                    MessageBox.Show("Não é permitido realizar transferência com data futura.");
                    return;
                }

                var ids = ObterIdsSelecionados();
                int setorId = Convert.ToInt32(cmbEmpresa.SelectedValue);
                string motivo = txtMotivo.Text.Trim();

                var confirmacao = MessageBox.Show(
                    $"Confirma a transferência de {ids.Count} PPL(s) para a empresa selecionada?",
                    "Confirmar transferência", MessageBoxButtons.YesNo, MessageBoxIcon.Question);

                if (confirmacao != DialogResult.Yes)
                    return;

                BancoDados.TransferirPPLsEmLote(ids, setorId, data, usuarioLogadoId, motivo);
                MessageBox.Show("Transferências realizadas com sucesso.", "Sucesso",
                    MessageBoxButtons.OK, MessageBoxIcon.Information);
                LimparOperacao();
            }
            catch (Exception ex)
            {
                MessageBox.Show("Não foi possível realizar as transferências:\n\n" + ex.Message,
                    "Erro", MessageBoxButtons.OK, MessageBoxIcon.Error);
            }
        }

        private void DesimplantarPPLTela()
        {
            try
            {
                if (!ValidarLista() || !ValidarMotivo())
                    return;

                var ids = ObterIdsSelecionados();
                DateTime data = dtpDataInicio.Value.Date;
                string motivo = txtMotivo.Text.Trim();

                var confirmacao = MessageBox.Show(
                    $"Confirma a desimplantação de {ids.Count} PPL(s)?",
                    "Confirmar desimplantação", MessageBoxButtons.YesNo, MessageBoxIcon.Question);

                if (confirmacao != DialogResult.Yes)
                    return;

                BancoDados.DesimplantarPPLsEmLote(ids, data, usuarioLogadoId, motivo);
                MessageBox.Show("Desimplantações registradas com sucesso.", "Sucesso",
                    MessageBoxButtons.OK, MessageBoxIcon.Information);
                LimparOperacao();
            }
            catch (Exception ex)
            {
                MessageBox.Show("Não foi possível realizar as desimplantações:\n\n" + ex.Message,
                    "Erro", MessageBoxButtons.OK, MessageBoxIcon.Error);
            }
        }

        private void CarregarListas()
        {
            try
            {
                var listaEmpresas = BancoDados.ListarSetores()
                    .Select(s => new { Id = s.Id, Nome = s.Nome })
                    .ToList();

                cmbEmpresa.DataSource = null;
                cmbEmpresa.DisplayMember = "Nome";
                cmbEmpresa.ValueMember = "Id";
                cmbEmpresa.DataSource = listaEmpresas;
                cmbEmpresa.SelectedIndex = -1;

                CarregarImplantacoes();
            }
            catch (Exception ex)
            {
                MessageBox.Show("Erro ao carregar empresas: " + ex.Message,
                    "Erro", MessageBoxButtons.OK, MessageBoxIcon.Error);
            }
        }

        private void CarregarImplantacoes()
        {
            try
            {
                grade.Rows.Clear();
                foreach (var item in BancoDados.ListarImplantacoesAtivas())
                {
                    grade.Rows.Add(item.PPLId, item.PPL, item.Empresa, item.DataInicio);
                }
            }
            catch (Exception ex)
            {
                MessageBox.Show("Erro ao carregar implantações: " + ex.Message,
                    "Erro", MessageBoxButtons.OK, MessageBoxIcon.Error);
            }
        }

       
 private void GuardarMedidas(Control controle)
{
    foreach (Control filho in controle.Controls)
    {
        if (filho.Dock == DockStyle.None)
        {
            medidasOriginais[filho] = (
                filho.Bounds,
                filho.Font.Size
            );
        }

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