# HipotecaFácil · Piloto local

Aplicación para el ejercicio de Banco Andino Digital. La versión técnica 0.4.0 (piloto v1.4) implementa las cinco HU refinadas v1.3. Solo admite datos sintéticos. Los servicios y el resultado crediticio son simulados. El recorrido termina al pulsar **Continuar**.

## Inicio rápido

Clona el proyecto y abre la carpeta raíz en VS Code.

```sh
git clone https://github.com/willianct04/hepoteca_facil_app.git
cd hepoteca_facil_app
git switch qa/cierre-v1.5
npm start
```

Para trabajar sin servidor, ejecuta `npm run build` y abre `.tmp/HipotecaFacil-App-v1.4.html` en un navegador moderno con JavaScript. La edición portátil usa almacenamiento del navegador cuando está disponible. Si aparece «Sin persistencia», los datos duran hasta recargar la página.

Para pruebas con varias pestañas usa el servidor local. Requiere Node.js 22.13 o superior y funciona sin instalar paquetes adicionales.

Abre [HipotecaFácil](http://127.0.0.1:4173). Detén el servidor con Ctrl+C. Puedes cambiar el puerto con la variable PORT. El servidor guarda los registros en `.tmp/pilot.json`. El navegador portátil y el servidor mantienen datos independientes. No expongas el puerto a Internet. El piloto carece de autenticación y cifrado de registros.

## Primer recorrido

1. Selecciona a Ana María (01234567) o Rosa (87654321). Para registrar un titular nuevo consulta 02345678 antes de completar los campos.
2. Pulsa **Ir a preevaluación** y elige un producto. Conserva S01 para repetir la misma solicitud o escribe S02 para separarla.
3. Pulsa **Solicitar preevaluación**. El simulador devuelve «Califica» por defecto, sin aplicar un cálculo financiero. Verifica las fechas y pulsa **Continuar**. En **Solicitudes** puedes retomar el último resultado de cada contexto.
4. Para editar datos desde el resultado selecciona **Editar titular**. Guarda los cambios y vuelve a Resultado. El teléfono conserva el plazo. Cambiar domicilio, ingreso o situación laboral invalida las evaluaciones anteriores del titular en todos los productos.

## Configuración para QA

El reloj empieza detenido el 10/12/2026 a las 10:00 de Lima. El tiempo de espera de los servicios usa milisegundos reales incluso con el reloj detenido. Las fechas y asignaciones siguientes son datos de demostración configurables.

| Producto | Oferta automática | Comprobación sugerida |
| --- | --- | --- |
| CH-BT | Regular | En Simulador, pulsa Ir al vencimiento y aplica. Al cumplir 720 horas se exige reevaluar. |
| CDH | C15 hasta el 15/12/2026 inclusive | Avanza al 16/12 a medianoche. Solicita regular manualmente y comprueba el nuevo intento. |
| PPGH | C22 hasta el 22/12/2026 inclusive | El 20/12 a las 16:00 vence primero el crédito. Prueba reevaluar con una nueva fecha crediticia futura. |

- Para ensayar rechazo selecciona «No califica» antes de evaluar una solicitud nueva. Una calificación válida se reutiliza mientras corresponda a la misma solicitud, titular, producto, oferta y versión.
- Para probar recuperación configura error o demora de 10000 ms. Tras el fallo restaura una respuesta válida, aplica y pulsa el reintento de la pantalla. Revisa **Simulador → Ver bitácora** para consultar los últimos 120 eventos.
- En Fechas, usa por ejemplo `2026-12-15` para incluir el día comercial completo o `2026-12-15T18:00:00-05:00` para darle un corte exacto. Usa ISO con zona para instantes de crédito. Al adelantar el reloj más allá del fin crediticio de campaña, actualiza ese fin antes de pedir otra calificación.
- **Restablecer entorno** borra las pruebas de todas las sesiones de ese entorno tras confirmación. Cada pestaña tiene su propia atención. Abre Solicitudes al recargar para recuperar evaluaciones guardadas.

## Desarrollo y verificación

| Comando | Función |
| --- | --- |
| `npm test` | Ejecuta las pruebas de desarrollo de dominio e integración HTTP con datos aislados. |
| `npm run check` | Comprueba referencias RF/HU, cuenta criterios sin duplicados y valida la sintaxis del HTML generado. |
| `npm run build` | Regenera la versión portátil en `.tmp/HipotecaFacil-App-v1.4.html`. |

La interfaz está en `public/app.js`, las reglas en `public/domain.js` y el servidor en `server.cjs`. El servidor acepta POST JSON a `/api/<acción>` con `sid` de sesión y `p` de parámetros. Las acciones principales son find, save, select, evaluate, next, check, regular, resume, list y sync. La simulación procesa las respuestas pendientes en la siguiente interacción o sondeo según su tiempo programado.

El índice de requisitos, historias y criterios está en `docs/trazabilidad.json`. Las pruebas de desarrollo no representan una certificación de los 82 criterios ni una ejecución de la matriz de la fase 5.

## Cierre v1.5 · Automatización con Playwright y TypeScript

La rama `qa/cierre-v1.5` contiene el piloto v1.4 y la suite de pruebas del cierre académico. La matriz de 151 casos clasifica la capa principal recomendada. Playwright verifica 15 flujos web y 6 escenarios de API incluidos en esa matriz.

- [Matriz de selección de automatización](docs/Matriz-DMC-v1.5.csv)
- [Arquitectura, criterios y diagrama de clases](docs/Diseno-POM-v1.5.md)
- [Ejecución verificada en GitHub Actions](https://github.com/willianct04/hepoteca_facil_app/actions/runs/50054090128)

Desde la raíz del repositorio, usar Node.js 22.13 o superior. Las pruebas crean servidores independientes sin usar los registros de la sesión de desarrollo.

```sh
npm ci
npx playwright install chromium
npm run typecheck
npm test
npm run check
npm run test:api
npm run test:web
npx playwright show-report
```

En Linux sin escritorio, usar `npx playwright install --with-deps chromium` y `xvfb-run -a npx playwright test --headed` para ejecutar la suite completa. TC-091 requiere un navegador gráfico con una segunda pestaña. Puede repetirse con `npm run test:91` desde el escritorio. El perfil temporal no reutiliza sesiones personales.

Los Page Objects agrupan acciones de titular, producto y resultado. Las aserciones están en los archivos spec.ts. Las pruebas generan capturas, informe HTML y resultados JSON. El flujo de GitHub Actions conserva sus artefactos durante 14 días. El paquete académico mantiene una copia de la ejecución verificada.
