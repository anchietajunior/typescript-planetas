import { Direcao, type Duracao, Posicao, Velocidade } from './valores'

export type Lado = 'esquerda' | 'direita'

/**
 * Os botões de ajuste do jogo. É aqui que você mexe quando o Miguel disser
 * "tá muito rápido" ou "não consigo virar". Deixe à mão de propósito:
 * é impossível acertar isso no papel, só sentando junto e testando.
 */
export const REGRAS_DE_VOO = {
  aceleracao: 260,
  velocidadeMaxima: 320,
  giroPorSegundo: 3.2,
  /**
   * Quanto da velocidade sobra depois de 1 segundo sem acelerar.
   * Espaço de verdade não tem atrito, e a nave nunca pararia — o que para
   * uma criança de 6 anos é frustrante, não realista. 0.35 faz a nave
   * planar até parar em ~2 segundos.
   */
  arrastoPorSegundo: 0.35,
} as const

export class Nave {
  private constructor(
    private posicaoAtual: Posicao,
    private direcaoAtual: Direcao,
    private velocidadeAtual: Velocidade,
  ) {}

  static parada(em: Posicao): Nave {
    return new Nave(em, Direcao.PARA_CIMA, Velocidade.PARADA)
  }

  get posicao(): Posicao {
    return this.posicaoAtual
  }

  get direcao(): Direcao {
    return this.direcaoAtual
  }

  get velocidade(): Velocidade {
    return this.velocidadeAtual
  }

  virar(lado: Lado, tempo: Duracao): void {
    const sentido = lado === 'esquerda' ? -1 : 1
    this.direcaoAtual = this.direcaoAtual.girada(
      sentido * REGRAS_DE_VOO.giroPorSegundo * tempo.segundos,
    )
  }

  acelerar(tempo: Duracao): void {
    const empurrao = this.direcaoAtual.empurrao(REGRAS_DE_VOO.aceleracao * tempo.segundos)
    this.velocidadeAtual = this.velocidadeAtual
      .mais(empurrao)
      .limitada(REGRAS_DE_VOO.velocidadeMaxima)
  }

  /**
   * Puxa a nave de volta se ela passou da borda do sistema.
   *
   * Sem isto, uma criança que segura a seta por dez segundos acaba num vazio
   * absoluto: nenhum planeta, nenhuma referência, nada pra onde voltar. Ela
   * não vai saber girar 180 graus e voar de volta — vai só largar o jogo.
   * A bolha invisível é chata no papel e salva a brincadeira na prática.
   */
  manterDentroDe(raioDoSistema: number): boolean {
    const distancia = this.posicaoAtual.distanciaAte(Posicao.ORIGEM)
    if (distancia <= raioDoSistema) return false

    const encolher = raioDoSistema / distancia
    this.posicaoAtual = new Posicao(this.posicaoAtual.x * encolher, this.posicaoAtual.y * encolher)
    return true
  }

  avancar(tempo: Duracao): void {
    this.posicaoAtual = this.posicaoAtual.deslocada(this.velocidadeAtual, tempo)
    // Potência em vez de multiplicação simples: assim o arrasto é o mesmo
    // num notebook a 120fps e num a 30fps.
    this.velocidadeAtual = this.velocidadeAtual.escalada(
      Math.pow(REGRAS_DE_VOO.arrastoPorSegundo, tempo.segundos),
    )
  }
}
