// Ayudas para subir fotos desde el gestor de fotos del editor de vehiculos.

// Achica una foto antes de subirla. Las fotos de un celular actual pesan 4 a 8 MB y con datos
// moviles tardan una eternidad; a 2000px de lado mayor y calidad 0.85 quedan en 300 a 600 KB
// y en el sitio se ven igual de bien.
// Si la foto ya es chica o el navegador no puede leerla (por ejemplo un HEIC en Chrome de escritorio),
// se devuelve tal cual y que la resuelva Cloudinary.
export async function shrinkImage(file: File, maxSide = 2000, quality = 0.85): Promise<File> {
  if (!file.type.startsWith("image/") || file.size < 600 * 1024) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, w, h);
    bitmap.close();
    const blob: Blob | null = await new Promise((res) => canvas.toBlob(res, "image/jpeg", quality));
    if (!blob || blob.size >= file.size) return file;
    // Se cambia la extension a .jpg porque el contenido ahora es JPEG aunque haya entrado un PNG.
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}

// Sube un formulario con XMLHttpRequest en vez de fetch porque fetch no avisa cuanto lleva subido.
// onProgress recibe de 0 a 1. Por ejemplo a mitad de una foto de 500 KB llega 0.5.
// Devuelve el json de la respuesta, o tira error si el servidor contesta 4xx o 5xx.
export function postWithProgress(url: string, body: FormData, onProgress: (p: number) => void): Promise<any> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(e.loaded / e.total);
    };
    xhr.onload = () => {
      let data: any = null;
      try {
        data = JSON.parse(xhr.responseText);
      } catch {}
      if (xhr.status >= 200 && xhr.status < 300) resolve(data);
      else reject(new Error(data?.msg || `HTTP ${xhr.status}`));
    };
    xhr.onerror = () => reject(new Error("Sin conexión"));
    xhr.send(body);
  });
}
