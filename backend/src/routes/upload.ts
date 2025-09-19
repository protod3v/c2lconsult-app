import { Elysia, t } from 'elysia';
import sql from '../utils/db';
import type { RawIngest } from '../utils/db';

export const uploadRoutes = new Elysia({ prefix: '/upload' })
  // Upload Excel file endpoint
  .post('/excel', async ({ body, set }) => {
    try {
      const { file, filename, sheetName } = body;

      // For now, we'll just store the raw data
      // In Phase 2, this will trigger Python processing
      const result = await sql<RawIngest[]>`
        INSERT INTO raw_ingest (source_file, sheet_name, row_number, raw_data)
        VALUES (${filename}, ${sheetName}, 1, ${JSON.stringify(file)})
        RETURNING *
      `;

      // TODO: In Phase 2, trigger Python processing here
      console.log('Excel file uploaded, ready for Python processing:', {
        filename,
        sheetName,
        ingestId: result[0].ingest_id
      });

      return {
        success: true,
        message: 'File uploaded successfully',
        data: {
          ingestId: result[0].ingest_id,
          filename,
          sheetName,
          status: 'pending_processing'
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
    body: t.Object({
      file: t.Any(),
      filename: t.String(),
      sheetName: t.String()
    })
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
