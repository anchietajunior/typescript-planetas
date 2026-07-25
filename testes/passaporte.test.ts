import { describe, expect, it, vi } from 'vitest'
import { ProgressoNoNavegador } from '../src/adaptadores/progresso-localstorage'
import { Passaporte } from '../src/dominio/passaporte'

describe('Passaporte', () => {
  it('carimba um astro novo', () => {
    expect(new Passaporte().carimbar('Marte')).toBe(true)
  })

  /** A invariante inteira desta classe cabe neste teste. */
  it('não carimba o mesmo astro duas vezes', () => {
    const passaporte = new Passaporte()

    passaporte.carimbar('Marte')

    expect(passaporte.carimbar('Marte')).toBe(false)
    expect(passaporte.lista()).toEqual(['Marte'])
  })

  it('nasce sabendo o que já foi visitado', () => {
    const passaporte = new Passaporte(['Sol', 'Lua'])

    expect(passaporte.tem('Sol')).toBe(true)
    expect(passaporte.tem('Netuno')).toBe(false)
  })

  it('não se deixa alterar por fora pela lista que devolve', () => {
    const passaporte = new Passaporte(['Sol'])

    const copia = passaporte.lista() as string[]
    copia.push('Netuno')

    expect(passaporte.tem('Netuno')).toBe(false)
  })
})

/**
 * Um depósito de mentira. `Storage` tem índice de string na assinatura, então
 * o jeito honesto e curto é montar o objeto e converter na fronteira.
 */
function depositoFalso(inicial: Record<string, string> = {}): Storage {
  const dados = new Map(Object.entries(inicial))
  return {
    getItem: (chave: string) => dados.get(chave) ?? null,
    setItem: (chave: string, valor: string) => void dados.set(chave, valor),
    removeItem: (chave: string) => void dados.delete(chave),
    clear: () => dados.clear(),
    key: (indice: number) => [...dados.keys()][indice] ?? null,
    get length() {
      return dados.size
    },
  } as unknown as Storage
}

const CHAVE = 'expedicao-espacial:passaporte'

/**
 * Estes testes são todos sobre desastre, e não por perfeccionismo: aba
 * anônima faz o localStorage lançar exceção, cota cheia também, e um dado
 * corrompido derruba o JSON.parse. Qualquer um deles sem tratamento impede
 * o jogo de ABRIR — e uma criança de 6 anos não vai abrir o console pra
 * descobrir por quê. Progresso perdido é chato; jogo que não abre é o fim.
 */
describe('ProgressoNoNavegador', () => {
  it('guarda e recupera os carimbos', () => {
    const deposito = depositoFalso()
    const progresso = new ProgressoNoNavegador(deposito)

    progresso.salvar(['Sol', 'Marte'])

    expect(new ProgressoNoNavegador(deposito).carregar()).toEqual(['Sol', 'Marte'])
  })

  it('começa vazio quando nunca se jogou', () => {
    expect(new ProgressoNoNavegador(depositoFalso()).carregar()).toEqual([])
  })

  it('começa do zero em vez de quebrar quando o dado está corrompido', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const progresso = new ProgressoNoNavegador(depositoFalso({ [CHAVE]: '{isso não é json' }))

    expect(progresso.carregar()).toEqual([])
  })

  it('ignora lixo que não seja uma lista de nomes', () => {
    expect(new ProgressoNoNavegador(depositoFalso({ [CHAVE]: '{"a":1}' })).carregar()).toEqual([])
    expect(new ProgressoNoNavegador(depositoFalso({ [CHAVE]: '[1,"Sol",null]' })).carregar()).toEqual(
      ['Sol'],
    )
  })

  it('não derruba o jogo quando o navegador proíbe gravar', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const trancado = {
      getItem: () => null,
      setItem: () => {
        throw new DOMException('QuotaExceededError')
      },
    } as unknown as Storage

    expect(() => new ProgressoNoNavegador(trancado).salvar(['Sol'])).not.toThrow()
  })
})
