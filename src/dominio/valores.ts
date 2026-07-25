/**
 * Value Objects do domínio. Todos imutáveis: nenhum método altera o objeto,
 * todos devolvem um novo.
 *
 * Nada aqui sabe o que é pixel, canvas, tecla ou browser.
 */

/** Quanto tempo passou. Em SEGUNDOS, sempre. */
export class Duracao {
  private constructor(readonly segundos: number) {}

  static readonly ZERO = new Duracao(0)

  static deSegundos(segundos: number): Duracao {
    if (!Number.isFinite(segundos) || segundos < 0) {
      throw new Error(`Duracao invalida: ${segundos}`)
    }
    return new Duracao(segundos)
  }

  /**
   * Existe porque o requestAnimationFrame entrega MILISSEGUNDOS, e passar
   * ms onde se espera s é o bug clássico desse tipo de jogo: tudo fica
   * mil vezes mais rápido e você perde meia hora procurando na física.
   * Com um Value Object o compilador não deixa acontecer.
   */
  static deMilissegundos(ms: number): Duracao {
    return Duracao.deSegundos(ms / 1000)
  }
}

/** A velocidade de um carro na estrada. A régua com que a criança mede o céu. */
const CARRO_KM_POR_HORA = 100

/**
 * Uma distância de verdade, em quilômetros.
 *
 * "78 milhões de quilômetros" não quer dizer nada para quem tem 6 anos —
 * qualquer número grande é só "muito". Já "você chegaria lá com quase noventa
 * anos de idade" ele entende na hora, porque ele sabe o que é uma viagem
 * de carro e sabe o que é ficar velho.
 *
 * É o melhor exemplo pequeno de DDD do projeto: essa conversão é
 * comportamento do domínio e mora no Value Object, não numa `formatar.ts`
 * jogada num canto.
 */
export class Distancia {
  private constructor(readonly km: number) {}

  static readonly NENHUMA = new Distancia(0)

  static emKm(km: number): Distancia {
    if (!Number.isFinite(km) || km < 0) throw new Error(`Distancia invalida: ${km}`)
    return new Distancia(km)
  }

  emDiasDeCarro(): number {
    return this.km / CARRO_KM_POR_HORA / 24
  }

  emAnosDeCarro(): number {
    return this.emDiasDeCarro() / 365
  }

  /** "78 milhões de quilômetros" — do jeito que se fala em voz alta. */
  emPalavras(): string {
    if (this.km >= 1e9) return contar(this.km / 1e9, 'bilhão', 'bilhões')
    if (this.km >= 1e6) return contar(this.km / 1e6, 'milhão', 'milhões')
    // "mil" é numeral e não pede "de": são 384 mil quilômetros, não
    // "384 mil DE quilômetros". Já "milhão" e "bilhão" são substantivos
    // e pedem. Isso vai ser falado em voz alta, então tem que soar certo.
    if (this.km >= 1e3) return `${Math.round(this.km / 1e3)} mil quilômetros`
    return `${Math.round(this.km)} quilômetros`
  }
}

function contar(quantidade: number, singular: string, plural: string): string {
  const arredondada = Math.round(quantidade)
  return `${arredondada} ${arredondada === 1 ? singular : plural} de quilômetros`
}

/** Onde uma coisa está. */
export class Posicao {
  constructor(
    readonly x: number,
    readonly y: number,
  ) {}

  static readonly ORIGEM = new Posicao(0, 0)

  deslocada(velocidade: Velocidade, tempo: Duracao): Posicao {
    return new Posicao(
      this.x + velocidade.dx * tempo.segundos,
      this.y + velocidade.dy * tempo.segundos,
    )
  }

  distanciaAte(outra: Posicao): number {
    return Math.hypot(outra.x - this.x, outra.y - this.y)
  }
}

/** Quão rápido e para onde. Unidades por segundo. */
export class Velocidade {
  constructor(
    readonly dx: number,
    readonly dy: number,
  ) {}

  static readonly PARADA = new Velocidade(0, 0)

  mais(outra: Velocidade): Velocidade {
    return new Velocidade(this.dx + outra.dx, this.dy + outra.dy)
  }

  escalada(fator: number): Velocidade {
    return new Velocidade(this.dx * fator, this.dy * fator)
  }

  get modulo(): number {
    return Math.hypot(this.dx, this.dy)
  }

  limitada(maximo: number): Velocidade {
    const m = this.modulo
    return m <= maximo ? this : this.escalada(maximo / m)
  }
}

/**
 * Para onde o nariz da nave aponta.
 *
 * Este VO existe para um único propósito: ser o lugar onde mora TODA a
 * trigonometria do projeto. Sem ele, `Math.cos`/`Math.sin` iam se espalhar
 * pela Nave e pelo adaptador de desenho.
 */
export class Direcao {
  private constructor(readonly radianos: number) {}

  /** Nas coordenadas de tela, o Y cresce para baixo — então "cima" é -PI/2. */
  static readonly PARA_CIMA = new Direcao(-Math.PI / 2)

  static emRadianos(radianos: number): Direcao {
    return new Direcao(radianos)
  }

  girada(radianos: number): Direcao {
    return new Direcao(this.radianos + radianos)
  }

  /** Converte "para onde aponto" + "com que força" em velocidade. */
  empurrao(forca: number): Velocidade {
    return new Velocidade(Math.cos(this.radianos) * forca, Math.sin(this.radianos) * forca)
  }
}
