
using System;
using System.Drawing;
using System.Windows.Forms;

namespace ControleFrequencia
{
    public class TelaRelatorios : Form
    {
        public TelaRelatorios()
        {
            CriarTela();
        }

        private void CriarTela()
        {
            Text = "RELATÓRIOS - CONTROLE DE FREQUÊNCIA";
            Size = new Size(1100, 750);
            StartPosition = FormStartPosition.CenterParent;
            BackColor = Color.FromArgb(240, 243, 247);
            FormBorderStyle = FormBorderStyle.FixedSingle;
            MaximizeBox = false;

            Label titulo = new Label
            {
                Text = "MÓDULO DE RELATÓRIOS",
                Font = new Font("Arial", 22, FontStyle.Bold),
                ForeColor = Color.White,
                BackColor = Color.FromArgb(25, 45, 70),
                Location = new Point(0, 0),
                Size = new Size(1100, 90),
                TextAlign = ContentAlignment.MiddleCenter
            };

            Controls.Add(titulo);

            Label subtitulo = new Label
            {
                Text = "Selecione o relatório que deseja consultar",
                Font = new Font("Arial", 12),
                ForeColor = Color.FromArgb(40, 60, 80),
                Location = new Point(50, 110),
                Size = new Size(1000, 35),
                TextAlign = ContentAlignment.MiddleCenter
            };

            Controls.Add(subtitulo);

            CriarBotao(
                "FOLHA DIÁRIA DE SAÍDA E RETORNO",
                335, 180,
                () =>
                {
                    using var tela = new TelaFolhaDiaria();
                    tela.ShowDialog(this);
                });

            CriarBotao(
                "RELATÓRIO MENSAL DE FREQUÊNCIA",
                335, 260,
                () =>
                {
                    using var tela = new TelaRelatorioMensal();
                    tela.ShowDialog(this);
                });

            CriarBotao(
                "RELATÓRIO INDIVIDUAL POR PPL",
                335, 340,
                () =>
                {
                    using var tela = new TelaRelatorioIndividual();
                    tela.ShowDialog(this);
                });

            Button btnFechar = new Button
            {
                Text = "FECHAR",
                Font = new Font("Arial", 11, FontStyle.Bold),
                Size = new Size(180, 45),
                Location = new Point(870, 630),
                BackColor = Color.FromArgb(35, 75, 115),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat
            };

            btnFechar.Click += (sender, e) => Close();

            Controls.Add(btnFechar);
        }

        private void CriarBotao(
            string texto,
            int x,
            int y,
            Action acao)
        {
            Button botao = new Button
            {
                Text = texto,
                Font = new Font("Arial", 11, FontStyle.Bold),
                Size = new Size(430, 55),
                Location = new Point(x, y),
                BackColor = Color.FromArgb(35, 75, 115),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat
            };

            botao.Click += (sender, e) => acao();

            Controls.Add(botao);
        }
    }
}
