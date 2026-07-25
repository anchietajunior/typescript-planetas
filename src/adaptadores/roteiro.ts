import type { Comando, PortaDeComandos } from '../aplicacao/portas/comandos'

/**
 * O SEGUNDO adaptador da porta de comandos — e a razão de ela existir.
 *
 * Reproduz uma lista de comandos quadro a quadro, sem teclado e sem browser.
 * É o que permite testar uma expedição inteira, e também dá de graça um modo
 * demonstração (a nave voando sozinha na tela de espera).
 */
export class Roteiro implements PortaDeComandos {
  private quadro = 0

  constructor(private readonly passos: readonly (readonly Comando[])[]) {}

  /** `Roteiro.repetir(ACELERAR, 40)` = segurar a seta por 40 quadros. */
  static repetir(comando: Comando, quadros: number): readonly (readonly Comando[])[] {
    return Array.from({ length: quadros }, () => [comando])
  }

  /** Quadros sem apertar nada — deixar a nave planar. */
  static esperar(quadros: number): readonly (readonly Comando[])[] {
    return Array.from({ length: quadros }, () => [])
  }

  comandosDoQuadro(): readonly Comando[] {
    return this.passos[this.quadro++] ?? []
  }
}
