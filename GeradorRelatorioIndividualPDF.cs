
using System;
using System.Collections.Generic;
using System.Linq;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

namespace ControleFrequencia
{
    public class GeradorRelatorioIndividualPDF
    {
        public static void Gerar(
            string caminho,
            string prontuario,
            string nome,
            DateTime dataInicial,
            DateTime dataFinal,
            List<(string Data, string Empresa,
                  string Status, string Observacao)> registros)
        {
            QuestPDF.Settings.License = LicenseType.Community;

            if (registros == null || registros.Count == 0)
                throw new Exception(
                    "Não existem lançamentos para gerar o relatório.");

            int presencas = registros.Count(
                x => x.Status == "Presente");

            int justificadas = registros.Count(
                x => x.Status == "Falta justificada");

            int injustificadas = registros.Count(
                x => x.Status == "Falta injustificada");

            int dsr = registros.Count(
                x => x.Status == "DSR");

            int diasConsiderados =
                presencas + justificadas + injustificadas;

            double percentual = diasConsiderados > 0
                ? presencas * 100.0 / diasConsiderados
                : 0;

            Document.Create(documento =>
            {
                documento.Page(page =>
                {
                    page.Size(PageSizes.A4);
                    page.Margin(20);

                    page.DefaultTextStyle(x =>
                        x.FontFamily("Lato").FontSize(8));

                    // CABEÇALHO
                    page.Header().Column(col =>
                    {
                        col.Item()
                            .Background("#192D46")
                            .Padding(9)
                            .AlignCenter()
                            .Text("RELATÓRIO INDIVIDUAL DE FREQUÊNCIA")
                            .FontSize(16)
                            .Bold()
                            .FontColor(Colors.White);

                        col.Item().PaddingTop(12)
                            .AlignCenter()
                            .Text("UNIDADE DE PROGRESSÃO DE PONTA GROSSA")
                            .FontSize(10)
                            .Bold();

                        col.Item().PaddingTop(8).LineHorizontal(1)
                            .LineColor("#D9E7F2");
                    });

                    page.Content().PaddingTop(15).Column(col =>
                    {
                        // IDENTIFICAÇÃO
                        col.Item()
                            .Background("#EDF3F8")
                            .Padding(8)
                            .Column(bloco =>
                            {
                                bloco.Item()
                                    .Text("IDENTIFICAÇÃO DO PPL")
                                    .FontSize(11)
                                    .Bold()
                                    .FontColor("#192D46");

                                bloco.Item().PaddingTop(8).Row(row =>
                                {
                                    row.RelativeItem().Column(c =>
                                    {
                                        c.Item().Text("PRONTUÁRIO").Bold();
                                        c.Item().Text(prontuario)
                                            .FontSize(11);
                                    });

                                    row.RelativeItem(3).Column(c =>
                                    {
                                        c.Item().Text("NOME").Bold();
                                        c.Item().Text(nome)
                                            .FontSize(11)
                                            .Bold();
                                    });
                                });

                                bloco.Item().PaddingTop(8)
                                    .Text($"PERÍODO: {dataInicial:dd/MM/yyyy} a {dataFinal:dd/MM/yyyy}")
                                    .Bold();
                            });

                        // INDICADORES
                        col.Item().PaddingTop(8)
                            .Text("RESUMO DA FREQUÊNCIA")
                            .FontSize(12)
                            .Bold()
                            .FontColor("#192D46");

                        col.Item().PaddingTop(8).Table(table =>
                        {
                           table.ColumnsDefinition(columns =>
{
    columns.RelativeColumn();
    columns.RelativeColumn();
    columns.RelativeColumn();
    columns.RelativeColumn();
});

                            Indicador(table, "PRESENÇAS",
                                presencas.ToString(), "#237D4B");

                            Indicador(table, "FALTAS JUSTIFICADAS",
                                justificadas.ToString(), "#BE8223");

                            Indicador(table, "FALTAS INJUSTIFICADAS",
                                injustificadas.ToString(), "#B43737");

                            Indicador(table, "DSR",
                                dsr.ToString(), "#506478");
                        });

                        // PERCENTUAL
                        col.Item().PaddingTop(12)
                            .Background("#E8F2EC")
                            .Padding(6)
                            .Column(bloco =>
                            {
                                bloco.Item().AlignCenter()
                                    .Text("PERCENTUAL DE FREQUÊNCIA")
                                    .Bold()
                                    .FontColor("#192D46");

                                bloco.Item().PaddingTop(4)
                                    .AlignCenter()
                                    .Text($"{percentual:N2}%")
                                    .FontSize(19)
                                    .Bold()
                                    .FontColor("#237D4B");

                                bloco.Item().PaddingTop(3)
                                    .AlignCenter()
                                    .Text($"{presencas} presenças em {diasConsiderados} dias considerados")
                                    .FontSize(8);
                            });

                        // HISTÓRICO
                        col.Item().PaddingTop(18)
                            .Text("HISTÓRICO DIÁRIO")
                            .FontSize(12)
                            .Bold()
                            .FontColor("#192D46");

                        col.Item().PaddingTop(8).Table(table =>
                        {
                            table.ColumnsDefinition(columns =>
                            {
                                columns.ConstantColumn(65);
                                columns.RelativeColumn(1.4f);
                                columns.RelativeColumn(1.1f);
                                columns.RelativeColumn(1.8f);
                            });

                            table.Header(header =>
                            {
                                header.Cell().Element(Cabecalho)
                                    .Text("DATA");

                                header.Cell().Element(Cabecalho)
                                    .Text("EMPRESA");

                                header.Cell().Element(Cabecalho)
                                    .Text("STATUS");

                                header.Cell().Element(Cabecalho)
                                    .Text("OBSERVAÇÃO");
                            });

                            foreach (var item in registros)
                            {
                                DateTime data = DateTime.ParseExact(
                                    item.Data,
                                    "yyyy-MM-dd",
                                    System.Globalization.CultureInfo.InvariantCulture);

                                table.Cell().Element(Celula)
                                    .Text(data.ToString("dd/MM/yyyy"));

                                table.Cell().Element(Celula)
                                    .Text(item.Empresa);

                                table.Cell().Element(Celula)
                                    .Text(item.Status);

                                table.Cell().Element(Celula)
                                    .Text(item.Observacao ?? "");
                            }
                        });

                        // JUSTIFICATIVAS
                        var observacoes = registros
                            .Where(x =>
                                (x.Status == "Falta justificada" ||
                                 x.Status == "Falta injustificada")
                                &&
                                !string.IsNullOrWhiteSpace(x.Observacao))
                            .ToList();

                        if (observacoes.Count > 0)
                        {
                            col.Item().PaddingTop(18)
                                .Text("JUSTIFICATIVAS E OBSERVAÇÕES")
                                .FontSize(12)
                                .Bold()
                                .FontColor("#192D46");

                            foreach (var item in observacoes)
                            {
                                DateTime data = DateTime.ParseExact(
                                    item.Data,
                                    "yyyy-MM-dd",
                                    System.Globalization.CultureInfo.InvariantCulture);

                                col.Item().PaddingTop(5)
                                    .Background("#F4F6F8")
                                    .Padding(8)
                                    .Text($"{data:dd/MM/yyyy} - {item.Status}: {item.Observacao}");
                            }
                        }
                    });

                    // RODAPÉ
                    page.Footer().PaddingTop(10).Column(col =>
                    {
                        col.Item().LineHorizontal(1)
                            .LineColor("#D9E7F2");

                        col.Item().PaddingTop(6).Row(row =>
                        {
                            row.RelativeItem()
                                .Text($"Emitido em: {DateTime.Now:dd/MM/yyyy}")
                                .FontSize(8);

                            row.RelativeItem().AlignRight().Text(text =>
                            {
                                text.Span("Página ").FontSize(8);
                                text.CurrentPageNumber();
                                text.Span(" de ").FontSize(8);
                                text.TotalPages();
                            });
                        });
                    });
                });
            }).GeneratePdf(caminho);
        }

        
private static void Indicador(
    TableDescriptor table,
    string titulo,
    string valor,
    string cor)
{
    table.Cell()
        .Padding(2)
        .Border(1)
        .BorderColor("#D9E1E8")
        .Background("#F8FAFC")
        .PaddingVertical(5)
        .PaddingHorizontal(3)
        .Column(col =>
        {
            col.Item().AlignCenter()
                .Text(titulo)
                .Bold()
                .FontSize(7);

            col.Item().PaddingTop(1)
                .AlignCenter()
                .Text(valor)
                .FontSize(14)
                .Bold()
                .FontColor(cor);
        });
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
