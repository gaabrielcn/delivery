/**
 * Reduz a foto no próprio navegador antes de enviar (fotos de celular têm vários MB).
 * Resultado: no máximo 1000 px no lado maior, em WebP (ou JPEG se o navegador não gerar WebP).
 */
export async function compactarImagem(arquivo: File, ladoMaximo = 1000): Promise<Blob> {
  if (!arquivo.type.startsWith('image/')) {
    throw new Error('Escolha um arquivo de imagem (JPG, PNG ou WebP).');
  }
  const bitmap = await createImageBitmap(arquivo);
  const escala = Math.min(1, ladoMaximo / Math.max(bitmap.width, bitmap.height));
  const largura = Math.round(bitmap.width * escala);
  const altura = Math.round(bitmap.height * escala);
  const canvas = document.createElement('canvas');
  canvas.width = largura;
  canvas.height = altura;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Não foi possível preparar a imagem.');
  ctx.drawImage(bitmap, 0, 0, largura, altura);
  bitmap.close();

  const webp = await paraBlob(canvas, 'image/webp', 0.82);
  if (webp && webp.type === 'image/webp') return webp;
  const jpeg = await paraBlob(canvas, 'image/jpeg', 0.85);
  if (!jpeg) throw new Error('Não foi possível preparar a imagem.');
  return jpeg;
}

function paraBlob(canvas: HTMLCanvasElement, tipo: string, qualidade: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, tipo, qualidade));
}
