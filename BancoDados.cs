
using Microsoft.Data.Sqlite;
using System;
using System.Collections.Generic;

namespace ControleFrequencia.Dados
{
    public static class BancoDados
    {
        // =========================================
        // CADASTRO E CONSULTA DE SETORES
        // =========================================

        public static void AdicionarSetor(string nome)
        {
            nome = nome.Trim();

            if (string.IsNullOrWhiteSpace(nome))
                throw new Exception("Informe o nome do setor.");

            using var conexao = ConexaoBanco.Conectar();
            conexao.Open();

            string sql = @"
                INSERT INTO Setores (Nome)
                VALUES (@nome);";

            using var comando = new SqliteCommand(sql, conexao);
            comando.Parameters.AddWithValue("@nome", nome);
            comando.ExecuteNonQuery();
        }

        public static List<(int Id, string Nome, bool Ativo)> ListarSetores(
            bool incluirInativos = false)
        {
            var setores = new List<(int, string, bool)>();

            using var conexao = ConexaoBanco.Conectar();
            conexao.Open();

            string sql = incluirInativos
                ? "SELECT Id, Nome, Ativo FROM Setores ORDER BY Nome;"
                : "SELECT Id, Nome, Ativo FROM Setores WHERE Ativo = 1 ORDER BY Nome;";

            using var comando = new SqliteCommand(sql, conexao);
            using var leitor = comando.ExecuteReader();

            while (leitor.Read())
            {
                setores.Add((
                    leitor.GetInt32(0),
                    leitor.GetString(1),
                    leitor.GetInt32(2) == 1
                ));
            }

            return setores;
        }

        public static void EditarSetor(int id, string novoNome)
        {
            novoNome = novoNome.Trim();

            if (string.IsNullOrWhiteSpace(novoNome))
                throw new Exception("Informe o novo nome do setor.");

            using var conexao = ConexaoBanco.Conectar();
            conexao.Open();

            string sql = @"
                UPDATE Setores
                SET Nome = @nome
                WHERE Id = @id;";

            using var comando = new SqliteCommand(sql, conexao);
            comando.Parameters.AddWithValue("@nome", novoNome);
            comando.Parameters.AddWithValue("@id", id);

            if (comando.ExecuteNonQuery() == 0)
                throw new Exception("Setor não encontrado.");
        }

        public static void AlterarStatusSetor(int id, bool ativo)
        {
            using var conexao = ConexaoBanco.Conectar();
            conexao.Open();

            string sql = @"
                UPDATE Setores
                SET Ativo = @ativo
                WHERE Id = @id;";

            using var comando = new SqliteCommand(sql, conexao);
            comando.Parameters.AddWithValue("@ativo", ativo ? 1 : 0);
            comando.Parameters.AddWithValue("@id", id);

            if (comando.ExecuteNonQuery() == 0)
                throw new Exception("Setor não encontrado.");
        }

        // =========================================
        // CADASTRO E CONSULTA DE PPLs
        // =========================================


public static void CadastrarPPL(
    string prontuario,
    string nome,
    string observacoes = "",
    string alojamento = "")
{
    prontuario = prontuario.Trim().ToUpper();
    nome = nome.Trim().ToUpper();
    observacoes = observacoes?.Trim() ?? "";
    alojamento = alojamento?.Trim().ToUpper() ?? "";

    if (string.IsNullOrWhiteSpace(prontuario))
        throw new Exception("Informe o prontuário.");

    if (string.IsNullOrWhiteSpace(nome))
        throw new Exception("Informe o nome do PPL.");

    if (!string.IsNullOrWhiteSpace(alojamento) &&
        !new[] { "A", "B", "C", "D", "E" }.Contains(alojamento))
        throw new Exception("Alojamento inválido.");

    using var conexao = ConexaoBanco.Conectar();
    conexao.Open();

    string sql = @"
        INSERT INTO PPLs
        (Prontuario, Nome, Observacoes, Alojamento)
        VALUES
        (@prontuario, @nome, @observacoes, @alojamento);";

    using var comando = new SqliteCommand(sql, conexao);

    comando.Parameters.AddWithValue("@prontuario", prontuario);
    comando.Parameters.AddWithValue("@nome", nome);
    comando.Parameters.AddWithValue("@observacoes", observacoes);
    comando.Parameters.AddWithValue("@alojamento", alojamento);

    comando.ExecuteNonQuery();
}

        public static List<(int Id, string Prontuario, string Nome,
            bool Ativo, string Observacoes)> ListarPPLs(
            bool incluirInativos = false)
        {
            var lista = new List<(int, string, string, bool, string)>();

            using var conexao = ConexaoBanco.Conectar();
            conexao.Open();

            string sql = incluirInativos
                ? @"SELECT Id, Prontuario, Nome, Ativo, Observacoes
                    FROM PPLs ORDER BY Nome;"
                : @"SELECT Id, Prontuario, Nome, Ativo, Observacoes
                    FROM PPLs WHERE Ativo = 1 ORDER BY Nome;";

            using var comando = new SqliteCommand(sql, conexao);
            using var leitor = comando.ExecuteReader();

            while (leitor.Read())
            {
                lista.Add((
                    leitor.GetInt32(0),
                    leitor.GetString(1),
                    leitor.GetString(2),
                    leitor.GetInt32(3) == 1,
                    leitor.IsDBNull(4) ? "" : leitor.GetString(4)
                ));
            }

            return lista;
        }
        public static List<(int Id, string Prontuario, string Nome,
    bool Ativo, string Observacoes, string Alojamento)>
    ListarPPLsComAlojamento(bool incluirInativos = false)
{
    var lista = new List<(
        int, string, string, bool, string, string
    )>();

    using var conexao = ConexaoBanco.Conectar();
    conexao.Open();

    string sql = incluirInativos
        ? @"SELECT Id, Prontuario, Nome, Ativo, Observacoes, Alojamento
            FROM PPLs ORDER BY Nome;"
        : @"SELECT Id, Prontuario, Nome, Ativo, Observacoes, Alojamento
            FROM PPLs WHERE Ativo = 1 ORDER BY Nome;";

    using var comando = new SqliteCommand(sql, conexao);
    using var leitor = comando.ExecuteReader();

    while (leitor.Read())
    {
        lista.Add((
            leitor.GetInt32(0),
            leitor.GetString(1),
            leitor.GetString(2),
            leitor.GetInt32(3) == 1,
            leitor.IsDBNull(4) ? "" : leitor.GetString(4),
            leitor.IsDBNull(5) ? "" : leitor.GetString(5)
        ));
    }

    return lista;
}

 
public static void EditarPPL(
    int id,
    string prontuario,
    string nome,
    string observacoes = "",
    string alojamento = "")
{
    prontuario = prontuario.Trim().ToUpper();
    nome = nome.Trim().ToUpper();
    observacoes = observacoes?.Trim() ?? "";
    alojamento = alojamento?.Trim().ToUpper() ?? "";

    if (string.IsNullOrWhiteSpace(prontuario))
        throw new Exception("Informe o prontuário.");

    if (string.IsNullOrWhiteSpace(nome))
        throw new Exception("Informe o nome do PPL.");

    if (!string.IsNullOrWhiteSpace(alojamento) &&
        !new[] { "A", "B", "C", "D", "E" }.Contains(alojamento))
        throw new Exception("Alojamento inválido.");

    using var conexao = ConexaoBanco.Conectar();
    conexao.Open();

    string sql = @"
        UPDATE PPLs
        SET Prontuario = @prontuario,
            Nome = @nome,
            Observacoes = @observacoes,
            Alojamento = @alojamento
        WHERE Id = @id;";

    using var comando = new SqliteCommand(sql, conexao);

    comando.Parameters.AddWithValue("@prontuario", prontuario);
    comando.Parameters.AddWithValue("@nome", nome);
    comando.Parameters.AddWithValue("@observacoes", observacoes);
    comando.Parameters.AddWithValue("@alojamento", alojamento);
    comando.Parameters.AddWithValue("@id", id);

    if (comando.ExecuteNonQuery() == 0)
        throw new Exception("PPL não encontrado.");
}


