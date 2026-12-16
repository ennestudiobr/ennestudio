# ennestudio — site

Site portfólio da ennestudio (Brand & Web Design), com formulário de contato e briefing completo.
É um site estático, sem dependências e sem custo: hospedagem na Vercel e envio de formulários pelo FormSubmit.

## Estrutura

| Arquivo | O que é |
| --- | --- |
| `index.html` | Página principal: hero, prova, cases, Método enne, serviços, manifesto e formulário de contato |
| `briefing.html` | Briefing completo (etapa Entender), para enviar ao cliente depois do projeto fechado. Fica em `/briefing` e não aparece no Google |
| `assets/style.css` | Estilo do site (cores, fontes, layout) |
| `assets/site.js` | Conteúdo dos cases, das etapas do método e dos serviços |
| `assets/form.js` | Envio dos formulários (com rascunho salvo no navegador do cliente) |
| `assets/config.js` | E-mail e WhatsApp que recebem os formulários |
| `assets/*.svg` | Logo, símbolo e favicon extraídos do arquivo de identidade |

## Publicar na Vercel

Em [vercel.com/new](https://vercel.com/new), importe este repositório e clique em Deploy. Não há build nem variáveis de ambiente. Cada push na branch `main` publica o site sozinho.

## Como os formulários chegam

Tudo gratuito e sem cadastro. A configuração fica em `assets/config.js`.

- **E-mail:** pelo [FormSubmit](https://formsubmit.co). No primeiro envio chega ao e-mail configurado uma mensagem de ativação: clique em **Activate Form**. Depois disso cada formulário chega como e-mail, e o botão Responder vai direto para o cliente. Após ativar, o FormSubmit mostra um código aleatório que pode substituir o e-mail em `config.js`, para o endereço não ficar visível no código.
- **WhatsApp:** preencha `whatsapp` em `config.js` (DDI + DDD, só números). Depois de enviar, o cliente vê um botão que abre o WhatsApp com as respostas prontas para o seu número.

## Editar conteúdo

- **Cases**: lista `cases` em `assets/site.js`. Para usar uma imagem, coloque o arquivo em `assets/cases/` e adicione `img: '/assets/cases/nome.jpg'` ao case.
- **Textos**: direto no `index.html`.
- **Preços**: lista `layers` em `assets/site.js`.

## Atualizar sem cache

Ao mudar `style.css` ou algum `.js`, troque o `?v=` desses arquivos no `index.html` e no `briefing.html` (por exemplo `?v=4`), para os navegadores baixarem a versão nova.

## Testar localmente

Abra o projeto com qualquer servidor estático, por exemplo:

```bash
npx serve .
```
