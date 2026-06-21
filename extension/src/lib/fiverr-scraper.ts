import type { FiverrConversation, FiverrMessage } from "../types";

export function detectFiverrUser(): string | null {
  const userMenu = document.querySelector('[data-testid="header-user-name"]');
  if (userMenu?.textContent) return userMenu.textContent.trim();

  const profileLink = document.querySelector('a[href*="/user/"]');
  if (profileLink) {
    const match = profileLink.getAttribute("href")?.match(/\/user\/([^/?]+)/);
    if (match) return match[1];
  }

  return null;
}

export function isInboxPage(): boolean {
  return window.location.pathname.includes("/inbox") ||
    window.location.pathname.includes("/messages");
}

export function scrapeConversations(): FiverrConversation[] {
  const conversations: FiverrConversation[] = [];

  const convElements = document.querySelectorAll(
    '[class*="conversation-list"] [class*="conversation-item"], ' +
    '[class*="inbox"] [class*="thread"], ' +
    '.inbox-thread, .conversation-row'
  );

  convElements.forEach((el, index) => {
    const usernameEl = el.querySelector('[class*="username"], [class*="user-name"], .username');
    const messageEl = el.querySelector('[class*="last-message"], [class*="preview"], .message-preview');
    const timeEl = el.querySelector('[class*="time"], [class*="date"], time');
    const badgeEl = el.querySelector('[class*="badge"], [class*="unread"], .unread-count');

    const username = usernameEl?.textContent?.trim() || `user_${index}`;
    const lastMessage = messageEl?.textContent?.trim() || "";
    const timeText = timeEl?.getAttribute("datetime") || timeEl?.textContent?.trim() || new Date().toISOString();
    const unread = parseInt(badgeEl?.textContent?.trim() || "0", 10);

    conversations.push({
      id: `fiverr_conv_${username}_${index}`,
      username,
      lastMessage,
      lastMessageAt: timeText,
      unreadCount: isNaN(unread) ? 0 : unread,
    });
  });

  return conversations;
}

export function scrapeMessages(conversationId: string): FiverrMessage[] {
  const messages: FiverrMessage[] = [];

  const msgElements = document.querySelectorAll(
    '[class*="message-row"], [class*="message-item"], ' +
    '[class*="chat-message"], .message-wrapper'
  );

  msgElements.forEach((el, index) => {
    const contentEl = el.querySelector('[class*="message-body"], [class*="message-text"], .message-content, p');
    const content = contentEl?.textContent?.trim() || "";
    if (!content) return;

    const isSent = el.classList.toString().includes("sent") ||
      el.classList.toString().includes("outgoing") ||
      el.classList.toString().includes("self") ||
      el.getAttribute("data-direction") === "sent";

    const timeEl = el.querySelector('time, [class*="time"], [class*="date"]');
    const createdAt = timeEl?.getAttribute("datetime") || new Date().toISOString();

    messages.push({
      id: `fiverr_msg_${conversationId}_${index}`,
      content,
      isFromClient: !isSent,
      createdAt,
      conversationId,
    });
  });

  return messages;
}
