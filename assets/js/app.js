/**
 * Interação da página: escolher foto e formato, preencher os campos,
 * ajustar a foto na prévia e baixar a imagem.
 */

import { LARGURA, TEMPLATES, DESCRICOES, TAMANHOS, ZOOM_MAXIMO, FONTE, PESO_FONTE } from './config.js';
import { carregarImagem, enquadrar, formatarPreco, desenharStory } from './render.js';

const OUTRO = 'Outro…';

// ---------------------------------------------------------------------------
// Estado
// ---------------------------------------------------------------------------

const estado = {
  formato: 'vertical',
  foto: null,          // HTMLImageElement
  urlFoto: null,       // object URL da foto atual (liberado ao trocar)
  zoom: 1,
  dx: 0,               // deslocamento da foto em px do canvas, a partir do centro
  dy: 0,
  descricao: '',
  tamanho: '',
  centavos: 0,
};

const fundos = {};

/**
 * No iPhone/iPad, um site só consegue colocar a imagem no app Fotos pelo menu
 * de compartilhar ("Salvar imagem"); um download comum iria para o app Arquivos.
 * No Android e no computador o download é direto (no Android a imagem vai
 * para a pasta Downloads, que aparece na galeria).
 */
const EH_IOS = /iPad|iPhone|iPod/.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const EH_CELULAR = matchMedia('(pointer: coarse)').matches;

// ---------------------------------------------------------------------------
// Elementos
// ---------------------------------------------------------------------------

const $ = (id) => document.getElementById(id);
const el = {
  canvas: $('previa'),
  inputFoto: $('inputFoto'),
  btnFoto: $('btnFoto'),
  btnFotoTexto: $('btnFotoTexto'),
  botoesFormato: document.querySelectorAll('.formato'),
  dica: $('dica'),
  caixaZoom: $('caixaZoom'),
  zoom: $('zoom'),
  centralizar: $('centralizar'),
  chipsDescricao: $('chipsDescricao'),
  descricaoOutro: $('descricaoOutro'),
  chipsTamanho: $('chipsTamanho'),
  tamanho: $('tamanho'),
  valor: $('valor'),
  aviso: $('aviso'),
  dicaIos: $('dicaIos'),
  baixar: $('baixar'),
  dialogoSalvo: $('dialogoSalvo'),
  salvoTexto: $('salvoTexto'),
  gerarOutro: $('gerarOutro'),
  fecharSalvo: $('fecharSalvo'),
};
const ctx = el.canvas.getContext('2d');

// ---------------------------------------------------------------------------
// Desenho
// ---------------------------------------------------------------------------

function desenhar() {
  const fundo = fundos[estado.formato];
  if (!fundo) return;

  let foto = null;
  if (estado.foto) {
    foto = enquadrar(estado.formato, estado.foto, estado);
    estado.dx = foto.dx;
    estado.dy = foto.dy;
    foto.imagem = estado.foto;
  }

  // Sem dados preenchidos, mostra os textos de exemplo do template
  desenharStory(ctx, {
    formato: estado.formato,
    fundo,
    foto,
    descricao: estado.descricao || 'Descrição',
    tamanho: estado.tamanho || 'X',
    preco: estado.centavos ? formatarPreco(estado.centavos) : 'XX,XX',
  });

  atualizarBotaoBaixar();
}

// Junta vários redesenhos seguidos (ex.: arrastar a foto) em um por quadro
let quadroPendente = false;
function pedirDesenho() {
  if (quadroPendente) return;
  quadroPendente = true;
  requestAnimationFrame(() => {
    quadroPendente = false;
    desenhar();
  });
}

// ---------------------------------------------------------------------------
// Formato
// ---------------------------------------------------------------------------

function escolherFormato(formato) {
  estado.formato = formato;
  estado.dx = 0;
  estado.dy = 0;
  el.botoesFormato.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.formato === formato)));
  desenhar();
}

el.botoesFormato.forEach((b) => b.addEventListener('click', () => escolherFormato(b.dataset.formato)));

// ---------------------------------------------------------------------------
// Foto
// ---------------------------------------------------------------------------

function redefinirEnquadramento() {
  estado.zoom = 1;
  estado.dx = 0;
  estado.dy = 0;
  el.zoom.value = '1';
}

