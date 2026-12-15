import { escapeHtml } from "./email-templates.js"

/*
Pagina HTML simple para confirmar acciones desde un correo.
Mantiene la estetica de Discord con estilos embebidos (no es un mail,
por eso puede usar <style>).
*/
export function renderStatusPage({ title, description, actions = "" }) {
    const safe_title = escapeHtml(title)
    const safe_description = escapeHtml(description)

    return `<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${safe_title}</title>
    <style>
        :root { color-scheme: dark; }
        * { box-sizing: border-box; }
        body {
            margin: 0;
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 24px;
            background-color: #1e1f22;
            color: #f2f3f5;
            font-family: "Helvetica Neue", Helvetica, Arial, sans-serif;
            -webkit-font-smoothing: antialiased;
        }
        .card {
            width: 100%;
            max-width: 440px;
            padding: 32px;
            background-color: #2b2d31;
            border: 1px solid #3f4147;
            border-radius: 16px;
            box-shadow: 0 12px 32px rgba(0, 0, 0, 0.35);
        }
        h1 {
            margin: 0 0 10px;
            font-size: 22px;
            line-height: 1.25;
            text-align: center;
        }
        p {
            margin: 0 0 24px;
            font-size: 15px;
            line-height: 1.6;
            color: #b5bac1;
            text-align: center;
        }
        form { margin: 0; }
        button,
        .button {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 100%;
            padding: 12px 16px;
            border: none;
            border-radius: 8px;
            background-color: #5865f2;
            color: #ffffff;
            font-family: inherit;
            font-size: 15px;
            font-weight: 600;
            text-decoration: none;
            cursor: pointer;
            transition: background-color 0.15s ease;
        }
        button:hover,
        .button:hover { background-color: #4752c4; }
        button:focus-visible,
        .button:focus-visible {
            outline: 2px solid #ffffff;
            outline-offset: 2px;
        }
        .muted {
            margin: 20px 0 0;
            font-size: 12px;
            color: #80848e;
        }
        @media (prefers-reduced-motion: reduce) {
            button, .button { transition: none; }
        }
    </style>
</head>
<body>
    <main class="card">
        <h1>${safe_title}</h1>
        <p>${safe_description}</p>
        ${actions}
        <p class="muted">Confirmación segura</p>
    </main>
</body>
</html>`
}

export default renderStatusPage
