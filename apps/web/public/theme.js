// Tema antes do primeiro paint (era inline no index.html; fora dele a CSP não precisa liberar script inline).
try {
  var t = JSON.parse(localStorage.getItem("connect:prefs") || "{}").theme || "light";
  if (t === "system") t = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  document.documentElement.dataset.theme = t;
} catch (e) {
  document.documentElement.dataset.theme = "light";
}
