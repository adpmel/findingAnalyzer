# Finding Analyzer

Aplicacion local preparada para SAP BTP Cloud Foundry para cargar y visualizar findings de migracion a SAP S/4.

## Fase 1

- Importar findings desde un JSON exportado de OData.
- Mostrar findings en una tabla web.
- Mantener la arquitectura abierta a futuros origenes, como un servicio OData configurable.

## Arquitectura

- `domain`: entidades y reglas puras.
- `application`: casos de uso y puertos.
- `infrastructure`: adaptadores concretos, como JSON OData o repositorio en memoria.
- `interfaces`: entrada HTTP y servidor web.

El dominio y los casos de uso no conocen HTTP, archivos ni SAP OData. Esos detalles viven en adaptadores intercambiables.

## Comandos

```bash
npm install
npm run build
npm test
npm start
```

La aplicacion escucha en `http://localhost:3000` por defecto. En Cloud Foundry usa el puerto definido por `PORT`.

## Despliegue BTP Cloud Foundry

Con la CLI de Cloud Foundry instalada y autenticada:

```bash
cf push
```
