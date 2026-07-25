import type { EstadoDaExpedicao } from '../../dominio/expedicao'

/** Quem está falando agora, para o balãozinho na tela. */
export type FalaEmCartaz = {
  readonly astro: string
  readonly texto: string
}

/** O que aparece por cima do mundo. Nada disso é fato do domínio. */
export type Painel = {
  readonly cartaz: FalaEmCartaz | null
  /** Há quantos segundos a festa começou, ou `null` se ela ainda não teve. */
  readonly festaHaSegundos: number | null
}

/**
 * PORTA DE SAÍDA. Como o mundo aparece.
 *
 * Recebe o RETRATO da expedição, nunca as entidades de dentro do agregado —
 * um adaptador não tem como bagunçar o domínio sem querer.
 */
export interface PortaDeDesenho {
  /**
   * Chamado uma vez antes do jogo começar. Carregar imagem é assíncrono e
   * feio, e esse feio fica preso aqui dentro: o domínio nunca vai saber que
   * existe rede, `Image` ou `onload`.
   */
  preparar(): Promise<void>

  desenhar(estado: EstadoDaExpedicao, painel: Painel): void
}
