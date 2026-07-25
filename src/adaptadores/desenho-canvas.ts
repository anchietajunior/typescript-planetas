import type { FalaEmCartaz, Painel, PortaDeDesenho } from '../aplicacao/portas/desenho'
import type { AstroVisivel, EstadoDaExpedicao } from '../dominio/expedicao'
import { REGRAS_DE_VOO } from '../dominio/nave'
import type { Posicao } from '../dominio/valores'
import { APARENCIAS, type Aparencia } from './catalogo'

/**
 * A aparência de cada astro vem do `astros.json`, e repare ONDE ela é lida:
 * aqui, no adaptador. Foi mexer com desenho que deixou isso óbvio — `cor` e
 * `anel` são jeitos de mostrar um astro, não fatos sobre ele. Marte é vermelho
 * na tela; no domínio, Marte é um corpo numa órbita a uma distância da Terra.
 *
 * Quando as fotos da NASA entrarem, é este arquivo que muda. Nenhuma linha
 * de `dominio/` fica sabendo.
 */
const APARENCIA_PADRAO: Aparencia = { cor: '#9aa7c7', voz: { altura: 1, ritmo: 0.95 } }

const VOLTA_COMPLETA = Math.PI * 2
const QUANTIDADE_DE_ESTRELAS = 420
const PARALAXE = 0.35
const TAMANHO_DA_NAVE = 44
const SEGUNDOS_DE_FESTA = 9
const PAPEIS_DE_CONFETE = 140

export class DesenhoEmCanvas implements PortaDeDesenho {
  private readonly pincel: CanvasRenderingContext2D
  private readonly estrelas = semearEstrelas(QUANTIDADE_DE_ESTRELAS)
  private readonly fotos = new Map<string, HTMLImageElement>()
  private largura = 0
  private altura = 0

  constructor(private readonly tela: HTMLCanvasElement) {
    const pincel = tela.getContext('2d')
    if (!pincel) throw new Error('Este navegador não tem canvas 2D.')
    this.pincel = pincel
    this.ajustarAoTamanhoDaJanela()
    window.addEventListener('resize', () => this.ajustarAoTamanhoDaJanela())
  }

  /**
   * Carrega as fotos da NASA antes do primeiro quadro.
   *
   * Nenhum carregamento pode derrubar o jogo: foto que falta vira o círculo
   * pintado de reserva e a brincadeira segue. Por isso `carregarFoto` nunca
   * rejeita — devolve `null` e pronto.
   *
   * Repare que todo esse assunto (rede, `Image`, `onload`, ordem de chegada)
   * fica trancado dentro deste método. O domínio não sabe que existe foto.
   */
  async preparar(): Promise<void> {
    await Promise.all(
      Object.entries(APARENCIAS).map(async ([nome, aparencia]) => {
        if (!aparencia.imagem) return
        const foto = await carregarFoto(aparencia.imagem)
        if (foto) this.fotos.set(nome, foto)
      }),
    )
  }

  desenhar(estado: EstadoDaExpedicao, painel: Painel): void {
    // A câmera segue a nave: ela fica sempre no meio da tela e o universo
    // é que se move. Muito mais fácil pra criança do que se perder de vista.
    const camera = estado.nave.posicao

    this.pincel.fillStyle = '#05060f'
    this.pincel.fillRect(0, 0, this.largura, this.altura)

    this.desenharEstrelas(camera)
    // As órbitas primeiro, atrás de todo mundo. Elas são o mapa do jogo: um
    // risquinho que ele pode seguir até achar o próximo planeta, em vez de
    // sair voando pro vazio na esperança de esbarrar em alguma coisa.
    for (const astro of estado.astros) this.desenharOrbita(astro, camera)
    for (const astro of estado.astros) this.desenharAstro(astro, camera, estado.instante)
    this.desenharNave(estado)
    this.desenharPassaporte(estado.astros)
    if (painel.festaHaSegundos !== null) this.desenharFesta(painel.festaHaSegundos)
    if (painel.cartaz) this.desenharCartaz(painel.cartaz)
  }