        public static void AlterarStatusPPL(int id, bool ativo)
        {
            using var conexao = ConexaoBanco.Conectar();
            conexao.Open();

            string sql = @"
                UPDATE PPLs
                SET Ativo = @ativo
                WHERE Id = @id;";

            using var comando = new SqliteCommand(sql, conexao);
            comando.Parameters.AddWithValue("@ativo", ativo ? 1 : 0);
            comando.Parameters.AddWithValue("@id", id);

            if (comando.ExecuteNonQuery() == 0)
                throw new Exception("PPL não encontrado.");
        }
    
    
        // =========================================
        // IMPLANTAÇÃO DE PPLs NOS SETORES
        // =========================================

       public static void ImplantarPPL(
    int pplId,
    int setorId,
    DateTime dataInicio,
    int usuarioLogadoId,
    string motivo = "")
{
    using var conexao = ConexaoBanco.Conectar();
    conexao.Open();

    using var transacao = conexao.BeginTransaction();

    try
    {
        string verificar = @"
            SELECT COUNT(*)
            FROM Implantacoes
            WHERE PPLId = @pplId
            AND DataFim IS NULL;";

        using (var comando = new SqliteCommand(
            verificar, conexao, transacao))
        {
            comando.Parameters.AddWithValue("@pplId", pplId);

            long quantidade = (long)comando.ExecuteScalar();

            if (quantidade > 0)
                throw new Exception(
                    "Este PPL já possui uma implantação ativa.");
        }

        string inserir = @"
            INSERT INTO Implantacoes
            (PPLId, SetorId, DataInicio, Motivo, CriadoPor)
            VALUES
            (@pplId, @setorId, @dataInicio, @motivo, @usuarioId);";

        using (var comando = new SqliteCommand(
            inserir, conexao, transacao))
        {
            comando.Parameters.AddWithValue("@pplId", pplId);
            comando.Parameters.AddWithValue("@setorId", setorId);
            comando.Parameters.AddWithValue(
                "@dataInicio", dataInicio.ToString("yyyy-MM-dd"));
            comando.Parameters.AddWithValue("@motivo", motivo);
            comando.Parameters.AddWithValue("@usuarioId", usuarioLogadoId);

            comando.ExecuteNonQuery();
        }

        transacao.Commit();
    }
    catch
    {
        transacao.Rollback();
        throw;
    }
}

    
public static void TransferirPPL(
    int pplId,
    int novoSetorId,
    DateTime dataTransferencia,
    int usuarioLogadoId,
    string motivo)
{
    using var conexao = ConexaoBanco.Conectar();
    conexao.Open();

    using var transacao = conexao.BeginTransaction();

    try
    {
         string prontuario = ObterProntuarioPPL(pplId, conexao, transacao);

        // Localizar a implantação atual
        string consultar = @"
            SELECT Id, DataInicio, SetorId
            FROM Implantacoes
            WHERE PPLId = @pplId
            AND DataFim IS NULL;";

        int implantacaoAtual = 0;
        int setorAtualId = 0;
        DateTime inicioAtual = DateTime.MinValue;

        using (var comando = new SqliteCommand(
            consultar, conexao, transacao))
        {
            comando.Parameters.AddWithValue("@pplId", pplId);

            using var leitor = comando.ExecuteReader();

            if (leitor.Read())
            {
                implantacaoAtual = leitor.GetInt32(0);
                inicioAtual = DateTime.Parse(leitor.GetString(1));
                setorAtualId = leitor.GetInt32(2);
            }
        }

        if (implantacaoAtual == 0)
            throw new Exception(
                "Este PPL não possui implantação ativa.");

       if (dataTransferencia.Date <= inicioAtual.Date)
           throw new Exception($"A data da transferência do PPL de prontuário {prontuario} deve ser posterior ao início da implantação atual.");

       if (novoSetorId == setorAtualId)
           throw new Exception($"O PPL de prontuário {prontuario} já está implantado na empresa/canteiro selecionado.");

        // Verificar presença na empresa antiga
        // a partir da data da transferência
      string verificarPresenca = @"
    SELECT COUNT(*)
    FROM Frequencias
    WHERE ImplantacaoId = @implantacaoId
    AND Data >= @dataTransferencia
    AND Status IN (
        'Presente',
        'Falta justificada',
        'Falta injustificada'
    );";

        using (var comando = new SqliteCommand(
            verificarPresenca, conexao, transacao))
        {
            comando.Parameters.AddWithValue(
                "@implantacaoId", implantacaoAtual);

            comando.Parameters.AddWithValue(
                "@dataTransferencia",
                dataTransferencia.ToString("yyyy-MM-dd"));

            long presencas = (long)comando.ExecuteScalar();

            if (presencas > 0)
                throw new Exception(
                    "Não é possível realizar a transferência. " +
                    "Existe registro de presença na empresa antiga " +
                    "na data da transferência ou posteriormente.");
        }

        // Encerrar a implantação anterior
        string encerrar = @"
            UPDATE Implantacoes
            SET DataFim = @dataFim
            WHERE Id = @id;";

        using (var comando = new SqliteCommand(
            encerrar, conexao, transacao))
        {
            comando.Parameters.AddWithValue(
                "@dataFim",
                dataTransferencia.AddDays(-1).ToString("yyyy-MM-dd"));

            comando.Parameters.AddWithValue(
                "@id", implantacaoAtual);

            comando.ExecuteNonQuery();
        }

        // Registrar a nova implantação
        string inserir = @"
            INSERT INTO Implantacoes
            (PPLId, SetorId, DataInicio, Motivo, CriadoPor)
            VALUES
            (@pplId, @setorId, @dataInicio, @motivo, @usuarioId);";

        using (var comando = new SqliteCommand(
            inserir, conexao, transacao))
        {
            comando.Parameters.AddWithValue("@pplId", pplId);
            comando.Parameters.AddWithValue("@setorId", novoSetorId);

            comando.Parameters.AddWithValue(
                "@dataInicio",
                dataTransferencia.ToString("yyyy-MM-dd"));

            comando.Parameters.AddWithValue("@motivo", motivo);
            comando.Parameters.AddWithValue("@usuarioId", usuarioLogadoId);

            comando.ExecuteNonQuery();
        }

        transacao.Commit();
    }
    catch
    {
        transacao.Rollback();
        throw;
    }
}

// =========================================
// CADASTRO E CONSULTA DE USUÁRIOS
// =========================================

public static void CadastrarUsuario(
    string nome,
    string login,
    string senha,
    string perfil = "Servidor")
{
    nome = (nome ?? "").Trim().ToUpperInvariant();
    login = (login ?? "").Trim().ToLowerInvariant();

    if (string.IsNullOrWhiteSpace(nome))
        throw new Exception("Informe o nome do servidor.");

    if (string.IsNullOrWhiteSpace(login))
        throw new Exception("Informe o login.");

    if (perfil != "Administrador" && perfil != "Servidor")
        throw new Exception("Perfil de usuário inválido.");

    string senhaHash = SegurancaSenha.GerarHash(senha);

    using var conexao = ConexaoBanco.Conectar();
    conexao.Open();

    string sql = @"
        INSERT INTO Usuarios (Nome, Login, SenhaHash, Perfil)
        VALUES (@nome, @login, @senhaHash, @perfil);";

    using var comando = new SqliteCommand(sql, conexao);

    comando.Parameters.AddWithValue("@nome", nome);
    comando.Parameters.AddWithValue("@login", login);
    comando.Parameters.AddWithValue("@senhaHash", senhaHash);
    comando.Parameters.AddWithValue("@perfil", perfil);

    comando.ExecuteNonQuery();
}


public static void RedefinirSenhaUsuario(
    int usuarioId,
    string novaSenha)
{
    if (string.IsNullOrWhiteSpace(novaSenha) ||
        novaSenha.Length < 8)
    {
        throw new Exception(
            "A nova senha deve ter pelo menos 8 caracteres.");
    }

    string senhaHash = SegurancaSenha.GerarHash(novaSenha);

    using var conexao = ConexaoBanco.Conectar();
    conexao.Open();

    string sql = @"
        UPDATE Usuarios
        SET SenhaHash = @senhaHash
        WHERE Id = @id;";

    using var comando = new SqliteCommand(sql, conexao);

    comando.Parameters.AddWithValue("@senhaHash", senhaHash);
    comando.Parameters.AddWithValue("@id", usuarioId);

    int linhas = comando.ExecuteNonQuery();

    if (linhas == 0)
        throw new Exception("Usuário não encontrado.");
}


public static bool ExisteUsuario()
{
    using var conexao = ConexaoBanco.Conectar();
    conexao.Open();

    using var comando = new SqliteCommand(
        "SELECT COUNT(*) FROM Usuarios;", conexao);

    return Convert.ToInt32(comando.ExecuteScalar()) > 0;
    }
    public static void CadastrarPrimeiroAdministrador(
    string nome,
    string login,
    string senha)
{
    nome = (nome ?? "").Trim().ToUpperInvariant();
    login = (login ?? "").Trim().ToLowerInvariant();

    if (string.IsNullOrWhiteSpace(nome))
        throw new Exception("Informe o nome.");

    if (string.IsNullOrWhiteSpace(login))
        throw new Exception("Informe o login.");

    if (string.IsNullOrWhiteSpace(senha) || senha.Length < 8)
        throw new Exception("A senha deve ter pelo menos 8 caracteres.");

    using var conexao = ConexaoBanco.Conectar();
    conexao.Open();

    using var transacao = conexao.BeginTransaction();

    try
    {
        using (var verificar = new SqliteCommand(
            "SELECT COUNT(*) FROM Usuarios;",
            conexao, transacao))
        {
            if (Convert.ToInt32(verificar.ExecuteScalar()) > 0)
                throw new Exception(
                    "Já existe um usuário cadastrado.");
        }

        string senhaHash = SegurancaSenha.GerarHash(senha);

        string sql = @"
            INSERT INTO Usuarios
            (Nome, Login, SenhaHash, Perfil, Ativo)
            VALUES
            (@nome, @login, @senha, 'Administrador', 1);";

        using var comando = new SqliteCommand(
            sql, conexao, transacao);

        comando.Parameters.AddWithValue("@nome", nome);
        comando.Parameters.AddWithValue("@login", login);
        comando.Parameters.AddWithValue("@senha", senhaHash);

        comando.ExecuteNonQuery();

        transacao.Commit();
    }
    catch
    {
        transacao.Rollback();
        throw;
    }
}
    public static (int Id, string Nome, string Perfil)? AutenticarUsuario(
    string login,
    string senha)
{
    login = (login ?? "").Trim().ToLowerInvariant();

    using var conexao = ConexaoBanco.Conectar();
    conexao.Open();

    string sql = @"
        SELECT Id, Nome, Perfil, SenhaHash
        FROM Usuarios
        WHERE Login = @login
        AND Ativo = 1;";

    using var comando = new SqliteCommand(sql, conexao);
    comando.Parameters.AddWithValue("@login", login);

    using var leitor = comando.ExecuteReader();

    if (!leitor.Read())
        return null;

    int id = leitor.GetInt32(0);
    string nome = leitor.GetString(1);
    string perfil = leitor.GetString(2);
    string senhaHash = leitor.GetString(3);

    if (!SegurancaSenha.VerificarSenha(senha, senhaHash))
        return null;

    return (id, nome, perfil);
}

public static List<(int Id, string Nome, string Login, string Perfil, bool Ativo)> ListarUsuarios()
{
    var usuarios = new List<(int Id, string Nome, string Login, string Perfil, bool Ativo)>();

    using var conexao = ConexaoBanco.Conectar();
    conexao.Open();

    string sql = @"
        SELECT Id, Nome, Login, Perfil, Ativo
        FROM Usuarios
        ORDER BY Nome;";

    using var comando = new SqliteCommand(sql, conexao);
    using var leitor = comando.ExecuteReader();

    while (leitor.Read())
    {
        usuarios.Add((
            leitor.GetInt32(0),
            leitor.GetString(1),
            leitor.GetString(2),
            leitor.GetString(3),
            leitor.GetInt32(4) == 1
        ));
    }

    return usuarios;
}

public static void AlterarStatusUsuario(
    int id,
    bool ativo,
    int usuarioLogadoId)
{
    if (!ativo && id == usuarioLogadoId)
        throw new Exception(
            "Você não pode inativar seu próprio usuário.");

    using var conexao = ConexaoBanco.Conectar();
    conexao.Open();

    using var transacao = conexao.BeginTransaction();

    try
    {
        if (!ativo)
        {
            string verificar = @"
                SELECT COUNT(*)
                FROM Usuarios
                WHERE Perfil = 'Administrador'
                AND Ativo = 1
                AND Id <> @id;";

            using var comandoVerificar = new SqliteCommand(
                verificar, conexao, transacao);

            comandoVerificar.Parameters.AddWithValue("@id", id);

            int administradoresAtivos =
                Convert.ToInt32(comandoVerificar.ExecuteScalar());

            using var comandoPerfil = new SqliteCommand(
                "SELECT Perfil FROM Usuarios WHERE Id = @id;",
                conexao, transacao);

            comandoPerfil.Parameters.AddWithValue("@id", id);

            object? resultado = comandoPerfil.ExecuteScalar();

            if (resultado == null)
                throw new Exception("Usuário não encontrado.");

            if (resultado.ToString() == "Administrador" &&
                administradoresAtivos == 0)
            {
                throw new Exception(
                    "Não é possível inativar o último administrador ativo.");
            }
        }

        string sql = @"
            UPDATE Usuarios
            SET Ativo = @ativo
            WHERE Id = @id;";

        using var comando = new SqliteCommand(
            sql, conexao, transacao);

        comando.Parameters.AddWithValue("@ativo", ativo ? 1 : 0);
        comando.Parameters.AddWithValue("@id", id);

        if (comando.ExecuteNonQuery() == 0)
            throw new Exception("Usuário não encontrado.");

        transacao.Commit();
    }
    catch
    {
        transacao.Rollback();
        throw;
    }
}

public static void AtualizarUsuario(
    int id,
    string nome,
    string login,
    string perfil,
    string senha)
{
    nome = (nome ?? "").Trim().ToUpperInvariant();
    login = (login ?? "").Trim().ToLowerInvariant();

    if (string.IsNullOrWhiteSpace(nome))
        throw new Exception("Informe o nome do servidor.");

    if (string.IsNullOrWhiteSpace(login))
        throw new Exception("Informe o login.");

    if (perfil != "Administrador" && perfil != "Servidor")
        throw new Exception("Perfil inválido.");

    if (!string.IsNullOrWhiteSpace(senha) && senha.Length < 8)
        throw new Exception("A nova senha deve ter pelo menos 8 caracteres.");

    using var conexao = ConexaoBanco.Conectar();
    conexao.Open();

    using var transacao = conexao.BeginTransaction();

    try
    {
        // Impede retirar o perfil do último administrador ativo.
        if (perfil != "Administrador")
        {
            string verificar = @"
                SELECT COUNT(*)
                FROM Usuarios
                WHERE Perfil = 'Administrador'
                AND Ativo = 1
                AND Id <> @id;";

            using var comandoVerificar = new SqliteCommand(
                verificar, conexao, transacao);

            comandoVerificar.Parameters.AddWithValue("@id", id);

            int outrosAdministradores =
                Convert.ToInt32(comandoVerificar.ExecuteScalar());

            using var comandoAtual = new SqliteCommand(
                "SELECT Perfil FROM Usuarios WHERE Id = @id AND Ativo = 1;",
                conexao, transacao);

            comandoAtual.Parameters.AddWithValue("@id", id);

            object? resultado = comandoAtual.ExecuteScalar();

            if (resultado == null)
                throw new Exception("Usuário ativo não encontrado.");

            if (resultado.ToString() == "Administrador" &&
                outrosAdministradores == 0)
            {
                throw new Exception(
                    "Não é possível retirar o perfil do último administrador ativo.");
            }
        }

        string sql;

        if (string.IsNullOrWhiteSpace(senha))
        {
            sql = @"
                UPDATE Usuarios
                SET Nome = @nome,
                    Login = @login,
                    Perfil = @perfil
                WHERE Id = @id;";
        }
        else
        {
            string senhaHash = SegurancaSenha.GerarHash(senha);

            sql = @"
                UPDATE Usuarios
                SET Nome = @nome,
                    Login = @login,
                    Perfil = @perfil,
                    SenhaHash = @senha
                WHERE Id = @id;";

            using var comando = new SqliteCommand(
                sql, conexao, transacao);

            comando.Parameters.AddWithValue("@nome", nome);
            comando.Parameters.AddWithValue("@login", login);
            comando.Parameters.AddWithValue("@perfil", perfil);
            comando.Parameters.AddWithValue("@senha", senhaHash);
            comando.Parameters.AddWithValue("@id", id);

            if (comando.ExecuteNonQuery() == 0)
                throw new Exception("Usuário não encontrado.");

            transacao.Commit();
            return;
        }

        using (var comando = new SqliteCommand(
            sql, conexao, transacao))
        {
            comando.Parameters.AddWithValue("@nome", nome);
            comando.Parameters.AddWithValue("@login", login);
            comando.Parameters.AddWithValue("@perfil", perfil);
            comando.Parameters.AddWithValue("@id", id);

            if (comando.ExecuteNonQuery() == 0)
                throw new Exception("Usuário não encontrado.");
        }

        transacao.Commit();
    }
    catch
    {
        transacao.Rollback();
        throw;
    }
}

  
public static List<(int PPLId, string PPL, string Empresa, string DataInicio)>
    ListarImplantacoesAtivas()
{
    var lista = new List<(int, string, string, string)>();

    using var conexao = ConexaoBanco.Conectar();
    conexao.Open();

    string sql = @"
        SELECT
            p.Id AS PPLId,
            p.Prontuario || ' - ' || p.Nome AS PPL,
            s.Nome AS Empresa,
            i.DataInicio
        FROM Implantacoes i
        INNER JOIN PPLs p ON p.Id = i.PPLId
        INNER JOIN Setores s ON s.Id = i.SetorId
        WHERE i.DataFim IS NULL
        ORDER BY p.Nome;";

    using var comando = new SqliteCommand(sql, conexao);
    using var leitor = comando.ExecuteReader();

    while (leitor.Read())
    {
        lista.Add((
            leitor.GetInt32(0),
            leitor.GetString(1),
            leitor.GetString(2),
            leitor.GetString(3)
        ));
    }

    return lista;
}


public static List<(
    string Prontuario,
    string Nome,
    string Empresa,
    string DataInicio,
    string DataFim,
    string Motivo,
    string MotivoFim,
    string DataCadastroSistema,
    string UsuarioCadastro)>
    ListarHistoricoImplantacaoPPL(int pplId)
{
    var lista = new List<(
        string, string, string, string, string,
        string, string, string, string)>();

    using var conexao = ConexaoBanco.Conectar();
    conexao.Open();

    string sql = @"
        SELECT
            p.Prontuario,
            p.Nome,
            s.Nome AS Empresa,
            strftime('%d/%m/%Y', i.DataInicio),
            COALESCE(
                strftime('%d/%m/%Y', i.DataFim), ''
            ),
            COALESCE(i.Motivo, ''),
            COALESCE(i.MotivoFim, ''),
            strftime('%d/%m/%Y', i.CriadoEm, 'localtime'),
            COALESCE(u.Nome, 'Não identificado')
        FROM Implantacoes i
        INNER JOIN PPLs p ON p.Id = i.PPLId
        INNER JOIN Setores s ON s.Id = i.SetorId
        LEFT JOIN Usuarios u ON u.Id = i.CriadoPor
        WHERE i.PPLId = @pplId
        ORDER BY date(i.DataInicio), i.Id;";

    using var comando = new SqliteCommand(sql, conexao);

    comando.Parameters.AddWithValue("@pplId", pplId);

    using var leitor = comando.ExecuteReader();

    while (leitor.Read())
    {
        lista.Add((
            leitor.GetString(0),
            leitor.GetString(1),
            leitor.GetString(2),
            leitor.GetString(3),
            leitor.GetString(4),
            leitor.GetString(5),
            leitor.GetString(6),
            leitor.GetString(7),
            leitor.GetString(8)
        ));
    }

    return lista;
}



public static void DesimplantarPPL(
    int pplId,
    DateTime dataFim,
    int usuarioLogadoId,
    string motivo)
{
    using var conexao = ConexaoBanco.Conectar();
    conexao.Open();

    using var transacao = conexao.BeginTransaction();

    try
    {
        string consultar = @"
            SELECT Id, DataInicio
            FROM Implantacoes
            WHERE PPLId = @pplId
            AND DataFim IS NULL;";

        int implantacaoId = 0;
        DateTime dataInicio = DateTime.MinValue;

        using (var comando = new SqliteCommand(
            consultar, conexao, transacao))
        {
            comando.Parameters.AddWithValue("@pplId", pplId);

            using var leitor = comando.ExecuteReader();

            if (leitor.Read())
            {
                implantacaoId = leitor.GetInt32(0);
                dataInicio = DateTime.Parse(leitor.GetString(1));
            }
        }

        if (implantacaoId == 0)
            throw new Exception(
                "Este PPL não possui implantação ativa.");

        if (dataFim.Date < dataInicio.Date)
            throw new Exception(
                "A data da desimplantação não pode ser anterior ao início da implantação.");

        string atualizar = @"
            UPDATE Implantacoes
            SET DataFim = @dataFim,
                MotivoFim = @motivo
            WHERE Id = @id;";

        using (var comando = new SqliteCommand(
            atualizar, conexao, transacao))
        {
            comando.Parameters.AddWithValue(
                "@dataFim", dataFim.ToString("yyyy-MM-dd"));

            comando.Parameters.AddWithValue("@motivo", motivo);
            comando.Parameters.AddWithValue("@id", implantacaoId);

            comando.ExecuteNonQuery();
        }

        transacao.Commit();
    }
    catch
    {
        transacao.Rollback();
        throw;
    }
}


