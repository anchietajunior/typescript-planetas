/**
 * O caderninho de quem ele já conheceu.
 *
 * A invariante é uma só e é toda a razão desta classe existir: não se carimba
 * o mesmo astro duas vezes. Sem ela, apertar espaço vinte vezes em cima de
 * Marte encheria o passaporte de Martes e o jogo diria "acabou" sem ele ter
 * saído de casa.
 *
 * Não existe uma classe `Carimbo`: um carimbo não é nada além do nome do
 * astro, e uma classe que só embrulha uma string é cerimônia, não modelo.
 * No dia em que o carimbo guardar a data da visita, aí ela nasce.
 */
export class Passaporte {
  private readonly visitados: Set<string>

  constructor(jaVisitados: Iterable<string> = []) {
    this.visitados = new Set(jaVisitados)
  }

  /** Devolve se o carimbo é novo. Carimbar de novo não faz nada. */
  carimbar(astro: string): boolean {
    if (this.visitados.has(astro)) return false
    this.visitados.add(astro)
    return true
  }

  tem(astro: string): boolean {
    return this.visitados.has(astro)
  }

  lista(): readonly string[] {
    return [...this.visitados]
  }
}