el.inputFoto.addEventListener('change', async () => {
  const arquivo = el.inputFoto.files?.[0];
  el.inputFoto.value = ''; // permite escolher a mesma foto de novo
  if (!arquivo) return;

  const url = URL.createObjectURL(arquivo);
  try {
    const img = await carregarImagem(url);
    if (estado.urlFoto) URL.revokeObjectURL(estado.urlFoto);
    estado.foto = img;
    estado.urlFoto = url;
  } catch {
    URL.revokeObjectURL(url);
    mostrarAviso('Não consegui abrir essa foto. Tente outra.');
    return;
  }

  redefinirEnquadramento();
  el.btnFoto.classList.add('tem-foto');
  el.btnFotoTexto.textContent = 'Trocar foto';
  el.caixaZoom.hidden = false;
  el.dica.textContent = 'Arraste a foto na prévia para ajustar.';
  el.canvas.classList.add('arrastavel');

  // Sugere o formato de acordo com o jeito que a foto foi tirada
  const emPe = estado.foto.naturalHeight / estado.foto.naturalWidth > 1.2;
  escolherFormato(emPe ? 'vertical' : 'quadrado');
});

el.zoom.max = String(ZOOM_MAXIMO);
el.zoom.addEventListener('input', () => {
  estado.zoom = Number(el.zoom.value);
  pedirDesenho();
});

el.centralizar.addEventListener('click', () => {
  redefinirEnquadramento();
  desenhar();
});

// Arrastar com um dedo / mouse e pinça com dois dedos
const toques = new Map();
let pinca = null;

const distancia = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const pxTelaParaCanvas = () => LARGURA / el.canvas.getBoundingClientRect().width;

el.canvas.addEventListener('pointerdown', (e) => {
  if (!estado.foto) return;
  el.canvas.setPointerCapture(e.pointerId);
  toques.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (toques.size === 2) {
    const [a, b] = toques.values();
    pinca = { distancia: distancia(a, b), zoom: estado.zoom };
  }
});

el.canvas.addEventListener('pointermove', (e) => {
  const anterior = toques.get(e.pointerId);
  if (!anterior) return;
  const atual = { x: e.clientX, y: e.clientY };
  toques.set(e.pointerId, atual);

  if (toques.size === 1) {
    const k = pxTelaParaCanvas();
    estado.dx += (atual.x - anterior.x) * k;
    estado.dy += (atual.y - anterior.y) * k;
  } else if (toques.size === 2 && pinca) {
    const [a, b] = toques.values();
    estado.zoom = Math.min(ZOOM_MAXIMO, Math.max(1, (pinca.zoom * distancia(a, b)) / pinca.distancia));
    el.zoom.value = String(estado.zoom);
  }
  pedirDesenho();
});

function soltarToque(e) {
  toques.delete(e.pointerId);
  if (toques.size < 2) pinca = null;
}
el.canvas.addEventListener('pointerup', soltarToque);
el.canvas.addEventListener('pointercancel', soltarToque);

// ---------------------------------------------------------------------------
// Botões de opção (descrição e tamanho)
// ---------------------------------------------------------------------------

function criarChips(container, opcoes, aoEscolher) {
  for (const opcao of opcoes) {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'chip';
    botao.textContent = opcao;
    botao.setAttribute('aria-pressed', 'false');
    botao.addEventListener('click', () => aoEscolher(opcao));
    container.append(botao);
  }
}

function marcarChip(container, escolhido) {
  for (const chip of container.querySelectorAll('.chip')) {
    const marcado = chip.textContent.toLocaleUpperCase('pt-BR') === escolhido.toLocaleUpperCase('pt-BR');
    chip.setAttribute('aria-pressed', String(marcado));
  }
}

// Descrição
criarChips(el.chipsDescricao, [...DESCRICOES, OUTRO], (opcao) => {
  const outro = opcao === OUTRO;
  el.descricaoOutro.hidden = !outro;
  marcarChip(el.chipsDescricao, opcao);
  estado.descricao = outro ? el.descricaoOutro.value.trim() : opcao;
  if (outro) el.descricaoOutro.focus();
  desenhar();
});

el.descricaoOutro.addEventListener('input', () => {
  estado.descricao = el.descricaoOutro.value.trim();
  desenhar();
});

// Tamanho
criarChips(el.chipsTamanho, TAMANHOS, (opcao) => {
  estado.tamanho = opcao;
  el.tamanho.value = opcao;
  marcarChip(el.chipsTamanho, opcao);
  desenhar();
});

el.tamanho.addEventListener('input', () => {
  estado.tamanho = el.tamanho.value.trim();
  marcarChip(el.chipsTamanho, estado.tamanho);
  desenhar();
});

// ---------------------------------------------------------------------------
// Valor: digita como na maquininha (8990 → R$ 89,90)
// ---------------------------------------------------------------------------

