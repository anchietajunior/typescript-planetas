import { FALA_DA_FESTA, sistemaSolar } from './adaptadores/catalogo'
import { DesenhoEmCanvas } from './adaptadores/desenho-canvas'
import { NarracaoWebSpeech } from './adaptadores/narracao-web-speech'
import { ProgressoNoNavegador } from './adaptadores/progresso-localstorage'
import { RelogioDeAnimacao } from './adaptadores/relogio-raf'
import { Teclado } from './adaptadores/teclado'
import { Jogo } from './aplicacao/jogo'
import type { Astro } from './dominio/astro'
import { Expedicao } from './dominio/expedicao'
import { Nave } from './dominio/nave'
import { Passaporte } from './dominio/passaporte'
import { Posicao } from './dominio/valores'

/**
 * COMPOSITION ROOT.
 *
 * O único arquivo do projeto que conhece todas as peças ao mesmo tempo. É
 * aqui, e só aqui, que se decide que a narração sai por Web Speech, que o
 * desenho sai por canvas e que os astros vêm de um JSON. Trocar qualquer
 * adaptador é mexer numa linha deste arquivo — nada dentro de `dominio/`
 * toma conhecimento.
 */

async function comecarAExpedicao(): Promise<void> {
  const astros = sistemaSolar()
  const progresso = new ProgressoNoNavegador()

  const jogo = new Jogo({
    // O passaporte de ontem entra na expedição de hoje. É o que faz a
    // brincadeira continuar de um dia pro outro em vez de recomeçar do zero.
    expedicao: new Expedicao(
      Nave.parada(deOndeEleSai(astros)),
      astros,
      new Passaporte(progresso.carregar()),
    ),
    comandos: new Teclado(),
    narracao: await NarracaoWebSpeech.pronta(),
    desenho: new DesenhoEmCanvas(exigirElemento<HTMLCanvasElement>('tela')),
    relogio: new RelogioDeAnimacao(),
    progresso,
    falaDaFesta: FALA_DA_FESTA,
  })

  await jogo.iniciar()
}

/**
 * Ele começa ao lado de casa, olhando pra ela — perto o bastante pra ver a
 * Terra logo de cara, longe o bastante pra ter que acelerar um tiquinho e
 * descobrir sozinho que a seta faz alguma coisa.
 *
 * A posição sai do catálogo em vez de estar digitada aqui: se você mudar a
 * órbita da Terra no JSON, o ponto de partida acompanha.
 */
function deOndeEleSai(astros: readonly Astro[]): Posicao {
  const casa = astros.find((astro) => astro.nome === 'Terra')
  if (!casa) return new Posicao(0, 300)

  const terra = casa.posicaoEm(0)
  return new Posicao(terra.x, terra.y + casa.raio + 110)
}

function exigirElemento<T extends HTMLElement>(id: string): T {
  const elemento = document.getElementById(id)
  if (!elemento) throw new Error(`O index.html não tem o elemento #${id}`)
  return elemento as T
}

/**
 * A tela do foguete não é enfeite: o Chrome se recusa a falar antes de o
 * usuário interagir com a página. Sem esse clique, a primeira fala sumiria
 * sem erro nenhum no console.
 *
 * Aceita clique OU tecla porque uma criança de 6 anos vai tentar os dois.
 */
const inicio = exigirElemento('inicio')
let jaComecou = false

function destravar(): void {
  if (jaComecou) return
  jaComecou = true
  inicio.classList.add('escondido')
  comecarAExpedicao().catch((erro) => {
    console.error('A expedição não conseguiu decolar:', erro)
    inicio.classList.remove('escondido')
    jaComecou = false
  })
}

inicio.addEventListener('click', destravar)
window.addEventListener('keydown', destravar)
