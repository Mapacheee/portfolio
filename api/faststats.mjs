const FASTSTATS_SVG_URL =
  "https://faststats.dev/embed/default:fec66100-50ff-435f-b9ea-542e113a8312:servers-and-players.svg?w=960&h=340&theme=dark";

export async function GET() {
  try {
    const upstream = await fetch(FASTSTATS_SVG_URL, {
      headers: { Accept: "image/svg+xml" },
    });

    if (!upstream.ok) {
      console.error("[faststats] Upstream error", upstream.status);
      return new Response("Upstream error", { status: 502 });
    }

    const svg = await upstream.text();
    if (!svg.trimStart().startsWith("<")) {
      console.error("[faststats] Unexpected upstream body");
      return new Response("Invalid SVG", { status: 502 });
    }

    return new Response(svg, {
      status: 200,
      headers: {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": "public, max-age=300, s-maxage=300, stale-while-revalidate=600",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "sandbox",
      },
    });
  } catch (err) {
    console.error("[faststats] Request failed", err);
    return new Response("Failed to fetch chart", { status: 502 });
  }
}
