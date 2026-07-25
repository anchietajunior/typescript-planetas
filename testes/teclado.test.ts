import { describe, expect, it } from 'vitest'
import { Teclado, type FonteDeTeclas } from '../src/adaptadores/teclado'
import { ACELERAR, CUMPRIMENTAR, VIRAR_DIREITA, VIRAR_ESQUERDA } from '../src/aplicacao/portas/comandos'

/** Uma janela de mentira. O adaptador pede tão pouco que cabe em 20 linhas. */
class JanelaFalsa implements FonteDeTeclas {
  private readonly ouvintes = new Map<string, ((evento: Event) => void)[]>()

  addEventListener(tipo: string, ouvinte: (evento: Event) => void): void {
    const atuais = this.ouvintes.get(tipo) ?? []
    atuais.push(ouvinte)
    this.ouvintes.set(tipo, atuais)
  }

  apertar(code: string, repeat = false): void {
    this.disparar('keydown', { code, repeat, preventDefault: () => {} })
  }

  soltar(code: string): void {
    this.disparar('keyup', { code, preventDefault: () => {} })
  }

  perderFoco(): void {
    this.disparar('blur', {})
  }

  private disparar(tipo: string, evento: unknown): void {
    for (const ouvinte of this.ouvintes.get(tipo) ?? []) ouvinte(evento as Event)
  }
}

describe('Teclado', () => {
  it('traduz seta em intenção, não em tecla', () => {
    const janela = new JanelaFalsa()
    const teclado = new Teclado(janela)

    janela.apertar('ArrowUp')
    expect(teclado.comandosDoQuadro()).toEqual([ACELERAR])

    janela.apertar('ArrowLeft')
    expect(teclado.comandosDoQuadro()).toEqual([ACELERAR, VIRAR_ESQUERDA])
  })

  it('continua acelerando enquanto a tecla estiver segurada', () => {
    const janela = new JanelaFalsa()
    const teclado = new Teclado(janela)

    janela.apertar('ArrowUp')

    expect(teclado.comandosDoQuadro()).toEqual([ACELERAR])
    expect(teclado.comandosDoQuadro()).toEqual([ACELERAR])
    expect(teclado.comandosDoQuadro()).toEqual([ACELERAR])
  })

  it('para de acelerar quando solta', () => {
    const janela = new JanelaFalsa()
    const teclado = new Teclado(janela)

    janela.apertar('ArrowUp')
    janela.soltar('ArrowUp')

    expect(teclado.comandosDoQuadro()).toEqual([])
  })

  /**
   * O teste que mais protege a experiência: criança de 6 anos SEGURA a barra
   * de espaço. Se cada quadro virasse um cumprimento, o astro recomeçaria a
   * falar sessenta vezes por segundo e só sairia um gaguejo.
   */
  it('cumprimenta uma vez só, mesmo com a barra de espaço segurada', () => {
    const janela = new JanelaFalsa()
    const teclado = new Teclado(janela)

    janela.apertar('Space')
    expect(teclado.comandosDoQuadro()).toEqual([CUMPRIMENTAR])

    // O sistema operacional repete o keydown enquanto a tecla fica presa.
    janela.apertar('Space', true)
    janela.apertar('Space', true)
    expect(teclado.comandosDoQuadro()).toEqual([])
  })

  it('cumprimenta de novo depois de soltar e apertar outra vez', () => {
    const janela = new JanelaFalsa()
    const teclado = new Teclado(janela)

    janela.apertar('Space')
    teclado.comandosDoQuadro()
    janela.soltar('Space')
    janela.apertar('Space')

    expect(teclado.comandosDoQuadro()).toEqual([CUMPRIMENTAR])
  })

  /**
   * Trocar de aba segurando a seta faz o `keyup` nunca chegar — e a nave
   * ficaria girando sozinha pra sempre quando ele voltasse.
   */
  it('solta todas as teclas ao perder o foco da janela', () => {
    const janela = new JanelaFalsa()
    const teclado = new Teclado(janela)

    janela.apertar('ArrowRight')
    expect(teclado.comandosDoQuadro()).toEqual([VIRAR_DIREITA])

    janela.perderFoco()
    expect(teclado.comandosDoQuadro()).toEqual([])
  })

  it('ignora teclas que não são do jogo', () => {
    const janela = new JanelaFalsa()
    const teclado = new Teclado(janela)

    janela.apertar('KeyW')
    janela.apertar('Enter')

    expect(teclado.comandosDoQuadro()).toEqual([])
  })
})
