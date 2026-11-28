import { describe, expect, test } from "bun:test";
import { Option } from "effect";
import type { CallerProcess } from "@/modules/common/os-platform/interface";
import { findExpectedSignRequest } from "./sign-request-match";

const caller = (pid: number, command: string): CallerProcess => ({ pid, command, directory: Option.some("/work") });
const expected = (command: string) => ({ command, directory: Option.some("/work") });

const definition = {
  expectedSignRequests: [{ expectedCallerChain: [expected("ssh-keygen"), expected("git"), expected("zsh")] }],
  expectedCommonAncestorPID: 10,
  timeoutSeconds: 60,
  pubkey: "ssh-ed25519 AAAA",
};

describe("matching a sign request to its session", () => {
  test("a caller chain with every expected caller, in order, is that expected request", () => {
    const callerTree = [caller(30, "ssh-keygen"), caller(20, "git"), caller(10, "zsh")];
    expect(findExpectedSignRequest({ sessionPubkey: "ssh-ed25519 AAAA", definition, requestPubkey: "ssh-ed25519 AAAA", callerTree }))
      .toEqual(Option.some({ index: 0 }));
  });

  test("a caller chain shorter than the expected one is a mismatch, not a crash", () => {
    const callerTree = [caller(30, "ssh-keygen"), caller(10, "git")];
    expect(findExpectedSignRequest({ sessionPubkey: "ssh-ed25519 AAAA", definition, requestPubkey: "ssh-ed25519 AAAA", callerTree }))
      .toEqual(Option.none());
  });

  test("a request from outside the trusted ancestor, or for another key, matches nothing", () => {
    const callerTree = [caller(30, "ssh-keygen"), caller(20, "git"), caller(11, "zsh")];
    expect(findExpectedSignRequest({ sessionPubkey: "ssh-ed25519 AAAA", definition, requestPubkey: "ssh-ed25519 AAAA", callerTree }))
      .toEqual(Option.none());
    const fromAncestor = [caller(30, "ssh-keygen"), caller(20, "git"), caller(10, "zsh")];
    expect(findExpectedSignRequest({ sessionPubkey: "ssh-ed25519 AAAA", definition, requestPubkey: "ssh-ed25519 BBBB", callerTree: fromAncestor }))
      .toEqual(Option.none());
  });
});
