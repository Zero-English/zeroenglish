import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createServer } from "node:net";
import { resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import dotenv from "dotenv";

const root = process.cwd();
const composeFile = resolve(root, "docker-compose.test.yaml");
const projectName = `zeroenglish-it-${randomUUID().replaceAll("-", "").slice(0, 12)}`;
const composeArgs = [
    "compose",
    "--project-name",
    projectName,
    "--file",
    composeFile,
];
const apiUrl = "http://127.0.0.1:53003";
const vitestTimeOut = 60000; // 60 seconds
let server;
let serverError;
let composeStarted = false;
let exitCode = 0;

function runCommand(command, args, options = {}) {
    return new Promise((resolveCommand, rejectCommand) => {
        const child = spawn(command, args, {
            cwd: root,
            env: options.env ?? process.env,
            stdio: options.capture ? ["ignore", "pipe", "inherit"] : "inherit",
        });
        let output = "";

        if (options.capture) {
            child.stdout.setEncoding("utf8");
            child.stdout.on("data", (chunk) => {
                output += chunk;
            });
        }

        child.once("error", rejectCommand);
        child.once("close", (code, signal) => {
            resolveCommand({ code: code ?? 1, output, signal });
        });
    });
}

async function runChecked(command, args, label, options) {
    const result = await runCommand(command, args, options);
    if (result.code !== 0) {
        throw new Error(
            `${label} failed${result.signal ? ` (${result.signal})` : ` with exit code ${result.code}`}`,
        );
    }
    return result.output;
}

async function waitForApi() {
    const deadline = Date.now() + 120_000;

    while (Date.now() < deadline) {
        if (serverError) throw serverError;
        if (server.exitCode !== null || server.signalCode !== null) {
            throw new Error("Next.js exited before the API became ready");
        }

        try {
            const response = await fetch(`${apiUrl}/api/v1/ping`);
            if (response.ok) return;
        } catch {
            // The server is not listening yet.
        }

        await delay(500);
    }

    throw new Error("Timed out waiting for the Next.js API to become ready");
}

async function ensurePortIsAvailable() {
    const probe = createServer();
    await new Promise((resolveListen, rejectListen) => {
        probe.once("error", rejectListen);
        probe.listen(53003, "127.0.0.1", () => {
            probe.close((error) =>
                error ? rejectListen(error) : resolveListen(),
            );
        });
    });
}

async function stopServer() {
    if (!server || server.exitCode !== null || server.signalCode !== null)
        return;

    const exited = new Promise((resolveExit) =>
        server.once("exit", resolveExit),
    );
    server.kill("SIGTERM");
    const stopped = await Promise.race([
        exited.then(() => true),
        delay(10_000).then(() => false),
    ]);

    if (!stopped && server.exitCode === null) {
        server.kill("SIGKILL");
        await exited;
    }
}

async function main() {
    const loadedEnv = dotenv.config({
        path: resolve(root, ".env.test"),
        override: true,
        quiet: true,
    });
    if (loadedEnv.error) throw loadedEnv.error;

    composeStarted = true;
    await runChecked(
        "docker",
        [...composeArgs, "up", "--detach", "--wait"],
        "Starting the test database",
    );

    const portOutput = await runChecked(
        "docker",
        [...composeArgs, "port", "test-db", "5432"],
        "Finding the test database port",
        { capture: true },
    );
    const portMatch = portOutput.trim().match(/:(\d+)$/);
    if (!portMatch)
        throw new Error(
            `Could not determine the mapped PostgreSQL port from: ${portOutput.trim()}`,
        );

    const testEnv = {
        ...process.env,
        NODE_ENV: "test",
        DATABASE_URL: `postgresql://zeroenglish_test:test_password@127.0.0.1:${portMatch[1]}/zeroenglish_test`,
        NEXTAUTH_URL: apiUrl,
    };

    await runChecked(
        process.execPath,
        [resolve(root, "node_modules/prisma/build/index.js"), "generate"],
        "Generating Prisma Client",
        { env: testEnv },
    );
    await runChecked(
        process.execPath,
        [
            resolve(root, "node_modules/prisma/build/index.js"),
            "migrate",
            "deploy",
        ],
        "Applying Prisma migrations",
        { env: testEnv },
    );
    await runChecked(
        process.execPath,
        [resolve(root, "node_modules/prisma/build/index.js"), "db", "push"],
        "Syncing Prisma schema to the test database",
        { env: testEnv },
    );

    await ensurePortIsAvailable();
    server = spawn(
        process.execPath,
        [
            resolve(root, "node_modules/next/dist/bin/next"),
            "dev",
            "--webpack",
            "--hostname",
            "127.0.0.1",
            "--port",
            "53003",
        ],
        { cwd: root, env: testEnv, stdio: "inherit" },
    );
    server.once("error", (error) => {
        serverError = error;
    });
    await waitForApi();

    const vitestCode = await runCommand(
        process.execPath,
        [
            resolve(root, "node_modules/vitest/vitest.mjs"),
            "run",
            "src/tests/integration",
            "--testTimeout",
            vitestTimeOut.toString(),
            "--maxWorkers",
            "4",
        ],
        { env: testEnv },
    );
    if (vitestCode.code !== 0) {
        throw new Error(
            `Integration tests failed with exit code ${vitestCode.code}`,
        );
    }
}

try {
    await main();
} catch (error) {
    console.error(error instanceof Error ? error.message : error);
    exitCode = 1;
} finally {
    try {
        await stopServer();
    } catch (error) {
        console.error("Could not stop Next.js:", error);
        exitCode = 1;
    }

    if (composeStarted) {
        try {
            await runChecked(
                "docker",
                [...composeArgs, "down", "--volumes", "--remove-orphans"],
                "Removing the test database",
            );
        } catch (error) {
            console.error(error instanceof Error ? error.message : error);
            exitCode = 1;
        }
    }
}

process.exitCode = exitCode;
