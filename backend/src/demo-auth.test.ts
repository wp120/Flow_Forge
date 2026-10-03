import assert from "node:assert/strict";
import test from "node:test";
import { app } from "./app";

test("demo login rejects roles outside the fixed demo roles", async () => {
  const server = app.listen(0, "127.0.0.1");
  await new Promise<void>((resolve) => server.once("listening", resolve));
  const address = server.address();
  assert.ok(address && typeof address !== "string");

  try {
    const response = await fetch(`http://127.0.0.1:${address.port}/api/auth/demo-login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: "SUPERADMIN", userId: "client-selected-user" }),
    });

    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), { message: "Role must be ADMIN or USER." });
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
});

test("demo login authenticates only the configured account for each demo role", async () => {
  const server = app.listen(0, "127.0.0.1");
  await new Promise<void>((resolve) => server.once("listening", resolve));
  const address = server.address();
  assert.ok(address && typeof address !== "string");

  try {
    for (const role of ["ADMIN", "USER"] as const) {
      const demoResponse: globalThis.Response = await fetch(`http://127.0.0.1:${address.port}/api/auth/demo-login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, email: "attacker-selected@example.com", userId: "attacker-selected" }),
      });

      assert.equal(demoResponse.status, 200, `configured ${role} demo login should succeed`);
      assert.match(demoResponse.headers.get("set-cookie") ?? "", /flowforge_session=/);
      const body = await demoResponse.json();
      assert.equal(body.user.role, role);
      assert.equal(body.user.isDemo, true);
      assert.notEqual(body.user.email, "attacker-selected@example.com");
    }
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
});

test("demo current-user response reflects the verified cookie claim", async () => {
  const server = app.listen(0, "127.0.0.1");
  await new Promise<void>((resolve) => server.once("listening", resolve));
  const address = server.address();
  assert.ok(address && typeof address !== "string");

  try {
    const login = await fetch(`http://127.0.0.1:${address.port}/api/auth/demo-login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: "USER" }),
    });
    assert.equal(login.status, 200);
    const cookie = login.headers.get("set-cookie")?.split(";")[0];
    assert.ok(cookie);

    const currentUser = await fetch(`http://127.0.0.1:${address.port}/api/auth/me`, {
      headers: { Cookie: cookie },
    });
    assert.equal(currentUser.status, 200);
    const body = await currentUser.json();
    assert.equal(body.user.isDemo, true);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
});
