import dados from '../../conteudo/astros.json'
import { Astro, Orbita, type TipoDeAstro } from '../dominio/astro'
import { Distancia } from '../dominio/valores'

/**
 * Lê `conteudo/astros.json` e monta o sistema solar.
 *
 * A fronteira do jogo com um arquivo escrito à mão fica AQUI. Se o JSON tiver
 * um erro de digitação, quem reclama — com o nome do astro e o que consertar —
 * é este arquivo. O domínio recebe só Astros já válidos e nunca precisa
 * desconfiar do que chegou.
 *
 * Sem interface, de propósito: só existe uma fonte de astros, e uma "porta"
 * com uma implementação só não é uma costura, é uma indireção. No dia em que
 * o catálogo vier de um servidor ou de um editor de fases, extrair a interface
 * é renomear este arquivo e escrever cinco linhas — nada no domínio muda.
 */

type OrbitaJson = {
  raio: number
  periodo: number
  fase?: number
  emTornoDe?: string
}

type AstroJson = {
  tipo: string
  orbita: OrbitaJson | null
  raio: number
  raioDeConversa: number
  distanciaDaTerraKm: number
  falas: string[]
}

/** Como o astro aparece e como ele soa. Coisa de adaptador, não de domínio. */
export type Aparencia = {
  readonly cor: string
  readonly anel?: string
  /** Foto da NASA. Ausente = desenha o círculo de reserva. */
  readonly imagem?: string
  /** Quanto do quadro da foto o astro ocupa. Ver `_sobre_a_aparencia` no JSON. */
  readonly escala?: number
  readonly voz: { readonly altura: number; readonly ritmo: number }
}

const TIPOS: readonly string[] = ['estrela', 'planeta', 'planeta-anao', 'satelite']

const catalogo = dados.dominio as unknown as Record<string, AstroJson>

export const APARENCIAS = dados.aparencia as unknown as Record<string, Aparencia>

/** O que se ouve quando o passaporte fica completo. Conteúdo, não código. */
export const FALA_DA_FESTA: string = dados.festa

export function sistemaSolar(): Astro[] {
  const orbitasProntas = new Map<string, Orbita>()

  return Object.entries(catalogo).map(([nome, bruto]) => {
    const orbita = montarOrbita(nome, bruto.orbita, orbitasProntas)
    orbitasProntas.set(nome, orbita)

    return new Astro({
      nome,
      tipo: validarTipo(nome, bruto.tipo),
      orbita,
      raio: bruto.raio,
      raioDeConversa: bruto.raioDeConversa,
      distanciaDaTerra: Distancia.emKm(bruto.distanciaDaTerraKm),
      falas: bruto.falas,
    })
  })
}

function montarOrbita(
  nome: string,
  json: OrbitaJson | null,
  prontas: ReadonlyMap<string, Orbita>,
): Orbita {
  if (!json) return Orbita.PARADA
  if (!json.emTornoDe) return Orbita.circular(json.raio, json.periodo, json.fase ?? 0)

  const centro = prontas.get(json.emTornoDe)
  if (!centro) {
    throw new Error(
      `"${nome}" gira em torno de "${json.emTornoDe}", que não existe no astros.json ` +
        `(ou aparece depois dele — quem serve de centro precisa vir antes).`,
    )
  }
  return Orbita.circular(json.raio, json.periodo, json.fase ?? 0, centro)
}

function validarTipo(nome: string, tipo: string): TipoDeAstro {
  if (!TIPOS.includes(tipo)) {
    throw new Error(`"${nome}" está com tipo "${tipo}". Os tipos válidos são: ${TIPOS.join(', ')}.`)
  }
  return tipo as TipoDeAstro
}
