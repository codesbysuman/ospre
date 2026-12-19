import { defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		name: "codesbysuman",
		compatibilityDate: "2026-12-16",
		compatibilityFlags: [
			"nodejs_compat",
		],
		entrypoint: "@tanstack/react-start/server-entry",
		observability: {
			enabled: true,
		},
	},
});
