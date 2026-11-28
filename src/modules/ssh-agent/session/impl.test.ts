import { expect, test } from "bun:test";
import { Effect, Layer, Result, pipe } from "effect";
import { effunct, implementing } from "effective-modules";
import { commonModules } from "@/modules/common";
import { SSHKeyPair } from "@/modules/common/crypto/impl";
import { agentModules } from "@/modules/ssh-agent";
import { SessionImpl } from "./impl";

test("a sign request with an empty caller chain fails with InternalError instead of starting a session", async () => {
  const outcome = await Effect.runPromise(pipe(
    effunct(function* () {
      const keyPair = yield* SSHKeyPair.fromSeed(new Uint8Array(32), "test");
      const session = yield* agentModules.Session;
      return yield* pipe(effunct(session.sign)({ data: Buffer.from("payload"), pubkey: keyPair.pubkey, callerTree: [] }), Effect.result);
    })(),
    Effect.provide(pipe(
      SessionImpl.Layer,
      // Each mock dies on any call, so the test also shows the request never reached the platform, crypto or key store.
      Layer.provide(Layer.mergeAll(
        implementing(commonModules.OSPlatform).mockLayer({}),
        implementing(commonModules.Crypto).mockLayer({}),
        implementing(commonModules.KeyMapStore).mockLayer({}),
      )),
    )),
  ));
  expect(Result.isFailure(outcome) && outcome.failure._tag).toBe("InternalError");
});
