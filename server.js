import express from "express";
import sqlite3 from "sqlite3";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

// ─────────────────────────────────────────────
//  Configuração de caminhos (ES Modules)
// ─────────────────────────────────────────────
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// ─────────────────────────────────────────────
//  Inicialização do Express
// ─────────────────────────────────────────────
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// ─────────────────────────────────────────────
//  Conexão com o banco SQLite
// ─────────────────────────────────────────────
const dbPath = join(__dirname, "banco.db");

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error("[ERRO] Falha ao conectar ao banco de dados:", err.message);
    process.exit(1);
  }
  console.log("[OK] Conectado ao banco de dados SQLite em:", dbPath);
});

// ─────────────────────────────────────────────
//  Criação da tabela (se não existir)
// ─────────────────────────────────────────────
db.serialize(() => {
  db.run(
    `CREATE TABLE IF NOT EXISTS produtos (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      nome       TEXT    NOT NULL,
      descricao  TEXT,
      preco      REAL    NOT NULL CHECK(preco >= 0),
      quantidade INTEGER NOT NULL DEFAULT 0 CHECK(quantidade >= 0),
      criado_em  DATETIME DEFAULT CURRENT_TIMESTAMP,
      atualizado_em DATETIME DEFAULT CURRENT_TIMESTAMP
    )`,
    (err) => {
      if (err) {
        console.error("[ERRO] Falha ao criar tabela:", err.message);
      } else {
        console.log("[OK] Tabela 'produtos' pronta.");
      }
    },
  );
});

// ─────────────────────────────────────────────
//  Helpers / Middleware de validação
// ─────────────────────────────────────────────

/**
 * Valida os campos obrigatórios de um produto.
 * Retorna um array de erros (vazio se válido).
 */
function validarProduto(body, parcial = false) {
  const erros = [];

  if (!parcial) {
    if (body.nome === undefined || body.nome === null)
      erros.push("O campo 'nome' é obrigatório.");
    if (body.preco === undefined || body.preco === null)
      erros.push("O campo 'preco' é obrigatório.");
    if (body.quantidade === undefined || body.quantidade === null)
      erros.push("O campo 'quantidade' é obrigatório.");
  }

  if (body.nome !== undefined && typeof body.nome !== "string")
    erros.push("O campo 'nome' deve ser uma string.");
  if (body.descricao !== undefined && typeof body.descricao !== "string")
    erros.push("O campo 'descricao' deve ser uma string.");
  if (
    body.preco !== undefined &&
    (typeof body.preco !== "number" || body.preco < 0)
  )
    erros.push("O campo 'preco' deve ser um número >= 0.");
  if (
    body.quantidade !== undefined &&
    (!Number.isInteger(body.quantidade) || body.quantidade < 0)
  )
    erros.push("O campo 'quantidade' deve ser um inteiro >= 0.");

  return erros;
}

// ─────────────────────────────────────────────
//  ROTAS
// ─────────────────────────────────────────────

/**
 * GET /
 * Página inicial com informações da API.
 */
app.get("/", (req, res) => {
  res.json({
    api: "API de Produtos",
    versao: "1.0.0",
    descricao: "API REST para gerenciamento de produtos com SQLite",
    endpoints: {
      "GET    /produtos": "Lista todos os produtos",
      "GET    /produtos/:id": "Busca um produto pelo ID",
      "POST   /produtos": "Cria um novo produto",
      "PUT    /produtos/:id": "Substitui completamente um produto",
      "PATCH  /produtos/:id": "Atualiza campos específicos de um produto",
      "DELETE /produtos/:id": "Remove um produto",
    },
    status: "online",
    horario: new Date().toISOString(),
  });
});

// ─────────────────────────────────────────────
//  C – CREATE
// ─────────────────────────────────────────────

/**
 * POST /produtos
 * Cria um novo produto.
 *
 * Body JSON esperado:
 *   { "nome": string, "descricao"?: string, "preco": number, "quantidade": integer }
 */
app.post("/produtos", (req, res) => {
  const { nome, descricao = null, preco, quantidade } = req.body;

  const erros = validarProduto(req.body);
  if (erros.length > 0) {
    return res.status(400).json({ erro: "Dados inválidos", detalhes: erros });
  }

  const sql = `
    INSERT INTO produtos (nome, descricao, preco, quantidade)
    VALUES (?, ?, ?, ?)
  `;

  db.run(sql, [nome, descricao, preco, quantidade], function (err) {
    if (err) {
      console.error("[ERRO] Falha ao inserir produto:", err.message);
      return res.status(500).json({ erro: "Erro interno ao inserir produto." });
    }
    console.log(`[OK] Produto criado com ID: ${this.lastID}`);
    res.status(201).json({
      mensagem: "Produto criado com sucesso.",
      id: this.lastID,
    });
  });
});

// ─────────────────────────────────────────────
//  R – READ (todos)
// ─────────────────────────────────────────────

/**
 * GET /produtos
 * Lista todos os produtos.
 *
 * Query params opcionais:
 *   ?nome=<string>  – filtra pelo nome (busca parcial, case-insensitive)
 */
app.get("/produtos", (req, res) => {
  const { nome } = req.query;

  let sql = "SELECT * FROM produtos";
  const params = [];

  if (nome) {
    sql += " WHERE nome LIKE ?";
    params.push(`%${nome}%`);
  }

  sql += " ORDER BY id ASC";

  db.all(sql, params, (err, rows) => {
    if (err) {
      console.error("[ERRO] Falha ao buscar produtos:", err.message);
      return res.status(500).json({ erro: "Erro interno ao buscar produtos." });
    }
    res.status(200).json({
      total: rows.length,
      produtos: rows,
    });
  });
});

