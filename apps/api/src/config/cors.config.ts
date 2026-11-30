import { CorsOptions } from '@nestjs/common/interfaces/external/cors-options.interface';

const PRODUCTION_FRONTEND = 'https://finance-app-gray-eta.vercel.app';

/** Deja solo protocolo + dominio + puerto, que es lo que envía el navegador. */
function toOrigin(url: string): string | null {
  try {
    return new URL(url.trim()).origin;
  } catch {
    return null;
  }
}

/** Solo los sitios de esta lista pueden leer respuestas de la API. */
export function buildCorsOptions(
  frontendUrl: string,
  isProduction: boolean,
): CorsOptions {
  const origins = [toOrigin(frontendUrl), PRODUCTION_FRONTEND];
  if (!isProduction) origins.push('http://localhost:3000');

  return {
    // Con una lista de textos, la comparación es exacta.
    origin: origins.filter((o): o is string => o !== null && o !== 'null'),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  };
}
