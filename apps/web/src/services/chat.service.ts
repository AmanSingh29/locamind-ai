import { apiClient } from "@/utils/apiClient";
import type { ChatApiResponse } from "@/types/chat";

export async function sendMessage(message: string): Promise<ChatApiResponse> {
  const result = await apiClient<ChatApiResponse["data"]>("/api/v1/chat", {
    method: "POST",
    body: { message },
  });

  return {
    success: result.success,
    data: result.data,
    message: result.message,
  };
}
