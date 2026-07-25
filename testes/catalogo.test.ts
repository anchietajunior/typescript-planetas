import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { APARENCIAS, sistemaSolar } from '../src/adaptadores/catalogo'

/**
 * Estes testes não olham código: olham o CONTEÚDO.
 *
 * `conteudo/astros.json` é escrito à mão, e é o arquivo que mais vai ser
 * mexido daqui pra frente — toda vez que o Miguel pedir um astro novo. Um
 * acento errado numa lacuna, um "emTornoDe" apontando pra ninguém, um planeta
 * sem cor: nada disso quebra o build, só aparece como esquisitice na tela
 * ou como silêncio no meio da brincadeira. Aqui aparece em 3 milissegundos.
 */
describe('conteudo/astros.json', () => {
  const astros = sistemaSolar()

  const nomes = astros.map((astro) => astro.nome)

  /**
   * Fixar a lista inteira daria um teste que quebra toda vez que o Miguel
   * pedir um astro novo — e o arquivo foi feito justamente pra isso ser fácil.
   * Então aqui só se cobra o que não pode sumir; acrescentar é livre.
   */
  it('não deixa faltar o Sol, os oito planetas nem a Lua', () => {
    for (const obrigatorio of [
      'Sol',
      'Mercúrio',
      'Vênus',
      'Terra',
      'Lua',
      'Marte',
      'Júpiter',
      'Saturno',
      'Urano',
      'Netuno',
    ]) {
      expect(nomes, `sumiu ${obrigatorio} do catálogo`).toContain(obrigatorio)
    }
  })

  it('não repete nenhum astro', () => {
    expect(new Set(nomes).size).toBe(nomes.length)
  })

  it('começa pelo Sol, que é a âncora do sistema', () => {
    expect(nomes[0]).toBe('Sol')
  })

  it('dá uma aparência e uma voz para cada astro', () => {
    for (const astro of astros) {
      const aparencia = APARENCIAS[astro.nome]
      expect(aparencia, `${astro.nome} não tem bloco em "aparencia"`).toBeDefined()
      expect(aparencia?.cor, `${astro.nome} sem cor`).toMatch(/^#[0-9a-f]{6}$/i)
      expect(aparencia?.voz.altura).toBeGreaterThan(0)
    }
  })

  it('não deixa nenhuma lacuna por preencher nas falas', () => {
    for (const astro of astros) {
      // Seis rodadas cobrem o repertório de qualquer astro do arquivo.
      for (let vez = 0; vez < 6; vez++) {
        const fala = astro.proximaFala()
        expect(fala, `${astro.nome} deixou uma lacuna escrita errada`).not.toMatch(/\{[^}]*\}/)
      }
    }
  })

  it('mantém as falas curtas o bastante pra criança escutar até o fim', () => {
    for (const astro of astros) {
      for (let vez = 0; vez < 6; vez++) {
        const fala = astro.proximaFala()
        // Acima disso passa de ~15s narrados, que é onde o Chrome corta a fala
        // e onde uma criança de 6 anos já foi olhar outra coisa.
        expect(fala.length, `fala longa demais em ${astro.nome}: "${fala}"`).toBeLessThanOrEqual(200)
      }
    }
  })

  /**
   * Caminho de imagem errado não quebra nada em tempo de execução: o astro só
   * volta a ser um círculo pintado, calado. É o tipo de estrago que passa
   * despercebido até a criança perguntar cadê a foto do Saturno.
   */
  it('aponta para arquivos de imagem que existem de verdade', () => {
    for (const astro of astros) {
      const imagem = APARENCIAS[astro.nome]?.imagem
      expect(imagem, `${astro.nome} sem foto`).toBeDefined()
      expect(existsSync(`public${imagem}`), `${astro.nome}: não achei public${imagem}`).toBe(true)
    }
  })

  it('dá uma escala para cada foto, senão o astro sai do tamanho errado', () => {
    for (const astro of astros) {
      const escala = APARENCIAS[astro.nome]?.escala
      expect(escala, `${astro.nome} sem escala`).toBeGreaterThan(0)
    }
  })

  it('faz a Lua girar em volta da Terra, não do Sol', () => {
    const lua = astros.find((astro) => astro.nome === 'Lua')
    const terra = astros.find((astro) => astro.nome === 'Terra')
    if (!lua || !terra) throw new Error('Lua ou Terra sumiram do catálogo')

    for (const instante of [0, 13, 77, 240]) {
      const separacao = lua.posicaoEm(instante).distanciaAte(terra.posicaoEm(instante))
      expect(separacao, `no instante ${instante}`).toBeCloseTo(90)
    }
  })

  it('deixa os planetas na ordem certa a partir do Sol', () => {
    const ordemNoCeu = astros
      .filter((astro) => astro.tipo === 'planeta')
      .map((astro) => astro.raioOrbital)

    expect(ordemNoCeu).toEqual([...ordemNoCeu].sort((a, b) => a - b))
  })
})
