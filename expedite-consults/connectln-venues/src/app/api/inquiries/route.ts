import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { readStore, withStoreLock } from "@/lib/storage";
import type { Inquiry } from "@/lib/types";

export async function GET() {
  try {
    const store = await readStore();
    return NextResponse.json({ inquiries: store.inquiries });
  } catch {
    return NextResponse.json({ error: "Failed to load inquiries" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<Inquiry>;
    if (!body.name?.trim() || !body.email?.trim() || !body.message?.trim()) {
      return NextResponse.json(
        { error: "Name, email, and message are required." },
        { status: 400 }
      );
    }

    const inquiry: Inquiry = {
      id: `INQ-${crypto.randomInt(10000, 99999)}`,
      type:
        body.type === "partner" || body.type === "vendor"
          ? body.type
          : "contact",
      name: body.name.trim(),
      email: body.email.trim(),
      phone: body.phone?.trim() || "",
      city: body.city?.trim() || "",
      propertyOrBrand: body.propertyOrBrand?.trim() || "",
      category: body.category?.trim() || "",
      message: body.message.trim(),
      createdAt: new Date().toISOString(),
    };

    await withStoreLock((store) => ({
      store: {
        ...store,
        inquiries: [inquiry, ...store.inquiries],
      },
      result: inquiry,
    }));

    return NextResponse.json(
      {
        message: "Thank you! Your ConnectLn Venues concierge request has been received.",
        inquiry,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to submit inquiry." },
      { status: 500 }
    );
  }
}
