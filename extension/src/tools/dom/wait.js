export async function wait({ milliseconds = 1000 }) {
  const duration = Math.min(Math.max(Number(milliseconds), 0), 30000);

  await new Promise((resolve) => setTimeout(resolve, duration));

  return {
    success: true,
    waited: duration,
    message: `Waited ${duration}ms`
  };
}