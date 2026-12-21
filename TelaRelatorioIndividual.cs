
using System;
using System.Drawing;
using System.Linq;
using System.Collections.Generic;
using System.Windows.Forms;
using ControleFrequencia.Dados;
using System.Diagnostics;
using System.IO;

namespace ControleFrequencia
{
    public class TelaRelatorioIndividual : Form
    {
        private TextBox txtPesquisa;
        private ComboBox cmbPPL;
        private DateTimePicker dtpInicial;
        private DateTimePicker dtpFinal;
        private DataGridView dgvResultado;
        private Button btnGerarPDF;

        private List<(string Data, string Empresa,
    string Status, string Observacao)> registrosConsulta = new();

        private Label lblPresencas;
        private Label lblJustificadas;
        private Label lblInjustificadas;
        private Label lblDSR;
        private Label lblPercentual;

        private List<PplItem> listaPPLs = new();

        private class PplItem
        {
            public int Id { get; set; }
            public string Prontuario { get; set; }
            public string Nome { get; set; }
            public string Alojamento { get; set; }

            public string Descricao =>
                $"{Prontuario} - {Nome}";
        }

        public TelaRelatorioIndividual()
        {
            CriarTela();
            CarregarPPLs();
        }

        private void CriarTela()
        {
            Text = "RELATÓRIO INDIVIDUAL DE FREQUÊNCIA";
            Size = new Size(1150, 800);
            StartPosition = FormStartPosition.CenterParent;
            BackColor = Color.FromArgb(240, 243, 247);
            MinimumSize = new Size(1000, 700);

            Label titulo = new Label
            {
                Text = "RELATÓRIO INDIVIDUAL DE FREQUÊNCIA",
                Font = new Font("Arial", 20, FontStyle.Bold),
                ForeColor = Color.White,
                BackColor = Color.FromArgb(25, 45, 70),
                Dock = DockStyle.Top,
                Height = 75,
                TextAlign = ContentAlignment.MiddleCenter
            };

            Controls.Add(titulo);

            Label lblPesquisa = new Label
            {
                Text = "PESQUISAR PPL:",
                Location = new Point(35, 105),
                Size = new Size(200, 25),
                Font = new Font("Arial", 11, FontStyle.Bold)
            };

            Controls.Add(lblPesquisa);

            txtPesquisa = new TextBox
            {
                Location = new Point(35, 135),
                Size = new Size(300, 32),
                Font = new Font("Arial", 12)
            };

            txtPesquisa.TextChanged += TxtPesquisa_TextChanged;
            Controls.Add(txtPesquisa);

            cmbPPL = new ComboBox
            {
                Location = new Point(350, 135),
                Size = new Size(750, 32),
                Font = new Font("Arial", 12),
                DropDownStyle = ComboBoxStyle.DropDownList
            };

            Controls.Add(cmbPPL);

            Label lblPeriodo = new Label
            {
                Text = "PERÍODO DE APURAÇÃO:",
                Location = new Point(35, 190),
                Size = new Size(250, 25),
                Font = new Font("Arial", 11, FontStyle.Bold)
            };

            Controls.Add(lblPeriodo);

            dtpInicial = new DateTimePicker
            {
                Location = new Point(35, 220),
                Size = new Size(200, 32),
                Format = DateTimePickerFormat.Short,
                Font = new Font("Arial", 12),
                Value = new DateTime(
                    DateTime.Today.Year,
                    DateTime.Today.Month,
                    1)
            };

            Controls.Add(dtpInicial);

            dtpFinal = new DateTimePicker
            {
                Location = new Point(260, 220),
                Size = new Size(200, 32),
                Format = DateTimePickerFormat.Short,
                Font = new Font("Arial", 12),
                Value = DateTime.Today
            };

            Controls.Add(dtpFinal);

            Button btnConsultar = new Button
            {
                Text = "CONSULTAR FREQUÊNCIA",
                Location = new Point(500, 215),
                Size = new Size(260, 45),
                Font = new Font("Arial", 11, FontStyle.Bold),
                BackColor = Color.FromArgb(35, 75, 115),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat
            };

            btnConsultar.Click += BtnConsultar_Click;
            Controls.Add(btnConsultar);

            CriarIndicador("PRESENÇAS", 35, 290,
                out lblPresencas, Color.FromArgb(35, 125, 75));

            CriarIndicador("FALTAS JUSTIFICADAS", 300, 290,
                out lblJustificadas, Color.FromArgb(190, 130, 35));

            CriarIndicador("FALTAS INJUSTIFICADAS", 565, 290,
                out lblInjustificadas, Color.FromArgb(180, 55, 55));

            CriarIndicador("DSR", 830, 290,
                out lblDSR, Color.FromArgb(80, 100, 120));

            Label lblFreq = new Label
            {
                Text = "PERCENTUAL DE FREQUÊNCIA",
                Location = new Point(35, 405),
                Size = new Size(350, 30),
                Font = new Font("Arial", 13, FontStyle.Bold),
                ForeColor = Color.FromArgb(25, 45, 70)
            };

            Controls.Add(lblFreq);

            lblPercentual = new Label
            {
                Text = "0,00%",
                Location = new Point(35, 440),
                Size = new Size(350, 50),
                Font = new Font("Arial", 25, FontStyle.Bold),
                ForeColor = Color.FromArgb(35, 125, 75)
            };

            Controls.Add(lblPercentual);

            Label lblHistorico = new Label
            {
                Text = "HISTÓRICO DIÁRIO DE FREQUÊNCIA",
                Location = new Point(35, 510),
                Size = new Size(500, 30),
                Font = new Font("Arial", 13, FontStyle.Bold),
                ForeColor = Color.FromArgb(25, 45, 70)
            };

            Controls.Add(lblHistorico);

            dgvResultado = new DataGridView
            {
                Location = new Point(35, 545),
                Size = new Size(1060, 170),
                ReadOnly = true,
                AllowUserToAddRows = false,
                AllowUserToDeleteRows = false,
                AutoSizeColumnsMode =
                    DataGridViewAutoSizeColumnsMode.Fill,
                SelectionMode =
                    DataGridViewSelectionMode.FullRowSelect,
                BackgroundColor = Color.White,
                RowHeadersVisible = false,
                AutoGenerateColumns = false
            };

            dgvResultado.Columns.Add("Data", "DATA");
            dgvResultado.Columns.Add("Empresa", "EMPRESA / CANTEIRO");
            dgvResultado.Columns.Add("Status", "FREQUÊNCIA");
            dgvResultado.Columns.Add("Observacao", "OBSERVAÇÕES");

            Controls.Add(dgvResultado);

            Button btnFechar = new Button
            {
                Text = "FECHAR",
                Location = new Point(915, 725),
                Size = new Size(180, 35),
                Font = new Font("Arial", 10, FontStyle.Bold),
                BackColor = Color.FromArgb(35, 75, 115),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat
            };

            btnFechar.Click += (sender, e) => Close();
            Controls.Add(btnFechar);

btnGerarPDF = new Button
{
    Text = "GERAR PDF",
    Location = new Point(790, 215),
    Size = new Size(260, 45),
    Font = new Font("Arial", 11, FontStyle.Bold),
    BackColor = Color.FromArgb(35, 125, 75),
    ForeColor = Color.White,
    FlatStyle = FlatStyle.Flat,
    Enabled = false
};

btnGerarPDF.Click += BtnGerarPDF_Click;
Controls.Add(btnGerarPDF);

        }



