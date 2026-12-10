/* Cuenta regresiva de "Tres momentos del año que la piden".
   Cada <em data-cuenta="MM-DD"> muestra los días que faltan para la próxima
   vez que llega esa fecha. Se calcula en el navegador, así nunca queda vieja. */
(() => {
  const hoy = new Date();
  const hoy0 = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  document.querySelectorAll("[data-cuenta]").forEach(el => {
    const [mes, dia] = el.dataset.cuenta.split("-").map(Number);
    if (!mes || !dia) return;
    let fecha = new Date(hoy.getFullYear(), mes - 1, dia);
    if (fecha < hoy0) fecha = new Date(hoy.getFullYear() + 1, mes - 1, dia);
    const dias = Math.round((fecha - hoy0) / 86400000);
    if (el.dataset.dia) el.title = el.dataset.dia;
    el.replaceChildren();
    if (dias === 0) { el.textContent = "¡Es hoy!"; return; }
    const n = document.createElement("b");
    n.textContent = String(dias);
    el.append("Faltan ", n, dias === 1 ? " día" : " días");
  });
})();
