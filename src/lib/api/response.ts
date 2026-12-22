import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

export type ApiErrorCode =
  | "BAD_REQUEST"
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "SERVICE_UNAVAILABLE"
  | "INTERNAL_ERROR";

export interface ApiPaginationMeta {
  total: number;
  limit: number;
  offset: number;
  hasMore: boolean;
}

export interface ApiSuccessEnvelope<T> {
  success: true;
  data: T;
  meta?: {
    requestId: string;
    pagination?: ApiPaginationMeta;
    source?: "supabase" | "demo";
  };
}

export interface ApiErrorEnvelope {
  success: false;
  error: {
    code: ApiErrorCode;
    message: string;
    details?: unknown;
  };
  meta: {
    requestId: string;
  };
}

export function getRequestId(req?: NextRequest | Request): string {
  const existing = req?.headers.get("x-request-id")?.trim();
  if (existing && existing.length <= 64) {
    return existing;
  }
  return crypto.randomUUID();
}

export function apiSuccess<T>(
  data: T,
  options: {
    status?: number;
    requestId?: string;
    pagination?: ApiPaginationMeta;
    source?: "supabase" | "demo";
  } = {}
): NextResponse<ApiSuccessEnvelope<T>> {
  const requestId = options.requestId ?? crypto.randomUUID();
  const body: ApiSuccessEnvelope<T> = {
    success: true,
    data,
    meta: {
      requestId,
      ...(options.pagination ? { pagination: options.pagination } : {}),
      ...(options.source ? { source: options.source } : {}),
    },
  };

  const res = NextResponse.json(body, { status: options.status ?? 200 });
  res.headers.set("x-request-id", requestId);
  return res;
}

export function apiError(
  code: ApiErrorCode,
  message: string,
  options: {
    status?: number;
    details?: unknown;
    requestId?: string;
  } = {}
): NextResponse<ApiErrorEnvelope> {
  const defaultStatus: Record<ApiErrorCode, number> = {
    BAD_REQUEST: 400,
    VALIDATION_ERROR: 400,
    UNAUTHORIZED: 401,
    FORBIDDEN: 403,
    NOT_FOUND: 404,
    CONFLICT: 409,
    SERVICE_UNAVAILABLE: 503,
    INTERNAL_ERROR: 500,
  };

  const requestId = options.requestId ?? crypto.randomUUID();
  const status = options.status ?? defaultStatus[code];

  const body: ApiErrorEnvelope = {
    success: false,
    error: {
      code,
      message,
      ...(options.details !== undefined ? { details: options.details } : {}),
    },
    meta: { requestId },
  };

  const res = NextResponse.json(body, { status });
  res.headers.set("x-request-id", requestId);
  return res;
}
