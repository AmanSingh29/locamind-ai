import { prisma } from "../prisma/db.js";
import { ApiError } from "../utils/apiError.js";
import { generateAIResponse } from "./ai.service.js";
import type { Prisma } from "../generated/prisma/client.js";

const DEFAULT_TITLE = "New Chat";
const MAX_TITLE_LENGTH = 200;
const AUTO_TITLE_LENGTH = 60;

export interface CreateConversationInput {
  title?: string | undefined;
  isFavorite?: boolean | undefined;
  model?: string | undefined;
  initialMessage?: string | undefined;
}

export interface ListConversationsQuery {
  page?: number | undefined;
  limit?: number | undefined;
  isFavorite?: boolean | undefined;
  isArchived?: boolean | undefined;
  search?: string | undefined;
  sortBy?: "updatedAt" | "createdAt" | "lastMessageAt" | undefined;
  sortOrder?: "asc" | "desc" | undefined;
}

export interface UpdateConversationInput {
  title?: string | undefined;
  isFavorite?: boolean | undefined;
  isArchived?: boolean | undefined;
  model?: string | null | undefined;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

function normalizeTitle(title: string | undefined, fallback = DEFAULT_TITLE): string {
  const trimmed = title?.trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, MAX_TITLE_LENGTH);
}

function buildAutoTitle(message: string): string {
  const singleLine = message.trim().replace(/\s+/g, " ");
  if (singleLine.length <= AUTO_TITLE_LENGTH) {
    return singleLine;
  }
  return `${singleLine.slice(0, AUTO_TITLE_LENGTH - 3).trimEnd()}...`;
}

/**
 * Ensures the conversation exists and belongs to the given user
 */
async function findOwnedConversation(userId: string, conversationId: string) {
  const conversation = await prisma.conversation.findFirst({
    where: {
      id: conversationId,
      userId,
    },
  });

  if (!conversation) {
    throw ApiError.notFound("Conversation not found");
  }

  return conversation;
}

/**
 * Creates a new conversation (optionally seeded with an initial message)
 */
export async function createConversation(
  userId: string,
  input: CreateConversationInput = {},
) {
  const initialMessage = input.initialMessage?.trim();
  const title = input.title?.trim()
    ? normalizeTitle(input.title)
    : initialMessage
      ? buildAutoTitle(initialMessage)
      : DEFAULT_TITLE;

  const data: Prisma.ConversationCreateInput = {
    title,
    isFavorite: input.isFavorite ?? false,
    user: { connect: { id: userId } },
  };

  if (input.model !== undefined) {
    data.model = input.model.trim() || null;
  }

  if (initialMessage) {
    data.lastMessageAt = new Date();
    data.messages = {
      create: {
        role: "USER",
        content: initialMessage,
        ...(input.model ? { model: input.model.trim() } : {}),
      },
    };
  }

  return prisma.conversation.create({
    data,
    include: {
      _count: {
        select: { messages: true },
      },
    },
  });
}

/**
 * Returns paginated conversation history for a user with filtering and search
 */
export async function listConversations(
  userId: string,
  query: ListConversationsQuery = {},
) {
  const page = Math.max(1, query.page ?? 1);
  const limit = Math.min(100, Math.max(1, query.limit ?? 20));
  const skip = (page - 1) * limit;

  const where: Prisma.ConversationWhereInput = {
    userId,
  };

  if (query.isFavorite !== undefined) {
    where.isFavorite = query.isFavorite;
  }

  if (query.isArchived !== undefined) {
    where.isArchived = query.isArchived;
  }

  const trimmedSearch = query.search?.trim();
  if (trimmedSearch) {
    where.title = {
      contains: trimmedSearch,
      mode: "insensitive",
    };
  }

  const sortField = query.sortBy ?? "updatedAt";
  const sortOrder = query.sortOrder ?? "desc";

  const orderBy: Prisma.ConversationOrderByWithRelationInput[] =
    sortField === "lastMessageAt"
      ? [{ lastMessageAt: { sort: sortOrder, nulls: "last" } }, { updatedAt: sortOrder }]
      : [{ [sortField]: sortOrder }];

  const [conversations, total] = await Promise.all([
    prisma.conversation.findMany({
      where,
      orderBy,
      skip,
      take: limit,
      include: {
        _count: {
          select: { messages: true },
        },
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: {
            id: true,
            role: true,
            content: true,
            createdAt: true,
          },
        },
      },
    }),
    prisma.conversation.count({ where }),
  ]);

  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

  const pagination: PaginationMeta = {
    page,
    limit,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };

  return {
    conversations,
    pagination,
  };
}

/**
 * Fetches full details and ordered messages for a single conversation
 */
