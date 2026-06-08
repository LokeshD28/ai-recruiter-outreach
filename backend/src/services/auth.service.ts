import type { AuthResponse, LoginRequest, RegisterRequest } from "shared";
import { prisma } from "../lib/prisma";
import { signToken } from "../utils/jwt";
import { hashPassword, verifyPassword } from "../utils/password";
import { ConflictError, NotFoundError, UnauthorizedError } from "../utils/errors";
import { serializeUser } from "./serializers";

export async function register(
  input: RegisterRequest,
): Promise<AuthResponse> {
  const existing = await prisma.user.findUnique({
    where: { email: input.email },
  });
  if (existing) {
    throw new ConflictError("An account with that email already exists");
  }

  const passwordHash = await hashPassword(input.password);
  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash,
    },
  });

  const token = signToken({ userId: user.id, email: user.email });
  return { token, user: serializeUser(user) };
}

export async function login(input: LoginRequest): Promise<AuthResponse> {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
  });
  if (!user) {
    throw new UnauthorizedError("Invalid email or password");
  }

  const ok = await verifyPassword(input.password, user.passwordHash);
  if (!ok) {
    throw new UnauthorizedError("Invalid email or password");
  }

  const token = signToken({ userId: user.id, email: user.email });
  return { token, user: serializeUser(user) };
}

export async function getCurrentUser(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new NotFoundError("User not found");
  }
  return serializeUser(user);
}
