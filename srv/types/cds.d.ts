declare module "@sap/cds" {
  type CdsEntity = unknown;

  type CdsEntities = Record<string, CdsEntity>;

  type CdsRequest = {
    data: Record<string, unknown>;
    params?: Array<Record<string, unknown>>;
    notify(message: string): unknown;
    reject(status: number, message: string): never;
  };

  type CdsService = {
    on(event: string, handler: (request: CdsRequest) => unknown | Promise<unknown>): void;
    on(event: string, entity: string, handler: (request: CdsRequest) => unknown | Promise<unknown>): void;
    after(event: string, entity: string, handler: (result: unknown, request: CdsRequest) => unknown | Promise<unknown>): void;
  };

  type CdsRuntime = {
    entities(namespace: string): CdsEntities;
    run<T = unknown>(query: unknown): Promise<T>;
    service: {
      impl(factory: (this: CdsService) => void): unknown;
    };
    ql: {
      SELECT: {
        from(entity: CdsEntity): {
          columns(...columns: string[]): {
            where(criteria: Record<string, unknown>): unknown;
          };
        };
        one: {
          from(entity: CdsEntity): {
            columns(...columns: string[]): {
              where(criteria: Record<string, unknown>): unknown;
            };
          };
        };
      };
      UPSERT: {
        into(entity: CdsEntity): {
          entries(entries: readonly object[]): Promise<unknown>;
        };
      };
      UPDATE(entity: CdsEntity): {
        set(values: Record<string, unknown>): {
          where(criteria: Record<string, unknown>): unknown;
        };
      };
    };
  };

  const cds: CdsRuntime;
  export = cds;
}
