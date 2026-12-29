# Aurora Community API

API própria para gerir coleções Aurora Flowers com PostgreSQL.

## Variáveis de ambiente
- DATABASE_URL: URL interna da base de dados PostgreSQL.
- DATABASE_SSL: usar `false` apenas para ligação interna que não requer TLS; por omissão usa TLS.
- ADMIN_API_KEY: chave administrativa forte, guardada apenas nos segredos do serviço Render.
- CORS_ORIGINS: origens permitidas separadas por vírgula (por omissão GitHub Pages).

## Rotas
- GET /healthz
- GET /api/collections (apenas publicadas)
- GET /api/admin/collections (Bearer ADMIN_API_KEY)
- POST /api/admin/collections
- PUT /api/admin/collections/:id
- PATCH /api/admin/collections/:id/status
- DELETE /api/admin/collections/:id

O arranque cria a tabela e importa as coleções iniciais apenas quando ainda não existem (ON CONFLICT DO NOTHING).
