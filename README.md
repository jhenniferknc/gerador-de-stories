# Gerador de Stories · Arileide Cosméticos

App web para criar os stories de produto da loja **Arileide Cosméticos**. A pessoa escolhe a foto, diz o que é o produto, o tamanho e o valor, e baixa a arte pronta no padrão da loja (1080 × 1920).

![Os dois formatos do template: vertical e quadrado](design/preview.jpg)

**Acesse:** https://jhenniferknc.github.io/gerador-de-stories/

## Como usar

1. **Foto do produto:** toque em *Escolher foto* e pegue uma foto da galeria ou tire na hora.
2. **Formato:** *Vertical* ou *Quadrado*. O app já sugere um pelo formato da foto.
3. **Ajuste:** arraste a foto na prévia para posicionar. Use a pinça com dois dedos ou a barra de zoom para aproximar.
4. **O que é:** toque numa das opções (Blusa, Vestido, Sandália…) ou em *Outro…* para digitar.
5. **Tamanho:** toque em PP, P, M, G, GG ou Único, ou digite (36, P/M…).
6. **Valor:** digite só os números, como na maquininha: `8990` vira **R$ 89,90**.
7. **Baixar imagem:**
   - **Android e computador:** a imagem é baixada direto. No Android ela aparece na galeria, na pasta *Downloads*.
   - **iPhone:** abre o menu de compartilhar; toque em *Salvar imagem* para ela ir para o app Fotos. O iOS não permite que um site salve no Fotos de outro jeito.
8. **Gerar outro:** depois de salvar, toque em *Gerar outro* para limpar tudo e começar o próximo story.

> **Dica:** no celular, abra o link e use *Adicionar à tela inicial* para ter o gerador como um aplicativo.

O design é fixo: só a foto e os textos mudam. Textos longos diminuem sozinhos para caber na etiqueta.

## Estrutura

```
├── index.html                 Estrutura da página
├── manifest.webmanifest       Nome e ícone para "Adicionar à tela inicial"
├── assets/
│   ├── css/style.css          Visual do app
│   ├── js/
│   │   ├── config.js          Medidas do template, cores, opções de produto e tamanho
│   │   ├── render.js          Desenho da arte no canvas (independente da página)
│   │   └── app.js             Interação: foto, botões, campos, baixar
│   └── img/
│       ├── templates/         Fundos dos dois formatos em 1080 × 1920
│       └── icons/             Ícones do app
└── design/                    Arquivos originais exportados do Canva (3375 × 6000)
```

É HTML, CSS e JavaScript puros: sem dependências, sem etapa de build. A única coisa externa é a fonte [Poppins](https://fonts.google.com/specimen/Poppins), carregada do Google Fonts.

### Como a arte é montada

O canvas desenha quatro camadas, nesta ordem:

1. **Fundo** (`assets/img/templates/*.jpg`): a arte do Canva com o texto `@ARILEIDECOSMETICOS` e a moldura.
2. **Foto** do produto, recortada com cantos arredondados na área da moldura.
3. **Etiquetas** (clara e dourada), redesenhadas por cima da foto, como no template original.
4. **Textos** em Poppins Bold: descrição em `#af8124`, tamanho e valor em branco.

| Elemento | Fonte | Cor |
|---|---|---|
| @arileidecosmeticos | Montserrat (faz parte do fundo) | `#b99a56` |
| Descrição | Poppins Bold | `#af8124` |
| Tamanho e valor | Poppins Bold | `#ffffff` |

## Rodar no computador

Os scripts usam módulos JavaScript (`type="module"`), que não funcionam abrindo o `index.html` direto pelo navegador. É preciso um servidor local:

```bash
python3 -m http.server 8000
```

Depois abra http://localhost:8000.

## Publicar no GitHub Pages

1. Envie o repositório para o GitHub.
2. No repositório, vá em **Settings → Pages**.
3. Em **Build and deployment**, escolha **Deploy from a branch**, branch `main`, pasta `/ (root)`, e salve.
4. Em um ou dois minutos o site fica disponível em `https://jhenniferknc.github.io/gerador-de-stories/`.

Cada `git push` na `main` atualiza o site automaticamente. O arquivo `.nojekyll` diz ao GitHub Pages para servir os arquivos como estão, sem processar com Jekyll.

## Manutenção

### Adicionar produtos ou tamanhos

Edite as listas `DESCRICOES` e `TAMANHOS` em [`assets/js/config.js`](assets/js/config.js).

### Mudar o design do template

1. No Canva, exporte as novas versões em PNG para a pasta `design/`.
2. Gere os fundos em 1080 × 1920 e substitua `assets/img/templates/vertical.jpg` e `quadrado.jpg`. Qualquer editor de imagem serve, ou o Pillow:

   ```bash
   python3 -c "from PIL import Image; Image.open('design/template-vertical.png').convert('RGB').resize((1080, 1920), Image.LANCZOS).save('assets/img/templates/vertical.jpg', quality=92)"
   ```

3. Se a moldura ou as etiquetas mudaram de lugar ou de tamanho, atualize as medidas em `config.js`. Elas estão em pixels do arquivo original do Canva (3375 × 6000), e o app converte sozinho para 1080 × 1920.

Se só mudarem as cores ou a imagem de fundo (com tudo no mesmo lugar), basta trocar os JPGs.
