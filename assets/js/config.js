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

/** Etiqueta clara com a descrição do produto (Poppins Bold, #af8124). */
export const ETIQUETA_DESCRICAO = {
  caixa: { x: 1052, y: 4785, largura: 1271, altura: 420, raio: 130, cor: '#e8edcd' },
  texto: { linhaBase: 4967, tamanho: 149, cor: '#af8124', margem: 90 },
};

/** Etiqueta dourada com tamanho e valor (Poppins Bold, branca). */
export const ETIQUETA_INFO = {
  caixa: { x: 846, y: 5021, largura: 1683, altura: 508, raio: 130, cor: '#b99a56' },
  texto: { linhaBase1: 5248, linhaBase2: 5409, tamanho: 162, cor: '#ffffff', margem: 110 },
};

/** O Canva aplica um espaçamento entre letras levemente negativo. */
export const ESPACAMENTO_LETRAS = -0.013; // em "em"

export const FONTE = 'Poppins';
export const PESO_FONTE = 700;

/** Opções mostradas como botões no app. */
export const DESCRICOES = [
  'Blusa', 'Cropped', 'Body', 'Vestido', 'Saia', 'Short', 'Calça', 'Conjunto',
  'Macacão', 'Blazer', 'Sandália', 'Sapato', 'Salto', 'Tênis', 'Sapatênis', 'Bolsa',
];

export const TAMANHOS = ['PP', 'P', 'M', 'G', 'GG', 'Único'];

/** Limite do zoom da foto (1 = foto cobrindo a moldura exatamente). */
export const ZOOM_MAXIMO = 3;