        private void CriarIndicador(
            string titulo,
            int x,
            int y,
            out Label valor,
            Color cor)
        {
            Panel painel = new Panel
            {
                Location = new Point(x, y),
                Size = new Size(240, 95),
                BackColor = Color.White,
                BorderStyle = BorderStyle.FixedSingle
            };

            Label lblTitulo = new Label
            {
                Text = titulo,
                Location = new Point(8, 8),
                Size = new Size(225, 25),
                Font = new Font("Arial", 9, FontStyle.Bold),
                ForeColor = Color.FromArgb(65, 75, 85)
            };

            valor = new Label
            {
                Text = "0",
                Location = new Point(8, 35),
                Size = new Size(220, 50),
                Font = new Font("Arial", 24, FontStyle.Bold),
                ForeColor = cor
            };

            painel.Controls.Add(lblTitulo);
            painel.Controls.Add(valor);

            Controls.Add(painel);
        }

        private void CarregarPPLs()
        {
            try
            {
                var dados = BancoDados.ListarPPLsComAlojamento(true);

                listaPPLs = dados.Select(p => new PplItem
                {
                    Id = p.Id,
                    Prontuario = p.Prontuario,
                    Nome = p.Nome,
                    Alojamento = p.Alojamento
                }).ToList();

                AtualizarListaPPLs(listaPPLs);
            }
            catch (Exception ex)
            {
                MessageBox.Show(
                    "Erro ao carregar PPLs: " + ex.Message,
                    "Erro",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error);
            }
        }

        
private void TxtPesquisa_TextChanged(object sender, EventArgs e)
{
    string pesquisa = txtPesquisa.Text.Trim();

    var filtrados = listaPPLs
        .Where(p =>
            p.Prontuario.Contains(
                pesquisa,
                StringComparison.OrdinalIgnoreCase)
            ||
            p.Nome.Contains(
                pesquisa,
                StringComparison.OrdinalIgnoreCase))
        .ToList();

    AtualizarListaPPLs(filtrados);

    // Seleciona automaticamente quando houver apenas um resultado
    if (filtrados.Count == 1)
    {
        cmbPPL.SelectedIndex = 0;
    }
    else
    {
        cmbPPL.SelectedIndex = -1;
    }
}