  /**
   * A fileira de selos no alto da tela.
   *
   * É o placar inteiro do jogo, e funciona pra quem não lê: bolinha colorida
   * é planeta que ele já conheceu, bolinha vazia é planeta que falta. Ele
   * entende sozinho, e ainda vira uma lista do que ainda tem pra fazer.
   */
  private desenharPassaporte(astros: readonly AstroVisivel[]): void {
    const raio = 11
    const passo = 30

    astros.forEach((astro, indice) => {
      const x = 32 + indice * passo
      const y = 34
      const aparencia = APARENCIAS[astro.nome] ?? APARENCIA_PADRAO

      if (astro.visitado) {
        this.preencherCirculo(x, y, raio, aparencia.cor)
        return
      }

      this.pincel.strokeStyle = 'rgba(255, 255, 255, 0.22)'
      this.pincel.lineWidth = 2
      this.pincel.beginPath()
      this.pincel.arc(x, y, raio, 0, VOLTA_COMPLETA)
      this.pincel.stroke()
    })
  }

  /**
   * Confete feito das cores dos próprios planetas.
   *
   * Cada papelzinho tem a trajetória calculada a partir do índice dele — sem
   * sorteio e sem guardar nada entre um quadro e outro. Uma centena de
   * partículas que não custam um único campo de estado.
   */
  private desenharFesta(segundos: number): void {
    if (segundos > SEGUNDOS_DE_FESTA) return

    const cores = Object.values(APARENCIAS).map((aparencia) => aparencia.cor)
    const desbotar = Math.max(0, 1 - segundos / SEGUNDOS_DE_FESTA)

    for (let i = 0; i < PAPEIS_DE_CONFETE; i++) {
      const atraso = (((i * 37) % 100) / 100) * 1.2
      const caindoHa = segundos - atraso
      if (caindoHa < 0) continue

      const y = -30 + caindoHa * (150 + (i % 7) * 45)
      if (y > this.altura) continue
      const x = (((i * 61) % 100) / 100) * this.largura + Math.sin(caindoHa * 2 + i) * 22

      this.pincel.save()
      this.pincel.translate(x, y)
      this.pincel.rotate(caindoHa * 3 + i)
      this.pincel.globalAlpha = desbotar
      this.pincel.fillStyle = cores[i % cores.length] ?? '#ffffff'
      this.pincel.fillRect(-5, -3, 10, 6)
      this.pincel.restore()
    }

    this.pincel.save()
    this.pincel.globalAlpha = desbotar
    this.pincel.fillStyle = '#ffffff'
    // Bem no alto: a nave fica no meio da tela e o astro em volta dela, então
    // qualquer coisa perto do centro tapa justo o planeta que ele acabou de
    // conhecer — e briga com o balãozinho de conversa.
    escreverCentralizado(this.pincel, '🎉', this.largura / 2, this.altura * 0.16, 110)
    this.pincel.restore()
  }

  private paraTela(ponto: Posicao, camera: Posicao): { x: number; y: number } {
    return {
      x: ponto.x - camera.x + this.largura / 2,
      y: ponto.y - camera.y + this.altura / 2,
    }
  }

  private desenharEstrelas(camera: Posicao): void {
    // O resto da divisão faz o campo de estrelas dar a volta sozinho: nunca
    // acaba, por mais longe que ele voe, e não custa nenhuma contabilidade.
    for (const estrela of this.estrelas) {
      const x = envolver(estrela.x * this.largura - camera.x * PARALAXE, this.largura)
      const y = envolver(estrela.y * this.altura - camera.y * PARALAXE, this.altura)
      this.pincel.fillStyle = `rgba(255, 255, 255, ${estrela.brilho})`
      this.pincel.fillRect(x, y, estrela.tamanho, estrela.tamanho)
    }
  }

