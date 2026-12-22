import { useQuery } from "@tanstack/react-query";
import { HnPage, TextButton } from "../../components/Hn";
import { recordingsQuery } from "../../lib/queries";
import { RecordingItem } from "./RecordingItem";

/** Todas as gravações, da mais nova pra mais antiga. */
export function Recordings() {
  const list = useQuery(recordingsQuery);
  return (
    <HnPage title="Gravações">
      {list.data?.length ? (
        <ol>
          {list.data.map((r, i) => (
            <RecordingItem key={r.id} recording={r} n={i + 1} />
          ))}
        </ol>
      ) : (
        !list.isPending && (
          <p className="px-1 text-[13px]">
            {list.isError ? "Não deu pra carregar as gravações. " : "Nada gravado ainda. O próximo evento aparece aqui quando acabar."}
            {list.isError && (
              <TextButton className="underline" onClick={() => list.refetch()}>
                Tentar de novo
              </TextButton>
            )}
          </p>
        )
      )}
    </HnPage>
  );
}
