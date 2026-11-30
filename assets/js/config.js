/**
 * Medidas do template.
 *
 * Os números foram medidos nos arquivos originais do Canva (pasta design/),
 * que têm 3375 × 6000 px. O app gera a imagem em 1080 × 1920 (tamanho padrão
 * dos stories), então tudo é multiplicado por ESCALA na hora de desenhar.
 */

export const LARGURA = 1080;
export const ALTURA = 1920;
export const ESCALA = LARGURA / 3375;

/** Centro horizontal da arte (todos os textos e etiquetas são centralizados). */
export const CENTRO_X = 1687.5;

/**
 * Os dois formatos só mudam o fundo e a área da foto.
 * As etiquetas são iguais; no quadrado elas sobem `deslocamentoY` px.
 */
export const TEMPLATES = {
  vertical: {
    fundo: 'assets/img/templates/vertical.jpg',
    foto: { x: 468, y: 806, largura: 2490, altura: 4313, raio: 65 },
    deslocamentoY: 0,
  },
  quadrado: {
    fundo: 'assets/img/templates/quadrado.jpg',
    foto: { x: 390, y: 1549, largura: 2595, altura: 2596, raio: 70 },
    deslocamentoY: -937,
  },
};

/**
 * Etiqueta dourada com as informações (Poppins Bold, branca).
 *
 * No template ela tem duas linhas (tamanho e valor), mas aqui o número de
 * linhas varia: só o valor, detalhe + valor, ou os itens de um kit + valor.
 * A base da etiqueta fica fixa e ela cresce para cima, uma `entrelinha` por linha.
 * Medidas do template: topo 5021, linhas em 5248 e 5409, base 5529.
 */
export const ETIQUETA_INFO = {
  // `alturaMinima`: o fundo já traz a etiqueta original desenhada (508 px de altura).
  // A nova nunca fica menor que ela, senão a original aparece por trás; com uma
  // linha só, o texto fica centralizado nessa altura.
  caixa: { base: 5529, largura: 1683, larguraMaxima: 2400, alturaMinima: 508, raio: 130, cor: '#b99a56' },
  texto: {
    tamanho: 162, entrelinha: 161, cor: '#ffffff', margem: 110,
    respiroTopo: 227,   // do topo da etiqueta até a linha de base da 1ª linha
    respiroBase: 120,   // da linha de base da última linha até a base da etiqueta
    espacoEntreGrupos: 45, // folga extra entre os itens do kit e o valor
  },
};

/**
 * Etiqueta clara com a descrição do produto (Poppins Bold, #af8124).
 * Fica atrás da dourada; a posição é medida a partir do topo da dourada,
 * então ela sobe junto quando a dourada cresce.
 */
export const ETIQUETA_DESCRICAO = {
  caixa: { acimaDaInfo: 236, largura: 1271, larguraMaxima: 2000, altura: 420, raio: 130, cor: '#e8edcd' },
  texto: { linhaBaseAcimaDaInfo: 54, tamanho: 149, cor: '#af8124', margem: 90 },
};

/** O Canva aplica um espaçamento entre letras levemente negativo. */
export const ESPACAMENTO_LETRAS = -0.013; // em "em"

export const FONTE = 'Poppins';
export const PESO_FONTE = 700;

/**
 * Tipos de produto. Cada tipo tem seus próprios botões de produto e define
 * o que vai na linha de cima da etiqueta dourada:
 *
 * - `detalhe`: linha opcional (ou obrigatória) acima do valor.
 *     `rotulo` aparece antes do texto na arte ("TAMANHO: M"); vazio = só o texto ("100 ML").
 * - `itensDoKit`: em vez do detalhe, uma lista do que vem no kit (uma linha por item).
 */
export const TIPOS = [
  {
    id: 'moda',
    nome: 'Roupas e calçados',
    produtos: [
      'Blusa', 'Cropped', 'Body', 'Vestido', 'Saia', 'Short', 'Calça', 'Conjunto',
      'Macacão', 'Blazer', 'Sandália', 'Sapato', 'Salto', 'Tênis', 'Sapatênis', 'Bolsa',
    ],
    detalhe: {
      titulo: 'Tamanho',
      rotulo: 'Tamanho',
      opcoes: ['PP', 'P', 'M', 'G', 'GG', 'Único'],
      exemplo: 'Ou digite (ex.: 36, P/M)',
      obrigatorio: true,
    },
  },
  {
    id: 'cosmeticos',
    nome: 'Cosméticos',
    produtos: [
      'Perfume', 'Body splash', 'Hidratante', 'Óleo corporal', 'Sabonete', 'Desodorante',
      'Shampoo', 'Condicionador', 'Máscara capilar', 'Batom', 'Base', 'Máscara de cílios', 'Esmalte',
    ],
    detalhe: {
      titulo: 'Volume, peso ou cor',
      rotulo: '',
      opcoes: ['30 ml', '50 ml', '75 ml', '100 ml', '200 ml', '400 ml'],
      exemplo: 'Ou digite (ex.: 250 g, tom nude)',
      obrigatorio: false,
    },
  },
  {
    id: 'cama-mesa-banho',
    nome: 'Cama, mesa e banho',
    produtos: [
      'Colcha', 'Cobre leito', 'Jogo de cama', 'Lençol', 'Edredom', 'Fronha', 'Travesseiro',
      'Toalha de banho', 'Toalha de rosto', 'Jogo de toalhas', 'Toalha de mesa', 'Jogo americano',
    ],
    detalhe: {
      titulo: 'Tamanho',
      rotulo: 'Tamanho',
      opcoes: ['Solteiro', 'Casal', 'Queen', 'King'],
      exemplo: 'Ou digite (ex.: 6 lugares, 2,40 x 2,20 m)',
      obrigatorio: false,
    },
  },
  {
    id: 'casa',
    nome: 'Canecas e utilidades',
    produtos: ['Caneca', 'Xícara', 'Copo', 'Pote', 'Garrafa', 'Tapete', 'Pano de prato'],
    detalhe: {
      titulo: 'Material ou medida',
      rotulo: '',
      opcoes: ['Plástico', 'Vidro', 'Louça'],
      exemplo: 'Ou digite (ex.: 350 ml, 60 x 40 cm)',
      obrigatorio: false,
    },
  },
  {
    id: 'kit',
    nome: 'Kit presenteável',
    produtos: ['Kit presente', 'Kit', 'Cesta'],
    itensDoKit: { maximo: 4, maxCaracteres: 30 },
  },
];

/** Limite do zoom da foto (1 = foto cobrindo a moldura exatamente). */
export const ZOOM_MAXIMO = 3;
