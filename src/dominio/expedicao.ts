import type { Astro, TipoDeAstro } from './astro'
import {
  AstroCarimbado,
  AstroCumprimentou,
  ExpedicaoCompleta,
  type EventoDeDominio,
} from './eventos'
import type { Lado, Nave } from './nave'
import { Passaporte } from './passaporte'
import type { Direcao, Duracao, Posicao, Velocidade } from './valores'

/**
 * Quanto espaço vazio existe depois da última órbita antes da bolha invisível.
 * Sobra pra explorar, sem sobrar pra se perder.
 */
const MARGEM_ALEM_DA_ULTIMA_ORBITA = 400

/** O retrato do mundo que os adaptadores recebem para desenhar. */
export type AstroVisivel = {
  readonly nome: string
  readonly tipo: TipoDeAstro
  readonly posicao: Posicao
  readonly raio: number
  readonly aoAlcance: boolean
  /** Já conversou com ele alguma vez — o selo no passaporte. */
  readonly visitado: boolean
  /** Pra desenhar o risquinho da órbita — o caminho que leva até ele. */
  readonly orbita: { readonly centro: Posicao; readonly raio: number }
}

export type EstadoDaExpedicao = {
  readonly instante: number
  readonly nave: {
    readonly posicao: Posicao
    readonly direcao: Direcao
    readonly velocidade: Velocidade
  }
  readonly astros: readonly AstroVisivel[]
}

/**
 * AGREGADO RAIZ.
 *
 * É a única porta de entrada do domínio: ninguém de fora mexe na Nave nem
 * nos Astros direto. Quem quiser desenhar pede `estado()` e recebe um retrato
 * — não as entidades de dentro.
 */
export class Expedicao {
  private readonly pendentes: EventoDeDominio[] = []
  private readonly raioDoSistema: number
  private instante = 0

  constructor(
    private readonly nave: Nave,
    private readonly astros: readonly Astro[],
    private readonly passaporte: Passaporte = new Passaporte(),
  ) {
    // A borda não é configuração: ela É o sistema solar, um pouco mais larga.
    // Acrescentar Plutão no JSON empurra a bolha sozinho.
    const ultimaOrbita = Math.max(0, ...astros.map((astro) => astro.raioOrbital + astro.raio))
    this.raioDoSistema = ultimaOrbita + MARGEM_ALEM_DA_ULTIMA_ORBITA
  }

  avancar(tempo: Duracao): void {
    this.instante += tempo.segundos
    this.nave.avancar(tempo)
    this.nave.manterDentroDe(this.raioDoSistema)
  }

  virar(lado: Lado, tempo: Duracao): void {
    this.nave.virar(lado, tempo)
  }

  acelerar(tempo: Duracao): void {
    this.nave.acelerar(tempo)
  }

  /** O astro mais próximo que dá para conversar agora, ou nenhum. */
  astroAoAlcance(): Astro | null {
    let escolhido: Astro | null = null
    let menorDistancia = Infinity

    for (const astro of this.astros) {
      if (!astro.alcancaConversa(this.nave.posicao, this.instante)) continue
      const distancia = this.nave.posicao.distanciaAte(astro.posicaoEm(this.instante))
      if (distancia < menorDistancia) {
        menorDistancia = distancia
        escolhido = astro
      }
    }

    return escolhido
  }

  /**
   * A INVARIANTE QUE MAIS ENSINA NESTE PROJETO.
   *
   * Quem decide se dá pra conversar é aqui, não a interface. A tentação
   * natural é o canvas medir a distância e só então mandar falar — e é assim
   * que a regra escapa do hexágono e passa a existir em dois lugares.
   *
   * Longe demais? Não faz nada e não emite evento. Silêncio em vez de erro:
   * quem chama é um clique de criança, não uma chamada de API.
   */
  conversarCom(astro: Astro): void {
    if (!astro.alcancaConversa(this.nave.posicao, this.instante)) return
    this.pendentes.push(new AstroCumprimentou(astro.nome, astro.proximaFala()))

    // Só a PRIMEIRA conversa vale carimbo. Quem garante isso é o Passaporte,
    // não um `if` aqui — por isso `carimbar` devolve se o selo era novo.
    if (!this.passaporte.carimbar(astro.nome)) return

    this.pendentes.push(
      new AstroCarimbado(astro.nome, this.quantosCarimbados(), this.astros.length),
    )
    if (this.quantosCarimbados() === this.astros.length) {
      this.pendentes.push(new ExpedicaoCompleta(this.astros.length))
    }
  }

  /**
   * Conta os carimbos que valem HOJE, comparando com o catálogo atual em vez
   * de confiar no tamanho do passaporte. Assim, se você tirar um astro do
   * astros.json, um selo antigo dele não deixa a conta travada em "falta um
   * pra acabar" pro resto da vida.
   */
  private quantosCarimbados(): number {
    return this.astros.filter((astro) => this.passaporte.tem(astro.nome)).length
  }

  /** Atalho da barra de espaço: fala com quem estiver por perto. */
  cumprimentar(): void {
    const astro = this.astroAoAlcance()
    if (astro) this.conversarCom(astro)
  }

  estado(): EstadoDaExpedicao {
    const aoAlcance = this.astroAoAlcance()
    return {
      instante: this.instante,
      nave: {
        posicao: this.nave.posicao,
        direcao: this.nave.direcao,
        velocidade: this.nave.velocidade,
      },
      astros: this.astros.map((astro) => ({
        nome: astro.nome,
        tipo: astro.tipo,
        posicao: astro.posicaoEm(this.instante),
        raio: astro.raio,
        aoAlcance: astro === aoAlcance,
        visitado: this.passaporte.tem(astro.nome),
        orbita: { centro: astro.centroDaOrbitaEm(this.instante), raio: astro.raioOrbital },
      })),
    }
  }

  /** Entrega os eventos acumulados e esvazia a fila. */
  drenarEventos(): readonly EventoDeDominio[] {
    return this.pendentes.splice(0)
  }
}
