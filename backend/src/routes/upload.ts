import { Elysia, t } from 'elysia';
import sql from '../utils/db';
import type { RawIngest } from '../utils/db';

const normalizeBaseUrl = (value?: string) =>
  value ? value.replace(/\/$/, '') : undefined;

const pythonServiceBaseUrl =
  normalizeBaseUrl(process.env.PYTHON_SERVICE_URL) || 'http://localhost:8000';

export const uploadRoutes = new Elysia({ prefix: '/upload' })
  // Upload Excel file endpoint
  .post('/excel', async ({ body, set }) => {
    try {
      const formData = body;
      const file = formData.get('file');
      const filename = formData.get('filename') || (file ? file.name : 'unknown.xlsx');
      const sheetName = formData.get('sheetName') || 'Sheet1';

      if (!file || !(file instanceof File)) {
        set.status = 400;
        return {
          success: false,
          message: 'No file provided'
        };
      }

      const bytes = await file.arrayBuffer();
      const fs = require('fs');
      const uploadDir = '../python/data/uploads';
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
      const fullPath = `${uploadDir}/${filename}`;
      fs.writeFileSync(fullPath, Buffer.from(bytes));

      // Store in database
      const result = await sql<RawIngest[]>`
        INSERT INTO raw_ingest (source_file, sheet_name, row_number, raw_data)
        VALUES (${filename}, ${sheetName}, 1, ${JSON.stringify({ filename, size: file.size, path: fullPath })})
        RETURNING *
      `;

      // Trigger Python processing
      try {
        const pythonFormData = new FormData();
        pythonFormData.append('file', new File([bytes], filename, { type: file.type }));

        const pythonResponse = await fetch(
          `${pythonServiceBaseUrl}/api/parse-excel`,
          {
            method: 'POST',
            body: pythonFormData,
          }
        );

        if (pythonResponse.ok) {
          const parseResult = await pythonResponse.json();
          console.log('Python parsing successful:', parseResult);

          // Mark as processed
          await sql`
            UPDATE raw_ingest
            SET processed = true, needs_review = ${parseResult.success ? false : true}
            WHERE ingest_id = ${result[0].ingest_id}
            RETURNING *
          `;

          // TODO: Further process parseResult to insert into sales, products, etc.
          // For now, store parsed data in raw_data for review
          await sql`
            UPDATE raw_ingest
            SET raw_data = ${JSON.stringify(parseResult)}
            WHERE ingest_id = ${result[0].ingest_id}
          `;
        } else {
          console.error('Python parsing failed:', pythonResponse.statusText);
          await sql`
            UPDATE raw_ingest
            SET needs_review = true, error_details = ${pythonResponse.statusText}
            WHERE ingest_id = ${result[0].ingest_id}
          `;
        }
      } catch (pythonError) {
        console.error('Error calling Python service:', pythonError);
        await sql`
          UPDATE raw_ingest
          SET needs_review = true, error_details = ${pythonError.message}
          WHERE ingest_id = ${result[0].ingest_id}
        `;
      }

      console.log('Excel file uploaded and processed:', {
        filename,
        sheetName,
        ingestId: result[0].ingest_id,
        fileSize: file.size
      });

      return {
        success: true,
        message: 'File uploaded and processed successfully',
        data: {
          ingestId: result[0].ingest_id,
          filename,
          sheetName,
          status: 'processing_complete'
        }
      };
    } catch (error) {
      console.error('Upload error:', error);
      set.status = 500;
      return {
        success: false,
        message: 'Failed to upload file',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }, {
    body: 'multipart/form-data'
  })

  // Get upload status
  .get('/status/:ingestId', async ({ params }) => {
    try {
      const { ingestId } = params;
      const result = await sql<RawIngest[]>`
        SELECT * FROM raw_ingest WHERE ingest_id = ${ingestId}
      `;

      if (result.length === 0) {
        return {
          success: false,
          message: 'Upload not found'
        };
      }

      return {
        success: true,
        data: result[0]
      };
    } catch (error) {
      console.error('Status check error:', error);
      return {
        success: false,
        message: 'Failed to check status',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }, {
    params: t.Object({
      ingestId: t.Numeric()
    })
  })

  // List all uploads
  .get('/list', async () => {
    try {
      const result = await sql<RawIngest[]>`
        SELECT 
          ingest_id,
          source_file,
          sheet_name,
          row_number,
          processed,
          needs_review,
          created_at
        FROM raw_ingest 
        ORDER BY created_at DESC
        LIMIT 100
      `;

      return {
        success: true,
        data: result
      };
    } catch (error) {
      console.error('List uploads error:', error);
      return {
        success: false,
        message: 'Failed to list uploads',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  })

  // Delete upload
  .delete('/:ingestId', async ({ params, set }) => {
    try {
      const { ingestId } = params;
      const result = await sql`
        DELETE FROM raw_ingest WHERE ingest_id = ${ingestId}
        RETURNING *
      `;

      if (result.length === 0) {
        set.status = 404;
        return {
          success: false,
          message: 'Upload not found'
        };
      }

      return {
        success: true,
        message: 'Upload deleted successfully',
        data: result[0]
      };
    } catch (error) {
      console.error('Delete error:', error);
      set.status = 500;
      return {
        success: false,
        message: 'Failed to delete upload',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }, {
    params: t.Object({
      ingestId: t.Numeric()
    })
  });
