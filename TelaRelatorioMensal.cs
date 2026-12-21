
using System;
using System.Drawing;
using System.Windows.Forms;
using System.Linq;
using ControleFrequencia.Dados;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;

namespace ControleFrequencia
{
    public class TelaRelatorioMensal : Form
    {
        private DateTimePicker dtpMes;
        private Button btnGerar;
        private Button btnFechar;
        private Button btnSalvarPDF;
        private DataGridView dgvResultado;
        private ComboBox cmbEmpresa;
      

        public TelaRelatorioMensal()
        {
            CriarTela();
        }
       
private void BtnSalvarPDF_Click(object sender, EventArgs e)
{
    if (cmbEmpresa.SelectedIndex == -1)
    {
        MessageBox.Show("Selecione uma empresa antes de abrir o PDF.",
            "Atenção", MessageBoxButtons.OK, MessageBoxIcon.Warning);
        return;
    }

    if (dadosMensais == null || dadosMensais.Count == 0)
    {
        MessageBox.Show("Clique em GERAR RELATÓRIO antes de abrir o PDF.",
            "Atenção", MessageBoxButtons.OK, MessageBoxIcon.Warning);
        return;
    }

    string empresa = cmbEmpresa.SelectedItem.ToString();

    var dadosEmpresa = dadosMensais
        .Where(p => p.Empresa == empresa)
        .Select(p => (
            Prontuario: p.Prontuario,
            Nome: p.Nome,
            DiasTrabalhados: p.DiasTrabalhados,
            FaltasJustificadas: p.FaltasJustificadas,
            FaltasInjustificadas: p.FaltasInjustificadas
        ))
        .ToList();

    if (dadosEmpresa.Count == 0)
    {
        MessageBox.Show("Não existem registros para esta empresa.");
        return;
    }

    try
    {
        string pastaTemporaria = Path.GetTempPath();

        string nomeArquivo =
            $"Relatorio_{empresa.Replace(" ", "_")}_{dtpMes.Value:yyyy_MM}_{Guid.NewGuid():N}.pdf";

        string caminho = Path.Combine(pastaTemporaria, nomeArquivo);

        GeradorRelatorioPDF.Gerar(
            caminho,
            empresa,
            dtpMes.Value,
            dadosEmpresa
        );

        Process.Start(new ProcessStartInfo
        {
            FileName = caminho,
            UseShellExecute = true
        });
    }
    catch (Exception ex)
    {
        MessageBox.Show("Erro ao abrir PDF: " + ex.Message,
            "Erro", MessageBoxButtons.OK, MessageBoxIcon.Error);
    }
}

