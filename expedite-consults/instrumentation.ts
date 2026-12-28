export async function register() {
  if (
    process.env.NEXT_RUNTIME === 'nodejs' &&
    process.env.NEXT_PHASE !== 'phase-production-build' &&
    process.env.NODE_ENV !== 'test'
  ) {
    const { ensureAlertSchedulerStarted } = await import('./lib/veritaslens/alert-scheduler');
    ensureAlertSchedulerStarted();
  }
}
