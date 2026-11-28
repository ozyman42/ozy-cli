import { Option } from "effect";
import type { CallerProcess } from "@/modules/common/os-platform/interface";
import type { StartSessionInput } from "./interface";

export interface SignRequestMatchInput {
  /** The authorized key the session signs with. */
  readonly sessionPubkey: string;
  readonly definition: StartSessionInput;
  /** The authorized key the sign request asks for. */
  readonly requestPubkey: string;
  /** The requesting process first, then each ancestor. */
  readonly callerTree: ReadonlyArray<CallerProcess>;
}

/**
 * Which of a session's expected sign requests a sign request is, if any: it must ask for the session's key, come from
 * below the session's trusted ancestor, and have a caller chain that starts with every expected caller in order. A chain
 * shorter than the expected one matches nothing.
 */
export function findExpectedSignRequest(input: SignRequestMatchInput): Option.Option<{ readonly index: number }> {
  if (input.sessionPubkey !== input.requestPubkey) return Option.none();
  const trustedParentPid = input.definition.expectedCommonAncestorPID;
  if (!input.callerTree.some((caller) => caller.pid === trustedParentPid)) return Option.none();

  const index = input.definition.expectedSignRequests.findIndex(({ expectedCallerChain }) =>
    expectedCallerChain.every((expected, position) => {
      const actual = input.callerTree[position];
      return actual !== undefined
        && actual.command === expected.command
        && Option.getOrNull(actual.directory) === Option.getOrNull(expected.directory);
    }));
  return index === -1 ? Option.none() : Option.some({ index });
}
