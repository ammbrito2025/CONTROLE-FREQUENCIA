
using Microsoft.Data.Sqlite;
using System;
using System.IO;

namespace ControleFrequencia.Dados
{
    public static class ConexaoBanco
    {
      

private static string CaminhoBanco
{
    get
    {
        string pasta = Path.Combine(
            Environment.GetFolderPath(
                Environment.SpecialFolder.MyDocuments
            ),
            "ControleFrequenciaDados"
        );

        Directory.CreateDirectory(pasta);

        return Path.Combine(
            pasta,
            "controle_frequencia.db"
        );
    }
}

 public static SqliteConnection Conectar()
{
    string caminho = CaminhoBanco;

    // Impede a criação acidental de um banco vazio
    if (!File.Exists(caminho))
    {
        throw new FileNotFoundException(
            "Banco de dados não encontrado. Verifique a pasta de dados.",
            caminho
        );
    }

    // Impede a abertura de um arquivo vazio
    FileInfo arquivo = new FileInfo(caminho);

    if (arquivo.Length == 0)
    {
        throw new Exception(
            "O arquivo do banco de dados está vazio. Operação cancelada."
        );
    }

    var configuracao = new SqliteConnectionStringBuilder
    {
        DataSource = caminho,
        ForeignKeys = true
    };

    return new SqliteConnection(
        configuracao.ToString());
}
        public static void CriarBanco()
        {
            using (var conexao = Conectar())
            {
                conexao.Open();

                string sql = @"
                    CREATE TABLE IF NOT EXISTS Setores (
                        Id INTEGER PRIMARY KEY AUTOINCREMENT,
                        Nome TEXT NOT NULL UNIQUE,
                        Ativo INTEGER NOT NULL DEFAULT 1
                    );

                    CREATE TABLE IF NOT EXISTS PPLs (
                        Id INTEGER PRIMARY KEY AUTOINCREMENT,
                        Prontuario TEXT NOT NULL UNIQUE,
                        Nome TEXT NOT NULL,
                        Ativo INTEGER NOT NULL DEFAULT 1,
                        Observacoes TEXT,
                        Alojamento TEXT,
                        CriadoEm TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
                    );

                    CREATE TABLE IF NOT EXISTS Usuarios (
                        Id INTEGER PRIMARY KEY AUTOINCREMENT,
                        Nome TEXT NOT NULL,
                        Login TEXT NOT NULL UNIQUE,
                        SenhaHash TEXT NOT NULL,
                        Perfil TEXT NOT NULL DEFAULT 'Servidor',
                        Ativo INTEGER NOT NULL DEFAULT 1,
                        CriadoEm TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                        CHECK (Perfil IN ('Administrador', 'Servidor'))
                    );

                    CREATE TABLE IF NOT EXISTS Implantacoes (
                        Id INTEGER PRIMARY KEY AUTOINCREMENT,
                        PPLId INTEGER NOT NULL,
                        SetorId INTEGER NOT NULL,
                        DataInicio TEXT NOT NULL,
                        DataFim TEXT,
                        Motivo TEXT,
                        CriadoPor INTEGER NOT NULL,
                        CriadoEm TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                        FOREIGN KEY (PPLId) REFERENCES PPLs(Id),
                        FOREIGN KEY (SetorId) REFERENCES Setores(Id),
                        FOREIGN KEY (CriadoPor) REFERENCES Usuarios(Id),
                        CHECK (DataFim IS NULL OR DataFim >= DataInicio)
                    );

                    CREATE UNIQUE INDEX IF NOT EXISTS
                        IX_Implantacoes_PPL_Ativa
                    ON Implantacoes(PPLId)
                    WHERE DataFim IS NULL;

                    CREATE TABLE IF NOT EXISTS Frequencias (
                        Id INTEGER PRIMARY KEY AUTOINCREMENT,
                        PPLId INTEGER NOT NULL,
                        ImplantacaoId INTEGER NOT NULL,
                        Data TEXT NOT NULL,
                        Status TEXT NOT NULL,
                        Observacao TEXT,
                        CriadoPor INTEGER NOT NULL,
                        CriadoEm TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                        AlteradoPor INTEGER,
                        AlteradoEm TEXT,
                        FOREIGN KEY (PPLId) REFERENCES PPLs(Id),
                        FOREIGN KEY (ImplantacaoId) REFERENCES Implantacoes(Id),
                        FOREIGN KEY (CriadoPor) REFERENCES Usuarios(Id),
                        FOREIGN KEY (AlteradoPor) REFERENCES Usuarios(Id),
                        UNIQUE (PPLId, Data),
                        CHECK (Status IN (
                            'Presente',
                            'Falta justificada',
                            'Falta injustificada',
                            'DSR'
                        ))
                    );

                    CREATE INDEX IF NOT EXISTS
                        IX_Frequencias_Data
                    ON Frequencias(Data);

                    CREATE TABLE IF NOT EXISTS Auditoria (
                        Id INTEGER PRIMARY KEY AUTOINCREMENT,
                        UsuarioId INTEGER,
                        Tabela TEXT NOT NULL,
                        RegistroId INTEGER NOT NULL,
                        Acao TEXT NOT NULL,
                        DadosAnteriores TEXT,
                        DadosNovos TEXT,
                        DataHora TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                        FOREIGN KEY (UsuarioId) REFERENCES Usuarios(Id)
                    );
                ";

                using (var comando = new SqliteCommand(sql, conexao))
                {
                    comando.ExecuteNonQuery();
                }

                // MIGRAÇÃO: verifica a coluna Perfil.
                bool perfilExiste = false;

                using (var comando = new SqliteCommand(
                    "PRAGMA table_info(Usuarios);", conexao))
                using (var leitor = comando.ExecuteReader())
                {
                    while (leitor.Read())
                    {
                        if (leitor["name"].ToString() == "Perfil")
                        {
                            perfilExiste = true;
                            break;
                        }
                    }
                }
if (!perfilExiste)
{
    string atualizarTabela = @"
        ALTER TABLE Usuarios
        ADD COLUMN Perfil TEXT NOT NULL
        DEFAULT 'Servidor'
        CHECK (Perfil IN ('Administrador', 'Servidor'));
    ";

    using (var comando = new SqliteCommand(
        atualizarTabela, conexao))
    {
        comando.ExecuteNonQuery();
    }
}

// MIGRAÇÃO: verifica a coluna Alojamento.
bool alojamentoExiste = false;

using (var comando = new SqliteCommand(
    "PRAGMA table_info(PPLs);", conexao))
using (var leitor = comando.ExecuteReader())
{
    while (leitor.Read())
    {
        if (leitor["name"].ToString() == "Alojamento")
        {
            alojamentoExiste = true;
            break;
        }
    }
}

if (!alojamentoExiste)
{
    using (var comando = new SqliteCommand(
        "ALTER TABLE PPLs ADD COLUMN Alojamento TEXT;",
        
        conexao))
    {
        comando.ExecuteNonQuery();
    }
}

                // CADASTRO DOS SETORES INICIAIS.
                string[] setores =
                {
                    "Haiar Transportes",
                    "Alclik",
                    "Hubner",
                    "S.A. Metalúrgica",
                    "Braslar",
                    "Operário",
                    "Borrachas Rickli",
                    "Bandolin",
                    "Madeiras Galo",
                    "I.D.R.",
                    "UEPG",
                    "Faz. Escola",
                    "Mãos Amigas",
                    "Bombeiros",
                    "Santa Casa",
                    "GMAD"
                };

                foreach (string setor in setores)
                {
                    using (var comando = new SqliteCommand(
                        "INSERT OR IGNORE INTO Setores (Nome) VALUES (@nome)",
                        conexao))
                    {
                        comando.Parameters.AddWithValue("@nome", setor);
                        comando.ExecuteNonQuery();
                    }
                }

                // MIGRAÇÃO: verifica a coluna MotivoFim.
                bool motivoFimExiste = false;

                using (var comando = new SqliteCommand(
                    "PRAGMA table_info(Implantacoes);", conexao))
                using (var leitor = comando.ExecuteReader())
                {
                    while (leitor.Read())
                    {
                        if (leitor["name"].ToString() == "MotivoFim")
                        {
                            motivoFimExiste = true;
                            break;
                        }
                    }
                }

                if (!motivoFimExiste)
                {
                    using (var comando = new SqliteCommand(
                        "ALTER TABLE Implantacoes ADD COLUMN MotivoFim TEXT;",
                        conexao))
                    {
                        comando.ExecuteNonQuery();
                    }
                }

  // MIGRAÇÃO: atualiza a tabela Frequencias para aceitar DSR.
bool frequenciaComDSR = false;

using (var comando = new SqliteCommand(
    "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'Frequencias';",
    conexao))
{
    var resultado = comando.ExecuteScalar();

    if (resultado != null && resultado != DBNull.Value)
    {
        frequenciaComDSR = resultado.ToString().Contains("'DSR'");
    }
}

if (!frequenciaComDSR)
{
    using (var transacao = conexao.BeginTransaction())
    {
        string migracao = @"
            CREATE TABLE Frequencias_Nova (
                Id INTEGER PRIMARY KEY AUTOINCREMENT,
                PPLId INTEGER NOT NULL,
                ImplantacaoId INTEGER NOT NULL,
                Data TEXT NOT NULL,
                Status TEXT NOT NULL,
                Observacao TEXT,
                CriadoPor INTEGER NOT NULL,
                CriadoEm TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                AlteradoPor INTEGER,
                AlteradoEm TEXT,
                FOREIGN KEY (PPLId) REFERENCES PPLs(Id),
                FOREIGN KEY (ImplantacaoId) REFERENCES Implantacoes(Id),
                FOREIGN KEY (CriadoPor) REFERENCES Usuarios(Id),
                FOREIGN KEY (AlteradoPor) REFERENCES Usuarios(Id),
                UNIQUE (PPLId, Data),
                CHECK (Status IN (
                    'Presente',
                    'Falta justificada',
                    'Falta injustificada',
                    'DSR'
                ))
            );

            INSERT INTO Frequencias_Nova (
                Id, PPLId, ImplantacaoId, Data, Status,
                Observacao, CriadoPor, CriadoEm,
                AlteradoPor, AlteradoEm
            )
            SELECT
                Id, PPLId, ImplantacaoId, Data, Status,
                Observacao, CriadoPor, CriadoEm,
                AlteradoPor, AlteradoEm
            FROM Frequencias;

            DROP TABLE Frequencias;

            ALTER TABLE Frequencias_Nova RENAME TO Frequencias;

            CREATE INDEX IF NOT EXISTS IX_Frequencias_Data
            ON Frequencias(Data);
        ";

        using (var comando = new SqliteCommand(
            migracao, conexao, transacao))
        {
            comando.ExecuteNonQuery();
        }

        transacao.Commit();
    }
}

            }
        }

      
    }
}


