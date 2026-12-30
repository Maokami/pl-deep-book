export const DOCUMENT_LIMIT = 512 * 1024;
export const BOOK_LIMIT = 20 * 1024 * 1024;
const encoder = new TextEncoder();

export type WorkbookKey = [string, string, string, string, string];

export interface DraftRecord {
  key: WorkbookKey;
  book: string;
  exercise: [string, string, string, string];
  bytes: number;
  starterHash: string;
  source: string | null;
  generation: string;
  savedAt: number;
}

export class DraftError extends Error {
  readonly code: string;

  constructor(code: string) {
    super(code);
    this.code = code;
  }
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export function openDrafts(): Promise<Drafts> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('textbook-workbook-v1', 1);
    request.onupgradeneeded = () => {
      const drafts = request.result.createObjectStore('drafts');
      drafts.createIndex('book', 'book');
      drafts.createIndex('exercise', 'exercise');
      request.result.createObjectStore('usage');
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new DraftError('blocked'));
    request.onsuccess = () => {
      const database = request.result;
      database.onversionchange = () => database.close();
      resolve(new Drafts(database));
    };
  });
}

export class Drafts {
  private readonly database: IDBDatabase;

  constructor(database: IDBDatabase) {
    this.database = database;
  }

  read(key: WorkbookKey): Promise<DraftRecord | undefined> {
    return requestResult<DraftRecord | undefined>(
      this.database.transaction('drafts').objectStore('drafts').get(key)
    );
  }

  list(book: string): Promise<DraftRecord[]> {
    return requestResult<DraftRecord[]>(
      this.database.transaction('drafts').objectStore('drafts').index('book').getAll(book)
    );
  }

  history(key: WorkbookKey): Promise<DraftRecord[]> {
    return requestResult<DraftRecord[]>(
      this.database.transaction('drafts').objectStore('drafts').index('exercise').getAll(key.slice(0, 4))
    );
  }

  async write(
    key: WorkbookKey,
    expectedGeneration: string | null,
    starterHash: string,
    source: string | null
  ): Promise<DraftRecord> {
    const bytes = source === null ? 0 : encoder.encode(source).byteLength;
    if (bytes > DOCUMENT_LIMIT) throw new DraftError('document-limit');
    const transaction = this.database.transaction(['drafts', 'usage'], 'readwrite');
    const finished = new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error ?? new DraftError('aborted'));
    });
    finished.catch(() => {});
    const drafts = transaction.objectStore('drafts');
    const usage = transaction.objectStore('usage');
    const book = key[0];
    try {
      const [current, total] = await Promise.all([
        requestResult<DraftRecord | undefined>(drafts.get(key)),
        requestResult<number | undefined>(usage.get(book)),
      ]);
      if ((current?.generation ?? null) !== expectedGeneration) throw new DraftError('conflict');
      const nextTotal = (total ?? 0) - (current?.bytes ?? 0) + bytes;
      if (nextTotal > BOOK_LIMIT) throw new DraftError('book-limit');
      const record: DraftRecord = {
        key,
        book,
        exercise: [key[0], key[1], key[2], key[3]],
        bytes,
        starterHash,
        source,
        generation: crypto.randomUUID(),
        savedAt: Date.now(),
      };
      drafts.put(record, key);
      usage.put(nextTotal, book);
      await finished;
      return record;
    } catch (error) {
      try {
        transaction.abort();
      } catch {
        // Transaction already completed or aborted.
      }
      throw error;
    }
  }
}
