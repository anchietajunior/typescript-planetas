import { describe, expect, it } from 'vitest'
import {
  DesenhoEmMemoria,
  NarracaoEmMemoria,
  ProgressoEmMemoria,
  RelogioFalso,
} from '../src/adaptadores/em-memoria'
import { Roteiro } from '../src/adaptadores/roteiro'
import { ACELERAR, CUMPRIMENTAR, type Comando } from '../src/aplicacao/portas/comandos'
import { Jogo } from '../src/aplicacao/jogo'
import { Astro, Orbita, type DadosDeAstro } from '../src/dominio/astro'
import type { EventoDeDominio } from '../src/dominio/eventos'
import { Expedicao } from '../src/dominio/expedicao'
import { Nave, REGRAS_DE_VOO } from '../src/dominio/nave'
import { Passaporte } from '../src/dominio/passaporte'
import { Distancia, Duracao, Posicao } from '../src/dominio/valores'

const FALAS = ['Sou o Sol!', 'Sou de gás!', 'Minha luz demora oito minutos!']
const QUADRO = Duracao.deSegundos(1 / 60)
const PARABENS = 'PARABÉNS! Você conheceu tudo!'

/** Os eventos agora são de vários tipos; aqui a gente pesca só as falas. */
const falasDe = (eventos: readonly EventoDeDominio[]): string[] =>
  eventos.flatMap((evento) => (evento.tipo === 'astro-cumprimentou' ? [evento.fala] : []))

const tiposDe = (eventos: readonly EventoDeDominio[]): string[] =>
  eventos.map((evento) => evento.tipo)

function umAstro(ajustes: Partial<DadosDeAstro> = {}): Astro {
  return new Astro({
    nome: 'Sol',
    tipo: 'estrela',
    orbita: Orbita.PARADA,
    raio: 90,
    raioDeConversa: 130, // dá pra conversar a até 220 do centro
    distanciaDaTerra: Distancia.emKm(149_600_000),
    falas: FALAS,
    ...ajustes,
  })
}

/** Com um astro de raio 90 e órbita parada, a bolha do sistema tem raio 490. */
const RAIO_DA_BOLHA = 90 + 400

describe('Expedicao — a regra de quem pode conversar', () => {
  it('não deixa conversar de longe, mesmo pedindo direto ao agregado', () => {
    const sol = umAstro()
    const expedicao = new Expedicao(Nave.parada(new Posicao(0, 5000)), [sol])

    expedicao.conversarCom(sol)

    expect(expedicao.drenarEventos()).toHaveLength(0)
  })

  it('deixa conversar de perto', () => {
    const sol = umAstro()
    const expedicao = new Expedicao(Nave.parada(new Posicao(0, 200)), [sol])

    expedicao.conversarCom(sol)

    expect(falasDe(expedicao.drenarEventos())).toEqual([FALAS[0]])
  })

  it('só oferece conversa com quem está ao alcance', () => {
    const sol = umAstro()
    expect(new Expedicao(Nave.parada(new Posicao(0, 219)), [sol]).astroAoAlcance()).toBe(sol)
    expect(new Expedicao(Nave.parada(new Posicao(0, 221)), [sol]).astroAoAlcance()).toBeNull()
  })

  it('escolhe o astro mais próximo quando dois estão ao alcance', () => {
    const perto = umAstro({
      nome: 'Lua',
      tipo: 'satelite',
      orbita: Orbita.circular(120, 10),
      raio: 30,
      raioDeConversa: 100,
    })
    const longe = umAstro()
    const expedicao = new Expedicao(Nave.parada(new Posicao(120, 0)), [longe, perto])

    expect(expedicao.astroAoAlcance()).toBe(perto)
  })

  it('roda as falas para o astro não repetir a mesma coisa', () => {
    const sol = umAstro()
    const expedicao = new Expedicao(Nave.parada(new Posicao(0, 200)), [sol])

    expedicao.cumprimentar()
    expedicao.cumprimentar()
    expedicao.cumprimentar()

    expect(falasDe(expedicao.drenarEventos())).toEqual(FALAS)
  })

  it('esvazia a fila ao drenar os eventos', () => {
    const sol = umAstro()
    const expedicao = new Expedicao(Nave.parada(new Posicao(0, 200)), [sol])

    expedicao.cumprimentar()

    expect(expedicao.drenarEventos().length).toBeGreaterThan(0)
    expect(expedicao.drenarEventos()).toHaveLength(0)
  })
})

