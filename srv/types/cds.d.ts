declare module "@sap/cds" {
  type CdsEntity = unknown;

  type CdsEntities = Record<string, CdsEntity>;

  type CdsRequest = {
    data: Record<string, unknown>;
    reject(status: number, message: string): never;
  };

  type CdsService = {
    on(event: string, handler: (request: CdsRequest) => unknown | Promise<unknown>): void;
  };

  type CdsRuntime = {
    entities(namespace: string): CdsEntities;
    service: {
      impl(factory: (this: CdsService) => void): unknown;
    };
    ql: {
      UPSERT: {
        into(entity: CdsEntity): {
          entries(entries: readonly object[]): Promise<unknown>;
        };
      };
    };
  };

  const cds: CdsRuntime;
  export = cds;
}
