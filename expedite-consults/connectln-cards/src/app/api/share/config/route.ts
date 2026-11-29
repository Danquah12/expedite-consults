import { NextResponse } from "next/server";
import { getSocialConfig, saveSocialConfig } from "@/lib/storage";
import type { SocialChannelConfig } from "@/lib/types";

function maskSecret(val?: string): string {
  if (!val) return "";
  if (val.length <= 6) return "••••";
  return `${val.slice(0, 3)}••••${val.slice(-3)}`;
}

function serializeSocialConfig(cfg: SocialChannelConfig) {
  return {
    connectlnBaseUrl: cfg.connectlnBaseUrl,
    connectlnAutoPost: cfg.connectlnAutoPost,
    whatsappPhoneId: cfg.whatsappPhoneId ?? "",
    whatsappAccessToken: maskSecret(cfg.whatsappAccessToken),
    hasWhatsappToken: Boolean(cfg.whatsappAccessToken),
    whatsappDefaultPrefix: cfg.whatsappDefaultPrefix ?? "+1",
    facebookPageId: cfg.facebookPageId ?? "",
    facebookPageToken: maskSecret(cfg.facebookPageToken),
    hasFacebookToken: Boolean(cfg.facebookPageToken),
    instagramAccountId: cfg.instagramAccountId ?? "",
    instagramAccessToken: maskSecret(cfg.instagramAccessToken),
    hasInstagramToken: Boolean(cfg.instagramAccessToken),
    xBearerToken: maskSecret(cfg.xBearerToken),
    hasXToken: Boolean(cfg.xBearerToken),
    updatedAt: cfg.updatedAt,
  };
}

export async function GET() {
  try {
    const config = await getSocialConfig();
    return NextResponse.json({ config: serializeSocialConfig(config) });
  } catch (error) {
    console.error("Failed to read social config", error);
    return NextResponse.json(
      { error: "Unable to read social channel settings." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<SocialChannelConfig>;
    const saved = await saveSocialConfig({
      connectlnBaseUrl: body.connectlnBaseUrl,
      connectlnAutoPost: body.connectlnAutoPost,
      whatsappPhoneId: body.whatsappPhoneId,
      whatsappAccessToken: body.whatsappAccessToken,
      whatsappDefaultPrefix: body.whatsappDefaultPrefix,
      facebookPageId: body.facebookPageId,
      facebookPageToken: body.facebookPageToken,
      instagramAccountId: body.instagramAccountId,
      instagramAccessToken: body.instagramAccessToken,
      xBearerToken: body.xBearerToken,
    });

    return NextResponse.json({
      config: serializeSocialConfig(saved),
      message: "Social channel configuration saved.",
    });
  } catch (error) {
    console.error("Failed to save social config", error);
    return NextResponse.json(
      { error: "Unable to save social channel settings." },
      { status: 500 }
    );
  }
}
