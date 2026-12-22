import type { Env } from "../env";
import { digits, validCpf, validPhone } from "@connect/shared";
import { nope, Oops } from "./errors";

/** Cliente da AbacatePay: hoje só o Pix da call usa. */
export const API = "https://api.abacatepay.com/v2";
export interface ProviderPayment {
  id: string;
  status: string;
  amount: number;
  paidAmount?: number | null;
  devMode: boolean;
  updatedAt: string;
  brCode?: string;
  brCodeBase64?: string;
  expiresAt?: string;
  metadata?: { membershipOrderId?: string; groupLeadId?: string; blogLeadId?: string; donationId?: string };
  items?: { id: string; quantity: number }[];
  url?: string;
}

export class ProviderFailure extends Oops {
  constructor(
    message: string,
    public definitive: boolean,
  ) {
    super(502, message);
  }
}

export async function provider<T>(env: Env, path: string, body?: unknown): Promise<T> {
  if (!env.ABACATEPAY_API_KEY) throw new Oops(503, "o pagamento está indisponível no momento");
  const response = await fetch(`${API}${path}`, {
    method: body ? "POST" : "GET",
    headers: { authorization: `Bearer ${env.ABACATEPAY_API_KEY}`, "content-type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(10000),
  });
  const result = (await response.json().catch(() => null)) as { data?: T; success?: boolean; error?: unknown } | null;
  if (!response.ok || result?.success === false || result?.error || !result?.data) {
    if ([401, 403].includes(response.status))
      throw new ProviderFailure("a integração de pagamentos precisa de permissão para esta forma de pagamento", true);
    throw new ProviderFailure(
      "não foi possível consultar o pagamento. tente novamente",
      response.status >= 400 && response.status < 500 && ![408, 429].includes(response.status),
    );
  }
  return result.data;
}

/**
 * Quem paga o Pix transparente. Sem `customer` a cobrança aparece sem nome/email no painel da AbacatePay,
 * e o customer do Pix só é aceito completo: nome, email, celular e CPF. O CPF não fica guardado aqui.
 */
export function pixCustomer(input: { name: string; email: string; cellphone: unknown; taxId: unknown }) {
  const cellphone = typeof input.cellphone === "string" ? digits(input.cellphone) : "";
  const taxId = typeof input.taxId === "string" ? digits(input.taxId) : "";
  if (!validPhone(cellphone)) throw nope.bad("confere seu celular com DDD");
  if (!validCpf(taxId)) throw nope.bad("confere seu CPF");
  return { name: input.name, email: input.email, cellphone, taxId };
}
