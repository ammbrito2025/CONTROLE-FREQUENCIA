
using System;
using System.Collections.Generic;
using System.Linq;
using ControleFrequencia.Dados;

namespace ControleFrequencia
{
    public static class CadastroSetores
    {
        public static List<string> Listar()
        {
            return BancoDados.ListarSetores()
                .Select(s => s.Nome)
                .ToList();
        }

        public static void Adicionar(string nome)
        {
            nome = (nome ?? "").Trim().ToUpperInvariant();

            if (string.IsNullOrWhiteSpace(nome))
                throw new Exception("Informe o nome da empresa.");

            BancoDados.AdicionarSetor(nome);
        }

        public static void Editar(int indice, string novoNome)
        {
            novoNome = (novoNome ?? "").Trim().ToUpperInvariant();

            if (string.IsNullOrWhiteSpace(novoNome))
                throw new Exception("Informe o novo nome da empresa.");

            var empresas = BancoDados.ListarSetores();

            if (indice < 0 || indice >= empresas.Count)
                throw new Exception("Selecione uma empresa válida.");

            BancoDados.EditarSetor(empresas[indice].Id, novoNome);
        }

        public static void Excluir(int indice)
        {
            var empresas = BancoDados.ListarSetores();

            if (indice < 0 || indice >= empresas.Count)
                throw new Exception("Selecione uma empresa válida.");

            BancoDados.AlterarStatusSetor(empresas[indice].Id, false);
        }
    }
}
