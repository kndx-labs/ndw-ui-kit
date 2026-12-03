const WEBHOOK_TIMEOUT_MS = 10_000;

/**
 * Post plain text to an incoming webhook. Never throws: a failed or timed-out request is only logged.
 */
export const postWebhookText = async (webhookUrl: string, text: string): Promise<void> => {
  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({text}),
      signal: AbortSignal.timeout(WEBHOOK_TIMEOUT_MS),
    });

    if (!response.ok) {
      console.error(`\n❌ Failed to send notification (HTTP ${response.status}).`);

      return;
    }

    process.stdout.write('\n📤 Notification sent.\n');
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);

    console.error(`\n❌ Failed to send notification: ${message}`);
  }
};
