
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Printing;
using System.Linq;
using System.Windows.Forms;
using ControleFrequencia.Dados;
using System.Diagnostics;

namespace ControleFrequencia
{
    public class TelaFolhaDiaria : Form
    {
        private DateTimePicker dtpData;
        private Button btnGerar;
        private Button btnFechar;

        private PrintDocument documento;
        private List<KeyValuePair<string,
            List<(string Empresa, int PPLId, string Prontuario,
            string Nome, string Alojamento, string Observacoes)>>> grupos;

        private int indiceGrupo;
        private int indicePPL;

        private readonly Font fonteTitulo =
            new Font("Arial", 15, FontStyle.Bold);

        private readonly Font fonteSubtitulo =
            new Font("Arial", 11, FontStyle.Bold);

        private readonly Font fonteNormal =
            new Font("Arial", 9);

        private readonly Font fontePequena =
            new Font("Arial", 8);

        public TelaFolhaDiaria()
        {
            CriarTela();
        }

        private void CriarTela()
        {
            Text = "FOLHA DIÁRIA DE SAÍDA E RETORNO";
            Size = new Size(1000, 650);
            StartPosition = FormStartPosition.CenterParent;
            BackColor = Color.FromArgb(240, 243, 247);
            FormBorderStyle = FormBorderStyle.FixedSingle;
            MaximizeBox = false;

            Label titulo = new Label
            {
                Text = "FOLHA DIÁRIA DE SAÍDA E RETORNO",
                Font = new Font("Arial", 20, FontStyle.Bold),
                ForeColor = Color.White,
                BackColor = Color.FromArgb(25, 45, 70),
                Location = new Point(0, 0),
                Size = new Size(1000, 85),
                TextAlign = ContentAlignment.MiddleCenter
            };

            Controls.Add(titulo);

            Label lblData = new Label
            {
                Text = "DATA DA FOLHA:",
                Font = new Font("Arial", 12, FontStyle.Bold),
                Location = new Point(100, 150),
                Size = new Size(180, 35),
                TextAlign = ContentAlignment.MiddleLeft
            };

            Controls.Add(lblData);

            dtpData = new DateTimePicker
            {
                Format = DateTimePickerFormat.Short,
                Font = new Font("Arial", 12),
                Location = new Point(280, 150),
                Size = new Size(180, 35),
                Value = DateTime.Today
            };

            Controls.Add(dtpData);

            btnGerar = new Button
            {
                Text = "GERAR E VISUALIZAR FOLHA",
                Font = new Font("Arial", 12, FontStyle.Bold),
                Size = new Size(330, 60),
                Location = new Point(100, 240),
                BackColor = Color.FromArgb(35, 75, 115),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat
            };

            btnGerar.Click += BtnGerar_Click;
            Controls.Add(btnGerar);

            btnFechar = new Button
            {
                Text = "FECHAR",
                Font = new Font("Arial", 11, FontStyle.Bold),
                Size = new Size(180, 50),
                Location = new Point(100, 330),
                BackColor = Color.FromArgb(100, 100, 100),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat
            };

            btnFechar.Click += (sender, e) => Close();
            Controls.Add(btnFechar);
        }

private void BtnGerar_Click(object sender, EventArgs e)
{
    try
    {
        var dados = BancoDados.ListarDadosFolhaDiaria(
            dtpData.Value.Date
        );

        if (dados.Count == 0)
        {
            MessageBox.Show(
                "Não existem PPLs implantados na data selecionada.",
                "Folha diária",
                MessageBoxButtons.OK,
                MessageBoxIcon.Information
            );

            return;
        }

        grupos = dados
            .GroupBy(p => p.Empresa)
            .OrderBy(g => g.Key)
            .Select(g => new KeyValuePair<string,
                List<(string Empresa, int PPLId, string Prontuario,
                string Nome, string Alojamento, string Observacoes)>>(
                    g.Key, g.ToList()
                ))
            .ToList();

        indiceGrupo = 0;
        indicePPL = 0;

        documento = new PrintDocument();

        documento.DefaultPageSettings.Landscape = true;
        documento.DefaultPageSettings.Margins =
            new Margins(40, 40, 40, 40);

        documento.DefaultPageSettings.PaperSize =
            new PaperSize("A4", 827, 1169);

        documento.DocumentName =
            "Folha Diária de Saída e Retorno";

        documento.PrintPage += Documento_PrintPage;

        // Verifica se a impressora PDF do Windows está instalada
        string impressoraPDF = "Microsoft Print to PDF";

        bool existeImpressora = false;

        foreach (string impressora in PrinterSettings.InstalledPrinters)
        {
            if (impressora.Equals(
                impressoraPDF,
                StringComparison.OrdinalIgnoreCase))
            {
                existeImpressora = true;
                break;
            }
        }

        if (!existeImpressora)
        {
            MessageBox.Show(
                "A impressora Microsoft Print to PDF não foi encontrada no Windows.",
                "Impressora não encontrada",
                MessageBoxButtons.OK,
                MessageBoxIcon.Warning
            );

            return;
        }

       
        // Gera o PDF em uma pasta temporária
        string caminhoTemporario = System.IO.Path.Combine(
            System.IO.Path.GetTempPath(),
            $"Folha_Diaria_{dtpData.Value:dd-MM-yyyy}_{Guid.NewGuid():N}.pdf"
        );

        // Configura a impressora virtual
        documento.PrinterSettings.PrinterName = impressoraPDF;
        documento.PrinterSettings.PrintToFile = true;
        documento.PrinterSettings.PrintFileName = caminhoTemporario;

        // Gera o PDF
        documento.Print();

        // Abre o PDF no leitor padrão
        Process.Start(new ProcessStartInfo
        {
            FileName = caminhoTemporario,
            UseShellExecute = true
        });

    }
    catch (Exception ex)
    {
        MessageBox.Show(
            "Erro ao gerar a folha: " + ex.Message,
            "Erro",
            MessageBoxButtons.OK,
            MessageBoxIcon.Error
        );
    }
}

