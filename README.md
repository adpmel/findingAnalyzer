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
GET /odata/v4/findings/FindingSourceSnapshots
```

## App de carga

La app UI5 freestyle permite seleccionar un fichero JSON local y enviarlo al
servicio de carga.

```text
http://localhost:4004/findings-uploader/webapp/index.html
```

## App principal estandar

La app principal usa el preview estandar de CAP/Fiori Elements sobre
`FindingsService/Findings`. Desde el detalle de un finding se muestran los
snapshots asociados y la accion para obtener el codigo actual.

```text
http://localhost:4004/odata/v4/findings/Findings#preview-app
```

## Servicio de carga

El servicio de carga recibe el JSON exportado de OData como texto y hace `UPSERT` por `ID`.
El limite del body HTTP esta configurado en `package.json` con
`cds.server.body_parser.limit=100mb` para permitir cargas JSON grandes en local.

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

## Servicio de codigo fuente

El servicio de codigo fuente recupera el codigo actual del objeto SAP asociado a
un finding usando SAP ADT y guarda un snapshot.

```text
POST /odata/v4/source-code/fetchSourceForFinding
Content-Type: application/json
```

Body:

```json
{
  "findingID": ".1~..."
}
```

Variables de entorno necesarias:

```text
SAP_ADT_HOST
SAP_ADT_PORT
SAP_ADT_CLIENT
SAP_ADT_USER
SAP_ADT_PASSWORD
SAP_ADT_USE_SSL=true
SAP_ADT_VERIFY_SSL=true
SAP_ADT_CONNECT_TIMEOUT_MS=30000

CCMT_ODATA_BASE_URL
CCMT_ODATA_CLIENT=100
CCMT_ODATA_USER
CCMT_ODATA_PASSWORD
CCMT_ODATA_VERIFY_SSL=true
CCMT_ODATA_CONNECT_TIMEOUT_MS=30000
CCMT_PROJECTS_ODATA_URL
CCMT_FINDINGS_ODATA_URL
```

En local se cargan desde `.env`. Usa `.env.example` como plantilla y no subas
credenciales al repositorio.
