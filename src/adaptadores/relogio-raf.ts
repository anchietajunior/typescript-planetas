import type { PortaDeRelogio } from '../aplicacao/portas/relogio'
import { Duracao } from '../dominio/valores'

/**
 * Se o Miguel trocar de aba e voltar 30 segundos depois, o navegador entrega
 * um quadro de 30000ms de uma vez — e a nave atravessaria a galáxia num
 * piscar. O limite corta isso.
 *
 * Repare ONDE essa defesa mora: no adaptador. É o mundo lá fora que se
 * comporta mal, e o domínio não deveria precisar saber disso.
 */
const MAIOR_QUADRO_EM_MS = 100

export class RelogioDeAnimacao implements PortaDeRelogio {
  private pedido: number | null = null
  private instanteAnterior: number | null = null

  aCadaQuadro(passo: (tempo: Duracao) => void): void {
    const quadro = (agora: number) => {
      const decorrido = this.instanteAnterior === null ? 0 : agora - this.instanteAnterior
      this.instanteAnterior = agora
      passo(Duracao.deMilissegundos(Math.min(decorrido, MAIOR_QUADRO_EM_MS)))
      this.pedido = requestAnimationFrame(quadro)
    }
    this.pedido = requestAnimationFrame(quadro)
  }

  parar(): void {
    if (this.pedido !== null) cancelAnimationFrame(this.pedido)
    this.pedido = null
    this.instanteAnterior = null
  }
}