  private desenharOrbita(astro: AstroVisivel, camera: Posicao): void {
    if (astro.orbita.raio <= 0) return
    const centro = this.paraTela(astro.orbita.centro, camera)

    this.pincel.strokeStyle = 'rgba(150, 175, 230, 0.14)'
    this.pincel.lineWidth = 1
    this.pincel.beginPath()
    this.pincel.arc(centro.x, centro.y, astro.orbita.raio, 0, VOLTA_COMPLETA)
    this.pincel.stroke()
  }

  private desenharAstro(astro: AstroVisivel, camera: Posicao, instante: number): void {
    const { x, y } = this.paraTela(astro.posicao, camera)
    const aparencia = APARENCIAS[astro.nome] ?? APARENCIA_PADRAO
    const foto = this.fotos.get(astro.nome)

    // O brilho do Sol vai por baixo, com foto ou sem.
    if (astro.tipo === 'estrela') this.desenharHalo(x, y, astro.raio, aparencia.cor)

    if (foto) {
      this.desenharFoto(foto, x, y, astro.raio, aparencia.escala ?? 1)
    } else if (astro.tipo === 'estrela') {
      this.desenharCorpoDeEstrela(x, y, astro.raio, aparencia.cor)
    } else {
      this.desenharPlaneta(x, y, astro.raio, aparencia)
    }

    // Quem tem anel ocupa muito mais espaço do que o próprio raio, e o nome
    // e o anel de convite têm que caber por fora disso.
    const alcanceVisual = astro.raio * (aparencia.anel ? 2.4 : 1)
    this.desenharNome(astro, x, y, alcanceVisual)
    if (astro.aoAlcance) this.desenharConvite(x, y, alcanceVisual, instante)
  }

  /**
   * Desenha a foto em modo ADITIVO, e é isso que dispensa recortar em círculo.
   *
   * Preto não soma nada, então a moldura preta da foto da NASA desaparece
   * sozinha e as estrelas continuam aparecendo por trás. Um recorte circular
   * resolveria os planetas e decapitaria justo os anéis do Saturno.
   */
  private desenharFoto(
    foto: HTMLImageElement,
    x: number,
    y: number,
    raio: number,
    escala: number,
  ): void {
    const lado = raio * 2 * escala
    const proporcao = foto.naturalWidth / foto.naturalHeight
    const largura = proporcao >= 1 ? lado : lado * proporcao
    const altura = proporcao >= 1 ? lado / proporcao : lado

    this.pincel.save()
    this.pincel.globalCompositeOperation = 'lighter'
    this.pincel.drawImage(foto, x - largura / 2, y - altura / 2, largura, altura)
    this.pincel.restore()
  }

  private desenharHalo(x: number, y: number, raio: number, cor: string): void {
    const halo = this.pincel.createRadialGradient(x, y, raio * 0.6, x, y, raio * 3)
    halo.addColorStop(0, `${cor}88`)
    halo.addColorStop(0.4, `${cor}2a`)
    halo.addColorStop(1, 'transparent')
    this.preencherCirculo(x, y, raio * 3, halo)
  }

  private desenharCorpoDeEstrela(x: number, y: number, raio: number, cor: string): void {
    // O Sol não leva sombra: ele é a fonte de luz de todo o resto.
    const corpo = this.pincel.createRadialGradient(x, y, raio * 0.1, x, y, raio)
    corpo.addColorStop(0, '#fff6d5')
    corpo.addColorStop(0.6, cor)
    corpo.addColorStop(1, '#ff9a2e')
    this.preencherCirculo(x, y, raio, corpo)
  }