        // =========================================
        // OPERAÇÕES EM LOTE
        // Cada operação utiliza uma única transação.
        // Se qualquer PPL falhar, todas as alterações
        // desta operação serão desfeitas.
        // =========================================

        private static void ValidarPPLsLote(List<int> pplIds)
        {
            if (pplIds == null || pplIds.Count == 0)
                throw new Exception("Selecione pelo menos um PPL.");

            if (pplIds.Count > 10)
                throw new Exception("O limite é de 10 PPLs por operação.");

            var idsUnicos = new HashSet<int>(pplIds);
            if (idsUnicos.Count != pplIds.Count)
                throw new Exception("A lista contém PPL duplicado.");
        }

        private static void ValidarPPLAtivo(
            int pplId, SqliteConnection conexao, SqliteTransaction transacao)
        {
            using var comando = new SqliteCommand(
                "SELECT COUNT(*) FROM PPLs WHERE Id = @id AND Ativo = 1;",
                conexao, transacao);
            comando.Parameters.AddWithValue("@id", pplId);

            if (Convert.ToInt32(comando.ExecuteScalar()) == 0)
                throw new Exception($"O PPL de ID {pplId} não existe ou está inativo.");
        }

        private static void ValidarSetorAtivo(
            int setorId, SqliteConnection conexao, SqliteTransaction transacao)
        {
            using var comando = new SqliteCommand(
                "SELECT COUNT(*) FROM Setores WHERE Id = @id AND Ativo = 1;",
                conexao, transacao);
            comando.Parameters.AddWithValue("@id", setorId);

            if (Convert.ToInt32(comando.ExecuteScalar()) == 0)
                throw new Exception("A empresa/canteiro selecionado não existe ou está inativo.");
        }
        private static string ObterProntuarioPPL(
    int pplId,
    SqliteConnection conexao,
    SqliteTransaction transacao)
{
    using var comando = new SqliteCommand(
        "SELECT Prontuario FROM PPLs WHERE Id = @id;",
        conexao, transacao);

    comando.Parameters.AddWithValue("@id", pplId);

    return Convert.ToString(comando.ExecuteScalar()) ?? "Não identificado";
}

       
public static void ImplantarPPLsEmLote(
    List<int> pplIds,
    int setorId,
    DateTime dataInicio,
    int usuarioLogadoId,
    string motivo)
{
    ValidarPPLsLote(pplIds);

    using var conexao = ConexaoBanco.Conectar();
    conexao.Open();

    using var transacao = conexao.BeginTransaction();

    try
    {
        ValidarSetorAtivo(setorId, conexao, transacao);

       foreach (int pplId in pplIds)
   {
    ValidarPPLAtivo(pplId, conexao, transacao);

    string prontuario = ObterProntuarioPPL(pplId, conexao, transacao);

            // Verifica se já existe alguma implantação
            // que abranja a data da nova implantação.
            using (var verificar = new SqliteCommand(@"
                SELECT COUNT(*)
                FROM Implantacoes
                WHERE PPLId = @pplId
                  AND DataInicio <= @dataInicio
                  AND (DataFim IS NULL OR DataFim >= @dataInicio);",
                conexao, transacao))
            {
                verificar.Parameters.AddWithValue("@pplId", pplId);
                verificar.Parameters.AddWithValue(
                    "@dataInicio",
                    dataInicio.ToString("yyyy-MM-dd"));

                if (Convert.ToInt32(verificar.ExecuteScalar()) > 0)
                {
                   
                      throw new Exception(
                               $"O PPL de prontuário {prontuario} já possui uma implantação que abrange a data informada.");
                }
            }

            using (var inserir = new SqliteCommand(@"
                INSERT INTO Implantacoes
                    (PPLId, SetorId, DataInicio, Motivo, CriadoPor)
                VALUES
                    (@pplId, @setorId, @dataInicio, @motivo, @usuarioId);",
                conexao, transacao))
            {
                inserir.Parameters.AddWithValue("@pplId", pplId);
                inserir.Parameters.AddWithValue("@setorId", setorId);
                inserir.Parameters.AddWithValue(
                    "@dataInicio",
                    dataInicio.ToString("yyyy-MM-dd"));
                inserir.Parameters.AddWithValue("@motivo", motivo ?? "");
                inserir.Parameters.AddWithValue("@usuarioId", usuarioLogadoId);

                inserir.ExecuteNonQuery();
            }
        }

        transacao.Commit();
    }
    catch
    {
        transacao.Rollback();
        throw;
    }
}


