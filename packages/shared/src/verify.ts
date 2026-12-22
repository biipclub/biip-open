export const VERIFY_PRICE = 5000;
export const VERIFY_TERSAAS = 5;

export type VerifyWay = "compra" | "terças" | "biip";

export interface VerifyStatus {
  verified: boolean;
  way: VerifyWay | null;
  founder: boolean;
  tersaas: number;
  need: number;
  price: number;
}
