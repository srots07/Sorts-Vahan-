import { describe, it, expect } from "vitest";
import { detectMediaType, isSafeSvg } from "../media-sniff";
import { escapeHtml } from "../mailer";
import { CONTACT_TOPICS, CONTACT_TOPIC_LABELS } from "../contact";

const bytes = (...parts: Array<number[] | string>) =>
  Buffer.concat(parts.map((p) => (typeof p === "string" ? Buffer.from(p, "latin1") : Buffer.from(p))));

describe("upload type detection (from file bytes, not the name)", () => {
  it("recognises real images and videos", () => {
    expect(detectMediaType(bytes([0xff, 0xd8, 0xff, 0xe0], "0000000000"))?.mime).toBe("image/jpeg");
    expect(detectMediaType(bytes([0x89], "PNG\r\n\x1a\n0000"))?.ext).toBe(".png");
    expect(detectMediaType(bytes("RIFF", [0, 0, 0, 0], "WEBPVP8 "))?.mime).toBe("image/webp");
    expect(detectMediaType(bytes([0, 0, 0, 0x20], "ftypavif0000"))?.mime).toBe("image/avif");
    expect(detectMediaType(bytes([0, 0, 0, 0x20], "ftypisom0000"))?.kind).toBe("video");
    expect(detectMediaType(bytes([0x1a, 0x45, 0xdf, 0xa3], "00000000"))?.mime).toBe("video/webm");
    expect(detectMediaType(Buffer.from('<?xml version="1.0"?>\n<svg xmlns="http://www.w3.org/2000/svg"></svg>'))?.ext).toBe(".svg");
  });

  it("rejects HTML or scripts disguised as images", () => {
    expect(detectMediaType(Buffer.from("<html><script>alert(1)</script></html>"))).toBeNull();
    expect(detectMediaType(Buffer.from("console.log('not an image at all')"))).toBeNull();
    expect(detectMediaType(Buffer.from("tiny"))).toBeNull();
  });
});

describe("SVG safety check", () => {
  it("allows a plain logo", () => {
    expect(isSafeSvg('<svg xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="g"/></defs><path fill="url(#g)" d="M0 0h10v10z"/><use href="#g"/></svg>')).toBe(true);
  });
  it("blocks scripts, handlers, javascript: links, foreignObject and external refs", () => {
    expect(isSafeSvg("<svg><script>alert(1)</script></svg>")).toBe(false);
    expect(isSafeSvg('<svg onload="alert(1)"></svg>')).toBe(false);
    expect(isSafeSvg('<svg><a href="javascript:alert(1)">x</a></svg>')).toBe(false);
    expect(isSafeSvg("<svg><foreignObject><div/></foreignObject></svg>")).toBe(false);
    expect(isSafeSvg('<svg><image href="https://evil.example/x.svg"/></svg>')).toBe(false);
    expect(isSafeSvg('<!DOCTYPE svg [<!ENTITY x "y">]><svg></svg>')).toBe(false);
  });
});

describe("emails", () => {
  it("escape customer-typed text", () => {
    expect(escapeHtml(`<img src=x onerror="alert('x')">&`)).toBe("&lt;img src=x onerror=&quot;alert(&#39;x&#39;)&quot;&gt;&amp;");
  });
  it("every contact topic has a label", () => {
    for (const t of CONTACT_TOPICS) expect(CONTACT_TOPIC_LABELS[t]).toBeTruthy();
  });
});