        public static void TransferirPPLsEmLote(
            List<int> pplIds,
            int novoSetorId,
            DateTime dataTransferencia,
            int usuarioLogadoId,
            string motivo)
        {
            ValidarPPLsLote(pplIds);

            if (dataTransferencia.Date > DateTime.Today)
                throw new Exception("A data da transferência não pode ser futura.");

            using var conexao = ConexaoBanco.Conectar();
            conexao.Open();
            using var transacao = conexao.BeginTransaction();

            try
            {
                ValidarSetorAtivo(novoSetorId, conexao, transacao);

                foreach (int pplId in pplIds)
                {
                    ValidarPPLAtivo(pplId, conexao, transacao);
                    string prontuario = ObterProntuarioPPL(pplId, conexao, transacao);

                    int implantacaoId = 0;
                    int setorAtualId = 0;
                    DateTime inicioAtual = DateTime.MinValue;

                    using (var consulta = new SqliteCommand(@"
                        SELECT Id, DataInicio, SetorId
                        FROM Implantacoes
                        WHERE PPLId = @pplId AND DataFim IS NULL;",
                        conexao, transacao))
                    {
                        consulta.Parameters.AddWithValue("@pplId", pplId);
                        using (var leitor = consulta.ExecuteReader())
                        {
                            if (leitor.Read())
                            {
                                implantacaoId = leitor.GetInt32(0);
                                inicioAtual = DateTime.Parse(leitor.GetString(1));
                                setorAtualId = leitor.GetInt32(2);
                            }
                        }
                    }

                    if (implantacaoId == 0)
                        throw new Exception($"O PPL de ID {pplId} não possui implantação ativa.");

                    if (dataTransferencia.Date <= inicioAtual.Date)
                        throw new Exception($"A data da transferência do PPL de ID {pplId} deve ser posterior ao início da implantação atual.");

                    if (novoSetorId == setorAtualId)
                        throw new Exception($"O PPL de ID {pplId} já está implantado na empresa/canteiro selecionado.");

                    // Qualquer frequência na data da transferência ou depois dela
                    // impede a transferência, independentemente do status.
             using (var verificarFrequencia = new SqliteCommand(@"
    SELECT COUNT(*)
    FROM Frequencias
    WHERE PPLId = @pplId
      AND Data >= @dataTransferencia;",
    conexao, transacao))
{
    verificarFrequencia.Parameters.AddWithValue("@pplId", pplId);
    verificarFrequencia.Parameters.AddWithValue(
        "@dataTransferencia",
        dataTransferencia.ToString("yyyy-MM-dd"));

    if (Convert.ToInt32(verificarFrequencia.ExecuteScalar()) > 0)
    {
        throw new Exception(
            $"O PPL de prontuário {prontuario} possui frequência registrada " +
            "na data da transferência ou posteriormente.");
    }
}
                    using (var encerrar = new SqliteCommand(@"
                        UPDATE Implantacoes
                        SET DataFim = @dataFim
                        WHERE Id = @id;",
                        conexao, transacao))
                    {
                        encerrar.Parameters.AddWithValue("@dataFim", dataTransferencia.AddDays(-1).ToString("yyyy-MM-dd"));
                        encerrar.Parameters.AddWithValue("@id", implantacaoId);
                        encerrar.ExecuteNonQuery();
                    }

                    using (var inserir = new SqliteCommand(@"
                        INSERT INTO Implantacoes
                            (PPLId, SetorId, DataInicio, Motivo, CriadoPor)
                        VALUES
                            (@pplId, @setorId, @dataInicio, @motivo, @usuarioId);",
                        conexao, transacao))
                    {
                        inserir.Parameters.AddWithValue("@pplId", pplId);
                        inserir.Parameters.AddWithValue("@setorId", novoSetorId);
                        inserir.Parameters.AddWithValue("@dataInicio", dataTransferencia.ToString("yyyy-MM-dd"));
                        inserir.Parameters.AddWithValue("@motivo", motivo ?? "");
                        inserir.Parameters.AddWithValue("@usuarioId", usuarioLogadoId);
                        inserir.ExecuteNonQuery();
                    }
                }
                

                transacao.Commit();
            }
            catch
            {
                transacao.Rollback();
                throw;
            }
        }

