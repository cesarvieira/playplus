// Espera uma dependência (banco, Valkey, storage) responder antes de o processo seguir.
//
// Na subida, a api e o worker não podem morrer no primeiro "connection refused": num deploy
// o Postgres pode estar reiniciando ao mesmo tempo, e processo que sai na hora vira rollback ou
// laço de restart. Tenta com backoff exponencial e só desiste depois de `attempts` tentativas,
// relançando o último erro — aí sim falhar é o certo.

export interface WaitForOptions {
  attempts?: number;
  initialDelayMs?: number;
  maxDelayMs?: number;
  onRetry?: (info: { name: string; attempt: number; delayMs: number; error: unknown }) => void;
  sleep?: (ms: number) => Promise<void>;
}

const defaultSleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

export async function waitFor(
  name: string,
  check: () => Promise<unknown>,
  options: WaitForOptions = {},
): Promise<void> {
  const { attempts = 10, initialDelayMs = 500, maxDelayMs = 5000, onRetry, sleep = defaultSleep } = options;

  for (let attempt = 1; ; attempt++) {
    try {
      await check();
      return;
    } catch (error) {
      if (attempt >= attempts) {
        throw error;
      }
      const delayMs = Math.min(initialDelayMs * 2 ** (attempt - 1), maxDelayMs);
      onRetry?.({ name, attempt, delayMs, error });
      await sleep(delayMs);
    }
  }
}