describe('Expedicao — o passaporte', () => {
  const doisAstros = () => [
    umAstro(),
    umAstro({ nome: 'Marte', tipo: 'planeta', orbita: Orbita.circular(300, 99), raio: 12 }),
  ]

  it('carimba na primeira conversa e não carimba de novo', () => {
    const expedicao = new Expedicao(Nave.parada(new Posicao(0, 200)), doisAstros())
    const perto = expedicao.astroAoAlcance()
    if (!perto) throw new Error('devia estar ao alcance')

    expedicao.conversarCom(perto)
    expect(tiposDe(expedicao.drenarEventos())).toEqual(['astro-cumprimentou', 'astro-carimbado'])

    expedicao.conversarCom(perto)
    expect(tiposDe(expedicao.drenarEventos())).toEqual(['astro-cumprimentou'])
  })

  it('anuncia o fim da expedição quando o último selo entra', () => {
    const sol = umAstro()
    const expedicao = new Expedicao(Nave.parada(new Posicao(0, 200)), [sol])

    expedicao.cumprimentar()

    expect(tiposDe(expedicao.drenarEventos())).toEqual([
      'astro-cumprimentou',
      'astro-carimbado',
      'expedicao-completa',
    ])
  })

  it('retoma o passaporte de ontem sem carimbar de novo', () => {
    const sol = umAstro()
    const expedicao = new Expedicao(Nave.parada(new Posicao(0, 200)), [sol], new Passaporte(['Sol']))

    expect(expedicao.estado().astros[0]?.visitado).toBe(true)

    expedicao.cumprimentar()
    expect(tiposDe(expedicao.drenarEventos())).toEqual(['astro-cumprimentou'])
  })

  /**
   * Se você tirar um astro do astros.json depois de ele já ter sido visitado,
   * o selo velho continua salvo. A conta tem que ignorar esse selo — senão o
   * passaporte nunca mais fecha e a festa nunca acontece.
   */
  it('ignora selo de astro que saiu do catálogo', () => {
    const sol = umAstro()
    const expedicao = new Expedicao(
      Nave.parada(new Posicao(0, 200)),
      [sol],
      new Passaporte(['Sol', 'Plutão']),
    )

    expect(expedicao.estado().astros).toHaveLength(1)
    expect(expedicao.estado().astros[0]?.visitado).toBe(true)
  })
})

/**
 * A criança segura a seta, se distrai, e dez segundos depois está num vazio
 * sem nenhum planeta à vista. Ela não vai saber dar meia volta — vai largar
 * o jogo. A bolha invisível existe pra isso.
 */
describe('Expedicao — a bolha que impede de se perder', () => {
  it('segura a nave dentro do sistema por mais que ela acelere pra fora', () => {
    const expedicao = new Expedicao(Nave.parada(new Posicao(0, 300)), [umAstro()])

    // Meia volta: agora ela aponta pra fora, de costas pro Sol.
    expedicao.virar('direita', Duracao.deSegundos(Math.PI / REGRAS_DE_VOO.giroPorSegundo))
    for (let i = 0; i < 600; i++) {
      expedicao.acelerar(QUADRO)
      expedicao.avancar(QUADRO)
    }

    const distancia = expedicao.estado().nave.posicao.distanciaAte(Posicao.ORIGEM)
    expect(distancia).toBeLessThanOrEqual(RAIO_DA_BOLHA + 0.001)
  })

  it('a bolha cresce junto com o sistema, sem ninguém configurar nada', () => {
    const comPlanetaLonge = new Expedicao(Nave.parada(Posicao.ORIGEM), [
      umAstro(),
      umAstro({ nome: 'Netuno', tipo: 'planeta', orbita: Orbita.circular(1800, 600), raio: 25 }),
    ])

    comPlanetaLonge.virar('direita', Duracao.deSegundos(Math.PI / REGRAS_DE_VOO.giroPorSegundo))
    for (let i = 0; i < 600; i++) {
      comPlanetaLonge.acelerar(QUADRO)
      comPlanetaLonge.avancar(QUADRO)
    }

    const distancia = comPlanetaLonge.estado().nave.posicao.distanciaAte(Posicao.ORIGEM)
    expect(distancia).toBeGreaterThan(RAIO_DA_BOLHA)
    expect(distancia).toBeLessThanOrEqual(1800 + 25 + 400 + 0.001)
  })
})

