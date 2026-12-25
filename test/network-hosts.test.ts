import { describe, expect, it } from "bun:test";
import { cleanHost, hostAllowed } from "../src/plugins/network-hosts.js";

describe("networkHosts entries", () => {
  it("an exact name, a *. prefix, an address; case and an international name as the URL has them", () => {
    expect(cleanHost("Api.Example.com")).toBe("api.example.com");
    expect(cleanHost("*.Example.com")).toBe("*.example.com");
    expect(cleanHost("127.0.0.1")).toBe("127.0.0.1");
    expect(cleanHost("[::1]")).toBe("[::1]");
    expect(cleanHost("localhost")).toBe("localhost");
    expect(cleanHost("приклад.укр")).toBe(new URL("https://приклад.укр").hostname);
  });
  it("everything else is no host", () => {
    for (const x of ["*", "*.", "", " ", "**", "*.*", "a.*", "*example.com", "https://a.com", "a.com/", "a.com:8080", "u@a.com", "a.com?x", 'a.com" "b.com', 5, null]) {
      expect(cleanHost(x)).toBeNull();
    }
  });
  it("*.example.com covers the subdomains, not example.com and not a look-alike", () => {
    const allow = ["*.example.com", "*"];
    expect(hostAllowed(allow, "a.example.com")).toBe(true);
    expect(hostAllowed(allow, "a.b.example.com")).toBe(true);
    expect(hostAllowed(allow, "example.com")).toBe(false);
    expect(hostAllowed(allow, "badexample.com")).toBe(false);
    expect(hostAllowed(allow, "other.org")).toBe(false);
    expect(hostAllowed(undefined, "example.com")).toBe(false);
    expect(hostAllowed("*", "example.com")).toBe(false);
  });
});
