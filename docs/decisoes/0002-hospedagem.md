# 0002 Hospedagem na Hostinger

**Status:** proposto, aguarda confirmação do dono do projeto.

## Opções
1. **VPS com Docker (recomendada):** proxy com HTTPS, `web`, `api` e PostgreSQL em containers. Um domínio só, com `/api` no mesmo host, o que simplifica cookies de sessão. Exige cuidar de atualização, firewall e backup.
2. **Hospedagem gerenciada de apps Node (planos Business/Cloud):** aceita Next.js e Fastify, sem administrar servidor. São dois apps separados e o PostgreSQL precisa ser contratado fora.

## Decisão proposta
Opção 1. Para manter a troca barata: configuração só por variável de ambiente, sem estado em disco local e arquivos enviados em armazenamento compatível com S3.
