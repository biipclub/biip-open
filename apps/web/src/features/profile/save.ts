import { api } from "../../lib/api";
import { queryClient, sessionQuery } from "../../lib/queries";

export async function saveMe(body: Parameters<typeof api.saveProfile>[0]) {
  const user = await api.saveProfile(body);
  queryClient.setQueryData(sessionQuery.queryKey, (s: Awaited<ReturnType<typeof api.session>> | undefined) => s && { ...s, user });
  return user;
}
