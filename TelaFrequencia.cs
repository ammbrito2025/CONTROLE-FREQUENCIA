
using System;
using System.Drawing;
using System.Linq;
using System.Windows.Forms;
using ControleFrequencia.Dados;

namespace ControleFrequencia
{
    public class TelaFrequencia : Form
    {
        private readonly int usuarioId;

        private ComboBox cmbEmpresa;
        private DateTimePicker dtpData;
        private DataGridView dgvFrequencia;
        private Button btnCarregar;
        private Button btnSalvar;
        private Button btnEditar;
        
        public TelaFrequencia(int usuarioId)
        {
            this.usuarioId = usuarioId;

            ConfigurarTela();
            CarregarEmpresas();
            btnCarregar.Click += (s, e) => CarregarPPLs();
            btnSalvar.Click += (s, e) => SalvarFrequencia();
        }

        private void ConfigurarTela()
        {
            Text = "Registro de Frequência";
            Size = new Size(1100, 700);
            StartPosition = FormStartPosition.CenterScreen;
            BackColor = Color.White;
            MinimumSize = new Size(900, 550);

            Label lblTitulo = new Label
            {
                Text = "REGISTRO DE FREQUÊNCIA",
                Font = new Font("Segoe UI", 18, FontStyle.Bold),
                ForeColor = Color.FromArgb(25, 55, 90),
                Location = new Point(25, 20),
                AutoSize = true
            };

            Label lblEmpresa = new Label
            {
                Text = "Empresa:",
                Location = new Point(30, 85),
                AutoSize = true,
                Font = new Font("Segoe UI", 10, FontStyle.Bold)
            };

            cmbEmpresa = new ComboBox
            {
                Location = new Point(110, 80),
                Width = 300,
                DropDownStyle = ComboBoxStyle.DropDownList,
                Font = new Font("Segoe UI", 10)
            };

            Label lblData = new Label
            {
                Text = "Data:",
                Location = new Point(440, 85),
                AutoSize = true,
                Font = new Font("Segoe UI", 10, FontStyle.Bold)
            };

            dtpData = new DateTimePicker
            {
                Location = new Point(495, 80),
                Width = 150,
                Format = DateTimePickerFormat.Short,
                Font = new Font("Segoe UI", 10),
                
            };

            btnCarregar = new Button

            {
                
                Text = "Carregar PPLs",
                Location = new Point(670, 78),
                Size = new Size(140, 35),
                BackColor = Color.FromArgb(25, 75, 120),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat,
                Font = new Font("Segoe UI", 10, FontStyle.Bold)
            };

            btnSalvar = new Button
            {
              Text = "Salvar Frequência",
              Location = new Point(830, 78),
              Size = new Size(170, 35),
              BackColor = Color.FromArgb(35, 120, 75),
              ForeColor = Color.White,
              FlatStyle = FlatStyle.Flat,
              Font = new Font("Segoe UI", 10, FontStyle.Bold)
            };
            btnEditar = new Button
            {
              Text = "Editar Frequência",
              Location = new Point(830, 125),
              Size = new Size(170, 35),
              BackColor = Color.FromArgb(25, 75, 120),
              ForeColor = Color.White,
              FlatStyle = FlatStyle.Flat,
              Font = new Font("Segoe UI", 10, FontStyle.Bold)
            };

btnEditar.Click += (s, e) => EditarFrequencia();

            dgvFrequencia = new DataGridView
            {
                Location = new Point(30, 185),
                Size = new Size(1020, 405),
                Anchor = AnchorStyles.Top | AnchorStyles.Bottom |
                         AnchorStyles.Left | AnchorStyles.Right,
                AllowUserToAddRows = false,
                AllowUserToDeleteRows = false,
                AutoSizeColumnsMode = DataGridViewAutoSizeColumnsMode.Fill,
                BackgroundColor = Color.White,
                RowHeadersVisible = false,
                SelectionMode = DataGridViewSelectionMode.FullRowSelect,
                ReadOnly = false,
                MultiSelect = false,
                Font = new Font("Segoe UI", 10)
            };
            dgvFrequencia.EditMode =
    DataGridViewEditMode.EditOnEnter;

            dgvFrequencia.Columns.Add("PPLId", "ID");
            dgvFrequencia.Columns["PPLId"].Visible = false;
            dgvFrequencia.Columns.Add("ImplantacaoId", "Implantação");
            dgvFrequencia.Columns["ImplantacaoId"].Visible = false;

            dgvFrequencia.Columns.Add("Prontuario", "Prontuário");
            dgvFrequencia.Columns.Add("Nome", "Nome do PPL");

            var colunaStatus = new DataGridViewComboBoxColumn
            {
                Name = "Status",
                HeaderText = "Frequência",
                FlatStyle = FlatStyle.Flat
            };

        colunaStatus.Items.AddRange(
       "Presente",
       "Falta justificada",
       "Falta injustificada",
       "DSR"
        );

            dgvFrequencia.Columns.Add(colunaStatus);

            dgvFrequencia.Columns.Add("Observacao", "Observações");

            Controls.Add(lblTitulo);
            Controls.Add(lblEmpresa);
            Controls.Add(cmbEmpresa);
            Controls.Add(lblData);
            Controls.Add(dtpData);
            Controls.Add(btnCarregar);
            Controls.Add(dgvFrequencia);
            Controls.Add(btnSalvar);
            Controls.Add(btnEditar);
        }
        private void SalvarFrequencia()
{
    if (cmbEmpresa.SelectedValue == null)
    {
        MessageBox.Show("Selecione uma empresa.");
        return;
    }

    DateTime data = dtpData.Value.Date;

    var frequenciasExistentes =
        BancoDados.ListarFrequenciasPorSetorData(
            Convert.ToInt32(cmbEmpresa.SelectedValue), data);

    var novosRegistros =
        new System.Collections.Generic.List<
            (int PPLId, int ImplantacaoId, string Status, string Observacao)>();

    try
    {
        foreach (DataGridViewRow linha in dgvFrequencia.Rows)
        {
            int pplId = Convert.ToInt32(linha.Cells["PPLId"].Value);
            int implantacaoId = Convert.ToInt32(linha.Cells["ImplantacaoId"].Value);

            string status = linha.Cells["Status"].Value?.ToString() ?? "";
            string observacao = linha.Cells["Observacao"].Value?.ToString() ?? "";

            var existente = frequenciasExistentes
                .FirstOrDefault(f => f.PPLId == pplId);

            if (existente.Status == null)
            {
                novosRegistros.Add((
                    pplId,
                    implantacaoId,
                    status,
                    observacao
                ));
            }
            else
              {
                throw new Exception(
                  $"Já existe frequência registrada para o PPL " +
                  $"{linha.Cells["Prontuario"].Value} nesta data. " +
                  "Para alterar, utilize a função de edição."
                  );
              }
        }

        if (novosRegistros.Count > 0)
        {
            BancoDados.SalvarFrequencias(
                novosRegistros,
                data,
                usuarioId
            );
        }

        MessageBox.Show(
            "Frequência salva com sucesso!",
            "Registro de Frequência",
            MessageBoxButtons.OK,
            MessageBoxIcon.Information
        );

        CarregarPPLs();
    }
    catch (Exception ex)
    {
        MessageBox.Show(
            "Erro ao salvar frequência: " + ex.Message,
            "Atenção",
            MessageBoxButtons.OK,
            MessageBoxIcon.Error
        );
    }
}

private void CarregarPPLs()
{
    if (cmbEmpresa.SelectedValue == null)
    {
        MessageBox.Show("Selecione uma empresa.");
        return;
    }

    int setorId = Convert.ToInt32(cmbEmpresa.SelectedValue);
    DateTime data = dtpData.Value.Date;

    dgvFrequencia.Rows.Clear();

    var ppls = BancoDados.ListarPPLsImplantadosNaData(setorId, data);

    if (ppls.Count == 0)
    {
        MessageBox.Show("Nenhum PPL implantado nesta empresa na data selecionada.");
        return;
    }

    var frequencias = BancoDados.ListarFrequenciasPorSetorData(setorId, data);

    foreach (var ppl in ppls)
    {
        var frequencia = frequencias.FirstOrDefault(f => f.PPLId == ppl.PPLId);

        int indice = dgvFrequencia.Rows.Add(
            ppl.PPLId,
            ppl.ImplantacaoId,
            ppl.Prontuario,
            ppl.Nome,
            frequencia.Status ?? "",
            frequencia.Observacao ?? ""
        );

     if (frequencia.Status == null)
{
    if (data.DayOfWeek == DayOfWeek.Saturday ||
        data.DayOfWeek == DayOfWeek.Sunday)
    {
        dgvFrequencia.Rows[indice].Cells["Status"].Value = "DSR";
    }
    else
    {
        dgvFrequencia.Rows[indice].Cells["Status"].Value = "Presente";
    }
}
    }
}
private void EditarFrequencia()
{
    if (dgvFrequencia.CurrentRow == null)
    {
        MessageBox.Show("Selecione um PPL para editar.");
        return;
    }

    int pplId = Convert.ToInt32(
        dgvFrequencia.CurrentRow.Cells["PPLId"].Value);

    string prontuario =
        dgvFrequencia.CurrentRow.Cells["Prontuario"].Value?.ToString() ?? "";

    DateTime data = dtpData.Value.Date;

    int setorId = Convert.ToInt32(cmbEmpresa.SelectedValue);

    var frequencias =
        BancoDados.ListarFrequenciasPorSetorData(setorId, data);

    bool existe = false;

    foreach (var f in frequencias)
    {
        if (f.PPLId == pplId)
        {
            existe = true;
            break;
        }
    }

    if (!existe)
    {
        MessageBox.Show(
            "Este PPL ainda não possui frequência registrada nesta data.");
        return;
    }

    using (var formulario = new Form())
    {
        formulario.Text = "Editar Frequência";
        formulario.Size = new Size(420, 230);
        formulario.StartPosition = FormStartPosition.CenterParent;
        formulario.FormBorderStyle = FormBorderStyle.FixedDialog;
        formulario.MaximizeBox = false;
        formulario.MinimizeBox = false;

        Label lblStatus = new Label
        {
            Text = "Status da frequência:",
            Location = new Point(20, 20),
            AutoSize = true
        };

        ComboBox cmbStatus = new ComboBox
        {
            Location = new Point(20, 45),
            Width = 350,
            DropDownStyle = ComboBoxStyle.DropDownList
        };

     cmbStatus.Items.AddRange(new object[]
    {
       "Presente",
       "Falta justificada",
       "Falta injustificada",
       "DSR"
    });

        cmbStatus.SelectedItem =
            dgvFrequencia.CurrentRow.Cells["Status"].Value?.ToString();

        Label lblObservacao = new Label
        {
            Text = "Observação:",
            Location = new Point(20, 85),
            AutoSize = true
        };

        TextBox txtObservacao = new TextBox
        {
            Location = new Point(20, 110),
            Width = 350
        };

        txtObservacao.Text =
            dgvFrequencia.CurrentRow.Cells["Observacao"].Value?.ToString() ?? "";

        Button btnConfirmar = new Button
        {
            Text = "Salvar Alteração",
            Location = new Point(20, 150),
            Size = new Size(150, 35),
            DialogResult = DialogResult.OK
        };

        Button btnCancelar = new Button
        {
            Text = "Cancelar",
            Location = new Point(185, 150),
            Size = new Size(100, 35),
            DialogResult = DialogResult.Cancel
        };

        formulario.Controls.Add(lblStatus);
        formulario.Controls.Add(cmbStatus);
        formulario.Controls.Add(lblObservacao);
        formulario.Controls.Add(txtObservacao);
        formulario.Controls.Add(btnConfirmar);
        formulario.Controls.Add(btnCancelar);

        formulario.AcceptButton = btnConfirmar;
        formulario.CancelButton = btnCancelar;

        if (formulario.ShowDialog(this) != DialogResult.OK)
            return;

        if (cmbStatus.SelectedItem == null)
        {
            MessageBox.Show("Selecione um status.");
            return;
        }

        try
        {
            BancoDados.CorrigirFrequencia(
                pplId,
                data,
                cmbStatus.SelectedItem.ToString(),
                txtObservacao.Text,
                usuarioId);

            MessageBox.Show(
                $"Frequência do prontuário {prontuario} corrigida com sucesso!");

            CarregarPPLs();
        }
        catch (Exception ex)
        {
            MessageBox.Show(
                "Erro ao corrigir frequência: " + ex.Message);
        }
    }
}


        private void CarregarEmpresas()
        {
            var empresas = BancoDados.ListarSetores()
                .Where(s => s.Ativo)
                .Select(s => new
                {
                    Id = s.Id,
                    Nome = s.Nome
                })
                .ToList();

            cmbEmpresa.DataSource = empresas;
            cmbEmpresa.DisplayMember = "Nome";
            cmbEmpresa.ValueMember = "Id";
        }
    }
}
