/**
 * Desenho da arte no canvas.
 *
 * Este módulo não conhece a página: recebe tudo por parâmetro e só desenha.
 * Ordem das camadas: fundo do Canva → foto → etiquetas → textos.
 * As etiquetas são redesenhadas por cima da foto (como no template original)
 * e cobrem os textos de exemplo que vêm no fundo.
 */

import {
  LARGURA, ALTURA, ESCALA, CENTRO_X, TEMPLATES,
  ETIQUETA_DESCRICAO, ETIQUETA_INFO, ESPACAMENTO_LETRAS, FONTE, PESO_FONTE,
} from './config.js';

/** Pequena sobra em volta da foto para esconder a borda da imagem de exemplo. */
const FOLGA_FOTO = 1.5;

export function carregarImagem(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Não foi possível carregar ${src}`));
    img.src = src;
  });
}

/** Área da foto do template, já em pixels do canvas. */
export function areaDaFoto(formato) {
  const f = TEMPLATES[formato].foto;
  return {
    x: f.x * ESCALA,
    y: f.y * ESCALA,
    largura: f.largura * ESCALA,
    altura: f.altura * ESCALA,
    raio: f.raio * ESCALA,
  };
}

/**
 * Calcula onde a foto fica dentro da moldura.
 * A foto sempre cobre a moldura inteira; o deslocamento é limitado para
 * nunca aparecer espaço vazio. Retorna também o deslocamento já corrigido.
 */
export function enquadrar(formato, foto, { zoom, dx, dy }) {
  const area = areaDaFoto(formato);
  const escala = Math.max(area.largura / foto.naturalWidth, area.altura / foto.naturalHeight) * zoom;
  const largura = foto.naturalWidth * escala;
  const altura = foto.naturalHeight * escala;

  const limiteX = (largura - area.largura) / 2;
  const limiteY = (altura - area.altura) / 2;
  const dxLimitado = Math.max(-limiteX, Math.min(limiteX, dx));
  const dyLimitado = Math.max(-limiteY, Math.min(limiteY, dy));

  return {
    area,
    x: area.x + (area.largura - largura) / 2 + dxLimitado,
    y: area.y + (area.altura - altura) / 2 + dyLimitado,
    largura,
    altura,
    dx: dxLimitado,
    dy: dyLimitado,
  };
}

/** 8990 → "89,90"; 129990 → "1.299,90". */
export function formatarPreco(centavos) {
  const reais = Math.floor(centavos / 100);
  const resto = String(centavos % 100).padStart(2, '0');
  return `${reais.toLocaleString('pt-BR')},${resto}`;
}

function caminhoArredondado(ctx, x, y, largura, altura, raio) {
  ctx.beginPath();
  if (ctx.roundRect) {
    ctx.roundRect(x, y, largura, altura, raio);
    return;
  }
  // Navegadores antigos sem roundRect
  ctx.moveTo(x + raio, y);
  ctx.arcTo(x + largura, y, x + largura, y + altura, raio);
  ctx.arcTo(x + largura, y + altura, x, y + altura, raio);
  ctx.arcTo(x, y + altura, x, y, raio);
  ctx.arcTo(x, y, x + largura, y, raio);
  ctx.closePath();
}

function usarFonte(ctx, tamanho) {
  ctx.font = `${PESO_FONTE} ${tamanho}px ${FONTE}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${(ESPACAMENTO_LETRAS * tamanho).toFixed(2)}px`;
}

/** Usa o tamanho do template; só diminui a letra se o texto não couber. */
function ajustarFonte(ctx, texto, tamanho, larguraMaxima) {
  let t = tamanho;
  usarFonte(ctx, t);
  while (t > 20 && ctx.measureText(texto).width > larguraMaxima) usarFonte(ctx, --t);
  return t;
}

/**
 * Mede os textos de uma etiqueta e decide a largura dela e o tamanho da letra.
 * A etiqueta mantém a largura do template e só alarga (até `larguraMaxima`)
 * se algum texto não couber; se ainda assim não couber, a letra diminui.
 * Todas as linhas do grupo usam o mesmo tamanho de letra.
 */
function medirEtiqueta(ctx, textos, caixa, texto) {
  const tamanhoBase = texto.tamanho * ESCALA;
  if (!textos.length) return { largura: 0, tamanho: tamanhoBase };
  usarFonte(ctx, tamanhoBase);
  const maisLarga = textos.reduce((a, b) => (ctx.measureText(b).width > ctx.measureText(a).width ? b : a));
  const larguraTexto = ctx.measureText(maisLarga).width / ESCALA;
  const largura = Math.min(caixa.larguraMaxima, Math.max(caixa.largura, larguraTexto + 2 * texto.margem));
  const tamanho = ajustarFonte(ctx, maisLarga, tamanhoBase, (largura - 2 * texto.margem) * ESCALA);
  return { largura, tamanho };
}

function desenharCaixa(ctx, { y, largura, altura, raio, cor }) {
  ctx.fillStyle = cor;
  caminhoArredondado(ctx, (CENTRO_X - largura / 2) * ESCALA, y * ESCALA, largura * ESCALA, altura * ESCALA, raio * ESCALA);
  ctx.fill();
}

/** Escreve as linhas, cada uma com { texto, y (linha de base, em px do template), tamanho (px do canvas) }. */
function escreverLinhas(ctx, linhas, cor) {
  ctx.fillStyle = cor;
  for (const { texto, y, tamanho } of linhas) {
    usarFonte(ctx, tamanho);
    ctx.fillText(texto, CENTRO_X * ESCALA, y * ESCALA);
  }
}

/** Sem foto escolhida: área lisa com um aviso, cobrindo a imagem de exemplo do fundo. */
function desenharEspacoDaFoto(ctx, area) {
  ctx.save();
  caminhoArredondado(ctx, area.x - FOLGA_FOTO, area.y - FOLGA_FOTO, area.largura + 2 * FOLGA_FOTO, area.altura + 2 * FOLGA_FOTO, area.raio + FOLGA_FOTO);
  ctx.fillStyle = '#efe7d6';
  ctx.fill();
  ctx.fillStyle = '#b99a56';
  ctx.textAlign = 'center';
  usarFonte(ctx, 46);
  ctx.fillText('SUA FOTO AQUI', area.x + area.largura / 2, area.y + area.altura * 0.42);
  ctx.restore();
}

/**
 * Desenha a arte completa.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} dados
 * @param {'vertical'|'quadrado'} dados.formato
 * @param {HTMLImageElement} dados.fundo        imagem de fundo do formato
 * @param {object|null} dados.foto              resultado de enquadrar() + a imagem
 * @param {object} dados.areaFoto               areaDaFoto(formato), usada quando ainda não há foto
 * @param {string} dados.descricao              ex.: "Vestido"
 * @param {string[]} [dados.itens]              itens de um kit; ficam acima das linhas e podem ter letra menor
 * @param {string[]} dados.linhas               linhas principais da etiqueta dourada, ex.: ["Tamanho: M", "Valor: R$ 89,90"]
 */
export function desenharStory(ctx, { formato, fundo, foto, areaFoto, descricao, itens = [], linhas }) {
  const { deslocamentoY } = TEMPLATES[formato];

  ctx.clearRect(0, 0, LARGURA, ALTURA);
  ctx.drawImage(fundo, 0, 0, LARGURA, ALTURA);

  if (foto) {
    const { area, imagem } = foto;
    ctx.save();
    caminhoArredondado(
      ctx,
      area.x - FOLGA_FOTO,
      area.y - FOLGA_FOTO,
      area.largura + 2 * FOLGA_FOTO,
      area.altura + 2 * FOLGA_FOTO,
      area.raio + FOLGA_FOTO,
    );
    ctx.clip();
    ctx.fillStyle = '#fff'; // fundo para fotos PNG com transparência
    ctx.fill();
    ctx.drawImage(imagem, foto.x, foto.y, foto.largura, foto.altura);
    ctx.restore();
  } else if (areaFoto) {
    desenharEspacoDaFoto(ctx, areaFoto);
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const maiusculas = (t) => t.toLocaleUpperCase('pt-BR');

  // Etiqueta dourada: a base é fixa e ela cresce para cima conforme o número de linhas.
  // As linhas principais (detalhe e valor) mantêm a letra do template; os itens
  // do kit podem diminuir para caber, sem diminuir o valor junto.
  const i = ETIQUETA_INFO;
  const textosItens = itens.map(maiusculas);
  const textosLinhas = linhas.map(maiusculas);
  const medidaLinhas = medirEtiqueta(ctx, textosLinhas, i.caixa, i.texto);
  const medidaItens = medirEtiqueta(ctx, textosItens, i.caixa, i.texto);
  const proporcao = (tamanho) => tamanho / (i.texto.tamanho * ESCALA);

  const base = i.caixa.base + deslocamentoY;
  const posicionadas = [];
  let y = base - i.texto.respiroBase;
  for (const texto of [...textosLinhas].reverse()) {
    posicionadas.unshift({ texto, y, tamanho: medidaLinhas.tamanho });
    y -= i.texto.entrelinha * proporcao(medidaLinhas.tamanho);
  }
  if (textosItens.length) y -= i.texto.espacoEntreGrupos;
  for (const texto of [...textosItens].reverse()) {
    posicionadas.unshift({ texto, y, tamanho: medidaItens.tamanho });
    y -= i.texto.entrelinha * proporcao(medidaItens.tamanho);
  }
  const primeira = posicionadas[0];
  let topoInfo = primeira.y - i.texto.respiroTopo * proporcao(primeira.tamanho);

  // Menos linhas que o template: mantém a altura original e centraliza o texto
  const topoMinimo = base - i.caixa.alturaMinima;
  if (topoInfo > topoMinimo) {
    const descer = (topoInfo - topoMinimo) / 2;
    for (const linha of posicionadas) linha.y -= descer;
    topoInfo = topoMinimo;
  }
  const larguraInfo = Math.max(medidaLinhas.largura, medidaItens.largura);

  // Etiqueta clara: acompanha o topo da dourada
  const d = ETIQUETA_DESCRICAO;
  const textoDescricao = maiusculas(descricao);
  const medidaDescricao = medirEtiqueta(ctx, [textoDescricao], d.caixa, d.texto);

  // A clara vem primeiro: a parte de baixo dela fica escondida atrás da dourada
  desenharCaixa(ctx, { ...d.caixa, y: topoInfo - d.caixa.acimaDaInfo, largura: medidaDescricao.largura });
  desenharCaixa(ctx, { ...i.caixa, y: topoInfo, largura: larguraInfo, altura: base - topoInfo });

  escreverLinhas(ctx, [{ texto: textoDescricao, y: topoInfo - d.texto.linhaBaseAcimaDaInfo, tamanho: medidaDescricao.tamanho }], d.texto.cor);
  escreverLinhas(ctx, posicionadas, i.texto.cor);
}
