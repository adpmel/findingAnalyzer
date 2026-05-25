# Finding Analyzer

Proyecto CAP para modelar y exponer findings de una migracion a SAP S/4.

## Inicio

Primera fase: definir el modelo de datos en CDS y exponer un servicio de lectura.

- `db/schema.cds`: entidades persistentes.
- `db/data/finding.analyzer-Findings.csv`: datos locales de ejemplo.
- `srv/findings-service.cds`: servicio CAP read-only que expone el modelo.

## Servicio local

```bash
npm install
npm run deploy:local
npm run watch
```

Comandos utiles:

```bash
npm run typecheck
npm run build
npm start
```

Endpoint:

```text
GET /odata/v4/findings/Findings
```

## App de carga

La app UI5 freestyle permite seleccionar un fichero JSON local y enviarlo al
servicio de carga.

```text
http://localhost:4004/findings-uploader/webapp/index.html
```

## Servicio de carga

El servicio de carga recibe el JSON exportado de OData como texto y hace `UPSERT` por `ID`.

Estructura interna:

- `FindingLoader`: carga findings desde una fuente JSON intercambiable.
- `TextJsonFindingSource`: fuente actual basada en el payload recibido por la accion OData.
- `ODataFindingsJsonParser`: transforma el JSON OData exportado al modelo `Findings`.
- `FindingsRepository`: encapsula la actualizacion de la base de datos.

Organizacion:

- `srv/lib/loader`: carga y parseo desde fuentes JSON.
- `srv/lib/parser`: transformacion de formatos externos al modelo interno.
- `srv/lib/repository`: escritura/lectura de persistencia.
- `srv/lib/services`: servicios de aplicacion que orquestan loaders y repositorios.

La implementacion de servicio esta desarrollada en TypeScript. CAP ejecuta los
handlers `.ts` en desarrollo mediante `tsx`.

```text
POST /odata/v4/findings-import/importFromJson
Content-Type: application/json
```

Body:

```json
{
  "payload": "{\"d\":{\"results\":[...]}}"
}
```
