import { Elysia, t } from 'elysia';
import sql from '../utils/db';
import type { RawIngest, NormalizationSuggestion } from '../utils/db';

export const processRoutes = new Elysia({ prefix: '/process' })
  // Trigger processing of uploaded Excel data
  .post('/trigger/:ingestId', async ({ params, set }) => {
    try {
      const { ingestId } = params;

      // Check if the upload exists
      const uploadResult = await sql<RawIngest[]>`
        SELECT * FROM raw_ingest WHERE ingest_id = ${ingestId}
      `;

      if (uploadResult.length === 0) {
        set.status = 404;
        return {
          success: false,
          message: 'Upload not found'
        };
      }

      // TODO: In Phase 2, this will trigger Python processing
      // For now, we'll just mark it as processed
      const updateResult = await sql<RawIngest[]>`
        UPDATE raw_ingest 
        SET processed = true, needs_review = false
        WHERE ingest_id = ${ingestId}
        RETURNING *
      `;

      console.log('Processing triggered for upload:', {
        ingestId,
        filename: uploadResult[0].source_file,
        status: 'processing_started'
      });

      return {
        success: true,
        message: 'Processing started',
        data: {
          ingestId,
          status: 'processing_started',
          estimatedTime: '2-5 minutes' // Placeholder for Phase 2
        }
      };
    } catch (error) {
      console.error('Process trigger error:', error);
      set.status = 500;
      return {
        success: false,
        message: 'Failed to trigger processing',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }, {
    params: t.Object({
      ingestId: t.Numeric()
    })
  })

  // Get processing status
  .get('/status/:ingestId', async ({ params }) => {
    try {
      const { ingestId } = params;
      const result = await sql<RawIngest[]>`
        SELECT 
          ingest_id,
          source_file,
          sheet_name,
          processed,
          needs_review,
          created_at
        FROM raw_ingest 
        WHERE ingest_id = ${ingestId}
      `;

      if (result.length === 0) {
        return {
          success: false,
          message: 'Upload not found'
        };
      }

      const upload = result[0];
      let status = 'pending';
      if (upload.processed) {
        status = upload.needs_review ? 'needs_review' : 'completed';
      }

      return {
        success: true,
        data: {
          ...upload,
          status
        }
      };
    } catch (error) {
      console.error('Process status error:', error);
      return {
        success: false,
        message: 'Failed to get processing status',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }, {
    params: t.Object({
      ingestId: t.Numeric()
    })
  })

  // Get normalization suggestions that need review
  .get('/suggestions/review', async ({ query }) => {
    try {
      const { limit = 50, offset = 0 } = query;
      
      const result = await sql<NormalizationSuggestion[]>`
        SELECT 
          ns.*,
          ri.source_file,
          ri.sheet_name,
          ri.row_number
        FROM normalization_suggestions ns
        JOIN raw_ingest ri ON ns.raw_ingest_id = ri.ingest_id
        WHERE ns.approved IS NULL
        ORDER BY ns.confidence_score ASC, ns.created_at DESC
        LIMIT ${limit}
        OFFSET ${offset}
      `;

      const totalCount = await sql<{ count: number }[]>`
        SELECT COUNT(*) FROM normalization_suggestions WHERE approved IS NULL
      `;

      return {
        success: true,
        data: {
          suggestions: result,
          pagination: {
            total: totalCount[0].count,
            limit,
            offset
          }
        }
      };
    } catch (error) {
      console.error('Get suggestions error:', error);
      return {
        success: false,
        message: 'Failed to fetch suggestions',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }, {
    query: t.Object({
      limit: t.Optional(t.Numeric()),
      offset: t.Optional(t.Numeric())
    })
  })

  // Approve or reject a normalization suggestion
  .post('/suggestions/:suggestionId/review', async ({ params, body, set }) => {
    try {
      const { suggestionId } = params;
      const { approved, approvedBy } = body;

      // Check if suggestion exists
      const suggestionResult = await sql<NormalizationSuggestion[]>`
        SELECT * FROM normalization_suggestions WHERE suggestion_id = ${suggestionId}
      `;

      if (suggestionResult.length === 0) {
        set.status = 404;
        return {
          success: false,
          message: 'Suggestion not found'
        };
      }

      const updateResult = await sql<NormalizationSuggestion[]>`
        UPDATE normalization_suggestions 
        SET 
          approved = ${approved},
          approved_by = ${approvedBy},
          approved_at = NOW()
        WHERE suggestion_id = ${suggestionId}
        RETURNING *
      `;

      // TODO: In Phase 2, update the cache and potentially retrain models

      return {
        success: true,
        message: `Suggestion ${approved ? 'approved' : 'rejected'}`,
        data: updateResult[0]
      };
    } catch (error) {
      console.error('Review suggestion error:', error);
      set.status = 500;
      return {
        success: false,
        message: 'Failed to review suggestion',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }, {
    params: t.Object({
      suggestionId: t.Numeric()
    }),
    body: t.Object({
      approved: t.Boolean(),
      approvedBy: t.String()
    })
  })

  // Get processing statistics
  .get('/stats', async () => {
    try {
      const stats = await sql<{
        total_uploads: number;
        processed: number;
        needs_review: number;
        pending: number;
        total_suggestions: number;
        approved_suggestions: number;
        rejected_suggestions: number;
        pending_suggestions: number;
      }[]>`
        SELECT 
          (SELECT COUNT(*) FROM raw_ingest) as total_uploads,
          (SELECT COUNT(*) FROM raw_ingest WHERE processed = true) as processed,
          (SELECT COUNT(*) FROM raw_ingest WHERE needs_review = true) as needs_review,
          (SELECT COUNT(*) FROM raw_ingest WHERE processed = false) as pending,
          (SELECT COUNT(*) FROM normalization_suggestions) as total_suggestions,
          (SELECT COUNT(*) FROM normalization_suggestions WHERE approved = true) as approved_suggestions,
          (SELECT COUNT(*) FROM normalization_suggestions WHERE approved = false) as rejected_suggestions,
          (SELECT COUNT(*) FROM normalization_suggestions WHERE approved IS NULL) as pending_suggestions
      `;

      return {
        success: true,
        data: stats[0]
      };
    } catch (error) {
      console.error('Get process stats error:', error);
      return {
        success: false,
        message: 'Failed to fetch process statistics',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  });