el.valor.addEventListener('input', () => {
  const digitos = el.valor.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 8);
  estado.centavos = digitos ? Number(digitos) : 0;
  el.valor.value = estado.centavos ? `R$ ${formatarPreco(estado.centavos)}` : '';
  desenhar();
});

// ---------------------------------------------------------------------------
// Baixar
// ---------------------------------------------------------------------------

function camposFaltando() {
  const faltando = [];
  if (!estado.foto) faltando.push('a foto');
  if (!estado.descricao) faltando.push('o que é');
  if (!estado.tamanho) faltando.push('o tamanho');
  if (!estado.centavos) faltando.push('o valor');
  return faltando;
}

function mostrarAviso(texto) {
  el.aviso.textContent = texto;
}

function atualizarBotaoBaixar() {
  const faltando = camposFaltando();
  const comecou = estado.foto || estado.descricao || estado.tamanho || estado.centavos;
  el.baixar.disabled = faltando.length > 0;
  el.dicaIos.hidden = !EH_IOS || faltando.length > 0;
  mostrarAviso(faltando.length && comecou ? `Falta: ${faltando.join(', ')}` : '');
}

function nomeDoArquivo() {
  const base = `arileide-${estado.descricao}-${formatarPreco(estado.centavos)}`;
  return base
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // tira acentos
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') + '.jpg';
}

function baixarArquivo(blob, nome) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = nome;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/**
 * Salva a imagem. No iPhone usa o menu de compartilhar (veja EH_IOS);
 * nos outros aparelhos baixa direto. Retorna false se a pessoa fechou o menu sem salvar.
 */
async function salvarImagem(blob, nome) {
  if (EH_IOS) {
    const arquivo = new File([blob], nome, { type: 'image/jpeg' });
    if (navigator.canShare?.({ files: [arquivo] })) {
      try {
        await navigator.share({ files: [arquivo] });
        return true;
      } catch (erro) {
        if (erro.name === 'AbortError') return false; // fechou o menu
      }
    }
  }
  baixarArquivo(blob, nome);
  return true;
}

function mensagemDeSalvo() {
  if (EH_IOS) return 'Se você tocou em “Salvar imagem”, ela já está no app Fotos.';
  if (EH_CELULAR) return 'A imagem está na galeria do celular, na pasta Downloads.';
  return 'A imagem foi baixada para o computador.';
}

el.baixar.addEventListener('click', async () => {
  el.baixar.disabled = true;
  try {
    desenhar();
    const blob = await new Promise((resolve) => el.canvas.toBlob(resolve, 'image/jpeg', 0.95));
    if (await salvarImagem(blob, nomeDoArquivo())) {
      el.salvoTexto.textContent = mensagemDeSalvo();
      el.dialogoSalvo.showModal();
    }
  } finally {
    atualizarBotaoBaixar();
  }
});

// ---------------------------------------------------------------------------
// Gerar outro: volta tudo ao início
// ---------------------------------------------------------------------------

function novoStory() {
  if (estado.urlFoto) URL.revokeObjectURL(estado.urlFoto);
  Object.assign(estado, { foto: null, urlFoto: null, descricao: '', tamanho: '', centavos: 0 });
  redefinirEnquadramento();

  el.btnFoto.classList.remove('tem-foto');
  el.btnFotoTexto.textContent = 'Escolher foto';
  el.caixaZoom.hidden = true;
  el.dica.textContent = 'A prévia aparece aqui enquanto você preenche.';
  el.canvas.classList.remove('arrastavel');

  el.descricaoOutro.value = '';
  el.descricaoOutro.hidden = true;
  el.tamanho.value = '';
  el.valor.value = '';
  marcarChip(el.chipsDescricao, '');
  marcarChip(el.chipsTamanho, '');

  escolherFormato('vertical'); // também redesenha a prévia
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

el.gerarOutro.addEventListener('click', () => {
  el.dialogoSalvo.close();
  novoStory();
});
el.fecharSalvo.addEventListener('click', () => el.dialogoSalvo.close());

// ---------------------------------------------------------------------------
// Início
// ---------------------------------------------------------------------------

async function iniciar() {
  try {
    await Promise.all([
      ...Object.entries(TEMPLATES).map(async ([formato, t]) => {
        fundos[formato] = await carregarImagem(t.fundo);
      }),
      document.fonts.load(`${PESO_FONTE} 60px ${FONTE}`).catch(() => {}),
    ]);
  } catch {
    mostrarAviso('Erro ao carregar o modelo. Verifique a internet e recarregue a página.');
    return;
  }
  desenhar();
  // Caso a fonte chegue depois, redesenha com ela
  document.fonts.ready.then(desenhar);
}

iniciar();
