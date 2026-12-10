/// <reference types="@cloudflare/workers-types" />
import { describe, expect, it } from "vitest";
import { onRequestPost as createRoom } from "../functions/api/rooms";
import { onRequestGet as getRoom } from "../functions/api/rooms/[code]";
import { onRequestGet as openSocket } from "../functions/api/rooms/[code]/ws";
import type { Env } from "../functions/_lib/env";

type Handler = (context: {
  request: Request;
  env: Env;
  params: Record<string, string>;
}) => Promise<Response>;

const post = createRoom as unknown as Handler;
const get = getRoom as unknown as Handler;
const ws = openSocket as unknown as Handler;

type StubHandler = (request: Request) => Promise<Response> | Response;

function fakeEnv(handler: StubHandler) {
  const calls: Array<{ name: string; request: Request }> = [];
  const env: Env = {
    ROOMS: {
      getByName(name: string) {
        return {
          async fetch(input: string | Request) {
            const request = input instanceof Request ? input : new Request(input);
            calls.push({ name, request });
            return handler(request);
          },
        };
      },
    },
  };
  return { env, calls };
}

function postRequest(body: unknown, origin?: string): Request {
  return new Request("https://porkr.pages.dev/api/rooms", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(origin ? { Origin: origin } : {}),
    },
    body: JSON.stringify(body),
  });
}

async function errorBody(response: Response): Promise<{ code: string; message: string }> {
  const body = (await response.json()) as { error: { code: string; message: string } };
  return body.error;
}

describe("POST /api/rooms", () => {
  it("creates a room with the default deck when none is requested", async () => {
    const { env, calls } = fakeEnv(async (request) => {
      const body = (await request.json()) as { code: string; deckId: string };
      return Response.json({ code: body.code, deckId: body.deckId }, { status: 201 });
    });

    const response = await post({ request: postRequest({}), env, params: {} });

    expect(response.status).toBe(201);
    const body = (await response.json()) as { code: string; deckId: string };
    expect(body.deckId).toBe("fibonacci");
    expect(body.code).toMatch(/^[2-9A-HJKMNP-Z]{6}$/);
    expect(calls).toHaveLength(1);
    expect(calls[0].name).toBe(body.code);
  });

  it("uses the requested deck", async () => {
    const { env } = fakeEnv(() => Response.json({}, { status: 201 }));

    const response = await post({
      request: postRequest({ deckId: "tshirt" }),
      env,
      params: {},
    });

    expect(response.status).toBe(201);
    expect(((await response.json()) as { deckId: string }).deckId).toBe("tshirt");
  });

  it("rejects an unknown deck", async () => {
    const { env, calls } = fakeEnv(() => Response.json({}, { status: 201 }));

    const response = await post({
      request: postRequest({ deckId: "custom" }),
      env,
      params: {},
    });

    expect(response.status).toBe(400);
    expect((await errorBody(response)).code).toBe("INVALID_DECK");
    expect(calls).toHaveLength(0);
  });

  it("rejects an untrusted origin", async () => {
    const { env, calls } = fakeEnv(() => Response.json({}, { status: 201 }));

    const response = await post({
      request: postRequest({}, "https://evil.example"),
      env,
      params: {},
    });

    expect(response.status).toBe(403);
    expect((await errorBody(response)).code).toBe("ORIGIN_NOT_ALLOWED");
    expect(calls).toHaveLength(0);
  });

  it("retries with a new code when the generated code collides", async () => {
    let attempts = 0;
    const { env, calls } = fakeEnv(() => {
      attempts += 1;
      return attempts === 1
        ? Response.json({}, { status: 409 })
        : Response.json({}, { status: 201 });
    });

    const response = await post({ request: postRequest({}), env, params: {} });

    expect(response.status).toBe(201);
    expect(calls).toHaveLength(2);
  });

  it("gives up after repeated collisions", async () => {
    const { env, calls } = fakeEnv(() => Response.json({}, { status: 409 }));

    const response = await post({ request: postRequest({}), env, params: {} });

    expect(response.status).toBe(503);
    expect((await errorBody(response)).code).toBe("ROOM_CODE_UNAVAILABLE");
    expect(calls).toHaveLength(5);
  });

  it("maps unexpected room failures to 502", async () => {
    const { env } = fakeEnv(() => Response.json({}, { status: 500 }));

    const response = await post({ request: postRequest({}), env, params: {} });

    expect(response.status).toBe(502);
    expect((await errorBody(response)).code).toBe("ROOM_CREATE_FAILED");
  });
});