        private void Documento_PrintPage(
            object sender, PrintPageEventArgs e)
        {
            Graphics g = e.Graphics;

            int esquerda = e.MarginBounds.Left;
            int direita = e.MarginBounds.Right;
            int largura = e.MarginBounds.Width;
            int topo = e.MarginBounds.Top;
            int limiteInferior = e.MarginBounds.Bottom;

            int y = topo;

            using Pen linha = new Pen(Color.Black, 1);

            StringFormat centro = new StringFormat
            {
                Alignment = StringAlignment.Center,
                LineAlignment = StringAlignment.Center
            };

            g.DrawString(
                "FOLHA DIÁRIA DE SAÍDA E RETORNO",
                fonteTitulo,
                Brushes.Black,
                new RectangleF(esquerda, y, largura, 30),
                centro
            );

            y += 35;

            g.DrawString(
                "DATA: " + dtpData.Value.ToShortDateString(),
                fonteNormal,
                Brushes.Black,
                esquerda,
                y
            );

            y += 28;

            g.DrawLine(linha, esquerda, y, direita, y);
            y += 15;

            while (indiceGrupo < grupos.Count)
            {
                var grupo = grupos[indiceGrupo];
                int quantidade = grupo.Value.Count;

                int alturaCabecalho = 48;
                int alturaLinha = 18;
                int alturaAssinaturas = 55;

                int alturaTotal =
                    alturaCabecalho +
                    quantidade * alturaLinha +
                    alturaAssinaturas;

                // Se o grupo couber em uma página inteira,
                // mas não no espaço restante, começa na próxima.
                if (indicePPL == 0 &&
                    alturaTotal <= limiteInferior - topo &&
                    y + alturaTotal > limiteInferior)
                {
                    e.HasMorePages = true;
                    return;
                }

                if (indicePPL == 0)
                {
                    g.DrawString(
                        "EMPRESA / CANTEIRO: " + grupo.Key,
                        fonteSubtitulo,
                        Brushes.Black,
                        esquerda,
                        y
                    );

                    y += 28;

           int[] larguras = {
    largura * 10 / 100,  // Prontuário
    largura * 20 / 100,  // Nome
    largura * 5 / 100,   // Alojamento
    largura * 6 / 100,   // Saída
    largura * 6 / 100,   // Retorno
    largura * 25 / 100,  // Informação
    largura - (
        largura * 10 / 100 +
        largura * 20 / 100 +
        largura * 5 / 100 +
        largura * 6 / 100 +
        largura * 6 / 100 +
        largura * 25 / 100
    )
};


                   string[] cabecalhos = {
                   "Prontuário",
                   "Nome",
                   "Aloj.",
                   "Saída",
                   "Retorno",
                  "Informação",
                  "Observações"
                                                         
                   };

                    // A informação individual é uma coluna livre
                    // para anotações específicas do dia.
                    int x = esquerda;

                    for (int i = 0; i < cabecalhos.Length; i++)
                    {
                        Rectangle retangulo = new Rectangle(
                            x, y, larguras[i], 25
                        );

                        g.FillRectangle(
                            Brushes.LightGray, retangulo
                        );

                        g.DrawRectangle(
                            linha, retangulo
                        );

                        g.DrawString(
                            cabecalhos[i],
                            fontePequena,
                            Brushes.Black,
                            retangulo,
                            centro
                        );

                        x += larguras[i];
                    }

                    y += 25;
                }

                while (indicePPL < quantidade)
                {
                    if (y + alturaLinha + 5 > limiteInferior)
                    {
                        e.HasMorePages = true;
                        return;
                    }

                    var ppl = grupo.Value[indicePPL];

            int[] larguras = {
    largura * 10 / 100,  // Prontuário
    largura * 20 / 100,  // Nome
    largura * 5 / 100,   // Alojamento
    largura * 6 / 100,   // Saída
    largura * 6 / 100,   // Retorno
    largura * 25 / 100,  // Informação
    largura - (
        largura * 10 / 100 +
        largura * 20 / 100 +
        largura * 5 / 100 +
        largura * 6 / 100 +
        largura * 6 / 100 +
        largura * 25 / 100
    )
};

                   string[] valores = {
    ppl.Prontuario,
    ppl.Nome,
    ppl.Alojamento,
    "",
    "",
    "",
    ppl.Observacoes
};

                    int x = esquerda;

                    for (int i = 0; i < valores.Length; i++)
                    {
                        Rectangle retangulo = new Rectangle(
                            x, y, larguras[i], alturaLinha
                        );

                        g.DrawRectangle(linha, retangulo);

                        g.DrawString(
                            valores[i],
                            fontePequena,
                            Brushes.Black,
                            new RectangleF(
                                x + 3, y + 2,
                                larguras[i] - 6,
                                alturaLinha - 4
                            )
                        );

                        x += larguras[i];
                    }

                    y += alturaLinha;
                    indicePPL++;
                }

                // Identificação dos responsáveis pelo bloco.
                if (y + alturaAssinaturas > limiteInferior)
                {
                    e.HasMorePages = true;
                    return;
                }

                y += 8;

                g.DrawString(
                    "Liberado por: __________________________________",
                    fonteNormal,
                    Brushes.Black,
                    esquerda,
                    y
                );

                g.DrawString(
                    "Recebido por: __________________________________",
                    fonteNormal,
                    Brushes.Black,
                    esquerda + largura / 2,
                    y
                );

                y += 30;

                g.DrawLine(
                    linha, esquerda, y, direita, y
                );

                y += 15;

                indiceGrupo++;
                indicePPL = 0;
            }

            e.HasMorePages = false;
        }
    }
}
