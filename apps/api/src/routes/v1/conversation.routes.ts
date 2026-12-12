import { Router } from "express";
import {
  clearConversationsHandler,
  createConversationHandler,
  deleteConversationHandler,
  getConversationHandler,
  listConversationsHandler,
  renameConversationHandler,
  sendConversationMessageHandler,
  toggleArchiveHandler,
  toggleFavoriteHandler,
  updateConversationHandler,
} from "../../controllers/conversation.controller.js";
import {
  authenticate,
  rateLimiter,
  validateBody,
  validateUuidParam,
} from "../../middlewares/index.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const router = Router();

const validateCreateConversation = (body: unknown): string[] | null => {
  if (body === undefined || body === null) return null;
  if (typeof body !== "object" || Array.isArray(body)) {
    return ["Request body must be a JSON object"];
  }

  const payload = body as Record<string, unknown>;
  const errors: string[] = [];

  if (payload["title"] !== undefined && typeof payload["title"] !== "string") {
    errors.push("title must be a string");
  }
  if (
    payload["isFavorite"] !== undefined &&
    typeof payload["isFavorite"] !== "boolean"
  ) {
    errors.push("isFavorite must be a boolean");
  }
  if (payload["model"] !== undefined && typeof payload["model"] !== "string") {
    errors.push("model must be a string");
  }
  if (
    payload["initialMessage"] !== undefined &&
    typeof payload["initialMessage"] !== "string"
  ) {
    errors.push("initialMessage must be a string");
  }

  return errors.length > 0 ? errors : null;
};

const validateUpdateConversation = (body: unknown): string[] | null => {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return ["Request body must be a JSON object"];
  }

  const payload = body as Record<string, unknown>;
  const errors: string[] = [];

  if (payload["title"] !== undefined) {
    if (typeof payload["title"] !== "string" || !payload["title"].trim()) {
      errors.push("title must be a non-empty string");
    }
  }
  if (
    payload["isFavorite"] !== undefined &&
    typeof payload["isFavorite"] !== "boolean"
  ) {
    errors.push("isFavorite must be a boolean");
  }
  if (
    payload["isArchived"] !== undefined &&
    typeof payload["isArchived"] !== "boolean"
  ) {
    errors.push("isArchived must be a boolean");
  }
  if (
    payload["model"] !== undefined &&
    payload["model"] !== null &&
    typeof payload["model"] !== "string"
  ) {
    errors.push("model must be a string or null");
  }

  if (
    payload["title"] === undefined &&
    payload["isFavorite"] === undefined &&
    payload["isArchived"] === undefined &&
    payload["model"] === undefined
  ) {
    errors.push(
      "At least one of title, isFavorite, isArchived, or model is required",
    );
  }

  return errors.length > 0 ? errors : null;
};

const validateRenamePayload = (body: unknown): string | null => {
  const payload = body as { title?: unknown } | undefined;
  if (!payload || typeof payload.title !== "string" || !payload.title.trim()) {
    return "Title is required and must be a non-empty string";
  }
  return null;
};

const validateBooleanFlag =
  (field: "isFavorite" | "isArchived") =>
  (body: unknown): string | null => {
    if (body === undefined || body === null) return null;
    if (typeof body !== "object" || Array.isArray(body)) {
      return "Request body must be a JSON object";
    }
    const value = (body as Record<string, unknown>)[field];
    if (value !== undefined && typeof value !== "boolean") {
      return `${field} must be a boolean`;
    }
    return null;
  };

const validateMessagePayload = (body: unknown): string | null => {
  const payload = body as { message?: unknown } | undefined;
  if (!payload || typeof payload.message !== "string" || !payload.message.trim()) {
    return "Message is required and must be a non-empty string";
  }
  return null;
};

const conversationMessageRateLimiter = rateLimiter({
  windowMs: 60 * 1000,
  max: 30,
  message:
    "Too many chat requests sent. Please wait a moment before trying again.",
});

// All conversation routes require an authenticated user
router.use(authenticate);

router.post(
  "/",
  validateBody(validateCreateConversation),
  asyncHandler(createConversationHandler),
);

router.get("/", asyncHandler(listConversationsHandler));

router.delete("/", asyncHandler(clearConversationsHandler));

router.get(
  "/:id",
  validateUuidParam("id"),
  asyncHandler(getConversationHandler),
);

router.patch(
  "/:id",
  validateUuidParam("id"),
  validateBody(validateUpdateConversation),
  asyncHandler(updateConversationHandler),
);

router.patch(
  "/:id/title",
  validateUuidParam("id"),
  validateBody(validateRenamePayload),
  asyncHandler(renameConversationHandler),
);

router.patch(
  "/:id/favorite",
  validateUuidParam("id"),
  validateBody(validateBooleanFlag("isFavorite")),
  asyncHandler(toggleFavoriteHandler),
);

router.patch(
  "/:id/archive",
  validateUuidParam("id"),
  validateBody(validateBooleanFlag("isArchived")),
  asyncHandler(toggleArchiveHandler),
);

router.delete(
  "/:id",
  validateUuidParam("id"),
  asyncHandler(deleteConversationHandler),
);

router.post(
  "/:id/messages",
  validateUuidParam("id"),
  conversationMessageRateLimiter,
  validateBody(validateMessagePayload),
  asyncHandler(sendConversationMessageHandler),
);

export default router;