export async function getConversationById(
  userId: string,
  conversationId: string,
) {
  const conversation = await prisma.conversation.findFirst({
    where: {
      id: conversationId,
      userId,
    },
    include: {
      messages: {
        orderBy: { createdAt: "asc" },
      },
      _count: {
        select: { messages: true },
      },
    },
  });

  if (!conversation) {
    throw ApiError.notFound("Conversation not found");
  }

  return conversation;
}

/**
 * Updates conversation metadata (title, favorite, archive, model)
 */
export async function updateConversation(
  userId: string,
  conversationId: string,
  input: UpdateConversationInput,
) {
  await findOwnedConversation(userId, conversationId);

  const data: Prisma.ConversationUpdateInput = {};

  if (input.title !== undefined) {
    const trimmed = input.title.trim();
    if (!trimmed) {
      throw ApiError.badRequest("Title must be a non-empty string");
    }
    data.title = trimmed.slice(0, MAX_TITLE_LENGTH);
  }

  if (input.isFavorite !== undefined) {
    data.isFavorite = input.isFavorite;
  }

  if (input.isArchived !== undefined) {
    data.isArchived = input.isArchived;
  }

  if (input.model !== undefined) {
    data.model = input.model === null ? null : input.model.trim() || null;
  }

  if (Object.keys(data).length === 0) {
    throw ApiError.badRequest("At least one updatable field must be provided");
  }

  return prisma.conversation.update({
    where: { id: conversationId },
    data,
    include: {
      _count: {
        select: { messages: true },
      },
    },
  });
}

/**
 * Renames a conversation's title
 */
export async function renameConversation(
  userId: string,
  conversationId: string,
  title: string,
) {
  return updateConversation(userId, conversationId, { title });
}

/**
 * Sets or toggles favorite status on a conversation
 */
export async function toggleFavoriteConversation(
  userId: string,
  conversationId: string,
  isFavorite?: boolean,
) {
  const existing = await findOwnedConversation(userId, conversationId);
  const nextValue = isFavorite !== undefined ? isFavorite : !existing.isFavorite;

  return prisma.conversation.update({
    where: { id: conversationId },
    data: { isFavorite: nextValue },
    include: {
      _count: {
        select: { messages: true },
      },
    },
  });
}

/**
 * Sets or toggles archive status on a conversation
 */
export async function toggleArchiveConversation(
  userId: string,
  conversationId: string,
  isArchived?: boolean,
) {
  const existing = await findOwnedConversation(userId, conversationId);
  const nextValue = isArchived !== undefined ? isArchived : !existing.isArchived;

  return prisma.conversation.update({
    where: { id: conversationId },
    data: { isArchived: nextValue },
    include: {
      _count: {
        select: { messages: true },
      },
    },
  });
}

/**
 * Deletes a single conversation owned by the user
 */
export async function deleteConversation(
  userId: string,
  conversationId: string,
) {
  await findOwnedConversation(userId, conversationId);

  await prisma.conversation.delete({
    where: { id: conversationId },
  });

  return { id: conversationId };
}

/**
 * Bulk deletes conversations for a user (optionally preserving favorites)
 */
export async function clearConversations(
  userId: string,
  options: { keepFavorites?: boolean | undefined } = {},
) {
  const where: Prisma.ConversationWhereInput = { userId };

  if (options.keepFavorites) {
    where.isFavorite = false;
  }

  const result = await prisma.conversation.deleteMany({ where });

  return { deletedCount: result.count };
}

/**
 * Sends a message inside an existing conversation, calls the AI service,
 * persists both user and assistant messages, and updates conversation activity.
 */
export async function sendConversationMessage(
  userId: string,
  conversationId: string,
  message: string,
) {
  const existing = await findOwnedConversation(userId, conversationId);
  const trimmedMessage = message.trim();

  if (!trimmedMessage) {
    throw ApiError.badRequest("Message is required and must be a non-empty string");
  }

  const aiResult = await generateAIResponse(trimmedMessage);
  const now = new Date();

  const shouldAutoTitle = existing.title === DEFAULT_TITLE;
  const nextTitle = shouldAutoTitle ? buildAutoTitle(trimmedMessage) : existing.title;

  return prisma.$transaction(async (tx) => {
    const userMessage = await tx.message.create({
      data: {
        conversationId,
        role: "USER",
        content: trimmedMessage,
      },
    });

    const assistantMessage = await tx.message.create({
      data: {
        conversationId,
        role: "ASSISTANT",
        content: aiResult.response,
        model: aiResult.model,
      },
    });

    const conversation = await tx.conversation.update({
      where: { id: conversationId },
      data: {
        title: nextTitle,
        model: aiResult.model,
        lastMessageAt: now,
      },
      include: {
        _count: {
          select: { messages: true },
        },
      },
    });

    return {
      conversation,
      userMessage,
      assistantMessage,
    };
  });
}