  private desenharPlaneta(x: number, y: number, raio: number, aparencia: Aparencia): void {
    if (aparencia.anel) this.desenharAnel(x, y, raio, aparencia.anel, 'atras')

    this.preencherCirculo(x, y, raio, aparencia.cor)

    // Um lado iluminado e outro na sombra: é o que transforma um disco chapado
    // numa bolinha. O Sol está no centro do mapa, mas fingir que a luz vem
    // sempre de cima à esquerda é mais barato e ninguém percebe.
    const luz = this.pincel.createRadialGradient(
      x - raio * 0.35,
      y - raio * 0.35,
      raio * 0.05,
      x,
      y,
      raio * 1.15,
    )
    luz.addColorStop(0, 'rgba(255, 255, 255, 0.5)')
    luz.addColorStop(0.55, 'rgba(255, 255, 255, 0)')
    luz.addColorStop(1, 'rgba(0, 0, 0, 0.4)')
    this.preencherCirculo(x, y, raio, luz)

    if (aparencia.anel) this.desenharAnel(x, y, raio, aparencia.anel, 'frente')
  }

  /**
   * Metade atrás do planeta, metade na frente — senão o anel vira um aro
   * colado por cima e some a impressão de que ele passa em volta.
   * Saturno sem anel decente é decepção certa pra quem gosta de planeta.
   */
  private desenharAnel(
    x: number,
    y: number,
    raio: number,
    cor: string,
    parte: 'atras' | 'frente',
  ): void {
    const [de, ate] = parte === 'atras' ? [Math.PI, VOLTA_COMPLETA] : [0, Math.PI]
    this.pincel.strokeStyle = cor
    this.pincel.lineWidth = Math.max(3, raio * 0.17)
    this.pincel.beginPath()
    this.pincel.ellipse(x, y, raio * 1.95, raio * 0.5, -0.35, de, ate)
    this.pincel.stroke()
  }

