# API de Produtos

**Base URL:** `http://localhost:3000`  
**Banco de dados:** SQLite (`banco.db`, criado automaticamente na primeira execucao)  
**Formato de dados:** JSON

---

## Estrutura do Produto

| Campo           | Tipo    | Obrigatorio | Descricao                      |
| --------------- | ------- | ----------- | ------------------------------ |
| `id`            | integer | Automatico  | Identificador unico            |
| `nome`          | string  | Sim         | Nome do produto                |
| `descricao`     | string  | Nao         | Descricao detalhada            |
| `preco`         | number  | Sim         | Preco (>= 0)                   |
| `quantidade`    | integer | Sim         | Quantidade em estoque (>= 0)   |
| `criado_em`     | string  | Automatico  | Data de criacao (ISO 8601)     |
| `atualizado_em` | string  | Automatico  | Data de atualizacao (ISO 8601) |

---

## Endpoints

### GET /

Retorna informacoes gerais da API.

**Resposta 200:**

```json
{
  "api": "API de Produtos",
  "versao": "1.0.0",
  "status": "online"
}
```

---

### GET /produtos

Lista todos os produtos.

**Query params opcionais:**

- `nome` — busca parcial, case-insensitive. Exemplo: `/produtos?nome=cami`

**Resposta 200:**

```json
{
  "total": 2,
  "produtos": [
    {
      "id": 1,
      "nome": "Camiseta",
      "descricao": "Camiseta 100% algodao",
      "preco": 49.9,
      "quantidade": 100,
      "criado_em": "2026-03-06 19:00:00",
      "atualizado_em": "2026-03-06 19:00:00"
    }
  ]
}
```

---

### GET /produtos/:id

Busca um produto pelo ID.

**Parametros de rota:**

- `id` (integer) — ID do produto

**Respostas:**

- `200` — produto encontrado
- `400` — ID invalido (nao numerico)
- `404` — produto nao encontrado

**Exemplo:** `GET /produtos/1`

```json
{
  "id": 1,
  "nome": "Camiseta",
  "descricao": "Camiseta 100% algodao",
  "preco": 49.9,
  "quantidade": 100,
  "criado_em": "...",
  "atualizado_em": "..."
}
```

---

### POST /produtos

Cria um novo produto.

**Body (application/json):**

```json
{
  "nome": "Tenis Esportivo",
  "descricao": "Tenis leve para corrida",
  "preco": 299.9,
  "quantidade": 50
}
```

**Respostas:**

- `201` — produto criado com sucesso
- `400` — dados invalidos

**Resposta 201:**

```json
{
  "mensagem": "Produto criado com sucesso.",
  "id": 3
}
```

---

### PUT /produtos/:id

Substitui completamente um produto. Todos os campos obrigatorios devem ser enviados.

**Body:**

```json
{
  "nome": "Tenis Atualizado",
  "descricao": "Nova descricao",
  "preco": 349.9,
  "quantidade": 30
}
```

**Respostas:**

- `200` — atualizado com sucesso
- `400` — dados invalidos ou ID invalido
- `404` — produto nao encontrado

---

### PATCH /produtos/:id

Atualiza parcialmente um produto. Envie apenas os campos que deseja alterar.

**Body (ao menos um campo valido):**

```json
{
  "preco": 279.9,
  "quantidade": 45
}
```

**Campos aceitos:** `nome`, `descricao`, `preco`, `quantidade`

**Respostas:**

- `200` — atualizado com sucesso
- `400` — nenhum campo valido informado ou dados invalidos
- `404` — produto nao encontrado

---

### DELETE /produtos/:id

Remove um produto pelo ID.

**Respostas:**

- `200` — removido com sucesso
- `400` — ID invalido
- `404` — produto nao encontrado

**Resposta 200:**

```json
{
  "mensagem": "Produto 1 removido com sucesso."
}
```

---

## Codigos de Status HTTP

| Codigo | Significado                           |
| ------ | ------------------------------------- |
| `200`  | Sucesso                               |
| `201`  | Criado com sucesso                    |
| `400`  | Requisicao invalida (erro do cliente) |
| `404`  | Recurso nao encontrado                |
| `500`  | Erro interno do servidor              |

---

## Como executar

```bash
# Instalar dependencias
npm install

# Iniciar o servidor
npm start

# Modo desenvolvimento (reinicia automaticamente ao salvar)
npm run dev

# Executar os testes (servidor deve estar rodando)
node testes.js
```
