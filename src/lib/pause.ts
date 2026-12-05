export async function demoPause(): Promise<void> {
  if (process.env.DEMO_FAST === "1") return;
  const wait = 400 + Math.floor(Math.random() * 601);
  await new Promise((resolve) => setTimeout(resolve, wait));
}
