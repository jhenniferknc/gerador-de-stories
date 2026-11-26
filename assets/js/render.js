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
}

function desenharEtiqueta(ctx, caixa, deslocamentoY) {
  ctx.fillStyle = caixa.cor;
  caminhoArredondado(
    ctx,
    caixa.x * ESCALA,
    (caixa.y + deslocamentoY) * ESCALA,
    caixa.largura * ESCALA,
    caixa.altura * ESCALA,
    caixa.raio * ESCALA,
  );
  ctx.fill();
}

/**
 * Desenha a arte completa.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} dados
 * @param {'vertical'|'quadrado'} dados.formato
 * @param {HTMLImageElement} dados.fundo        imagem de fundo do formato
 * @param {object|null} dados.foto              resultado de enquadrar() + a imagem
 * @param {string} dados.descricao              ex.: "Vestido"
 * @param {string} dados.tamanho                ex.: "M"
 * @param {string} dados.preco                  ex.: "89,90"
 */
export function desenharStory(ctx, { formato, fundo, foto, descricao, tamanho, preco }) {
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
  }

  desenharEtiqueta(ctx, ETIQUETA_DESCRICAO.caixa, deslocamentoY);
  desenharEtiqueta(ctx, ETIQUETA_INFO.caixa, deslocamentoY);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const cx = CENTRO_X * ESCALA;

  // Descrição
  const d = ETIQUETA_DESCRICAO;
  const textoDescricao = descricao.toLocaleUpperCase('pt-BR');
  ajustarFonte(ctx, textoDescricao, d.texto.tamanho * ESCALA, (d.caixa.largura - 2 * d.texto.margem) * ESCALA);
  ctx.fillStyle = d.texto.cor;
  ctx.fillText(textoDescricao, cx, (d.texto.linhaBase + deslocamentoY) * ESCALA);

  // Tamanho e valor: as duas linhas sempre com o mesmo tamanho de letra
  const i = ETIQUETA_INFO;
  const linha1 = `TAMANHO: ${tamanho.toLocaleUpperCase('pt-BR')}`;
  const linha2 = `VALOR: R$ ${preco}`;
  usarFonte(ctx, i.texto.tamanho * ESCALA);
  const maisLarga = ctx.measureText(linha1).width > ctx.measureText(linha2).width ? linha1 : linha2;
  ajustarFonte(ctx, maisLarga, i.texto.tamanho * ESCALA, (i.caixa.largura - 2 * i.texto.margem) * ESCALA);
  ctx.fillStyle = i.texto.cor;
  ctx.fillText(linha1, cx, (i.texto.linhaBase1 + deslocamentoY) * ESCALA);
  ctx.fillText(linha2, cx, (i.texto.linhaBase2 + deslocamentoY) * ESCALA);
}
