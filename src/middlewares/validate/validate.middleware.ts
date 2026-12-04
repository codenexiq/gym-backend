import type { RequestHandler } from 'express';
import { type ZodType, z } from 'zod';

type Schemas = {
  body?: ZodType;
  params?: ZodType;
  query?: ZodType;
};

/** Validates and replaces req.body/params/query with parsed, typed data. */
export const validate = (schemas: Schemas): RequestHandler => {
  return (req, res, next) => {
    for (const key of ['body', 'params', 'query'] as const) {
      const schema = schemas[key];
      if (!schema) continue;
      const result = schema.safeParse(req[key]);
      if (!result.success) {
        res.status(400).json({
          error: 'Validation failed',
          details: z.flattenError(result.error).fieldErrors,
        });
        return;
      }
      if (key === 'query') {
        // In Express 5 `req.query` is a getter that re-parses the URL on every read, so
        // assigning to it is lost. Replace the property so handlers see the parsed values.
        Object.defineProperty(req, 'query', {
          value: result.data,
          configurable: true,
          enumerable: true,
          writable: true,
        });
      } else {
        req[key] = result.data;
      }
    }
    next();
  };
};
