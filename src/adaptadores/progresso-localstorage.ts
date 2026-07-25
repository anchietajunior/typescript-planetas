import type { PortaDeProgresso } from '../aplicacao/portas/progresso'

const CHAVE = 'expedicao-espacial:passaporte'

/**
 * Guarda os carimbos no navegador.
 *
 * Tudo aqui é à prova de desastre, e não por perfeccionismo: `localStorage`
 * lança exceção em aba anônima e quando a cota estoura, e `JSON.parse` lança
 * se o dado gravado corromper. Qualquer uma dessas coisas, sem tratamento,
 * derrubaria o jogo INTEIRO na hora de carregar — e uma criança de 6 anos
 * não vai abrir o console pra descobrir por quê.
 *
 * A regra aqui é: progresso perdido é chato, jogo que não abre é o fim.
 * Na dúvida, começa do zero e segue jogando.
 *
 * Pra zerar o passaporte de propósito, no console do navegador:
 *   localStorage.removeItem('expedicao-espacial:passaporte')
 */
export class ProgressoNoNavegador implements PortaDeProgresso {
  constructor(private readonly deposito: Storage = window.localStorage) {}

  carregar(): readonly string[] {
    try {
      const guardado = this.deposito.getItem(CHAVE)
      if (!guardado) return []

      const lido: unknown = JSON.parse(guardado)
      if (!Array.isArray(lido)) return []
      return lido.filter((item): item is string => typeof item === 'string')
    } catch (erro) {
      console.warn('Não deu pra ler o passaporte guardado, começando um novo.', erro)
      return []
    }
  }

  salvar(astrosVisitados: readonly string[]): void {
    try {
      this.deposito.setItem(CHAVE, JSON.stringify(astrosVisitados))
    } catch (erro) {
      console.warn('Não deu pra guardar o passaporte.', erro)
    }
  }
}
