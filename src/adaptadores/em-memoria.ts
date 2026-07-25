import type { EstadoDaExpedicao } from '../dominio/expedicao'
import { Duracao } from '../dominio/valores'
import type { Painel, PortaDeDesenho } from '../aplicacao/portas/desenho'
import type { PortaDeNarracao } from '../aplicacao/portas/narracao'
import type { PortaDeProgresso } from '../aplicacao/portas/progresso'
import type { PortaDeRelogio } from '../aplicacao/portas/relogio'

/**
 * Os segundos adaptadores de cada porta de saída.
 *
 * São eles que provam que as portas não são decoração: com estes quatro, a
 * expedição inteira roda em memória, sem browser, sem canvas, sem localStorage
 * e sem esperar áudio. Se um dia o jogo só funcionar com o Chrome aberto, é
 * porque alguma regra vazou do domínio para um adaptador.
 */

export class NarracaoEmMemoria implements PortaDeNarracao {
  readonly falas: { readonly texto: string; readonly astro: string }[] = []

  falar(texto: string, astro: string): void {
    this.falas.push({ texto, astro })
  }

  get textos(): string[] {
    return this.falas.map((fala) => fala.texto)
  }
}

export class DesenhoEmMemoria implements PortaDeDesenho {
  ultimoEstado: EstadoDaExpedicao | null = null
  ultimoPainel: Painel | null = null
  quadrosDesenhados = 0

  async preparar(): Promise<void> {}

  desenhar(estado: EstadoDaExpedicao, painel: Painel): void {
    this.ultimoEstado = estado
    this.ultimoPainel = painel
    this.quadrosDesenhados += 1
  }
}

export class ProgressoEmMemoria implements PortaDeProgresso {
  private guardado: readonly string[]
  gravacoes = 0

  constructor(comecaCom: readonly string[] = []) {
    this.guardado = comecaCom
  }

  carregar(): readonly string[] {
    return this.guardado
  }

  salvar(astrosVisitados: readonly string[]): void {
    this.guardado = [...astrosVisitados]
    this.gravacoes += 1
  }
}

/** Você controla o tempo. 300 quadros de jogo em milissegundos de teste. */
export class RelogioFalso implements PortaDeRelogio {
  private passo: ((tempo: Duracao) => void) | null = null

  constructor(private readonly segundosPorQuadro = 1 / 60) {}

  aCadaQuadro(passo: (tempo: Duracao) => void): void {
    this.passo = passo
  }

  parar(): void {
    this.passo = null
  }

  rodar(quadros: number): void {
    const tempo = Duracao.deSegundos(this.segundosPorQuadro)
    for (let i = 0; i < quadros; i++) this.passo?.(tempo)
  }
}
