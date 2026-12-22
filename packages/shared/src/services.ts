import type { Id, PublicUser, When } from "./types";

export const SERVICE_TERSAAS = 2;
export const SERVICE_PACKAGES = 3;
export const SERVICE_QUESTIONS = 5;
export const SERVICE_PORTFOLIO = 4;

export const SERVICE_CATEGORIES = {
  dev: "Desenvolvimento",
  design: "Design e UI",
  landing: "Landing page",
  seo: "SEO e GEO",
  trafego: "Tráfego pago",
  copy: "Copy e conteúdo",
  ia: "Automação e IA",
  video: "Vídeo e edição",
  mentoria: "Mentoria",
  juridico: "Jurídico e contábil",
  outro: "Outro",
} as const;

export type ServiceCategory = keyof typeof SERVICE_CATEGORIES;

export interface ServicePackage {
  name: string;
  price: number;
  quote?: boolean;
  days: number;
  items: string[];
}

export interface ServiceStats {
  rating: number;
  reviews: number;
  done: number;
  open: number;
}

export interface Service {
  id: Id;
  slug: string;
  owner: PublicUser;
  title: string;
  category: ServiceCategory;
  summary: string;
  about: string;
  tags: string[];
  packages: ServicePackage[];
  custom: boolean;
  questions: string[];
  portfolio: string[];
  paused: boolean;
  stats: ServiceStats;
  providerDone: number;
  createdAt: When;
}

export interface ServiceReview {
  requestId: Id;
  client: PublicUser;
  stars: number;
  body: string;
  reply: string | null;
  package: string | null;
  createdAt: When;
}

export interface ServiceDetail extends Service {
  reviews: ServiceReview[];
  mine: boolean;
  pending: boolean;
}

export type ServiceRequestStatus = "novo" | "aceito" | "recusado" | "concluido" | "cancelado";

export interface ServiceRequest {
  id: Id;
  service: { id: Id; slug: string; title: string; owner: PublicUser };
  client: PublicUser;
  package: string | null;
  price: number | null;
  days: number | null;
  brief: string;
  budget: string | null;
  deadline: string | null;
  answers: { q: string; a: string }[];
  links: string[];
  status: ServiceRequestStatus;
  note: string | null;
  contact: string | null;
  review: { stars: number; body: string; reply: string | null } | null;
  createdAt: When;
  answeredAt: When | null;
  doneAt: When | null;
}

export interface ServiceInbox {
  received: ServiceRequest[];
  sent: ServiceRequest[];
}

export interface ServiceEligibility {
  ok: boolean;
  tersaas: number;
  need: number;
}

export const priceLabel = (cents: number) =>
  cents === 0
    ? "Grátis"
    : (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: cents % 100 ? 2 : 0 });

export const packagePrice = (p: Pick<ServicePackage, "price" | "quote">) => (p.quote ? "Personalizado" : priceLabel(p.price));

export const lowestPrice = (s: Pick<Service, "packages">) => {
  const priced = s.packages.filter((p) => !p.quote);
  return priced.length ? Math.min(...priced.map((p) => p.price)) : null;
};

export function startingAt(s: Pick<Service, "packages" | "custom">) {
  const low = lowestPrice(s);
  if (low === null) return "Sob consulta";
  if (low === 0) return "Grátis";
  return s.packages.length > 1 || s.custom ? `a partir de ${priceLabel(low)}` : priceLabel(low);
}

export const daysLabel = (days: number) => (days <= 0 ? "prazo a combinar" : days === 1 ? "1 dia" : `${days} dias`);
