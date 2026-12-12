import type { Request, Response, NextFunction, RequestHandler } from "express";
import { ApiError } from "../utils/apiError.js";

export type ValidationFn<T = unknown> = (
  value: T,
) => string | string[] | null | undefined;

type RequestSource = "body" | "params" | "query";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function createRequestValidator<T = unknown>(
  source: RequestSource,
  validator: ValidationFn<T>,
): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const errors = validator(req[source] as T);

    if (errors) {
      const errorList = Array.isArray(errors) ? errors : [errors];
      if (errorList.length > 0) {
        next(ApiError.badRequest("Validation failed", errorList));
        return;
      }
    }

    next();
  };
}

/**
 * Middleware factory to validate request body
 */
export const validateBody = <T = unknown>(
  validator: ValidationFn<T>,
): RequestHandler => createRequestValidator("body", validator);

/**
 * Middleware factory to validate route params
 */
export const validateParams = <T = unknown>(
  validator: ValidationFn<T>,
): RequestHandler => createRequestValidator("params", validator);

/**
 * Middleware factory to validate query params
 */
export const validateQuery = <T = unknown>(
  validator: ValidationFn<T>,
): RequestHandler => createRequestValidator("query", validator);

/**
 * Middleware factory to ensure a route param is a valid UUID
 */
export const validateUuidParam = (paramName = "id"): RequestHandler =>
  validateParams<Record<string, string | undefined>>((params) => {
    const value = params[paramName];
    if (!value || !UUID_REGEX.test(value)) {
      return `Invalid ${paramName}: must be a valid UUID`;
    }
    return null;
  });
