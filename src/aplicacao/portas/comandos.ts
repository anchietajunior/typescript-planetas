import type { Lado } from '../../dominio/nave'

export type Comando =
  | { readonly tipo: 'acelerar' }
  | { readonly tipo: 'virar'; readonly lado: Lado }
  | { readonly tipo: 'cumprimentar' }

export const ACELERAR: Comando = { tipo: 'acelerar' }
export const CUMPRIMENTAR: Comando = { tipo: 'cumprimentar' }
export const VIRAR_ESQUERDA: Comando = { tipo: 'virar', lado: 'esquerda' }
export const VIRAR_DIREITA: Comando = { tipo: 'virar', lado: 'direita' }

/**
 * PORTA DE ENTRADA. De onde vem a intenção do jogador.
 *
 * Repare que ela fala de `acelerar` e `virar`, não de "seta pra cima" ou
 * "tecla W". Traduzir tecla em intenção é trabalho do adaptador — é por isso
 * que dá pra trocar teclado por toque, por controle ou por um roteiro
 * gravado sem o domínio saber.
 */
export interface PortaDeComandos {
  /** O que o jogador está pedindo NESTE quadro. */
  comandosDoQuadro(): readonly Comando[]
}