  /**
   * Ele ainda não lê. Mas ver "MARTE" escrito toda vez que ele chega no
   * planeta vermelho é exatamente como as primeiras palavras entram.
   */
  private desenharNome(astro: AstroVisivel, x: number, y: number, alcance: number): void {
    this.pincel.fillStyle = astro.aoAlcance ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.4)'
    escreverCentralizado(
      this.pincel,
      astro.nome.toUpperCase(),
      x,
      y + alcance + 22,
      astro.aoAlcance ? 17 : 14,
      'bold',
    )
  }

  /**
   * O convite para conversar. Ele não lê, então nada de "aperte espaço":
   * um anel que pulsa e um balãozinho que sobe e desce. Em cinco segundos
   * de teclas apertadas ele descobre sozinho — e descobrir é metade da graça.
   */
  private desenharConvite(x: number, y: number, alcance: number, instante: number): void {
    const pulso = (Math.sin(instante * 4) + 1) / 2

    this.pincel.strokeStyle = `rgba(255, 255, 255, ${0.35 + pulso * 0.5})`
    this.pincel.lineWidth = 3
    this.pincel.beginPath()
    this.pincel.arc(x, y, alcance * 1.25 + 16 + pulso * 8, 0, VOLTA_COMPLETA)
    this.pincel.stroke()

    this.pincel.fillStyle = '#ffffff'
    escreverCentralizado(this.pincel, '💬', x, y - alcance - 46 - pulso * 10, 40)
  }

  private desenharNave(estado: EstadoDaExpedicao): void {
    const x = this.largura / 2
    const y = this.altura / 2
    const { direcao, velocidade } = estado.nave

    // Sem guardar "o motor está ligado": a chama cresce com a velocidade.
    // ponytail: planando ainda sai um fiapo de fogo. Se algum dia incomodar,
    // aí sim vale um estado de motor na Nave — hoje ninguém nota.
    const forca = Math.min(velocidade.modulo / REGRAS_DE_VOO.velocidadeMaxima, 1)

    this.pincel.save()
    this.pincel.translate(x, y)
    this.pincel.rotate(direcao.radianos)

    if (forca > 0.05) {
      const chama = this.pincel.createLinearGradient(0, 0, -TAMANHO_DA_NAVE * forca, 0)
      chama.addColorStop(0, 'rgba(255, 214, 120, 0.95)')
      chama.addColorStop(1, 'rgba(255, 90, 40, 0)')
      this.pincel.fillStyle = chama
      this.pincel.beginPath()
      this.pincel.moveTo(-TAMANHO_DA_NAVE * 0.3, -7)
      this.pincel.lineTo(-TAMANHO_DA_NAVE * (0.3 + forca), 0)
      this.pincel.lineTo(-TAMANHO_DA_NAVE * 0.3, 7)
      this.pincel.closePath()
      this.pincel.fill()
    }

    // O 🚀 já vem desenhado apontando para cima-direita, daí o quarto de volta.
    this.pincel.rotate(Math.PI / 4)
    this.pincel.fillStyle = '#ffffff'
    escreverCentralizado(this.pincel, '🚀', 0, 0, TAMANHO_DA_NAVE)
    this.pincel.restore()
  }

  private desenharCartaz(cartaz: FalaEmCartaz): void {
    const y = this.altura - 90
    this.pincel.fillStyle = 'rgba(10, 12, 30, 0.82)'
    this.pincel.beginPath()
    this.pincel.roundRect(this.largura / 2 - 230, y - 44, 460, 88, 44)
    this.pincel.fill()

    this.pincel.fillStyle = '#ffffff'
    escreverCentralizado(this.pincel, '💬', this.largura / 2 - 165, y, 40)
    escreverCentralizado(this.pincel, cartaz.astro.toUpperCase(), this.largura / 2 + 30, y, 46, 'bold')
  }

  private preencherCirculo(x: number, y: number, raio: number, tinta: string | CanvasGradient): void {
    this.pincel.fillStyle = tinta
    this.pincel.beginPath()
    this.pincel.arc(x, y, raio, 0, VOLTA_COMPLETA)
    this.pincel.fill()
  }

  private ajustarAoTamanhoDaJanela(): void {
    // Sem o devicePixelRatio o jogo fica borrado em tela de retina.
    const densidade = window.devicePixelRatio || 1
    this.largura = this.tela.clientWidth
    this.altura = this.tela.clientHeight
    this.tela.width = Math.round(this.largura * densidade)
    this.tela.height = Math.round(this.altura * densidade)
    this.pincel.setTransform(densidade, 0, 0, densidade, 0, 0)
  }
}

function escreverCentralizado(
  pincel: CanvasRenderingContext2D,
  texto: string,
  x: number,
  y: number,
  tamanho: number,
  peso = 'normal',
): void {
  pincel.font = `${peso} ${tamanho}px system-ui, "Apple Color Emoji", sans-serif`
  pincel.textAlign = 'center'
  pincel.textBaseline = 'middle'
  pincel.fillText(texto, x, y)
}

/**
 * Nunca rejeita. Foto que não carrega vira `null`, o astro cai no círculo
 * pintado e o jogo continua — uma imagem faltando não pode ser o motivo de
 * uma criança de 6 anos olhar pra uma tela preta.
 */
function carregarFoto(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolver) => {
    const foto = new Image()
    foto.onload = () => resolver(foto)
    foto.onerror = () => {
      console.warn(`Não deu pra carregar ${url}. Esse astro fica como círculo.`)
      resolver(null)
    }
    foto.src = url
  })
}

function semearEstrelas(quantidade: number) {
  return Array.from({ length: quantidade }, () => ({
    x: Math.random(),
    y: Math.random(),
    tamanho: Math.random() < 0.85 ? 1 : 2,
    brilho: 0.25 + Math.random() * 0.6,
  }))
}

/** Resto da divisão que nunca devolve negativo. */
function envolver(valor: number, tamanho: number): number {
  return ((valor % tamanho) + tamanho) % tamanho
}
