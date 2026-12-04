# Testes de performance com k6

Os perfis abaixo implementam a matriz inicial de capacidade. Quantidades de
VUs e durações são metas iniciais para ambientes locais, de staging ou preview
autorizados; não são uma previsão do tráfego de produção.

| Perfil | Forma da carga | Duração aproximada | Objetivo |
| --- | --- | --- | --- |
| `smoke.js` | 2 VUs constantes | 1 min | Validar o ambiente e a jornada somente de leitura |
| `load-low.js` | Sobe até 5 VUs, mantém e reduz | 5 min | Estabelecer uma linha de base com carga baixa |
| `load.js` | Sobe até 10 VUs, mantém e reduz | 2 min | Avaliar a carga média/esperada |
| `load-elevated.js` | Sobe até 25 VUs, mantém e reduz | 5 min | Identificar gargalos sob carga elevada |
| `stress.js` | Aumenta progressivamente até 100 VUs | 6 min | Observar o comportamento com carga crescente |
| `spike.js` | Sobe de 5 para 50 VUs em 5 s, mantém e reduz | cerca de 6 min | Simular um aumento repentino de acessos |

## Jornada e endpoints

A jornada compartilhada está configurada em `data/endpoints.json` e é
executada por `lib/test-utils.js`. Em cada iteração, cada VU faz requisições
HTTP sequenciais para:

- página inicial (`/`);
- planejador (`/planejar`);
- listagem de dicas (`/dicas`);
- sessão de autenticação (`/api/auth/session`);
- catálogo de veículos (`/api/vehicles/catalog`).

O artigo `/dicas/{slug}` é incluído somente quando `ARTICLE_SLUG` contém o slug
de um artigo publicado. Há uma pausa de 0,5 segundo entre as requisições.

O relatório HTML mostra somente estas métricas:

- `http_req_failed`: porcentagem de requisições com falha; o limite é abaixo
  de 1%;
- `http_req_duration`: duração das requisições; o threshold usa P95 de até
  1.000 ms;
- `http_reqs`: total de requisições e vazão média em requisições por segundo;
- `checks`: validações de status e tipo de conteúdo; o threshold exige 100%
  de aprovação;
- `vus` e `vus_max`: pico de VUs ativos e máximo de VUs configurado.

Os thresholds de falhas e duração fazem o k6 retornar erro quando excedidos.
`http_reqs`, `vus` e `vus_max` são indicadores informativos, sem threshold.
O P95 global inclui páginas e APIs desta jornada.

Esses testes medem respostas HTTP, não o carregamento completo em um navegador:
não renderizam páginas nem medem LCP, INP ou CLS. Essas métricas exigem testes
de browser. A jornada também não executa cálculo de rota, não chama Google Maps,
não cadastra usuários, não envia e-mails e não salva planejamentos.

## Execução local

Por padrão, os scripts usam `http://localhost:3000`. Inicie a aplicação antes
de executar um perfil:

```sh
BASE_URL=http://127.0.0.1:3000 k6 run scenarios/smoke.js
BASE_URL=http://127.0.0.1:3000 ARTICLE_SLUG=slug-publicado k6 run scenarios/load.js
```

O segundo comando também executará a requisição do artigo. Se `ARTICLE_SLUG`
não for definido, essa rota será ignorada.

Cada perfil gera um relatório HTML em português na raiz do repositório,
contendo as métricas listadas acima. Para definir outro nome de arquivo, use
`K6_REPORT_FILE`:

```sh
BASE_URL=http://127.0.0.1:3000 \
K6_REPORT_FILE=relatorio-smoke.html \
k6 run scenarios/smoke.js
```

## GitHub Actions

O workflow pode ser iniciado manualmente em **Actions → k6 performance tests
→ Run workflow**. Escolha um perfil, informe uma URL autorizada de staging ou
preview e confirme a autorização. O campo `ARTICLE_SLUG` é opcional. O relatório
HTML é enviado como artefato da execução, inclusive se algum threshold falhar
(desde que o k6 tenha conseguido gerar o relatório).

O job roda em uma máquina Linux hospedada pelo GitHub. Portanto, `localhost`
nesse ambiente aponta para o próprio runner, não para o computador local do
desenvolvedor.

## Segurança e limites de cobertura

Execute os perfis de stress e spike somente em sistemas que você possui ou
para os quais tenha autorização explícita. Prefira staging com dados isolados
e capacidade semelhante à produção. O workflow pede a confirmação, mas não
consegue verificar se a URL fornecida é realmente de staging.

A jornada atual usa apenas requisições GET. A chamada ao catálogo de veículos
pode consultar o Supabase por meio da aplicação. Para testar escrita,
autenticação real ou cálculo de rotas, prepare mocks das integrações externas,
contas e dados dedicados e uma estratégia segura de limpeza/idempotência.
Não execute esses testes em produção ou em um banco compartilhado sem
autorização explícita.
