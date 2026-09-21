export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { registerNotificationHandlers } = await import("@/modules/notifications/handlers");
    registerNotificationHandlers();
  }
}
