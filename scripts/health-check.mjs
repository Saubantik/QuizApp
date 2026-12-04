const url = `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/api/health`;

try {
  const res = await fetch(url);
  const json = await res.json();
  console.log(JSON.stringify(json, null, 2));
  process.exit(res.ok ? 0 : 1);
} catch (err) {
  console.error(`Health check failed against ${url}:`, err.message);
  process.exit(1);
}