        private void AtualizarListaPPLs(
            List<PplItem> lista)
        {
            cmbPPL.DataSource = null;
            cmbPPL.DataSource = lista;
            cmbPPL.DisplayMember = "Descricao";
            cmbPPL.SelectedIndex = -1;
        }

        private void BtnConsultar_Click(
            object sender, EventArgs e)
        {
            if (cmbPPL.SelectedItem is not PplItem ppl)
            {
                MessageBox.Show(
                    "Selecione um PPL.",
                    "Atenção",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Warning);
                return;
            }

            if (dtpInicial.Value.Date > dtpFinal.Value.Date)
            {
                MessageBox.Show(
                    "A data inicial não pode ser maior que a data final.",
                    "Atenção",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Warning);
                return;
            }

            try
            {
                var registros =
                    BancoDados.ListarFrequenciaIndividual(
                        ppl.Id,
                        dtpInicial.Value.Date,
                        dtpFinal.Value.Date);
                        registrosConsulta = registros;
                        btnGerarPDF.Enabled = registros.Count > 0;

                dgvResultado.Rows.Clear();

                foreach (var item in registros)
                {
                    DateTime data = DateTime.ParseExact(
                        item.Data,
                        "yyyy-MM-dd",
                        System.Globalization.CultureInfo.InvariantCulture);

                    dgvResultado.Rows.Add(
                        data.ToString("dd/MM/yyyy"),
                        item.Empresa,
                        item.Status,
                        item.Observacao);
                }

                int presencas = registros.Count(
                    r => r.Status == "Presente");

                int justificadas = registros.Count(
                    r => r.Status == "Falta justificada");

                int injustificadas = registros.Count(
                    r => r.Status == "Falta injustificada");

                int dsr = registros.Count(
                    r => r.Status == "DSR");

                int diasConsiderados =
                    presencas + justificadas + injustificadas;

                double percentual = diasConsiderados > 0
                    ? presencas * 100.0 / diasConsiderados
                    : 0;

                lblPresencas.Text = presencas.ToString();
                lblJustificadas.Text = justificadas.ToString();
                lblInjustificadas.Text = injustificadas.ToString();
                lblDSR.Text = dsr.ToString();

                lblPercentual.Text =
                    percentual.ToString("N2") + "%";

                if (registros.Count == 0)
                {
                    MessageBox.Show(
                        "Não existem lançamentos para este PPL no período selecionado.",
                        "Consulta",
                        MessageBoxButtons.OK,
                        MessageBoxIcon.Information);
                }
            }
            catch (Exception ex)
            {
                MessageBox.Show(
                    "Erro ao consultar frequência: " + ex.Message,
                    "Erro",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error);
            }
        }


private void BtnGerarPDF_Click(object sender, EventArgs e)
{
    if (cmbPPL.SelectedItem is not PplItem ppl)
    {
        MessageBox.Show("Selecione um PPL.");
        return;
    }

    if (registrosConsulta == null || registrosConsulta.Count == 0)
    {
        MessageBox.Show("Realize uma consulta antes de gerar o PDF.");
        return;
    }

    try
    {
        string caminho = Path.Combine(
            Path.GetTempPath(),
            $"RelatorioIndividual_{Guid.NewGuid():N}.pdf"
        );

        GeradorRelatorioIndividualPDF.Gerar(
            caminho,
            ppl.Prontuario,
            ppl.Nome,
            dtpInicial.Value.Date,
            dtpFinal.Value.Date,
            registrosConsulta
        );

        Process.Start(new ProcessStartInfo
        {
            FileName = caminho,
            UseShellExecute = true
        });
    }
    catch (Exception ex)
    {
        MessageBox.Show(
            "Erro ao gerar relatório PDF: " + ex.Message,
            "Erro",
            MessageBoxButtons.OK,
            MessageBoxIcon.Error
        );
    }
}

    }
}
