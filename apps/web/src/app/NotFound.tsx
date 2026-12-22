import { Link } from "@tanstack/react-router";
import { HnPage } from "../components/Hn";

/** Endereço que não existe. */
export function NotFound() {
  return (
    <HnPage title="Página não encontrada">
      <h1 className="text-[14px]">Essa página não existe.</h1>
      <p className="pt-2 text-[12px] text-mute">
        O link pode estar errado ou a página saiu do ar.{" "}
        <Link to="/" className="text-text underline">
          Voltar pro início
        </Link>
      </p>
    </HnPage>
  );
}
