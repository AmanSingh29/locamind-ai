import type { Request, Response } from "express";
import {
  clearConversations,
  createConversation,
  deleteConversation,
  getConversationById,
  listConversations,
  renameConversation,
  sendConversationMessage,
  toggleArchiveConversation,
  toggleFavoriteConversation,
  updateConversation,
  type ListConversationsQuery,
} from "../services/conversation.service.js";
import { ApiError } from "../utils/apiError.js";
import { sendCreated, sendSuccess } from "../utils/apiResponse.js";

function requireUserId(req: Request): string {
  if (!req.userId) {
    throw ApiError.unauthorized("Authentication required");
  }
  return req.userId;
}

function parseOptionalBoolean(value: unknown): boolean | undefined {
  if (typeof value === "boolean") return value;
  if (typeof value !== "string") return undefined;
  const normalized = value.trim().toLowerCase();
  if (normalized === "true") return true;
  if (normalized === "false") return false;
  return undefined;
}

function parsePositiveInt(value: unknown): number | undefined {
  if (typeof value !== "string" || !value.trim()) return undefined;
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed) || parsed < 1) return undefined;
  return parsed;
}

/**
 * POST /api/v1/conversations
 */
export async function createConversationHandler(
  req: Request,
  res: Response,
): Promise<Response> {
  const userId = requireUserId(req);
  const { title, isFavorite, model, initialMessage } = (req.body ?? {}) as {
    title?: string;
    isFavorite?: boolean;
    model?: string;
    initialMessage?: string;
  };

  const conversation = await createConversation(userId, {
    title,
    isFavorite,
    model,
    initialMessage,
  });

  return sendCreated(res, conversation, "Conversation created successfully");
}

/**
 * GET /api/v1/conversations
 */
export async function listConversationsHandler(
  req: Request,
  res: Response,
): Promise<Response> {
  const userId = requireUserId(req);

  const page = parsePositiveInt(req.query["page"]);
  const limit = parsePositiveInt(req.query["limit"]);
  const isFavorite = parseOptionalBoolean(
    req.query["isFavorite"] ?? req.query["favorite"],
  );
  const isArchived = parseOptionalBoolean(
    req.query["isArchived"] ?? req.query["archived"],
  );
  const search =
    typeof req.query["search"] === "string" ? req.query["search"] : undefined;

  const rawSortBy = req.query["sortBy"];
  const sortBy: ListConversationsQuery["sortBy"] =
    rawSortBy === "createdAt" ||
    rawSortBy === "updatedAt" ||
    rawSortBy === "lastMessageAt"
      ? rawSortBy
      : undefined;

  const rawSortOrder = req.query["sortOrder"];
  const sortOrder: ListConversationsQuery["sortOrder"] =
    rawSortOrder === "asc" || rawSortOrder === "desc" ? rawSortOrder : undefined;

  const result = await listConversations(userId, {
    page,
    limit,
    isFavorite,
    isArchived: isArchived ?? false,
    search,
    sortBy,
    sortOrder,
  });

  return sendSuccess(res, result, "Conversations fetched successfully");
}

/**
 * GET /api/v1/conversations/:id
 */
export async function getConversationHandler(
  req: Request,
  res: Response,
): Promise<Response> {
  const userId = requireUserId(req);
  const conversationId = req.params["id"] as string;

  const conversation = await getConversationById(userId, conversationId);

  return sendSuccess(res, conversation, "Conversation fetched successfully");
}

/**
 * PATCH /api/v1/conversations/:id
 */
export async function updateConversationHandler(
  req: Request,
  res: Response,
): Promise<Response> {
  const userId = requireUserId(req);
  const conversationId = req.params["id"] as string;
  const { title, isFavorite, isArchived, model } = (req.body ?? {}) as {
    title?: string;
    isFavorite?: boolean;
    isArchived?: boolean;
    model?: string | null;
  };

  const conversation = await updateConversation(userId, conversationId, {
    title,
    isFavorite,
    isArchived,
    model,
  });

  return sendSuccess(res, conversation, "Conversation updated successfully");
}

/**
 * PATCH /api/v1/conversations/:id/title
 */
export async function renameConversationHandler(
  req: Request,
  res: Response,
): Promise<Response> {
  const userId = requireUserId(req);
  const conversationId = req.params["id"] as string;
  const { title } = req.body as { title: string };

  const conversation = await renameConversation(userId, conversationId, title);

  return sendSuccess(res, conversation, "Conversation renamed successfully");
}

/**
 * PATCH /api/v1/conversations/:id/favorite
 */
export async function toggleFavoriteHandler(
  req: Request,
  res: Response,
): Promise<Response> {
  const userId = requireUserId(req);
  const conversationId = req.params["id"] as string;
  const { isFavorite } = (req.body ?? {}) as { isFavorite?: boolean };

  const conversation = await toggleFavoriteConversation(
    userId,
    conversationId,
    isFavorite,
  );

  const message = conversation.isFavorite
    ? "Conversation marked as favorite"
    : "Conversation removed from favorites";

  return sendSuccess(res, conversation, message);
}

/**
 * PATCH /api/v1/conversations/:id/archive
 */
export async function toggleArchiveHandler(
  req: Request,
  res: Response,
): Promise<Response> {
  const userId = requireUserId(req);
  const conversationId = req.params["id"] as string;
  const { isArchived } = (req.body ?? {}) as { isArchived?: boolean };

  const conversation = await toggleArchiveConversation(
    userId,
    conversationId,
    isArchived,
  );

  const message = conversation.isArchived
    ? "Conversation archived"
    : "Conversation unarchived";

  return sendSuccess(res, conversation, message);
}

/**
 * DELETE /api/v1/conversations/:id
 */
export async function deleteConversationHandler(
  req: Request,
  res: Response,
): Promise<Response> {
  const userId = requireUserId(req);
  const conversationId = req.params["id"] as string;

  const result = await deleteConversation(userId, conversationId);

  return sendSuccess(res, result, "Conversation deleted successfully");
}

/**
 * DELETE /api/v1/conversations
 */
export async function clearConversationsHandler(
  req: Request,
  res: Response,
): Promise<Response> {
  const userId = requireUserId(req);
  const keepFavorites = parseOptionalBoolean(req.query["keepFavorites"]);

  const result = await clearConversations(userId, { keepFavorites });

  return sendSuccess(res, result, "Conversations cleared successfully");
}

/**
 * POST /api/v1/conversations/:id/messages
 */
export async function sendConversationMessageHandler(
  req: Request,
  res: Response,
): Promise<Response> {
  const userId = requireUserId(req);
  const conversationId = req.params["id"] as string;
  const { message } = req.body as { message: string };

  const result = await sendConversationMessage(
    userId,
    conversationId,
    message,
  );

  return sendCreated(res, result, "Message sent and AI response generated");
}
