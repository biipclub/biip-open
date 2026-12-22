/** Manda pro login. `to` é pra onde a pessoa volta depois de entrar (padrão: a página atual). */
export const askLogin = (to = location.pathname + location.search) => location.assign(`/entrar?de=${encodeURIComponent(to)}`);
