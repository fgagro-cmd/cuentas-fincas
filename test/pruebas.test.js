'use strict';
/* Pruebas de Cuentas fincas. Se pasan antes de cada subida: node --test --test-reporter=spec test/*.test.js
   Fincas y cantidades son inventadas: el repositorio es público. */
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { servidor, pagina, guardar, guardado, cerrar, pruebasComunes } = require('./comun.js');

const DIR = path.join(__dirname, '..'), BASE = 'cuentas-fincas';
const LISTA = "typeof CAMPS !== 'undefined' && CAMPS.length > 0 && !!document.querySelector('#view').children.length";

/* Lo último leído de la hoja: fecha, descripción, campaña, categoría, tipo, tipo 2, finca, cantidad, precio, importe */
const lineas = (c, k) => [
  [`${c}-02-01`, 'Abono de prueba', c, 'Gasto', 'Fertilizantes', '', 'Finca Uno', 10, 20 * k, 200 * k],
  [`${c}-03-01`, 'Poda de prueba', c, 'Tarea', 'Poda', 'Contratado', 'Finca Uno', 10, 10 * k, 100 * k],
  [`${c}-04-01`, 'Cosecha de prueba', c, 'Ingreso', 'Cosecha', '', 'Finca Uno', 2000, 0.5, 1000],
  [`${c}-05-01`, 'Riego de prueba', c, 'Gasto', 'Agua de riego', '', 'Finca Dos', 100, 0.3, 30],
];
const datos = () => ({
  tabla: [...lineas(2025, 1), ...lineas(2026, 2)], fincas: [{ id: 'F901', nombre: 'Finca Uno', ha: 2, arboles: 800 }, { id: 'F902', nombre: 'Finca Dos', ha: 1, arboles: 300 }],
  presupuestos: [{ campana: 2026, fincaId: 'F901', finca: 'Finca Uno', concepto: 'fertilizantes', valor: 350 }], parametros: { mo_eur_h: 8 },
});
const sembrar = (p, url) => guardar(p, url, BASE, { datos: datos(), pend: { cambios: [], param: null } });
pruebasComunes(test, { dir: DIR, lista: LISTA, sembrar });

test('todas las pestañas abren con datos y la cuenta de resultados cuadra', async () => {
  const s = await servidor(DIR), p = await pagina();
  try {
    await sembrar(p, s.url); await p.goto(s.url); await p.waitForFunction(LISTA);
    for (const t of await p.$$eval('.tab', (bs) => bs.map((b) => b.dataset.tab))) {
      await p.click(`.tab[data-tab="${t}"]`);
      const txt = await p.innerText('body');
      assert.ok(!/NaN|undefined|\[object/.test(txt), `en ${t} sale un dato roto: ${(txt.match(/.*(NaN|undefined|\[object).*/) || [])[0]}`);
    }
    const r = await p.evaluate(() => { const x = realDe(2026, 'F901'), t = realDe(2026, '__all'); return [x.kg, x.ingresos, x.fertilizantes, x.poda, x.gastos, x.resultado, t.resultado]; });
    assert.deepEqual(r, [2000, 1000, 400, 200, 600, 400, 370]);
    assert.deepEqual(await guardado(p, BASE, 'datos'), datos());
    assert.deepEqual(p.errores, []);
  } finally { await p.context().close(); await s.parar(); }
});

test.after(cerrar);
