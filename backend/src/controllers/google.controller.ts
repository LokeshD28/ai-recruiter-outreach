import type { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { prisma } from "../lib/prisma";
import { exchangeCode, getAuthUrl } from "../services/gmail.service";
import { serializeUser } from "../services/serializers";
import { BadRequestError } from "../utils/errors";
import { sendSuccess } from "../utils/apiResponse";

// Short-lived signed state ties the OAuth callback back to the requesting user
// and protects against CSRF on the redirect.
const STATE_TTL = "10m";

export async function getConnectUrl(req: Request, res: Response): Promise<void> {
  const state = jwt.sign({ userId: req.user!.id }, env.JWT_SECRET, {
    expiresIn: STATE_TTL,
  });
  const url = getAuthUrl(state);
  sendSuccess(res, { url });
}

/** OAuth2 redirect target. Browser hits this directly, so we redirect back to the app. */
export async function callback(req: Request, res: Response): Promise<void> {
  const { code, state, error } = req.query as Record<string, string>;
  const redirect = (status: string) =>
    res.redirect(`${env.FRONTEND_URL}/dashboard?gmail=${status}`);

  if (error || !code || !state) {
    return redirect("error");
  }

  let userId: string;
  try {
    const decoded = jwt.verify(state, env.JWT_SECRET) as { userId: string };
    userId = decoded.userId;
  } catch {
    return redirect("error");
  }

  try {
    const connection = await exchangeCode(code);
    await prisma.user.update({
      where: { id: userId },
      data: {
        googleRefreshToken: connection.refreshToken,
        googleEmail: connection.email,
      },
    });
    return redirect("connected");
  } catch {
    return redirect("error");
  }
}

export async function disconnect(req: Request, res: Response): Promise<void> {
  const user = await prisma.user.update({
    where: { id: req.user!.id },
    data: { googleRefreshToken: null, googleEmail: null },
  });
  sendSuccess(res, { user: serializeUser(user) });
}

export async function status(req: Request, res: Response): Promise<void> {
  const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
  if (!user) throw new BadRequestError("User not found");
  sendSuccess(res, {
    connected: Boolean(user.googleRefreshToken),
    email: user.googleEmail,
    configured: env.googleConfigured,
  });
}
