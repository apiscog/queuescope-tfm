const apiUrl = import.meta.env.VITE_API_URL;

export async function getJson(
  path: string,
  missingMessage = "No s'ha trobat l'escenari",
): Promise<unknown> {
  if (!apiUrl) throw new Error("No s'ha configurat l'adreça de l'API");
  let response: Response;
  try {
    response = await fetch(`${apiUrl.replace(/\/$/, '')}${path}`);
  } catch {
    throw new Error(
      "No s'ha pogut contactar amb l'API. Comprova la connexió i torna-ho a provar.",
    );
  }
  if (!response.ok) {
    if (response.status === 404) throw new Error(missingMessage);
    throw new Error("No s'han pogut carregar les dades de l'API");
  }
  return (await response.json()) as unknown;
}

export async function postJson(path: string, body: unknown): Promise<unknown> {
  if (!apiUrl) throw new Error("No s'ha configurat l'adreça de l'API");
  let response: Response;
  try {
    response = await fetch(`${apiUrl.replace(/\/$/, '')}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error(
      "No s'ha pogut contactar amb l'API. Comprova la connexió i torna-ho a provar.",
    );
  }
  if (!response.ok) {
    if (response.status === 409)
      throw new Error('Ja existeix un escenari amb aquest identificador');
    if (response.status === 400)
      throw new Error(
        path === '/comparisons'
          ? 'Tria almenys dues polítiques diferents amb paràmetres vàlids'
          : 'Les dades de l’escenari no són vàlides',
      );
    throw new Error("No s'ha pogut desar o previsualitzar l'escenari");
  }
  return (await response.json()) as unknown;
}
