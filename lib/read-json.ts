// Lee la respuesta de la API en las pantallas del admin. Se usa pegado al fetch:
// fetch("/api/branches").then(readJson).
// fetch no tira error cuando el servidor contesta 4xx o 5xx, por eso las pantallas mostraban el
// cartel de guardado aunque hubiera fallado. Aca si se tira, y lo agarra el catch de cada una.
// Si la sesion vencio (401) manda al login, porque desde esa pantalla ya no se puede hacer nada.
export async function readJson(response: Response) {
  if (response.status === 401) {
    // Va con recarga completa y no con el router de Next, para que tambien se borre de memoria
    // la sesion vieja que quedo cargada en el panel.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = "/admin/login";
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.msg || `HTTP ${response.status}`);
  return data;
}
