import { zValidator } from "@hono/zod-validator";
import type { ZodType } from "zod";
import { z } from "zod";

/**
 * JSON body validator that returns a clear `{ error, fields }` response on
 * failure. Usage: app.post("/", jsonBody(schema), handler).
 */
export function jsonBody<T extends ZodType>(schema: T) {
  return zValidator("json", schema, (result, c) => {
    if (!result.success) {
      return c.json(
        {
          error: "validation_failed",
          message: "Please fix the highlighted fields.",
          fields: z.flattenError(result.error).fieldErrors,
        },
        400
      );
    }
    return undefined;
  });
}

/** Flatten a Zod error into `{ field: [messages] }`. */
export function fieldErrors(error: z.ZodError): Record<string, string[]> {
  return z.flattenError(error).fieldErrors as Record<string, string[]>;
}

/** Parse a positive integer route parameter, or return null. */
export function parseId(value: string | undefined): number | null {
  if (!value) return null;
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) return null;
  return id;
}
