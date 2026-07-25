import { describe, expect, it } from 'vitest'
import { Direcao, Distancia, Duracao, Posicao, Velocidade } from '../src/dominio/valores'

describe('Distancia', () => {
  it('traduz o céu em viagem de carro, que é o que uma criança entende', () => {
    // Marte fica a 78,3 milhões de km. A 100 km/h dá quase noventa anos.
    expect(Distancia.emKm(78_300_000).emAnosDeCarro()).toBeCloseTo(89.4, 1)
  })

  it('mede a Lua em dias, porque em anos ela viraria "quase nada"', () => {
    expect(Distancia.emKm(384_400).emDiasDeCarro()).toBeCloseTo(160.2, 1)
  })

  it('diz o número do jeito que se fala em voz alta', () => {
    expect(Distancia.emKm(78_300_000).emPalavras()).toBe('78 milhões de quilômetros')
    expect(Distancia.emKm(4_347_000_000).emPalavras()).toBe('4 bilhões de quilômetros')
    expect(Distancia.emKm(384_400).emPalavras()).toBe('384 mil quilômetros')
  })

  it('acerta o singular', () => {
    expect(Distancia.emKm(1_000_000).emPalavras()).toBe('1 milhão de quilômetros')
  })

  it('recusa distância negativa', () => {
    expect(() => Distancia.emKm(-1)).toThrow()
  })
})

describe('Duracao', () => {
  it('recusa tempo negativo ou não-numérico', () => {
    expect(() => Duracao.deSegundos(-1)).toThrow()
    expect(() => Duracao.deSegundos(Number.NaN)).toThrow()
  })

  it('converte milissegundos do requestAnimationFrame em segundos', () => {
    expect(Duracao.deMilissegundos(16.7).segundos).toBeCloseTo(0.0167)
  })
})

describe('Posicao', () => {
  it('anda na direção da velocidade pelo tempo dado', () => {
    const depois = new Posicao(0, 0).deslocada(new Velocidade(10, -20), Duracao.deSegundos(2))
    expect(depois.x).toBe(20)
    expect(depois.y).toBe(-40)
  })

  it('não é alterada ao ser deslocada', () => {
    const antes = new Posicao(3, 4)
    antes.deslocada(new Velocidade(100, 100), Duracao.deSegundos(1))
    expect([antes.x, antes.y]).toEqual([3, 4])
  })

  it('mede distância entre dois pontos', () => {
    expect(new Posicao(0, 0).distanciaAte(new Posicao(3, 4))).toBe(5)
  })
})

describe('Velocidade', () => {
  it('limita o módulo sem torcer a direção', () => {
    const limitada = new Velocidade(300, 400).limitada(50) // módulo 500
    expect(limitada.modulo).toBeCloseTo(50)
    expect(limitada.dx / limitada.dy).toBeCloseTo(300 / 400)
  })

  it('deixa quieta a velocidade que já está dentro do limite', () => {
    const devagar = new Velocidade(3, 4)
    expect(devagar.limitada(100)).toBe(devagar)
  })
})

describe('Direcao', () => {
  it('empurra para cima quando aponta para cima', () => {
    const empurrao = Direcao.PARA_CIMA.empurrao(100)
    expect(empurrao.dx).toBeCloseTo(0)
    expect(empurrao.dy).toBeCloseTo(-100) // y cresce pra baixo na tela
  })

  it('meia volta inverte o empurrão', () => {
    const empurrao = Direcao.PARA_CIMA.girada(Math.PI).empurrao(100)
    expect(empurrao.dy).toBeCloseTo(100)
  })
})
