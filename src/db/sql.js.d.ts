declare module 'sql.js' {
  export interface SqlValueMap {
    [column: string]: string | number | Uint8Array | null;
  }

  export interface Statement {
    bind(values?: Array<string | number | Uint8Array | null> | SqlValueMap): boolean;
    step(): boolean;
    getAsObject(params?: Array<string | number | Uint8Array | null> | SqlValueMap): SqlValueMap;
    free(): boolean;
  }

  export interface Database {
    run(sql: string, params?: Array<string | number | Uint8Array | null> | SqlValueMap): Database;
    prepare(sql: string, params?: Array<string | number | Uint8Array | null> | SqlValueMap): Statement;
    export(): Uint8Array;
    close(): void;
  }

  export interface SqlJsConfig {
    locateFile?: (filename: string, prefix: string) => string;
    wasmBinary?: ArrayBuffer | Uint8Array;
  }

  export interface SqlJsStatic {
    Database: new (data?: ArrayLike<number> | Buffer | null) => Database;
  }

  export default function initSqlJs(config?: SqlJsConfig): Promise<SqlJsStatic>;
}
