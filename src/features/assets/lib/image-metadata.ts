import sharp from "sharp";

const mimeTypesByFormat: Record<string, string> = {
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  heif: "image/avif",
};

export async function getValidatedImageMetadata(buffer: Buffer, declaredMimeType: string) {
  const image = sharp(buffer, { failOn: "error", limitInputPixels: 100_000_000 });
  const metadata = await image.metadata();
  await image.stats();
  const actualMimeType = metadata.format === "heif" && metadata.compression !== "av1"
    ? undefined
    : metadata.format ? mimeTypesByFormat[metadata.format] : undefined;

  if (!actualMimeType || actualMimeType !== declaredMimeType) {
    throw new Error("El contenido del archivo no coincide con un formato de imagen permitido.");
  }

  if (!metadata.width || !metadata.height) {
    throw new Error("No se pudieron leer las dimensiones de la imagen.");
  }

  return { mimeType: actualMimeType, width: metadata.width, height: metadata.height };
}
