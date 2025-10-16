const DEFAULT_BACKEND_BASE_URL = 'http://localhost:3000';

const normalizeBaseUrl = (value) => {
  if (!value) return DEFAULT_BACKEND_BASE_URL;
  return value.endsWith('/') ? value.slice(0, -1) : value;
};

export async function onRequest(context) {
  const { request, env } = context;

  if (request.method !== 'POST') {
    return new Response(
      JSON.stringify({ success: false, message: 'Method not allowed' }),
      {
        status: 405,
        headers: { 'Content-Type': 'application/json' },
      },
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file');

    if (!file) {
      return new Response(
        JSON.stringify({ success: false, message: 'No file uploaded.' }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        },
      );
    }

    const backendBaseUrl = normalizeBaseUrl(
      env?.BACKEND_API_BASE_URL || env?.API_BASE_URL,
    );

    const backendResponse = await fetch(`${backendBaseUrl}/upload/excel`, {
      method: 'POST',
      body: formData,
    });

    const headers = new Headers(backendResponse.headers);
    if (!headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }

    return new Response(await backendResponse.text(), {
      status: backendResponse.status,
      headers,
    });
  } catch (error) {
    console.error('Upload proxy error:', error);
    return new Response(
      JSON.stringify({
        success: false,
        message: 'Failed to proxy upload to backend.',
        error: error instanceof Error ? error.message : 'Unknown error',
      }),
      {
        status: 502,
        headers: { 'Content-Type': 'application/json' },
      },
    );
  }
}
