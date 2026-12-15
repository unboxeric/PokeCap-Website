import { vi } from "vitest";

/**
 * A stand-in for the Supabase client in unit tests. It records every query
 * as the list of calls made on it (from, insert, update, delete, eq, select)
 * and answers each query with `answer`. It never talks to a network.
 */

export interface RecordedCall {
  method: string;
  args: unknown[];
}

export interface FakeAnswer {
  data: unknown;
  error: { code?: string; message?: string; details?: string } | null;
}

export function fakeDatabase(initial: FakeAnswer | Error = { data: [{ id: "row" }], error: null }) {
  const queries: RecordedCall[][] = [];
  let answer: FakeAnswer | Error = initial;

  const from = vi.fn((table: string) => {
    const calls: RecordedCall[] = [{ method: "from", args: [table] }];
    queries.push(calls);
    const builder: Record<string, unknown> = {};
    for (const method of ["insert", "update", "delete", "select", "eq", "order", "limit", "or"]) {
      builder[method] = (...args: unknown[]) => {
        calls.push({ method, args });
        return builder;
      };
    }
    // Awaiting the builder runs the query.
    builder.then = (resolve: (value: FakeAnswer) => unknown, reject: (reason: unknown) => unknown) =>
      answer instanceof Error ? Promise.reject(answer).then(resolve, reject) : Promise.resolve(answer).then(resolve, reject);
    return builder;
  });

  return {
    client: { from },
    /** Every query made so far, each as its list of calls. */
    queries,
    /** The only query made, failing if there was not exactly one. */
    onlyQuery(): RecordedCall[] {
      if (queries.length !== 1) throw new Error(`Expected exactly one query, saw ${queries.length}`);
      return queries[0]!;
    },
    answerWith(next: FakeAnswer | Error) {
      answer = next;
    },
  };
}

/** The arguments of the first call to `method` in a recorded query. */
export function argsOf(query: RecordedCall[], method: string): unknown[] | undefined {
  return query.find((call) => call.method === method)?.args;
}

export function formDataOf(fields: Record<string, string>): FormData {
  const formData = new FormData();
  for (const [name, value] of Object.entries(fields)) formData.set(name, value);
  return formData;
}
