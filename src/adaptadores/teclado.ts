import {
  ACELERAR,
  CUMPRIMENTAR,
  VIRAR_DIREITA,
  VIRAR_ESQUERDA,
  type Comando,
  type PortaDeComandos,
} from '../aplicacao/portas/comandos'

/** Só quatro teclas. Um menu a mais já é um menu demais para quem não lê. */
const SETA_CIMA = 'ArrowUp'
const SETA_ESQUERDA = 'ArrowLeft'
const SETA_DIREITA = 'ArrowRight'
const ESPACO = 'Space'

const NOSSAS_TECLAS = new Set([SETA_CIMA, SETA_ESQUERDA, SETA_DIREITA, ESPACO])

/**
 * Só o que o Teclado precisa da janela. Pedindo tão pouco, dá pra testar o
 * adaptador com uma janela de mentira, sem browser e sem jsdom.
 */
export type FonteDeTeclas = {
  addEventListener(tipo: string, ouvinte: (evento: Event) => void): void
}

/**
 * Traduz tecla em intenção. O domínio nunca ouve falar de `ArrowUp`.
 */
export class Teclado implements PortaDeComandos {
  private readonly pressionadas = new Set<string>()
  private cumprimentoPendente = false

  constructor(alvo: FonteDeTeclas = window) {
    alvo.addEventListener('keydown', (evento) => {
      const tecla = evento as KeyboardEvent
      if (!NOSSAS_TECLAS.has(tecla.code)) return
      // Sem isso a barra de espaço rola a página e as setas mexem o scroll.
      tecla.preventDefault()

      // `repeat` é a chave: segurar espaço tem que cumprimentar UMA vez, não
      // sessenta vezes por segundo. Sem isso a fala do astro fica gaguejando,
      // porque cada cumprimento novo interrompe o anterior no meio.
      if (tecla.code === ESPACO && !tecla.repeat) this.cumprimentoPendente = true
      this.pressionadas.add(tecla.code)
    })

    alvo.addEventListener('keyup', (evento) => {
      this.pressionadas.delete((evento as KeyboardEvent).code)
    })

    // Trocar de aba segurando uma seta faz o `keyup` nunca chegar, e a nave
    // gira sozinha pra sempre. Perder o foco solta tudo.
    alvo.addEventListener('blur', () => {
      this.pressionadas.clear()
    })
  }

  comandosDoQuadro(): readonly Comando[] {
    const comandos: Comando[] = []

    if (this.pressionadas.has(SETA_CIMA)) comandos.push(ACELERAR)
    if (this.pressionadas.has(SETA_ESQUERDA)) comandos.push(VIRAR_ESQUERDA)
    if (this.pressionadas.has(SETA_DIREITA)) comandos.push(VIRAR_DIREITA)

    if (this.cumprimentoPendente) {
      comandos.push(CUMPRIMENTAR)
      this.cumprimentoPendente = false
    }

    return comandos
  }
}
