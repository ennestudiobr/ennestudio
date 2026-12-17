# ennestudio — site

Site da ennestudio: <https://ennestudio.vercel.app>

## Como editar (sem código)

Textos, cases e imagens são editados pelo **Pages CMS**, gratuito:

1. Entre em <https://app.pagescms.org> com a conta do GitHub que tem acesso a `ennestudiobr/ennestudio`.
2. Na primeira vez, instale o app do Pages CMS no GitHub quando ele pedir e libere o repositório `ennestudio`.
3. Abra o repositório. No menu da esquerda:
   - **Textos do site**: topo, +100, Método enne, serviços, manifesto, contato, e-mail/WhatsApp/Instagram e a imagem de compartilhamento.
   - **Cases**: crie, edite, reordene (campo *Ordem*) ou esconda (desmarque *Publicado*) cada projeto. Cada case tem capa, galeria, antes/depois (comparador), desafio, texto e resultado.
   - **Media**: as imagens enviadas ficam em `assets/uploads/`.
4. Clique em **Save**. A Vercel publica sozinha em cerca de 1 minuto.

Imagens: prefira JPG ou WebP com até ~500 KB. Capa horizontal (ideal 2400×1500).

## Estrutura

| Caminho | O que é |
|---|---|
| `content/site.json` | Todos os textos do site |
| `content/cases/*.json` | Um arquivo por case (o nome do arquivo vira o endereço `/cases/nome`) |
| `templates/` | Formulário de contato e briefing |
| `assets/` | CSS, JS, logos, imagens e `uploads/` |
| `scripts/build.mjs` | Gera o site em `dist/` (a Vercel roda isso a cada publicação) |
| `scripts/test.mjs` | Testes de computador e celular antes de publicar |
| `.pages.yml` | Configuração do painel de edição |

## Desenvolvimento

```bash
node scripts/build.mjs
```

```bash
node scripts/test.mjs
```

Os testes usam o Playwright instalado na máquina e simulam computador e iPhone (menu, Método, cases, formulário, páginas de case, 404 e rolagem lateral).

## Formulários

Os formulários enviam para o e-mail definido em **Textos do site → Contato**, via FormSubmit (gratuito). No primeiro envio chega um e-mail de ativação do FormSubmit: clique em **Activate Form**.