        private void CriarTela()
        {
            Text = "RELATÓRIO MENSAL DE FREQUÊNCIA";
            Size = new Size(1100, 700);
            StartPosition = FormStartPosition.CenterParent;
            BackColor = Color.FromArgb(240, 243, 247);
            FormBorderStyle = FormBorderStyle.FixedSingle;
            MaximizeBox = false;

            Label titulo = new Label
            {
                Text = "RELATÓRIO MENSAL POR EMPRESA",
                Font = new Font("Arial", 19, FontStyle.Bold),
                ForeColor = Color.White,
                BackColor = Color.FromArgb(25, 45, 70),
                Location = new Point(0, 0),
                Size = new Size(850, 80),
                TextAlign = ContentAlignment.MiddleCenter
            };

            Controls.Add(titulo);

            Label lblMes = new Label
            {
                Text = "SELECIONE O MÊS DE REFERÊNCIA:",
                Font = new Font("Arial", 12, FontStyle.Bold),
                Location = new Point(100, 150),
                Size = new Size(350, 30)
            };

            Controls.Add(lblMes);

            dtpMes = new DateTimePicker
            {
                Format = DateTimePickerFormat.Custom,
                CustomFormat = "MMMM yyyy",
                ShowUpDown = true,
                Font = new Font("Arial", 13),
                Location = new Point(450, 145),
                Size = new Size(250, 35),
                Value = DateTime.Today
            };

            Controls.Add(dtpMes);
            Label lblEmpresa = new Label
{
    Text = "SELECIONE A EMPRESA:",
    Font = new Font("Arial", 12, FontStyle.Bold),
    Location = new Point(100, 210),
    Size = new Size(300, 30)
};

Controls.Add(lblEmpresa);

cmbEmpresa = new ComboBox
{
    Location = new Point(450, 205),
    Size = new Size(350, 35),
    Font = new Font("Arial", 12),
    DropDownStyle = ComboBoxStyle.DropDownList
};

Controls.Add(cmbEmpresa);
cmbEmpresa.SelectedIndexChanged += CmbEmpresa_SelectedIndexChanged;

            btnGerar = new Button
            {
                Text = "GERAR RELATÓRIO",
                Font = new Font("Arial", 12, FontStyle.Bold),
                Size = new Size(250, 55),
                Location = new Point(250, 280),
                BackColor = Color.FromArgb(35, 75, 115),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat
            };

            btnGerar.Click += BtnGerar_Click;
            Controls.Add(btnGerar);

            btnFechar = new Button
            {
                Text = "FECHAR",
                Font = new Font("Arial", 12, FontStyle.Bold),
                Size = new Size(180, 55),
                Location = new Point(570, 280),
                BackColor = Color.FromArgb(35, 75, 115),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat
            };
            dgvResultado = new DataGridView
{
    Location = new Point(30, 370),
    Size = new Size(1020, 250),
    ReadOnly = true,
    AllowUserToAddRows = false,
    AllowUserToDeleteRows = false,
    AutoSizeColumnsMode = DataGridViewAutoSizeColumnsMode.Fill,
    SelectionMode = DataGridViewSelectionMode.FullRowSelect,
    BackgroundColor = Color.White,
    RowHeadersVisible = false,
    AutoGenerateColumns = true
};

Controls.Add(dgvResultado);

            btnFechar.Click += (sender, e) => Close();
            Controls.Add(btnFechar);
        
        btnSalvarPDF = new Button
{
    Text = "ABRIR PDF",
    Font = new Font("Arial", 12, FontStyle.Bold),
    Size = new Size(220, 55),
    Location = new Point(790, 280),
    BackColor = Color.FromArgb(35, 75, 115),
    ForeColor = Color.White,
    FlatStyle = FlatStyle.Flat
};

Controls.Add(btnSalvarPDF);
btnSalvarPDF.Click += BtnSalvarPDF_Click;
        }
        private List<(string Empresa, int PPLId, string Prontuario, string Nome,
    int DiasTrabalhados, int FaltasJustificadas, int FaltasInjustificadas)> dadosMensais;

       
private void BtnGerar_Click(object sender, EventArgs e)
{
    try
    {
        dadosMensais = BancoDados.ListarFrequenciaMensal(dtpMes.Value);

        if (dadosMensais.Count == 0)
        {
            MessageBox.Show("Não existem vínculos para o mês selecionado.",
                "Relatório mensal", MessageBoxButtons.OK, MessageBoxIcon.Information);

            cmbEmpresa.Items.Clear();
            dgvResultado.DataSource = null;
            return;
        }

        // Carrega as empresas encontradas no mês
        cmbEmpresa.Items.Clear();

        var empresas = dadosMensais
            .Select(p => p.Empresa)
            .Distinct()
            .OrderBy(nome => nome)
            .ToList();

        foreach (var empresa in empresas)
        {
            cmbEmpresa.Items.Add(empresa);
        }

        // Mantém a visualização geral na tabela
        dgvResultado.DataSource = dadosMensais.Select(p => new
        {
            Empresa = p.Empresa,
            Prontuario = p.Prontuario,
            Nome = p.Nome,
            DiasTrabalhados = p.DiasTrabalhados,
            FaltasJustificadas = p.FaltasJustificadas,
            FaltasInjustificadas = p.FaltasInjustificadas
        }).ToList();

        cmbEmpresa.SelectedIndex = -1;
    }
    catch (Exception ex)
    {
        MessageBox.Show("Erro ao consultar frequência: " + ex.Message,
            "Erro", MessageBoxButtons.OK, MessageBoxIcon.Error);
    }
}
private void CmbEmpresa_SelectedIndexChanged(object sender, EventArgs e)
{
    if (cmbEmpresa.SelectedIndex == -1 || dadosMensais == null)
        return;

    string empresaSelecionada = cmbEmpresa.SelectedItem.ToString();

    var dadosFiltrados = dadosMensais
        .Where(p => p.Empresa == empresaSelecionada)
        .Select(p => new
        {
            Prontuario = p.Prontuario,
            Nome = p.Nome,
            DiasTrabalhados = p.DiasTrabalhados,
            FaltasJustificadas = p.FaltasJustificadas,
            FaltasInjustificadas = p.FaltasInjustificadas
        })
        .ToList();

    dgvResultado.DataSource = dadosFiltrados;
}

    }
}