        public static void DesimplantarPPLsEmLote(
            List<int> pplIds,
            DateTime dataFim,
            int usuarioLogadoId,
            string motivo)
        {
            ValidarPPLsLote(pplIds);

            if (string.IsNullOrWhiteSpace(motivo))
                throw new Exception("Informe o motivo da desimplantação.");

            using var conexao = ConexaoBanco.Conectar();
            conexao.Open();
            using var transacao = conexao.BeginTransaction();

            try
            {
                foreach (int pplId in pplIds)
                {
                    ValidarPPLAtivo(pplId, conexao, transacao);
                    string prontuario = ObterProntuarioPPL(pplId, conexao, transacao);

                    int implantacaoId = 0;
                    DateTime dataInicio = DateTime.MinValue;

                    using (var consulta = new SqliteCommand(@"
                        SELECT Id, DataInicio
                        FROM Implantacoes
                        WHERE PPLId = @pplId AND DataFim IS NULL;",
                        conexao, transacao))
                    {
                        consulta.Parameters.AddWithValue("@pplId", pplId);
                        using (var leitor = consulta.ExecuteReader())
                        {
                            if (leitor.Read())
                            {
                                implantacaoId = leitor.GetInt32(0);
                                dataInicio = DateTime.Parse(leitor.GetString(1));
                            }
                        }
                    }

                    if (implantacaoId == 0)
                        throw new Exception($"O PPL de prontuário {prontuario} não possui implantação ativa.");

                    if (dataFim.Date < dataInicio.Date)
                        throw new Exception($"A data da desimplantação do PPL de ID {pplId} não pode ser anterior ao início da implantação.");

                    using (var atualizar = new SqliteCommand(@"
                        UPDATE Implantacoes
                        SET DataFim = @dataFim,
                            MotivoFim = @motivo
                        WHERE Id = @id;",
                        conexao, transacao))
                    {
                        atualizar.Parameters.AddWithValue("@dataFim", dataFim.ToString("yyyy-MM-dd"));
                        atualizar.Parameters.AddWithValue("@motivo", motivo);
                        atualizar.Parameters.AddWithValue("@id", implantacaoId);
                        atualizar.ExecuteNonQuery();
                    }
                }

                transacao.Commit();
            }
            catch
{
    transacao.Rollback();
    throw;
}

}
     
public static List<(int PPLId, string Status, string Observacao)>
    ListarFrequenciasPorSetorData(int setorId, DateTime data)
{

    var lista = new List<(int, string, string)>();

    using var conexao = ConexaoBanco.Conectar();
    conexao.Open();

    string sql = @"
        SELECT
            f.PPLId,
            f.Status,
            COALESCE(f.Observacao, '')
        FROM Frequencias f
        INNER JOIN Implantacoes i ON i.Id = f.ImplantacaoId
        WHERE i.SetorId = @setorId
          AND f.Data = @data
        ORDER BY f.PPLId;";

    using var comando = new SqliteCommand(sql, conexao);

    comando.Parameters.AddWithValue("@setorId", setorId);
    comando.Parameters.AddWithValue("@data", data.ToString("yyyy-MM-dd"));

    using var leitor = comando.ExecuteReader();

    while (leitor.Read())
    {
        lista.Add((
            leitor.GetInt32(0),
            leitor.GetString(1),
            leitor.GetString(2)
        ));
    }

    return lista;
}

public static void RegistrarFrequenciasEmLote(
    List<(int PPLId, int ImplantacaoId, string Status, string Observacao)> registros,
    DateTime data,
    int usuarioId)
{
    if (registros == null || registros.Count == 0)
        throw new Exception("Nenhuma frequência foi informada.");

    string dataTexto = data.ToString("yyyy-MM-dd");

    var idsPPL = new HashSet<int>();

    foreach (var registro in registros)
    {
        if (!idsPPL.Add(registro.PPLId))
            throw new Exception("O mesmo PPL aparece mais de uma vez no lançamento.");

   if (registro.Status != "Presente" &&
    registro.Status != "Falta justificada" &&
    registro.Status != "Falta injustificada" &&
    registro.Status != "DSR")
     {
    throw new Exception("Status de frequência inválido.");
     }
    }

    using var conexao = ConexaoBanco.Conectar();
    conexao.Open();

    using var transacao = conexao.BeginTransaction();

    try
    {
        foreach (var registro in registros)
        {
            string sqlValidacao = @"
                SELECT COUNT(*)
                FROM Implantacoes
                WHERE Id = @implantacaoId
                  AND PPLId = @pplId
                  AND DataInicio <= @data
                  AND (DataFim IS NULL OR DataFim >= @data);";

            using (var validar = new SqliteCommand(
                sqlValidacao, conexao, transacao))
            {
                validar.Parameters.AddWithValue("@implantacaoId", registro.ImplantacaoId);
                validar.Parameters.AddWithValue("@pplId", registro.PPLId);
                validar.Parameters.AddWithValue("@data", dataTexto);

                int quantidade = Convert.ToInt32(validar.ExecuteScalar());

                if (quantidade == 0)
                {
                    throw new Exception(
                        $"A implantação do PPL ID {registro.PPLId} não é válida para esta data.");
                }
            }

            string sql = @"
                INSERT INTO Frequencias
                (PPLId, ImplantacaoId, Data, Status, Observacao, CriadoPor)
                VALUES
                (@pplId, @implantacaoId, @data, @status, @observacao, @criadoPor);";

            using (var comando = new SqliteCommand(
                sql, conexao, transacao))
            {
                comando.Parameters.AddWithValue("@pplId", registro.PPLId);
                comando.Parameters.AddWithValue("@implantacaoId", registro.ImplantacaoId);
                comando.Parameters.AddWithValue("@data", dataTexto);
                comando.Parameters.AddWithValue("@status", registro.Status);
                comando.Parameters.AddWithValue("@observacao", registro.Observacao ?? "");
                comando.Parameters.AddWithValue("@criadoPor", usuarioId);

                comando.ExecuteNonQuery();
            }
        }

        transacao.Commit();
    }
    catch
    {
        transacao.Rollback();
        throw;
    }
}

public static void CorrigirFrequencia(
    int pplId,
    DateTime data,
    string novoStatus,
    string novaObservacao,
    int usuarioId)
{
    if (novoStatus != "Presente" &&
        novoStatus != "Falta justificada" &&
        novoStatus != "Falta injustificada")
    {
        throw new Exception("Status de frequência inválido.");
    }

    using var conexao = ConexaoBanco.Conectar();
    conexao.Open();

    string sql = @"
        UPDATE Frequencias
        SET
            Status = @status,
            Observacao = @observacao,
            AlteradoPor = @usuarioId,
            AlteradoEm = CURRENT_TIMESTAMP
        WHERE PPLId = @pplId
          AND Data = @data;";

    using var comando = new SqliteCommand(sql, conexao);

    comando.Parameters.AddWithValue("@status", novoStatus);
    comando.Parameters.AddWithValue("@observacao", novaObservacao ?? "");
    comando.Parameters.AddWithValue("@usuarioId", usuarioId);
    comando.Parameters.AddWithValue("@pplId", pplId);
    comando.Parameters.AddWithValue("@data", data.ToString("yyyy-MM-dd"));

    int registrosAlterados = comando.ExecuteNonQuery();

    if (registrosAlterados == 0)
    {
        throw new Exception("Não foi encontrada frequência para corrigir nesta data.");
    }
}

public static void SalvarFrequencias(
    List<(int PPLId, int ImplantacaoId, string Status, string Observacao)> registros,
    DateTime data,
    int usuarioId)
{
    if (registros == null || registros.Count == 0)
        throw new Exception("Não existem frequências para salvar.");

    using var conexao = ConexaoBanco.Conectar();
    conexao.Open();

    using var transacao = conexao.BeginTransaction();

    try
    {
        foreach (var registro in registros)
        {
            string status = registro.Status?.Trim() ?? "";

            if (status != "Presente" &&
                status != "Falta justificada" &&
                status != "Falta injustificada" &&
                status != "DSR")
            {
                throw new Exception(
                    $"Status inválido recebido: [{status}]");
            }

            string sql = @"
                INSERT INTO Frequencias
                (
                    PPLId,
                    ImplantacaoId,
                    Data,
                    Status,
                    Observacao,
                    CriadoPor
                )
                VALUES
                (
                    @pplId,
                    @implantacaoId,
                    @data,
                    @status,
                    @observacao,
                    @usuarioId
                );";

            using var comando = new SqliteCommand(
                sql, conexao, transacao);

            comando.Parameters.AddWithValue("@pplId", registro.PPLId);
            comando.Parameters.AddWithValue("@implantacaoId", registro.ImplantacaoId);
            comando.Parameters.AddWithValue(
                "@data", data.ToString("yyyy-MM-dd"));
            comando.Parameters.AddWithValue("@status", status);
            comando.Parameters.AddWithValue(
                "@observacao", registro.Observacao ?? "");
            comando.Parameters.AddWithValue("@usuarioId", usuarioId);

            comando.ExecuteNonQuery();
        }

        transacao.Commit();
    }
    catch
    {
        transacao.Rollback();
        throw;
    }
}

    
   public static List<(int PPLId, string Prontuario, string Nome, int ImplantacaoId)>
    ListarPPLsImplantadosNaData(int setorId, DateTime data)
{
    var lista = new List<(int, string, string, int)>();

    using var conexao = ConexaoBanco.Conectar();
    conexao.Open();

    string sql = @"
        SELECT p.Id, p.Prontuario, p.Nome, i.Id
        FROM Implantacoes i
        INNER JOIN PPLs p ON p.Id = i.PPLId
        WHERE i.SetorId = @setorId
          AND i.DataInicio <= @data
          AND (i.DataFim IS NULL OR i.DataFim >= @data)
          AND p.Ativo = 1
        ORDER BY p.Nome;";

    using var comando = new SqliteCommand(sql, conexao);

    comando.Parameters.AddWithValue("@setorId", setorId);
    comando.Parameters.AddWithValue("@data", data.ToString("yyyy-MM-dd"));

    using var leitor = comando.ExecuteReader();

    while (leitor.Read())
    {
        lista.Add((
            leitor.GetInt32(0),
            leitor.GetString(1),
            leitor.GetString(2),
            leitor.GetInt32(3)
        ));
    }

    return lista;
}
   
public static List<(string Empresa, int PPLId, string Prontuario,
    string Nome, string Alojamento, string Observacoes)>
    ListarDadosFolhaDiaria(DateTime data)
{
    var lista = new List<(string, int, string, string, string, string)>();

    using var conexao = ConexaoBanco.Conectar();
    conexao.Open();

    string sql = @"
        SELECT
            s.Nome,
            p.Id,
            p.Prontuario,
            p.Nome,
            p.Alojamento,
            p.Observacoes
        FROM Implantacoes i
        INNER JOIN PPLs p ON p.Id = i.PPLId
        INNER JOIN Setores s ON s.Id = i.SetorId
        WHERE i.DataInicio <= @data
          AND (i.DataFim IS NULL OR i.DataFim >= @data)
          AND p.Ativo = 1
          AND s.Ativo = 1
        ORDER BY s.Nome, p.Nome;";

    using var comando = new SqliteCommand(sql, conexao);

    comando.Parameters.AddWithValue(
        "@data", data.ToString("yyyy-MM-dd")
    );

    using var leitor = comando.ExecuteReader();

    while (leitor.Read())
    {
        lista.Add((
            leitor.GetString(0),
            leitor.GetInt32(1),
            leitor.GetString(2),
            leitor.GetString(3),
            leitor.IsDBNull(4) ? "" : leitor.GetString(4),
            leitor.IsDBNull(5) ? "" : leitor.GetString(5)
        ));
    }

    return lista;
}

public static List<(
    string Empresa,
    int PPLId,
    string Prontuario,
    string Nome,
    int DiasTrabalhados,
    int FaltasJustificadas,
    int FaltasInjustificadas
     )> 

ListarFrequenciaMensal(DateTime mesReferencia)
{
    var lista = new List<(
        string,
        int,
        string,
        string,
        int,
        int,
        int
    )>();

    DateTime inicioMes = new DateTime(
        mesReferencia.Year,
        mesReferencia.Month,
        1
    );

    DateTime fimMes = inicioMes.AddMonths(1).AddDays(-1);

    using var conexao = ConexaoBanco.Conectar();
    conexao.Open();

    string sql = @"
        SELECT
            s.Nome AS Empresa,
            p.Id AS PPLId,
            p.Prontuario,
            p.Nome,

            COALESCE(SUM(
                CASE WHEN f.Status = 'Presente'
                THEN 1 ELSE 0 END
            ), 0) AS DiasTrabalhados,

            COALESCE(SUM(
                CASE WHEN f.Status = 'Falta justificada'
                THEN 1 ELSE 0 END
            ), 0) AS FaltasJustificadas,

            COALESCE(SUM(
                CASE WHEN f.Status = 'Falta injustificada'
                THEN 1 ELSE 0 END
            ), 0) AS FaltasInjustificadas

        FROM Implantacoes i

        INNER JOIN PPLs p
            ON p.Id = i.PPLId

        INNER JOIN Setores s
            ON s.Id = i.SetorId

        LEFT JOIN Frequencias f
            ON f.ImplantacaoId = i.Id
            AND f.Data >= @inicio
            AND f.Data <= @fim

        WHERE
            i.DataInicio <= @fim
            AND (
                i.DataFim IS NULL
                OR i.DataFim >= @inicio
            )

        GROUP BY
            s.Id,
            s.Nome,
            p.Id,
            p.Prontuario,
            p.Nome

        ORDER BY
            s.Nome,
            p.Nome;";

    using var comando = new SqliteCommand(sql, conexao);

    comando.Parameters.AddWithValue(
        "@inicio", inicioMes.ToString("yyyy-MM-dd")
    );

    comando.Parameters.AddWithValue(
        "@fim", fimMes.ToString("yyyy-MM-dd")
    );

    using var leitor = comando.ExecuteReader();

    while (leitor.Read())
    {
        lista.Add((
            leitor.GetString(0),
            leitor.GetInt32(1),
            leitor.GetString(2),
            leitor.GetString(3),
            leitor.GetInt32(4),
            leitor.GetInt32(5),
            leitor.GetInt32(6)
        ));
    }

    return lista;
}

public static List<(
    string Data,
    string Empresa,
    string Status,
    string Observacao
)> ListarFrequenciaIndividual(
    int pplId,
    DateTime dataInicial,
    DateTime dataFinal)
{
    var lista = new List<(
        string, string, string, string
    )>();

    using var conexao = ConexaoBanco.Conectar();
    conexao.Open();

    string sql = @"
        SELECT
            f.Data,
            s.Nome AS Empresa,
            f.Status,
            f.Observacao
        FROM Frequencias f

        INNER JOIN Implantacoes i
            ON i.Id = f.ImplantacaoId

        INNER JOIN Setores s
            ON s.Id = i.SetorId

        WHERE
            f.PPLId = @pplId
            AND f.Data >= @inicio
            AND f.Data <= @fim

        ORDER BY f.Data;";

    using var comando = new SqliteCommand(sql, conexao);

    comando.Parameters.AddWithValue("@pplId", pplId);

    comando.Parameters.AddWithValue(
        "@inicio", dataInicial.ToString("yyyy-MM-dd")
    );

    comando.Parameters.AddWithValue(
        "@fim", dataFinal.ToString("yyyy-MM-dd")
    );

    using var leitor = comando.ExecuteReader();

    while (leitor.Read())
    {
        lista.Add((
            leitor.GetString(0),
            leitor.GetString(1),
            leitor.GetString(2),
            leitor.IsDBNull(3) ? "" : leitor.GetString(3)
        ));
    }

    return lista;
}


}
}
    





