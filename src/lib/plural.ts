// Sem imports de servidor: usado também por componentes de cliente.
export function plural(n: number, singular: string, plural: string): string {
  return `${n} ${n === 1 ? singular : plural}`;
}