// ─────────────────────────────────────────────
//  R – READ (um)
// ─────────────────────────────────────────────

/**
 * GET /produtos/:id
 * Busca um produto pelo ID.
 */
app.get("/produtos/:id", (req, res) => {
  const id = parseInt(req.params.id, 10);

  if (isNaN(id)) {
    return res.status(400).json({ erro: "O ID deve ser um número inteiro." });
  }

  db.get("SELECT * FROM produtos WHERE id = ?", [id], (err, row) => {
    if (err) {
      console.error("[ERRO] Falha ao buscar produto:", err.message);
      return res.status(500).json({ erro: "Erro interno ao buscar produto." });
    }
    if (!row) {
      return res
        .status(404)
        .json({ erro: `Produto com ID ${id} não encontrado.` });
    }
    res.status(200).json(row);
  });
});

// ─────────────────────────────────────────────
//  U – UPDATE (substituição completa)
// ─────────────────────────────────────────────

/**
 * PUT /produtos/:id
 * Substitui completamente um produto (todos os campos obrigatórios).
 *
 * Body JSON esperado:
 *   { "nome": string, "descricao"?: string, "preco": number, "quantidade": integer }
 */
app.put("/produtos/:id", (req, res) => {
  const id = parseInt(req.params.id, 10);

  if (isNaN(id)) {
    return res.status(400).json({ erro: "O ID deve ser um número inteiro." });
  }

  const { nome, descricao = null, preco, quantidade } = req.body;

  const erros = validarProduto(req.body);
  if (erros.length > 0) {
    return res.status(400).json({ erro: "Dados inválidos", detalhes: erros });
  }

  const sql = `
    UPDATE produtos
    SET nome = ?, descricao = ?, preco = ?, quantidade = ?,
        atualizado_em = CURRENT_TIMESTAMP
    WHERE id = ?
  `;

  db.run(sql, [nome, descricao, preco, quantidade, id], function (err) {
    if (err) {
      console.error("[ERRO] Falha ao atualizar produto (PUT):", err.message);
      return res
        .status(500)
        .json({ erro: "Erro interno ao atualizar produto." });
    }
    if (this.changes === 0) {
      return res
        .status(404)
        .json({ erro: `Produto com ID ${id} não encontrado.` });
    }
    res.status(200).json({ mensagem: `Produto ${id} atualizado com sucesso.` });
  });
});

// ─────────────────────────────────────────────
//  U – UPDATE (parcial)
// ─────────────────────────────────────────────

/**
 * PATCH /produtos/:id
 * Atualiza apenas os campos enviados no body.
 *
 * Body JSON (ao menos um campo):
 *   { "nome"?: string, "descricao"?: string, "preco"?: number, "quantidade"?: integer }
 */
app.patch("/produtos/:id", (req, res) => {
  const id = parseInt(req.params.id, 10);

  if (isNaN(id)) {
    return res.status(400).json({ erro: "O ID deve ser um número inteiro." });
  }

  const camposPermitidos = ["nome", "descricao", "preco", "quantidade"];
  const campos = Object.keys(req.body).filter((k) =>
    camposPermitidos.includes(k),
  );

  if (campos.length === 0) {
    return res.status(400).json({
      erro: "Nenhum campo válido informado.",
      camposPermitidos,
    });
  }

  const erros = validarProduto(req.body, true); // validação parcial
  if (erros.length > 0) {
    return res.status(400).json({ erro: "Dados inválidos", detalhes: erros });
  }

  const setClauses = campos.map((c) => `${c} = ?`).join(", ");
  const valores = campos.map((c) => req.body[c]);

  const sql = `
    UPDATE produtos
    SET ${setClauses}, atualizado_em = CURRENT_TIMESTAMP
    WHERE id = ?
  `;

  db.run(sql, [...valores, id], function (err) {
    if (err) {
      console.error("[ERRO] Falha ao atualizar produto (PATCH):", err.message);
      return res
        .status(500)
        .json({ erro: "Erro interno ao atualizar produto." });
    }
    if (this.changes === 0) {
      return res
        .status(404)
        .json({ erro: `Produto com ID ${id} não encontrado.` });
    }
    res
      .status(200)
      .json({ mensagem: `Produto ${id} atualizado parcialmente com sucesso.` });
  });
});

// ─────────────────────────────────────────────
//  D – DELETE
// ─────────────────────────────────────────────

/**
 * DELETE /produtos/:id
 * Remove um produto pelo ID.
 */
app.delete("/produtos/:id", (req, res) => {
  const id = parseInt(req.params.id, 10);

  if (isNaN(id)) {
    return res.status(400).json({ erro: "O ID deve ser um número inteiro." });
  }

  db.run("DELETE FROM produtos WHERE id = ?", [id], function (err) {
    if (err) {
      console.error("[ERRO] Falha ao deletar produto:", err.message);
      return res.status(500).json({ erro: "Erro interno ao deletar produto." });
    }
    if (this.changes === 0) {
      return res
        .status(404)
        .json({ erro: `Produto com ID ${id} não encontrado.` });
    }
    res.status(200).json({ mensagem: `Produto ${id} removido com sucesso.` });
  });
});

// ─────────────────────────────────────────────
//  Rota 404 (deve ser a última)
// ─────────────────────────────────────────────
app.use((req, res) => {
  res
    .status(404)
    .json({ erro: `Rota '${req.method} ${req.path}' não encontrada.` });
});

// ─────────────────────────────────────────────
//  Inicialização do servidor
// ─────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`[OK] Servidor iniciado em http://localhost:${PORT}`);
  console.log(`[OK] Documentacao dos endpoints: http://localhost:${PORT}/`);
});
