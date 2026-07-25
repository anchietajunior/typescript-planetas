import { Distancia, Posicao } from './valores'

/**
 * `planeta-anao` não é preciosismo: em 2006 Plutão deixou de ser planeta, e
 * essa é uma das histórias mais interessantes que a astronomia tem pra contar
 * pra uma criança. Se o modelo chamasse Plutão de planeta, a fala dele estaria
 * discordando do próprio dado — e linguagem ubíqua que mente com os dados é
 * exatamente o que DDD existe pra evitar.
 */
export type TipoDeAstro = 'estrela' | 'planeta' | 'planeta-anao' | 'satelite'

/**
 * A trajetória de um astro.
 *
 * O Sol usa `Orbita.PARADA` — ele fica no centro. Isso deixa o Sol e os
 * planetas com exatamente o mesmo tipo, sem `if (ehOSol)` espalhado.
 *
 * `emTornoDe` existe por causa da Lua: ela não gira em volta do Sol, gira em
 * volta da Terra, que por sua vez gira em volta do Sol. Uma órbita apontando
 * para outra resolve isso sem nenhum caso especial.
 */
export class Orbita {
  private constructor(
    readonly raio: number,
    private readonly velocidadeAngular: number,
    private readonly faseInicial: number,
    private readonly emTornoDe: Orbita | null,
  ) {}

  static readonly PARADA = new Orbita(0, 0, 0, null)

  static circular(
    raio: number,
    periodoEmSegundos: number,
    faseInicial = 0,
    emTornoDe: Orbita | null = null,
  ): Orbita {
    if (periodoEmSegundos <= 0) {
      throw new Error(`Periodo orbital precisa ser positivo, veio ${periodoEmSegundos}`)
    }
    return new Orbita(raio, (2 * Math.PI) / periodoEmSegundos, faseInicial, emTornoDe)
  }

  /** Em volta de quem esta órbita gira, naquele instante. */
  centroEm(instante: number): Posicao {
    return this.emTornoDe?.posicaoEm(instante) ?? Posicao.ORIGEM
  }

  posicaoEm(instante: number): Posicao {
    const centro = this.centroEm(instante)
    const angulo = this.faseInicial + this.velocidadeAngular * instante
    return new Posicao(
      centro.x + Math.cos(angulo) * this.raio,
      centro.y + Math.sin(angulo) * this.raio,
    )
  }
}

export type DadosDeAstro = {
  readonly nome: string
  readonly tipo: TipoDeAstro
  readonly orbita: Orbita
  /** Tamanho na tela. Comprimido de propósito — ver o comentário no JSON. */
  readonly raio: number
  /** De quão perto dá pra puxar conversa, medido a partir da superfície. */
  readonly raioDeConversa: number
  readonly distanciaDaTerra: Distancia
  readonly falas: readonly string[]
}

/**
 * Um astro: o Sol, um planeta, a Lua.
 *
 * Repare no que NÃO está aqui: cor, imagem, timbre de voz. Isso é aparência,
 * e o domínio não sabe que existe tela. Quem sabe é o adaptador de desenho.
 */
export class Astro {
  private vezesQueFalou = 0

  constructor(private readonly dados: DadosDeAstro) {}

  get nome(): string {
    return this.dados.nome
  }

  get tipo(): TipoDeAstro {
    return this.dados.tipo
  }

  get raio(): number {
    return this.dados.raio
  }

  get raioOrbital(): number {
    return this.dados.orbita.raio
  }

  get distanciaDaTerra(): Distancia {
    return this.dados.distanciaDaTerra
  }

  posicaoEm(instante: number): Posicao {
    return this.dados.orbita.posicaoEm(instante)
  }

  centroDaOrbitaEm(instante: number): Posicao {
    return this.dados.orbita.centroEm(instante)
  }

  /** Distância a partir da SUPERFÍCIE do astro, que é como se pensa nisso. */
  alcancaConversa(de: Posicao, instante: number): boolean {
    return de.distanciaAte(this.posicaoEm(instante)) <= this.dados.raio + this.dados.raioDeConversa
  }

  /**
   * Uma criança de 6 anos vai apertar espaço vinte vezes seguidas. Se o
   * planeta repetir a mesma frase, ele para na terceira. Rodando as falas,
   * ele fica pra descobrir o que vem depois.
   */
  proximaFala(): string {
    const fala = this.dados.falas[this.vezesQueFalou % this.dados.falas.length]
    this.vezesQueFalou += 1
    // Sem falas cadastradas o jogo não quebra: o astro ao menos se apresenta.
    // Importa porque quem edita o JSON de conteúdo é um humano com pressa.
    return this.preencher(fala ?? `Oi! Eu sou ${this.dados.nome}.`)
  }

  /**
   * As falas do JSON trazem lacunas como `{anosDeCarro}`, e quem preenche é
   * a própria Distancia. Assim o número nunca é digitado à mão: mudou o km
   * no arquivo, a frase se corrige sozinha.
   */
  private preencher(fala: string): string {
    const daqui = this.dados.distanciaDaTerra
    return fala
      .replaceAll('{anosDeCarro}', String(Math.round(daqui.emAnosDeCarro())))
      .replaceAll('{diasDeCarro}', String(Math.round(daqui.emDiasDeCarro())))
      .replaceAll('{distancia}', daqui.emPalavras())
  }
}