describe('Orbita', () => {
  it('leva o astro de volta ao ponto de partida depois de um período', () => {
    const orbita = Orbita.circular(200, 8)

    expect(orbita.posicaoEm(8).x).toBeCloseTo(orbita.posicaoEm(0).x)
    expect(orbita.posicaoEm(8).y).toBeCloseTo(orbita.posicaoEm(0).y)
    expect(orbita.posicaoEm(4).x).toBeCloseTo(-orbita.posicaoEm(0).x)
  })

  it('deixa o Sol parado no centro', () => {
    expect(Orbita.PARADA.posicaoEm(999).distanciaAte(Posicao.ORIGEM)).toBe(0)
  })

  /** A Lua não gira em volta do Sol: ela gira em volta da Terra, que gira. */
  it('faz a Lua acompanhar a Terra para onde a Terra for', () => {
    const terra = Orbita.circular(660, 137)
    const lua = Orbita.circular(90, 20, 0, terra)

    for (const instante of [0, 5, 33, 100, 411]) {
      expect(lua.posicaoEm(instante).distanciaAte(terra.posicaoEm(instante))).toBeCloseTo(90)
    }
  })
})

describe('Astro', () => {
  it('preenche a lacuna da distância na hora de falar', () => {
    const marte = umAstro({
      nome: 'Marte',
      distanciaDaTerra: Distancia.emKm(78_300_000),
      falas: ['De carro seriam {anosDeCarro} anos, ou {distancia}.'],
    })

    expect(marte.proximaFala()).toBe('De carro seriam 89 anos, ou 78 milhões de quilômetros.')
  })

  it('não quebra quando alguém esquece de escrever as falas', () => {
    expect(umAstro({ nome: 'Plutão', falas: [] }).proximaFala()).toBe('Oi! Eu sou Plutão.')
  })
})

/**
 * O TESTE QUE JUSTIFICA A ARQUITETURA INTEIRA.
 *
 * Uma expedição completa — entrada, física, regra de negócio, eventos,
 * narração e desenho — rodando sem browser, sem canvas, sem esperar áudio
 * e sem um único `setTimeout`. Se este teste está verde, as portas não são
 * decoração: são costuras de verdade.
 */
