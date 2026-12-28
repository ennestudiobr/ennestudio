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
| `templates/` | Formulário de contato, briefing e privacidade (PT e EN). Se trocar o serviço de formulário, de hospedagem ou de métricas, atualizar a privacidade |
| `assets/` | CSS, JS, logos, imagens e `uploads/` |
| `scripts/build.mjs` | Gera o site em `dist/` (a Vercel roda isso a cada publicação) |
| `scripts/test.mjs` | Testes de computador e celular antes de publicar |
| `.pages.yml` | Configuração do painel de edição |

## Design system: tipografia

Todo texto do site usa um destes nove tamanhos, definidos em `assets/style.css` (`:root`). Não crie tamanhos novos: escolha o nível mais próximo. O teste automático falha se algum texto sair da escala.

| Token | Celular → computador | Uso |
|---|---|---|
| `--t-graphic` | 64 → 152 px | Números e letras gráficas (+100, E N N E) |
| `--t-display` | 40 → 116 px | Título principal da página (topo, nome do case) |
| `--t-h2` | 32 → 60 px | Título de seção |
| `--t-h3` | 22 → 28 px | Subtítulo, nome de case na lista, título de serviço |
| `--t-lead` | 17 → 19 px | Texto de abertura de seção e manifesto |
| `--t-body` | 16 px | Texto corrido e campos de formulário |
| `--t-ui` | 15 px | Botões, menu, rótulos de formulário, links |
| `--t-small` | 14 px | Informação de apoio (segmento, preço, avisos, rodapé) |
| `--t-label` | 11 px | Rótulos em caixa alta na 42dot Sans |

Exceções: o "ennestudio" gigante do rodapé (dimensionado pela largura da tela) e a palavra "Método" em script, que acompanha o título em que está.

Regras de hierarquia: um único `--t-display` por página; títulos em Manrope Light com espaçamento negativo; o laranja aparece só no ponto final dos títulos e em detalhes (preço, bolinha de agenda).

## Idiomas

O site tem português (raiz, `/`) e inglês (`/en/`). A troca fica na navbar (PT | EN) e leva à mesma página no outro idioma.

- Textos em inglês: `content/en/site.json` (no painel: **Textos em inglês**). Campo vazio usa o português.
- Cases em inglês: grupo **Inglês (English)** dentro de cada case.
- Formulários em inglês: `templates/contato-form.en.html` e `templates/briefing-main.en.html`. As respostas chegam com as perguntas em português e o campo "Idioma: Inglês".
- Textos fixos da interface (menu, botões, rodapé): objeto `T` em `scripts/build.mjs`.
- Para um novo idioma: acrescente o código em `LANGS` e um bloco em `T`, crie `content/<código>/site.json` e os dois templates.

## DNA 3D (seção Sobre)

O fundo do topo é um véu de luz que atravessa a tela devagar (`assets/hero.js`, WebGL sem biblioteca). O preto domina e o laranja é só apoio; a luz enfraquece atrás dos textos. Com "reduzir movimento" ativado, a luz fica parada; sem WebGL, fica o degradê do `style.css`.

Na frente do véu fica a figura de fios (`assets/figura.js`, WebGL sem biblioteca, sem foto): um busto anônimo que começa olhando para o título e vira a cabeça na direção do mouse. No celular ela fica abaixo dos botões, ignora o dedo (que está rolando a página) e se move sozinha, como gente: olha para o canto de cima de um lado, depois do outro, e para em três quartos olhando para a pessoa (`gente()` e `POSES`). Para tirar a figura, remova a classe `com-figura` do topo em `scripts/build.mjs`.

O DNA é uma hélice horizontal tecida em fios de luz, no mesmo estilo da figura do topo (`assets/dna.js`, WebGL sem biblioteca), sem fundo próprio. No computador ele fica fixo na coluna esquerda da seção Sobre, do início do manifesto até logo abaixo da assinatura, gira com a rolagem e se acende de leve perto do mouse. No celular fica acima do texto, nunca atrás dele. O arquivo só carrega quando a pessoa chega perto da seção. Com "reduzir movimento" ativado, ele fica parado.

Em aparelhos sem 3D aparece uma imagem estática do próprio DNA, com fundo transparente (`assets/dna-poster.webp`).

Para mudar cores, velocidade ou formato, edite `assets/dna.js` e gere de novo a imagem:

    node scripts/dna/poster.mjs

A versão anterior, de vidro (three.js), está no histórico do Git até o commit de 23/12/2026.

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

## Pré-carregamento

Na primeira página aberta em cada visita aparece o logo no centro: ele surge do desfoque, o logo branco ganha uma luz por trás que passa em arco, como um sol nascendo e se pondo, acendendo as bordas das letras; depois ele se recolhe e vira o símbolo "e" girando, que recebe a mesma luz, e a tela se abre para o topo do site, que entra aos poucos. Nas páginas seguintes da mesma visita (e para quem ativou "reduzir movimento") ele não aparece. Dura cerca de 3 segundos e nunca passa de 5 s, mesmo em conexão lenta. Código: `.pl-*` em `assets/style.css` e o bloco "pré-carregamento" em `assets/site.js`.

O brilho do pré-carregamento usa duas imagens prontas (`assets/pl-logo-glow.webp` e `assets/pl-mark-glow.webp`) em vez de filtros CSS, porque o Safari do iPhone não anima filtros sobre máscaras. Se o logo mudar, gere de novo com `node scripts/glow.mjs`.



Ao recarregar, a página volta para onde a pessoa parou: os links internos (#cases, #contato…) não ficam no endereço.

## Serviços, sons e texto escrito pela luz

- **Serviços** (`assets/servicos.js`): três teclas em imagens (`assets/teclas/`), somadas em WebGL conforme a luz e o serviço escolhido. A frase, a linha do que é, o resumo (até 3 linhas) e o botão são editados no painel; são sempre três serviços. O preço e a observação aparecem só no formulário.
- **Refazer as imagens das teclas**: `scripts/teclas/render.mjs` e `scripts/teclas/webp.mjs` (precisam do Playwright e de placa de vídeo).
- **Sons**: calculados na hora, sem arquivo de áudio. Um clique curto por tecla e um atrito leve nos fios. São preparados junto com a página; o navegador só libera a saída depois do primeiro clique, toque ou tecla.
- **Texto escrito pela luz**: `enneMove.writeLight`, em `assets/site.js`, no título do topo e nas frases dos serviços.
- **Recarregar** começa no topo; o "voltar" do navegador devolve ao ponto em que a pessoa estava.
- Sem WebGL ou com movimento reduzido, as teclas viram uma imagem parada e os textos aparecem prontos.
