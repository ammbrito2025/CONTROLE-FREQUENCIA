
using System;
using System.Collections.Generic;
using System.Linq;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

namespace ControleFrequencia
{
    public class GeradorRelatorioPDF
    {
        public static void Gerar(
            string caminho,
            string empresa,
            DateTime mesReferencia,
            List<(string Prontuario, string Nome,
                int DiasTrabalhados,
                int FaltasJustificadas,
                int FaltasInjustificadas)> dados)
        {
            QuestPDF.Settings.License = LicenseType.Community;

            if (dados == null || dados.Count == 0)
                throw new Exception("Não existem registros para gerar o relatório.");

            int totalDias = dados.Sum(p => p.DiasTrabalhados);
            int totalJustificadas = dados.Sum(p => p.FaltasJustificadas);
            int totalInjustificadas = dados.Sum(p => p.FaltasInjustificadas);

            Document.Create(documento =>
            {
                documento.Page(page =>
                {
                    page.Size(PageSizes.A4.Landscape());
                    page.Margin(25);
                  page.DefaultTextStyle(x => x.FontFamily("Lato").FontSize(9));

                    // CABEÇALHO
                    page.Header().Column(col =>
                    {
                        col.Item()
                            .Background("#192D46")
                            .Padding(12)
                            .AlignCenter()
                            .Text("RELATÓRIO MENSAL DE FREQUÊNCIA")
                            .FontSize(17)
                            .Bold()
                            .FontColor(Colors.White);

                        col.Item().PaddingTop(10)
                            .Text("UNIDADE DE PROGRESSÃO DE PONTA GROSSA")
                            .Bold()
                            .FontSize(11);

                        col.Item().PaddingTop(5).Row(row =>
                        {
                            row.RelativeItem().Text($"EMPRESA: {empresa}").Bold();
                            row.RelativeItem().AlignRight()
                                .Text($"REFERÊNCIA: {mesReferencia:MMMM/yyyy}").Bold();
                        });

                        col.Item().PaddingTop(4)
                            .AlignRight()
                            .Text($"Data de emissão: {DateTime.Now:dd/MM/yyyy}");
                    });

                    // CONTEÚDO
                    page.Content().PaddingTop(15).Column(col =>
                    {
                        col.Item().PaddingBottom(8)
                            .Text("RELAÇÃO INDIVIDUAL DE FREQUÊNCIA")
                            .Bold()
                            .FontSize(11);

                        // TABELA
                        col.Item().Table(table =>
                        {
                            table.ColumnsDefinition(columns =>
                            {
                                columns.ConstantColumn(30);
                                columns.RelativeColumn(1.2f);
                                columns.RelativeColumn(3);
                                columns.RelativeColumn(1);
                                columns.RelativeColumn(1.1f);
                                columns.RelativeColumn(1.1f);
                            });

                            table.Header(header =>
                            {
                                header.Cell().Element(Cabecalho).Text("Nº");
                                header.Cell().Element(Cabecalho).Text("PRONTUÁRIO");
                                header.Cell().Element(Cabecalho).Text("NOME DO PPL");
                                header.Cell().Element(Cabecalho).Text("DIAS TRAB.");
                                header.Cell().Element(Cabecalho).Text("FALTAS JUST.");
                                header.Cell().Element(Cabecalho).Text("FALTAS INJUST.");
                            });

                            int numero = 1;

                            foreach (var item in dados)
                            {
                                table.Cell().Element(Celula).Text(numero++.ToString());
                                table.Cell().Element(Celula).Text(item.Prontuario);
                                table.Cell().Element(Celula).Text(item.Nome);
                                table.Cell().Element(Celula).Text(item.DiasTrabalhados.ToString());
                                table.Cell().Element(Celula).Text(item.FaltasJustificadas.ToString());
                                table.Cell().Element(Celula).Text(item.FaltasInjustificadas.ToString());
                            }
                        });

                        // RESUMO
                        col.Item().PaddingTop(12)
                            .Text("RESUMO GERAL")
                            .Bold()
                            .FontSize(11);

                        col.Item().PaddingTop(5).Border(1)
                            .BorderColor(Colors.Grey.Lighten2)
                            .Padding(8)
                            .Row(row =>
                            {
                                row.RelativeItem().Text($"PPLs relacionados: {dados.Count}").Bold();
                                row.RelativeItem().Text($"Dias trabalhados: {totalDias}").Bold();
                                row.RelativeItem().Text($"Faltas justificadas: {totalJustificadas}").Bold();
                                row.RelativeItem().Text($"Faltas injustificadas: {totalInjustificadas}").Bold();
                            });

                   
// DECLARAÇÃO E ASSINATURAS
col.Item().Column(bloco =>
{
    // Declaração
    bloco.Item().PaddingTop(15)
        .Text("DECLARAÇÃO DE CONFERÊNCIA")
        .Bold()
        .FontSize(11);

    bloco.Item().PaddingTop(6)
        .Text("Declaramos que os registros de frequência relacionados neste documento foram apresentados para conferência e aprovação da empresa. Este relatório demonstra exclusivamente os registros de frequência, não contemplando cálculo de valores ou pagamentos.")
        .FontSize(9);

    // Assinaturas
    bloco.Item().PaddingTop(30).Row(row =>
    {
        row.RelativeItem().Column(assinatura =>
        {
            assinatura.Item().AlignCenter()
                .Text("________________________________");

            assinatura.Item().PaddingTop(3).AlignCenter()
                .Text("RESPONSÁVEL PELA EMPRESA")
                .Bold()
                .FontSize(9);




            assinatura.Item().PaddingTop(5).AlignCenter()
                .Text("Data: ____/____/________")
                .FontSize(9);
        });

        row.RelativeItem().Column(assinatura =>
        {
            assinatura.Item().AlignCenter()
                .Text("________________________________");

            assinatura.Item().PaddingTop(3).AlignCenter()
                .Text("RESPONSÁVEL PELA UNIDADE")
                .Bold()
                .FontSize(9);



          
           assinatura.Item().PaddingTop(5).AlignCenter()
                .Text("Data: ____/____/________")
                .FontSize(9);
        });
    });
});
                    });

                    // RODAPÉ
                    page.Footer().AlignCenter().Text(text =>
                    {
                        text.Span("Página ");
                        text.CurrentPageNumber();
                        text.Span(" de ");
                        text.TotalPages();
                    });
                });
            }).GeneratePdf(caminho);
        }

        private static IContainer Cabecalho(IContainer container)
        {
            return container
                .Background("#D9E7F2")
                .Border(0.5f)
                .BorderColor(Colors.Grey.Medium)
                .Padding(5)
                .AlignMiddle();
        }

        private static IContainer Celula(IContainer container)
        {
            return container
                .Border(0.5f)
                .BorderColor(Colors.Grey.Lighten2)
                .Padding(5)
                .AlignMiddle();
        }
    }
}
