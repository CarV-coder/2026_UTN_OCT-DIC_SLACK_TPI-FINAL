import { escapeHtml } from "./email-templates.js"

/*
Pagina HTML simple para confirmar acciones desde un correo.
Mantiene la estetica de Discord con estilos embebidos (no es un mail,
por eso puede usar <style>).
*/
/*
Arma el HTML de un formulario POST para las páginas de estado.
Mantener estos helpers acá evita que los controladores contengan HTML.
*/
export function renderFormAction({ action, fields = {}, button_label = "Confirmar" }) {
    const hidden_inputs = Object.entries(fields)
        .map(([name, value]) => (
            `<input type="hidden" name="${escapeHtml(name)}" value="${escapeHtml(value)}">`
        ))
        .join("\n                ")

    return `<form method="POST" action="${escapeHtml(action)}">
                ${hidden_inputs}
                <button type="submit">${escapeHtml(button_label)}</button>
            </form>`
}

export function renderLinkAction({ href, label, variant = "primary" }) {
    const class_name = variant === "secondary"
        ? "button button--secondary"
        : "button"

    return `<a class="${class_name}" href="${escapeHtml(href)}">${escapeHtml(label)}</a>`
}

export function renderStatusPage({ title, description, actions = "", variant = "success" }) {
    const safe_title = escapeHtml(title)
    const safe_description = escapeHtml(description)
    const is_error = variant === "error"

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
        .card--error {
            border-color: rgba(237, 66, 69, 0.55);
        }
        .status-badge {
            display: flex;
            align-items: center;
            justify-content: center;
            width: 44px;
            height: 44px;
            margin: 0 auto 14px;
            border-radius: 999px;
            background-color: rgba(237, 66, 69, 0.16);
            color: #ff9a9c;
            font-size: 22px;
            font-weight: 700;
            line-height: 1;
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
        .button--secondary {
            margin-top: 10px;
            background-color: transparent;
            border: 1px solid #4e5058;
            color: #f2f3f5;
        }
        .button--secondary:hover { background-color: #3a3c42; }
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
    <main class="card${is_error ? " card--error" : ""}">
        ${is_error ? '<span class="status-badge" aria-hidden="true">!</span>' : ""}
        <h1>${safe_title}</h1>
        <p>${safe_description}</p>
        ${actions}
        <p class="muted">${is_error ? "No se realizó ningún cambio" : "Confirmación segura"}</p>
    </main>
</body>
</html>`
}

export default renderStatusPage

