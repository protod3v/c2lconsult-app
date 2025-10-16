const DEFAULT_BACKEND_BASE_URL = 'http://localhost:3000';

const normalizeBaseUrl = (value) => {
  if (!value) return DEFAULT_BACKEND_BASE_URL;
  return value.endsWith('/') ? value.slice(0, -1) : value;
};

export async function onRequest(context) {
  const { env } = context;

  const backendBaseUrl = normalizeBaseUrl(
    env?.BACKEND_API_BASE_URL || env?.API_BASE_URL,
  );
  const endpoint = `${backendBaseUrl}/stats/dashboard`;

  try {
    const response = await fetch(endpoint);
    const headers = new Headers(response.headers);
    if (!headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }

    return new Response(await response.text(), {
      status: response.status,
      headers,
    });
  } catch (error) {
    console.error('Dashboard stats proxy error:', error);
    return new Response(
      JSON.stringify({
        success: false,
        message: 'Failed to fetch dashboard stats',
        error: error instanceof Error ? error.message : 'Unknown error',
      }),
      {
        status: 502,
        headers: { 'Content-Type': 'application/json' },
      },
    );
  }
}
