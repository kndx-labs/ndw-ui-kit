/**
 * Post plain text to an incoming webhook.
 */
export const postSlackText = async (webhookUrl: string, text: string): Promise<boolean> => {
  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({text}),
    });

    if (!response.ok) {
      console.error(`\n❌ Failed to send notification (HTTP ${response.status}).`);

      return false;
    }

    process.stdout.write('\n📤 Notification sent.\n');

    return true;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);

    console.error(`\n❌ Failed to send notification: ${message}`);

    return false;
  }
};

/**
 * Post a failure summary to an incoming webhook (plain text payload).
 */
export const postToWebhook = async (
  webhookUrl: string | undefined,
  title: string,
  skipped: Array<{name: string; reason: string}>,
): Promise<void> => {
  if (!webhookUrl || skipped.length === 0) {
    return;
  }

  const text = [
    `⚠️ *${title}*`,
    `*${skipped.length}* file(s) skipped:`,
    ...skipped.map(({name, reason}) => `• \`${name}\` — ${reason}`),
  ].join('\n');

  await postSlackText(webhookUrl, text);
};