describe("GET /api/rooms/:code", () => {
  it("returns the room info, normalizing the code", async () => {
    const info = { code: "ABC234", deckId: "fibonacci", phase: "voting", round: 1 };
    const { env, calls } = fakeEnv(() => Response.json(info));

    const response = await get({
      request: new Request("https://porkr.pages.dev/api/rooms/abc234"),
      env,
      params: { code: "abc234" },
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(info);
    expect(calls.map((call) => call.name)).toEqual(["ABC234"]);
  });

  it("returns 404 for a malformed code without hitting the room", async () => {
    const { env, calls } = fakeEnv(() => Response.json({}));

    const response = await get({
      request: new Request("https://porkr.pages.dev/api/rooms/!!"),
      env,
      params: { code: "!!" },
    });

    expect(response.status).toBe(404);
    expect(calls).toHaveLength(0);
  });

  it("returns 404 when the room does not exist", async () => {
    const { env } = fakeEnv(() => Response.json({}, { status: 404 }));

    const response = await get({
      request: new Request("https://porkr.pages.dev/api/rooms/ABC234"),
      env,
      params: { code: "ABC234" },
    });

    expect(response.status).toBe(404);
    expect((await errorBody(response)).code).toBe("ROOM_NOT_FOUND");
  });

  it("maps unexpected room failures to 502", async () => {
    const { env } = fakeEnv(() => Response.json({}, { status: 500 }));

    const response = await get({
      request: new Request("https://porkr.pages.dev/api/rooms/ABC234"),
      env,
      params: { code: "ABC234" },
    });

    expect(response.status).toBe(502);
    expect((await errorBody(response)).code).toBe("ROOM_LOOKUP_FAILED");
  });
});

describe("GET /api/rooms/:code/ws", () => {
  const wsRequest = (code: string, origin?: string) =>
    new Request(`https://porkr.pages.dev/api/rooms/${code}/ws`, {
      headers: {
        Upgrade: "websocket",
        ...(origin ? { Origin: origin } : {}),
      },
    });

  it("passes valid upgrades through to the room", async () => {
    const { env, calls } = fakeEnv(() => new Response("through", { status: 200 }));

    const response = await ws({
      request: wsRequest("abc234"),
      env,
      params: { code: "abc234" },
    });

    expect(response.status).toBe(200);
    expect(await response.text()).toBe("through");
    expect(calls.map((call) => call.name)).toEqual(["ABC234"]);
  });

  it("rejects non-upgrade requests", async () => {
    const { env, calls } = fakeEnv(() => new Response(null));

    const response = await ws({
      request: new Request("https://porkr.pages.dev/api/rooms/ABC234/ws"),
      env,
      params: { code: "ABC234" },
    });

    expect(response.status).toBe(426);
    expect(calls).toHaveLength(0);
  });

  it("rejects untrusted origins", async () => {
    const { env, calls } = fakeEnv(() => new Response(null));

    const response = await ws({
      request: wsRequest("ABC234", "https://evil.example"),
      env,
      params: { code: "ABC234" },
    });

    expect(response.status).toBe(403);
    expect(calls).toHaveLength(0);
  });

  it("returns 404 for a malformed code", async () => {
    const { env, calls } = fakeEnv(() => new Response(null));

    const response = await ws({
      request: wsRequest("!!"),
      env,
      params: { code: "!!" },
    });

    expect(response.status).toBe(404);
    expect(calls).toHaveLength(0);
  });
});
