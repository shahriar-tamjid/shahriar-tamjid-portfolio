import { createApp } from "./app";

/** Single Worker entrypoint: Hono API + media + /admin HTML headers. */
const app = createApp();

export default app;
