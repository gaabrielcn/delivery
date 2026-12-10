/** Leitura e escrita no navegador (localStorage) sem quebrar se o dado estiver corrompido. */
export function ler<T>(chave: string, padrao: T): T {
  try {
    const valor = localStorage.getItem(chave);
    return valor ? (JSON.parse(valor) as T) : padrao;
  } catch {
    return padrao;
  }
}

export function gravar(chave: string, valor: unknown): void {
  try {
    localStorage.setItem(chave, JSON.stringify(valor));
  } catch {
    // Navegador sem espaço ou em modo privado: segue sem salvar.
  }
}

export function apagar(chave: string): void {
  try {
    localStorage.removeItem(chave);
  } catch {
    // ignora
  }
}
