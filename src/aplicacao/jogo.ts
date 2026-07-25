import type { Expedicao } from '../dominio/expedicao'
import type { Duracao } from '../dominio/valores'
import type { PortaDeComandos } from './portas/comandos'
import type { FalaEmCartaz, PortaDeDesenho } from './portas/desenho'
import type { PortaDeNarracao } from './portas/narracao'
import type { PortaDeProgresso } from './portas/progresso'
import type { PortaDeRelogio } from './portas/relogio'

/** Quanto tempo o balãozinho fica na tela depois que o astro fala. */
const SEGUNDOS_DE_CARTAZ = 5

/**
 * A festa espera o último astro terminar de falar antes de dar os parabéns.
 *
 * Sem essa pausa, o parabéns entraria no mesmo quadro do "oi" do último
 * planeta e cortaria ele no meio — justo o planeta que fechou a coleção.
 * O confete já está na tela nesse meio tempo, então ninguém sente a espera.
 */
const SEGUNDOS_ANTES_DO_PARABENS = 9

export type Pecas = {
  readonly expedicao: Expedicao
  readonly comandos: PortaDeComandos
  readonly narracao: PortaDeNarracao
  readonly desenho: PortaDeDesenho
  readonly relogio: PortaDeRelogio
  readonly progresso: PortaDeProgresso
  readonly falaDaFesta: string
}

/**
 * A orquestração. Não tem NENHUMA regra de negócio — se você encontrar um
 * `if` decidindo alguma coisa sobre o mundo aqui dentro, ele está no lugar
 * errado e deveria estar na Expedicao.
 *
 * O que este arquivo faz é só a coreografia de um quadro:
 * comandos → domínio → eventos → narração, desenho e gravação.
 */
export class Jogo {
  private cartaz: FalaEmCartaz | null = null
  private cartazExpiraEm = 0
  private festaComecouEm: number | null = null
  private parabensEm: number | null = null

  constructor(private readonly pecas: Pecas) {}

  async iniciar(): Promise<void> {
    await this.pecas.desenho.preparar()
    this.pecas.relogio.aCadaQuadro((tempo) => this.passo(tempo))
  }

  parar(): void {
    this.pecas.relogio.parar()
  }

  passo(tempo: Duracao): void {
    const { expedicao, comandos, narracao, desenho, progresso } = this.pecas

    for (const comando of comandos.comandosDoQuadro()) {
      switch (comando.tipo) {
        case 'acelerar':
          expedicao.acelerar(tempo)
          break
        case 'virar':
          expedicao.virar(comando.lado, tempo)
          break
        case 'cumprimentar':
          expedicao.cumprimentar()
          break
      }
    }

    expedicao.avancar(tempo)
    const estado = expedicao.estado()

    // O domínio anunciou o que aconteceu. Aqui a gente decide o que fazer
    // com isso — e a Expedicao não faz ideia de que existam narração, tela
    // ou disco. Repare que um único `astro-carimbado` move três coisas.
    for (const evento of expedicao.drenarEventos()) {
      switch (evento.tipo) {
        case 'astro-cumprimentou':
          narracao.falar(evento.fala, evento.astro)
          this.cartaz = { astro: evento.astro, texto: evento.fala }
          this.cartazExpiraEm = estado.instante + SEGUNDOS_DE_CARTAZ
          break

        case 'astro-carimbado':
          progresso.salvar(
            estado.astros.filter((astro) => astro.visitado).map((astro) => astro.nome),
          )
          break

        case 'expedicao-completa':
          this.festaComecouEm = estado.instante
          this.parabensEm = estado.instante + SEGUNDOS_ANTES_DO_PARABENS
          break
      }
    }

    if (this.parabensEm !== null && estado.instante >= this.parabensEm) {
      narracao.falar(this.pecas.falaDaFesta, 'Sol')
      this.parabensEm = null
    }

    if (this.cartaz && estado.instante >= this.cartazExpiraEm) this.cartaz = null

    desenho.desenhar(estado, {
      cartaz: this.cartaz,
      festaHaSegundos:
        this.festaComecouEm === null ? null : estado.instante - this.festaComecouEm,
    })
  }
}
