import { NextResponse } from "next/server";
import { sendTestEmail } from "@/lib/email-engine";
import {
  getEmailConfig,
  getSavedRecipients,
  saveEmailConfig,
} from "@/lib/storage";
import type { EmailConfig } from "@/lib/types";

function maskSecret(val: string): string {
  if (!val || !val.trim()) return "";
  return "••••••••";
}

function buildPublicConfig(config: EmailConfig) {
  return {
    provider: config.provider,
    fromName: config.fromName,
    fromEmail: config.fromEmail,
    replyTo: config.replyTo,
    smtpHost: config.smtpHost,
    smtpPort: config.smtpPort,
    smtpSecure: config.smtpSecure,
    smtpUser: config.smtpUser,
    smtpPass: maskSecret(config.smtpPass),
    resendApiKey: maskSecret(config.resendApiKey),
    sendgridApiKey: maskSecret(config.sendgridApiKey),
    publicBaseUrl: config.publicBaseUrl,
    hasSmtpPass: Boolean(config.smtpPass.trim()),
    hasResendKey: Boolean(config.resendApiKey.trim()),
    hasSendgridKey: Boolean(config.sendgridApiKey.trim()),
  };
}

export async function GET() {
  const [config, savedRecipients] = await Promise.all([
    getEmailConfig(),
    getSavedRecipients(),
  ]);

  return NextResponse.json({
    config: buildPublicConfig(config),
    savedRecipients,
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<EmailConfig> & {
      action?: "save" | "test";
      testEmail?: string;
    };

    const updated = await saveEmailConfig(body);

    if (body.action === "test") {
      if (!body.testEmail?.trim()) {
        return NextResponse.json(
          { error: "Please enter a recipient email address to send a test." },
          { status: 400 }
        );
      }

      const reqOrigin = new URL(request.url).origin;
      const log = await sendTestEmail({
        toEmail: body.testEmail.trim(),
        baseUrl: updated.publicBaseUrl || reqOrigin,
      });

      return NextResponse.json({
        ok: log.status !== "FAILED",
        config: buildPublicConfig(updated),
        log,
        ...(log.status === "FAILED"
          ? { error: log.error || "Test email failed." }
          : {}),
      });
    }

    return NextResponse.json({
      ok: true,
      config: buildPublicConfig(updated),
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to save email configuration.",
      },
      { status: 500 }
    );
  }
}
