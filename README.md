# ennestudio — site

Site portfólio da ennestudio (Brand & Web Design), com formulário de contato e briefing completo.
É um site estático com uma função serverless, feito para a Vercel e sem nenhuma dependência para instalar.

## Estrutura

| Arquivo | O que é |
| --- | --- |
| `index.html` | Página principal: hero, prova, cases, Método enne, serviços, manifesto e formulário de contato |
| `briefing.html` | Briefing completo (etapa Entender), para enviar ao cliente depois do projeto fechado. Fica em `/briefing` e não aparece no Google |
| `assets/style.css` | Estilo do site (cores, fontes, layout) |
| `assets/site.js` | Conteúdo dos cases, das etapas do método e dos serviços |
| `assets/form.js` | Envio dos formulários (com rascunho salvo no navegador do cliente) |
| `api/briefing.js` | Função que recebe as respostas e manda por e-mail e WhatsApp |
| `assets/*.svg` | Logo, símbolo e favicon extraídos do arquivo de identidade |

## Publicar na Vercel

1. Em [vercel.com/new](https://vercel.com/new), importe este repositório. Não precisa mudar nenhuma configuração de build.
2. Em **Settings > Environment Variables**, adicione as variáveis abaixo e faça um novo deploy.

### E-mail (Resend)

1. Crie uma conta gratuita em [resend.com](https://resend.com) com o e-mail que vai receber os briefings.
2. Em **API Keys**, crie uma chave.
3. Na Vercel, adicione:
   - `RESEND_API_KEY`: a chave criada
   - `EMAIL_TO`: o e-mail que recebe os briefings
4. Opcional: quando tiver um domínio próprio, verifique-o na Resend e adicione `EMAIL_FROM` (ex.: `ennestudio <contato@seudominio.com.br>`). Sem isso, o remetente é `onboarding@resend.dev`, que só entrega para o e-mail da própria conta Resend.

O botão "Responder" do e-mail já responde direto para o cliente.

### WhatsApp (CallMeBot)

Aviso automático no seu WhatsApp a cada formulário enviado.

1. Salve o número do CallMeBot nos seus contatos e mande a mensagem de ativação indicada em [callmebot.com/blog/free-api-whatsapp-messages](https://www.callmebot.com/blog/free-api-whatsapp-messages/).
2. Você recebe uma `apikey` por WhatsApp.
3. Na Vercel, adicione:
   - `CALLMEBOT_PHONE`: seu número com DDI e DDD, só números (ex.: `5511999999999`)
   - `CALLMEBOT_APIKEY`: a chave recebida

Respostas longas chegam resumidas no WhatsApp e completas no e-mail.

O envio funciona com qualquer um dos dois canais configurado. Sem nenhum, o formulário mostra uma mensagem de erro ao cliente.

## Editar conteúdo

- **Cases**: lista `cases` em `assets/site.js`. Para usar uma imagem, coloque o arquivo em `assets/cases/` e adicione `img: '/assets/cases/nome.jpg'` ao case.
- **Textos**: direto no `index.html`.
- **Preços**: lista `layers` em `assets/site.js`.

## Testar localmente

```bash
npx vercel dev
```