describe('Jogo rodando inteiro, sem browser', () => {
  function montarJogo(opcoes: {
    passos: readonly (readonly Comando[])[]
    de?: Posicao
    passaporte?: Passaporte
    progresso?: ProgressoEmMemoria
  }) {
    const narracao = new NarracaoEmMemoria()
    const desenho = new DesenhoEmMemoria()
    const relogio = new RelogioFalso()
    const progresso = opcoes.progresso ?? new ProgressoEmMemoria()

    const jogo = new Jogo({
      expedicao: new Expedicao(
        Nave.parada(opcoes.de ?? new Posicao(0, 200)),
        [umAstro()],
        opcoes.passaporte ?? new Passaporte(),
      ),
      comandos: new Roteiro(opcoes.passos),
      narracao,
      desenho,
      relogio,
      progresso,
      falaDaFesta: PARABENS,
    })

    return { jogo, narracao, desenho, relogio, progresso }
  }

  it('voa até o Sol, conversa com ele e narra a resposta', async () => {
    // A nave começa longe, apontada pra cima — e o Sol está bem acima dela.
    const { jogo, narracao, desenho, relogio } = montarJogo({
      de: new Posicao(0, 400),
      passos: [...Roteiro.repetir(ACELERAR, 110), [CUMPRIMENTAR], ...Roteiro.esperar(60)],
    })

    await jogo.iniciar()

    relogio.rodar(110)
    expect(narracao.textos, 'ainda não pediu pra conversar').toHaveLength(0)
    expect(desenho.ultimoEstado?.astros[0]?.aoAlcance, 'já devia estar ao alcance').toBe(true)

    relogio.rodar(1)
    expect(narracao.textos).toEqual([FALAS[0]])
    expect(narracao.falas[0]?.astro, 'a narração precisa saber QUEM falou').toBe('Sol')
    expect(desenho.ultimoPainel?.cartaz?.astro).toBe('Sol')

    relogio.rodar(60)
    expect(desenho.quadrosDesenhados).toBe(171)
  })

  it('tira o balãozinho da tela depois de alguns segundos', async () => {
    const { jogo, desenho, relogio } = montarJogo({
      passos: [[CUMPRIMENTAR], ...Roteiro.esperar(600)],
    })

    await jogo.iniciar()

    relogio.rodar(1)
    expect(desenho.ultimoPainel?.cartaz).not.toBeNull()

    relogio.rodar(60 * 6) // seis segundos de jogo
    expect(desenho.ultimoPainel?.cartaz).toBeNull()
  })

  it('grava o carimbo no mesmo instante em que ele conhece o astro', async () => {
    const { jogo, relogio, progresso } = montarJogo({ passos: [[CUMPRIMENTAR]] })

    await jogo.iniciar()
    relogio.rodar(1)

    expect(progresso.carregar()).toEqual(['Sol'])
    expect(progresso.gravacoes, 'uma gravação só, não uma por quadro').toBe(1)
  })

  it('não regrava nada quando ele conversa de novo com quem já conhece', async () => {
    const { jogo, relogio, progresso } = montarJogo({
      passos: [[CUMPRIMENTAR], ...Roteiro.esperar(30), [CUMPRIMENTAR], ...Roteiro.esperar(30)],
    })

    await jogo.iniciar()
    relogio.rodar(62)

    expect(progresso.gravacoes).toBe(1)
  })

  it('começa o dia seguinte com os selos do dia anterior', async () => {
    const { jogo, desenho, relogio } = montarJogo({
      passos: Roteiro.esperar(5),
      passaporte: new Passaporte(['Sol']),
    })

    await jogo.iniciar()
    relogio.rodar(1)

    expect(desenho.ultimoPainel?.festaHaSegundos, 'não refaz a festa de ontem').toBeNull()
    expect(desenho.ultimoEstado?.astros[0]?.visitado).toBe(true)
  })

  /**
   * O parabéns não pode entrar por cima da fala do último planeta — `falar`
   * interrompe o que está sendo dito, e seria justo o planeta que fechou a
   * coleção que ficaria pela metade.
   */
  it('espera o último astro terminar de falar antes de dar os parabéns', async () => {
    const { jogo, narracao, desenho, relogio } = montarJogo({
      passos: [[CUMPRIMENTAR], ...Roteiro.esperar(1200)],
    })

    await jogo.iniciar()

    relogio.rodar(1)
    expect(narracao.textos).toEqual([FALAS[0]])
    expect(desenho.ultimoPainel?.festaHaSegundos, 'o confete começa na hora').not.toBeNull()

    relogio.rodar(60 * 8)
    expect(narracao.textos, 'oito segundos ainda é cedo demais').toHaveLength(1)

    relogio.rodar(60 * 2)
    expect(narracao.textos[1]).toBe(PARABENS)
    expect(narracao.falas[1]?.astro, 'quem dá os parabéns é o Sol').toBe('Sol')
  })

  it('dá os parabéns uma vez só, não a cada quadro', async () => {
    const { jogo, narracao, relogio } = montarJogo({
      passos: [[CUMPRIMENTAR], ...Roteiro.esperar(2000)],
    })

    await jogo.iniciar()
    relogio.rodar(60 * 30)

    expect(narracao.textos.filter((texto) => texto === PARABENS)).toHaveLength(1)
  })
})
