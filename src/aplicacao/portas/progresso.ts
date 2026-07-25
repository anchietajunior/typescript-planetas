/**
 * PORTA DE SAÍDA. Onde os carimbos ficam guardados entre um dia e outro.
 *
 * É a porta mais simples do projeto e talvez a mais importante pro Miguel:
 * sem ela, todo dia ele recomeça do zero e nada do que ele fez ontem contou.
 *
 * Fala em nomes de astro, não em JSON, nem em chave de localStorage. Como
 * isso vira bytes é problema do adaptador.
 */
export interface PortaDeProgresso {
  carregar(): readonly string[]
  salvar(astrosVisitados: readonly string[]): void
}
